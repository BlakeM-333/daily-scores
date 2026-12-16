"""Generate local website data without contacting Discord. Run from repository root."""
import os
from pathlib import Path
os.environ.setdefault("DISCORD_TOKEN", "local-preview")
os.environ.setdefault("CHANNEL_ID", "local-preview")
from run import load, save, SCORES_FILE, SITE_FILE, website_data, TZ
import datetime as dt
if __name__ == "__main__":
    scores = load(SCORES_FILE, [])
    current = load(SITE_FILE, {})
    today = dt.datetime.now(TZ).date() if os.getenv("PREVIEW_ROLL_LAUNCH") else (dt.date.fromisoformat(current["today"]) if current.get("today") else dt.datetime.now(TZ).date())
    launch = os.getenv("PREVIEW_ROLL_LAUNCH") or None
    rolls = {}
    costs = {}
    if launch:
        from daily_rolls import refresh_rolls
        url = "https://jijnvzaxbxotjldxmzvh.supabase.co"
        import requests
        log = requests.post(url + "/rest/v1/rpc/taunt_log", json={},
                            headers={"apikey": os.environ["PREVIEW_ROLL_KEY"]}, timeout=12)
        log.raise_for_status()
        for entry in log.json():
            day = costs.setdefault(entry["day"], {})
            key = entry["actor"]
            day[key] = day.get(key, 0) + entry["cost"]
        # Never read production roll snapshots into development.
        rolls = refresh_rolls({s["game_date"] for s in scores}, today.isoformat(), launch,
                              load(Path(os.environ["PREVIEW_ROLL_CACHE"]), {}) if os.getenv("PREVIEW_ROLL_CACHE") else {}, url, os.environ["PREVIEW_ROLL_KEY"])
        if os.getenv("PREVIEW_ROLL_CACHE"):
            save(Path(os.environ["PREVIEW_ROLL_CACHE"]), rolls)
    save(SITE_FILE, website_data(scores, today, rolls, launch, costs))
    print("Local preview data generated. Do not commit docs/data.json.")
