"""Scorekeeper, scheduled version.

Runs for a few seconds on a schedule (GitHub Actions), then exits. Each run:
  1. Reads recent posts in the scores channel and logs any game results.
  2. Reacts to new results (checkmark, repeat or clock emoji).
  3. Forgets scores whose post was deleted, so deleting a post works as an undo.
  4. Posts the daily recap once the day is over.
  5. Writes docs/data.json for the leaderboard website.

Scores are kept in data/scores.json, which the workflow commits back to the repository.
"""
from __future__ import annotations

import datetime as dt
from dataclasses import replace
import json
import os
import sys
import time
from collections import defaultdict
from pathlib import Path
from zoneinfo import ZoneInfo

import requests

from parsers import GAMES, Result, parse_all
from wordle_image import parse_wordle_image, read_grid
from ranking import Entry, rank_game, rank_overall
from profiles import build_profiles, profile_key
from daily_rolls import refresh_rolls

# ---------------------------------------------------------------- settings
TOKEN = os.environ["DISCORD_TOKEN"]
CHANNEL_ID = os.environ["CHANNEL_ID"].strip()
RECAP_CHANNEL_ID = (os.getenv("RECAP_CHANNEL_ID") or "").strip() or CHANNEL_ID
TZ = ZoneInfo(os.getenv("TIMEZONE") or "America/Chicago")
BEST_OF = int(os.getenv("BEST_OF") or 4)
HARD_MODE_TIEBREAK = (os.getenv("WORDLE_HARD_MODE_TIEBREAK") or "true").lower() == "true"
KRILLION_DAY1 = dt.date.fromisoformat(os.getenv("KRILLION_DAY1") or "2026-07-16")  # #148 = Dec 10, 2026
RECAP_AFTER = dt.time(0, 5)   # local time after which yesterday's recap can post
LOOKBACK = dt.timedelta(hours=48)
WEBSITE_DAYS = 14             # days of history included in the website data

ROOT = Path(__file__).resolve().parent
SCORES_FILE = ROOT / "data" / "scores.json"
STATE_FILE = ROOT / "data" / "state.json"
SITE_FILE = ROOT / "docs" / "data.json"
ROLL_CONFIG_FILE = ROOT / "docs" / "roll-config.json"

API = "https://discord.com/api/v10"
MEDALS = {1: "\U0001F947", 2: "\U0001F948", 3: "\U0001F949"}
CHECK, REPEAT, CLOCK, NOT_DAILY = "✅", "\U0001F501", "⏰", "\U0001F6AB"

session = requests.Session()
session.headers.update({
    "Authorization": f"Bot {TOKEN}",
    "User-Agent": "DiscordBot (https://github.com, 1.0) Scorekeeper",
})


# ---------------------------------------------------------------- Discord API

def api(method: str, path: str, **kwargs):
    for _ in range(6):
        r = session.request(method, API + path, timeout=30, **kwargs)
        if r.status_code == 429:
            time.sleep(float(r.json().get("retry_after", 1)) + 0.25)
            continue
        if r.status_code >= 400:
            raise RuntimeError(f"Discord API {method} {path} failed: {r.status_code} {r.text[:300]}")
        return r.json() if r.content else None
    raise RuntimeError(f"Discord API {method} {path} kept rate limiting")


def snowflake_at(t: dt.datetime) -> str:
    return str((int(t.timestamp() * 1000) - 1420070400000) << 22)


def fetch_messages(since: dt.datetime) -> list[dict]:
    after, out = snowflake_at(since), []
    while True:
        batch = api("GET", f"/channels/{CHANNEL_ID}/messages", params={"after": after, "limit": 100})
        if not batch:
            break
        batch.sort(key=lambda m: int(m["id"]))
        out.extend(batch)
        after = batch[-1]["id"]
        if len(batch) < 100:
            break
    return out


_names: dict[str, str] = {}


def display_name(guild_id: str | None, author: dict) -> str:
    uid = author["id"]
    if uid not in _names:
        name = author.get("global_name") or author.get("username") or "Unknown"
        if guild_id:
            try:
                member = api("GET", f"/guilds/{guild_id}/members/{uid}")
                name = member.get("nick") or name
            except RuntimeError:
                pass
        _names[uid] = name
    return _names[uid]


def react(message: dict, emoji: str) -> None:
    if any(r.get("me") and r["emoji"].get("name") == emoji for r in message.get("reactions", [])):
        return
    encoded = requests.utils.quote(emoji)
    try:
        api("PUT", f"/channels/{CHANNEL_ID}/messages/{message['id']}/reactions/{encoded}/@me")
    except RuntimeError as e:
        print(f"Couldn't react: {e}", file=sys.stderr)


# ---------------------------------------------------------------- storage

def load(path: Path, default):
    try:
        return json.loads(path.read_text(encoding="utf-8"))
    except FileNotFoundError:
        return default


def save(path: Path, data) -> bool:
    """Write JSON only if it changed. Returns True when the file changed."""
    text = json.dumps(data, indent=1, ensure_ascii=False) + "\n"
    if path.exists() and path.read_text(encoding="utf-8") == text:
        return False
    path.parent.mkdir(parents=True, exist_ok=True)
    path.write_text(text, encoding="utf-8")
    return True


# ---------------------------------------------------------------- scoring

def day_results(scores: list[dict], day: str, rolls=None, costs=None):
    per_game: dict[str, list] = {}
    for game in GAMES:
        entries = [Entry(s["user_id"], s["user_name"], s["rank_key"], s["rank_key2"], s["display"])
                   for s in scores if s["game"] == game and s["game_date"] == day]
        if entries:
            per_game[game] = rank_game(entries)
    return per_game, rank_overall(per_game, BEST_OF, rolls, taunt_costs=costs)


def pts(n: int) -> str:
    return f"{n} pt" if n == 1 else f"{n} pts"


def recap_embed(scores: list[dict], day: dt.date, roll_days=None, costs=None) -> dict | None:
    snapshot = (roll_days or {}).get(day.isoformat(), {})
    per_game, overall = day_results(scores, day.isoformat(), snapshot.get('rolls'), costs)
    if not per_game:
        return None

    def note(o) -> str:
        if o.games > BEST_OF:
            return f"best {BEST_OF} of {o.games}"
        return f"{o.games} game" if o.games == 1 else f"{o.games} games"

    standings = "\n".join(
        f"{MEDALS.get(o.place, f'{o.place}.')} {o.name}: **{pts(o.points)}** ({note(o)})" + (f" · Taunts −{costs[profile_key(o.user_id)]}" if (costs or {}).get(profile_key(o.user_id)) else "") + (f" · Roll {o.roll}" if o.roll is not None else "") for o in overall
    )
    winners = []
    for game, placed in per_game.items():
        top = [p for p in placed if p.place == 1]
        winners.append(f"**{GAMES[game]}:** {', '.join(p.entry.name for p in top)} ({top[0].entry.display})")
    embed = {
        "title": f"Daily recap: {day.strftime('%a, %b')} {day.day}",
        "color": 0x5865F2,
        "fields": [
            {"name": f"Overall (players beaten, best {BEST_OF} games count)", "value": standings[:1024]},
            {"name": "Game winners", "value": "\n".join(winners)[:1024]},
        ],
    }
    solo = [f"{GAMES[g]} ({p[0].entry.name})" for g, p in per_game.items() if len(p) == 1]
    if solo:
        embed["footer"] = {"text": "Only one player, no points: " + ", ".join(solo)}
    site = os.getenv("LEADERBOARD_URL")
    if site:
        embed["url"] = site
    return embed


def website_data(scores: list[dict], today: dt.date, roll_days=None, launch=None, costs=None) -> dict:
    costs = costs or {}
    roll_days = roll_days or {}
    results = {d: day_results(scores, d, roll_days.get(d, {}).get('rolls'), costs.get(d)) for d in sorted({s["game_date"] for s in scores})}
    def finalized(d):
        return not launch or d < launch or roll_days.get(d, {}).get('status') == 'final'
    days = {}
    for i in range(WEBSITE_DAYS):
        d = (today - dt.timedelta(days=i)).isoformat()
        per_game, overall = results.get(d, ({}, []))
        if not per_game and i > 1:
            continue
        days[d] = {
            "overall": [{"place": o.place, "name": o.name, "profile_key": profile_key(o.user_id), "points": o.points,
                         **({"gross": o.points + costs[d][profile_key(o.user_id)]} if costs.get(d, {}).get(profile_key(o.user_id)) else {}),
                         "games": o.games, "counted": o.counted, "roll": o.roll} for o in overall],
            "roll_status": roll_days.get(d, {}).get("status", "unavailable" if launch and d >= launch else "legacy"),
            "games": {g: [{"place": p.place, "name": p.entry.name, "profile_key": profile_key(p.entry.user_id), "score": p.entry.display,
                           "points": p.points} for p in placed]
                      for g, placed in per_game.items()},
        }

    # Running totals across every day on record.
    totals: dict[str, dict] = defaultdict(lambda: {"points": 0, "days": 0, "wins": 0, "name": ""})
    for d, (_, overall) in results.items():
        for o in overall:
            t = totals[o.user_id]
            t["name"], t["points"], t["days"] = o.name, t["points"] + o.points, t["days"] + 1
            if o.place == 1 and o.points > 0 and finalized(d):
                t["wins"] += 1
    # Keep the most recently submitted display name, even for late game-day posts.
    names = {s["user_id"]: s["user_name"] for s in sorted(scores, key=lambda s: s["created_at"])}
    profiles = build_profiles(results, today.isoformat(), finalized)
    for uid, t in totals.items():
        t["name"] = names[uid]
        profiles[profile_key(uid)]["name"] = names[uid]
    all_time = sorted(({**t, "profile_key": profile_key(uid)} for uid, t in totals.items()), key=lambda t: (-t["points"], t["name"].lower()))

    return {
        "timezone": str(TZ),
        "best_of": BEST_OF,
        "games": GAMES,
        "today": today.isoformat(),
        "days": days,
        "all_time": all_time,
        "profiles": profiles,
        "roll_launch": launch,
        "roll_history": roll_days,
    }


# ---------------------------------------------------------------- main

IMAGE_EXTENSIONS = (".png", ".jpg", ".jpeg", ".webp", ".gif")


def message_parts(message: dict) -> tuple[str, list, list]:
    """Text, attachments and embeds of a post, including any message forwarded inside it."""
    texts = [message.get("content") or ""]
    attachments = list(message.get("attachments") or [])
    embeds = list(message.get("embeds") or [])
    for snap in message.get("message_snapshots") or []:
        inner = snap.get("message") or {}
        texts.append(inner.get("content") or "")
        attachments += inner.get("attachments") or []
        embeds += inner.get("embeds") or []
    return "\n".join(t for t in texts if t), attachments, embeds


def image_results(message: dict, post_date: dt.date, by_key: dict) -> list:
    """Read a Wordle score from an image post, such as Discord's built-in Wordle card."""
    logged = by_key.get((message["id"], "wordle"))
    if logged:  # already read on an earlier run; don't download it again
        return [Result("wordle", dt.date.fromisoformat(logged["game_date"]), logged["rank_key"],
                       logged["rank_key2"], logged["display"])]
    _, attachments, embeds = message_parts(message)
    urls = [a["url"] for a in attachments
            if (a.get("content_type") or "").startswith("image/")
            or (a.get("filename") or "").lower().endswith(IMAGE_EXTENSIONS)]
    urls += [e["image"]["url"] for e in embeds if (e.get("image") or {}).get("url")]
    # A pasted image link shows as an "image" embed whose picture is in its thumbnail.
    urls += [e["thumbnail"]["url"] for e in embeds
             if e.get("type") in ("image", "gifv") and (e.get("thumbnail") or {}).get("url")]
    for url in urls[:3]:
        try:
            r = requests.get(url, timeout=20)
        except requests.RequestException:
            continue
        if r.ok and len(r.content) <= 8_000_000:
            result = parse_wordle_image(r.content, post_date, HARD_MODE_TIEBREAK)
            if result:
                return [result]
    return []


def describe_skipped(message: dict) -> None:
    """Log the shape of a post that has pictures or embeds but gave no score, to help fix missed shares."""
    _, attachments, embeds = message_parts(message)
    author = message.get("author") or {}
    info = {
        "id": message.get("id"),
        "type": message.get("type"),
        "flags": message.get("flags"),
        "bot_author": bool(author.get("bot")),
        "app_post": bool(message.get("interaction_metadata") or message.get("application_id")),
        "forwarded": len(message.get("message_snapshots") or []),
        "components": len(message.get("components") or []),
        "attachments": [{"name": a.get("filename"), "type": a.get("content_type"), "size": a.get("size"),
                         "w": a.get("width"), "h": a.get("height")} for a in attachments],
        "embeds": [{"type": e.get("type"), "image": bool((e.get("image") or {}).get("url")),
                    "thumbnail": bool((e.get("thumbnail") or {}).get("url"))} for e in embeds],
    }
    for a in attachments[:3]:
        try:
            r = requests.get(a["url"], timeout=20)
            info.setdefault("grids", []).append(read_grid(r.content) if r.ok else f"HTTP {r.status_code}")
        except (requests.RequestException, KeyError) as e:
            info.setdefault("grids", []).append(f"download failed: {type(e).__name__}")
    print("Skipped post with media:", json.dumps(info))


GREY_DAILY_URL = "https://www.greyisodd.com/data/daily.json"
_grey_daily: dict | None = None
_grey_daily_failed = False


def grey_daily() -> dict | None:
    """Grey is Odd's published daily puzzles, keyed by puzzle number. None if it can't be loaded."""
    global _grey_daily, _grey_daily_failed
    if _grey_daily is None and not _grey_daily_failed:
        try:
            r = requests.get(GREY_DAILY_URL, timeout=20)
            r.raise_for_status()
            _grey_daily = {int(d["id"]): d for d in r.json() if isinstance(d, dict) and "id" in d and "date" in d}
        except (requests.RequestException, ValueError, TypeError, KeyError) as e:
            print(f"Couldn't load the Grey is Odd daily list: {e}", file=sys.stderr)
            _grey_daily_failed = True
    return _grey_daily


def check_grey_daily(result):
    """('ok', result dated to its daily), ('not_daily', None), or ('unknown', None) if the list is unavailable."""
    daily = grey_daily()
    if daily is None:
        return "unknown", None
    if not result.puzzle:
        return "not_daily", None
    size, level, number = result.puzzle.split("|")
    entry = daily.get(int(number))
    if (not entry or str(entry.get("size", "")).lower().replace(" ", "") != size.lower()
            or str(entry.get("level", "")).lower().replace(" ", "") != level.lower()):
        return "not_daily", None
    try:
        return "ok", replace(result, game_date=dt.date.fromisoformat(entry["date"]))
    except ValueError:
        return "not_daily", None


def unreact(message: dict, emoji: str) -> None:
    if not any(r.get("me") and r["emoji"].get("name") == emoji for r in message.get("reactions", [])):
        return
    try:
        api("DELETE", f"/channels/{CHANNEL_ID}/messages/{message['id']}/reactions/{requests.utils.quote(emoji)}/@me")
    except RuntimeError as e:
        print(f"Couldn't remove reaction: {e}", file=sys.stderr)


def taunt_costs(url, key):
    # Keep only deductions in Scorekeeper. Message text expires in Supabase.
    res = requests.post(url + "/rest/v1/rpc/taunt_log", headers={"apikey": key}, json={}, timeout=10)
    res.raise_for_status()
    rows = res.json()
    if not isinstance(rows, list):
        raise ValueError("Invalid taunt log")
    ledger = {}
    for row in rows:
        day = dt.date.fromisoformat(row["day"]).isoformat()
        actor = row["actor"]
        bucket = ledger.setdefault(day, {})
        if not isinstance(actor, str) or len(actor) != 24 or type(row["cost"]) is not int or row["cost"] not in (1, 2):
            raise ValueError("Invalid taunt receipt")
        bucket[actor] = bucket.get(actor, 0) + row["cost"]
        if bucket[actor] > 2:
            raise ValueError("Daily taunt limit exceeded")
    return ledger


def main() -> None:
    now = dt.datetime.now(dt.timezone.utc)
    local_now = now.astimezone(TZ)
    since = now - LOOKBACK

    scores: list[dict] = load(SCORES_FILE, [])
    state: dict = load(STATE_FILE, {})

    channel = api("GET", f"/channels/{CHANNEL_ID}")
    guild_id = channel.get("guild_id")
    messages = fetch_messages(since)
    present_ids = {m["id"] for m in messages}

    # Deleted posts act as an undo.
    # (Skipped if Discord returned nothing, so a permissions problem can't wipe recent scores.)
    before = len(scores)
    if messages:
        scores = [s for s in scores
                  if s["message_id"] in present_ids or dt.datetime.fromisoformat(s["created_at"]) < since]
    removed = before - len(scores)

    by_key = {(s["message_id"], s["game"]): s for s in scores}
    added = 0
    for m in messages:
        author = m.get("author", {})
        if author.get("bot"):
            if message_parts(m)[1]:  # an app's post with pictures, such as a shared game card
                describe_skipped(m)
            continue
        posted = dt.datetime.fromisoformat(m["timestamp"])
        post_date = posted.astimezone(TZ).date()
        text, attachments, embeds = message_parts(m)
        results = parse_all(text, post_date, KRILLION_DAY1, HARD_MODE_TIEBREAK)
        if not results and (attachments or embeds):
            results = image_results(m, post_date, by_key)
        if not results:
            if attachments or embeds or m.get("components"):
                describe_skipped(m)
            continue
        statuses = set()
        for r in results:
            if r.game == "grey_is_odd":  # only the site's daily puzzle counts
                verdict, checked = check_grey_daily(r)
                if verdict == "unknown":
                    continue  # daily list unavailable; try again next run
                if verdict == "not_daily":
                    statuses.add("not_daily")
                    stale = by_key.pop((m["id"], r.game), None)
                    if stale:
                        scores = [s for s in scores if s is not stale]
                        removed += 1
                    continue
                r = checked
            if abs((r.game_date - post_date).days) > 1:
                statuses.add("old")
                continue
            existing = by_key.get((m["id"], r.game))
            if existing:  # already logged; refresh in case it was edited or a date setting changed
                clash = any(s is not existing and s["user_id"] == author["id"] and s["game"] == r.game
                            and s["game_date"] == r.game_date.isoformat() for s in scores)
                if not clash:
                    existing.update(game_date=r.game_date.isoformat(), rank_key=r.rank_key,
                                    rank_key2=r.rank_key2, display=r.display)
                statuses.add("ok")
                continue
            if any(s["user_id"] == author["id"] and s["game"] == r.game
                   and s["game_date"] == r.game_date.isoformat() for s in scores):
                statuses.add("dup")
                continue
            entry = {
                "message_id": m["id"], "user_id": author["id"],
                "user_name": display_name(guild_id, author), "game": r.game,
                "game_date": r.game_date.isoformat(), "rank_key": r.rank_key,
                "rank_key2": r.rank_key2, "display": r.display, "created_at": posted.isoformat(),
            }
            scores.append(entry)
            by_key[(m["id"], r.game)] = entry
            added += 1
            statuses.add("ok")
        if "ok" in statuses:
            react(m, CHECK)
        if "dup" in statuses:
            react(m, REPEAT)
        if "not_daily" in statuses:
            react(m, NOT_DAILY)  # a Grey is Odd puzzle that isn't the day's daily
            if "ok" not in statuses:
                unreact(m, CHECK)
        if "old" in statuses:
            react(m, CLOCK)

    scores.sort(key=lambda s: (s["game_date"], s["created_at"]))

    # Production activation requires explicit date and exact production project URL.
    launch = os.getenv("DAILY_ROLL_LAUNCH") or state.get("roll_launch") or None
    if state.get("roll_launch") and launch != state["roll_launch"]:
        raise RuntimeError("Cannot change activated roll launch date")
    if launch:
        dt.date.fromisoformat(launch)
        state["roll_launch"] = launch
    roll_days = {}
    paused = os.getenv("DAILY_ROLL_PAUSED", "").lower() == "true"
    if launch and paused:
        roll_days = {d: {**v, "status": "unavailable"} if v.get("status") != "final" else v for d,v in state.get("roll_snapshots", {}).items()}
    elif launch:
        url = os.getenv("DAILY_ROLL_URL") or ""
        if not (os.getenv("DAILY_ROLL_KEY") or "").startswith("sb_publishable_"):
            raise RuntimeError("Production requires a publishable key")
        if url != "https://bzxojhgtumzpdyrxvbmv.supabase.co":
            raise RuntimeError("Production roll backend must be the approved production project")
        roll_days = refresh_rolls({s["game_date"] for s in scores}, local_now.date().isoformat(),
                                  launch, state.get("roll_snapshots", {}), url, os.getenv("DAILY_ROLL_KEY"))
        state["roll_snapshots"] = roll_days

    costs = state.get("taunt_costs", {})
    taunts_ready = not launch
    if launch and not paused:
        try:
            fresh = taunt_costs(url, os.environ["DAILY_ROLL_KEY"])
            if any(fresh.get(d, {}).get(k, 0) < costs[d][k] for d in costs for k in costs[d]):
                raise ValueError("Missing previous taunt receipt")
            costs = state["taunt_costs"] = fresh
            taunts_ready = True
        except (requests.RequestException, ValueError, KeyError, TypeError):
            print("Taunt ledger unavailable. Keeping saved deductions and deferring recap.", file=sys.stderr)

    # Daily recap: once per day, for the day that just ended.
    yesterday = local_now.date() - dt.timedelta(days=1)
    due = yesterday if local_now.time() >= RECAP_AFTER else yesterday - dt.timedelta(days=1)
    last = state.get("last_recap")
    if last is None:
        state["last_recap"] = due.isoformat()  # first run: don't repost a recap that already went out
    elif last < due.isoformat() and not paused and taunts_ready:
        # Process pending days in order; an unavailable roll day blocks final recap.
        cursor = dt.date.fromisoformat(last) + dt.timedelta(days=1) if launch else due
        while cursor <= due:
            d = cursor.isoformat()
            if launch and d >= launch and roll_days.get(d, {}).get("status") != "final":
                # Explicitly fetch even a day with no scores before advancing.
                roll_days = refresh_rolls({d}, local_now.date().isoformat(), launch, roll_days, url, os.getenv("DAILY_ROLL_KEY"))
                state["roll_snapshots"] = roll_days
                if roll_days.get(d, {}).get("status") != "final":
                    print("Recap deferred: roll source unavailable", file=sys.stderr)
                    break
            embed = recap_embed(scores, cursor, roll_days, costs.get(d))
            if embed:
                api("POST", f"/channels/{RECAP_CHANNEL_ID}/messages", json={"embeds": [embed]})
                print(f"Posted recap for {cursor}")
            state["last_recap"] = d
            cursor += dt.timedelta(days=1)

    save(SCORES_FILE, scores)
    save(STATE_FILE, state)
    save(SITE_FILE, website_data(scores, local_now.date(), roll_days, launch, costs))
    save(ROLL_CONFIG_FILE, {"enabled": bool(launch and not paused), "launch": launch, "url": os.getenv("DAILY_ROLL_URL") if launch and not paused else None, "key": os.getenv("DAILY_ROLL_KEY") if launch and not paused else None, "live": not paused})
    print(f"Checked {len(messages)} posts: {added} new scores, {removed} removed.")


if __name__ == "__main__":
    main()
