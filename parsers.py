"""Parse daily-game share text into scores.

Each parser returns a Result or None. Lower rank keys are better, so games where
a higher score wins store the score negated.
"""
from __future__ import annotations

import datetime as dt
import re
from dataclasses import dataclass

GAMES = {
    "wordle": "Wordle",
    "maptap": "MapTap",
    "krillion": "Krillion",
    "minute_cryptic": "Minute Cryptic",
    "draw_the_plot": "Draw the Plot",
    "grey_is_odd": "Grey is Odd",
    "daily_tens": "DailyTens",
    "quizl": "Quizl",
    "tightrope": "Tightrope",
    "strands": "Strands",
    "connections": "Connections",
    "nyt_mini": "NYT Mini",
    "nyt_midi": "NYT Midi",
    "geoguessr": "GeoGuessr",
    "kabloom": "Kabloom",
    "shrimply_countries": "Shrimply Countries",
    "paintswirl": "PaintSwirl",
}

WORDLE_DAY0 = dt.date(2021, 6, 19)  # Wordle #0
STRANDS_DAY1 = dt.date(2024, 3, 4)  # Strands #1
CONNECTIONS_DAY1 = dt.date(2023, 6, 12)  # Connections #1

_MONTH_NAMES = [
    "january", "february", "march", "april", "may", "june",
    "july", "august", "september", "october", "november", "december",
]
MONTHS = {name: i for i, name in enumerate(_MONTH_NAMES, 1)}
MONTHS.update({name[:3]: i for i, name in enumerate(_MONTH_NAMES, 1)})
MONTHS["sept"] = 9


@dataclass
class Result:
    game: str          # key from GAMES
    game_date: dt.date
    rank_key: float    # lower is better
    rank_key2: float   # tiebreak, lower is better
    display: str       # what the leaderboard shows
    puzzle: str | None = None  # which puzzle was played, where a game has several (Grey is Odd)


def _int(s: str) -> int:
    return int(re.sub(r"\D", "", s))


def _month(name: str) -> int | None:
    return MONTHS.get(name.lower())


def parse_wordle(text: str, post_date: dt.date, hard_mode_tiebreak: bool = True) -> Result | None:
    m = re.search(r"Wordle\s+(\d[\d,.]*)\s+([1-6Xx])/6(\*?)", text)
    if not m:
        return None
    number = _int(m.group(1))
    failed = m.group(2).upper() == "X"
    guesses = 7 if failed else int(m.group(2))
    hard = m.group(3) == "*"
    shown = "X" if failed else str(guesses)
    return Result(
        game="wordle",
        game_date=WORDLE_DAY0 + dt.timedelta(days=number),
        rank_key=guesses,
        rank_key2=(0 if hard else 1) if hard_mode_tiebreak else 0,
        display=f"{shown}/6{'*' if hard else ''}",
    )


def parse_maptap(text: str, post_date: dt.date) -> Result | None:
    if not re.search(r"maptap\.gg", text, re.I):
        return None
    score = re.search(r"Final score:\s*([\d,]+)", text, re.I)
    if not score:
        return None
    game_date = post_date
    d = re.search(r"maptap\.gg\S*\s+([A-Za-z]+)\s+(\d{1,2})\b", text, re.I)
    if d and _month(d.group(1)):
        month, day = _month(d.group(1)), int(d.group(2))
        year = post_date.year
        if month == 12 and post_date.month == 1:
            year -= 1
        elif month == 1 and post_date.month == 12:
            year += 1
        try:
            game_date = dt.date(year, month, day)
        except ValueError:
            pass
    value = _int(score.group(1))
    return Result("maptap", game_date, -value, 0, f"{value:,}")


def parse_krillion(text: str, post_date: dt.date, day1: dt.date) -> Result | None:
    m = re.search(r"Krillion\s*#\s*(\d+)[^\n]*\n\s*([\d,]+)", text, re.I)
    if not m:
        return None
    number, value = int(m.group(1)), _int(m.group(2))
    return Result(
        game="krillion",
        game_date=day1 + dt.timedelta(days=number - 1),
        rank_key=-value,
        rank_key2=0,
        display=f"{value:,}",
    )


def parse_minute_cryptic(text: str, post_date: dt.date) -> Result | None:
    m = re.search(
        r"Minute Cryptic\s*[-–—]\s*(\d{1,2})\s+([A-Za-z]+),?\s+(\d{4})", text, re.I
    )
    if not m or not _month(m.group(2)):
        return None
    hints_m = re.search(r"(\d+)\s+hints?\b", text, re.I)
    if not hints_m:
        return None
    try:
        game_date = dt.date(int(m.group(3)), _month(m.group(2)), int(m.group(1)))
    except ValueError:
        return None
    hints = int(hints_m.group(1))

    par = None
    p = re.search(r"(\d+)\s+(under|over)\s+(?:the\s+)?(?:community\s+)?par", text, re.I)
    if p:
        n = int(p.group(1))
        par = -n if p.group(2).lower() == "under" else n
    elif re.search(r"\bat\s+(?:the\s+)?(?:community\s+)?par", text, re.I):
        par = 0

    display = f"{hints} hint{'' if hints == 1 else 's'}"
    if par is not None:
        display += " (par)" if par == 0 else f" ({par:+d})"
    return Result("minute_cryptic", game_date, hints, par or 0, display)


def parse_draw_the_plot(text: str, post_date: dt.date) -> Result | None:
    m = re.search(
        r"Draw the Plot\s*[\u00b7\-\u2013\u2014|]\s*([A-Za-z]+)\s+(\d{1,2}),?\s+(\d{4})", text, re.I
    )
    if not m or not _month(m.group(1)):
        return None
    score = re.search(r"([\d,]+)\s*/\s*([\d,]+)", text[m.end():])
    if not score:
        return None
    try:
        game_date = dt.date(int(m.group(3)), _month(m.group(1)), int(m.group(2)))
    except ValueError:
        return None
    value = _int(score.group(1))
    return Result("draw_the_plot", game_date, -value, 0, f"{value:,}")


def parse_grey_is_odd(text: str, post_date: dt.date) -> Result | None:
    """Fastest time wins; fewer restarts + undos breaks ties.

    Records which puzzle was played (size, level, number) so the bot can check
    it against the site's daily puzzle list.
    """
    head = re.search(r"Gr[ae]y is Odd\s*[-\u2013\u2014]?\s*([^\n#]*?)\s*#\s*(\d+)", text, re.I)
    if not head:
        return None
    t = re.search(r"Time:\s*(?:(\d+):)?(\d{1,2}):(\d{2})", text[head.end():], re.I)
    if not t:
        return None
    hours = int(t.group(1) or 0)
    seconds = hours * 3600 + int(t.group(2)) * 60 + int(t.group(3))
    extra = 0
    for label in ("Restarts", "Undos"):
        m = re.search(label + r":\s*(\d+)", text, re.I)
        if m:
            extra += int(m.group(1))
    shown = f"{hours}:{int(t.group(2)):02d}:{t.group(3)}" if hours else f"{int(t.group(2))}:{t.group(3)}"
    kind = re.search(r"(\d+)\s*x\s*(\d+)\s+(liv\s*\d+)", head.group(1), re.I)
    puzzle = None
    if kind:
        puzzle = f"{kind.group(1)}x{kind.group(2)}|{kind.group(3).replace(' ', '').lower()}|{int(head.group(2))}"
    return Result("grey_is_odd", post_date, seconds, extra, shown, puzzle)


def parse_daily_tens(text: str, post_date: dt.date) -> Result | None:
    """Most trophies wins. Dated by post day."""
    head = re.search(r"Daily\s*Tens\s*#\s*(\d+)", text, re.I)
    if not head:
        return None
    body = text[head.end():]
    wins = body.count("\U0001F3C6")
    misses = body.count("\u274C")
    total = wins + misses
    if total == 0:
        return None
    return Result("daily_tens", post_date, -wins, 0, f"{wins}/{total}")


def parse_quizl(text: str, post_date: dt.date) -> Result | None:
    """Most correct answers (green squares) wins. Dated by post day."""
    head = re.search(r"Quizl\s*#\s*(\d+)", text, re.I)
    if not head:
        return None
    line = text[head.end():].split("\n", 1)[0]
    right = line.count("\U0001F7E9")
    wrong = line.count("\U0001F7E5")
    total = right + wrong
    if total == 0:
        return None
    return Result("quizl", post_date, -right, 0, f"{right}/{total}")


def parse_tightrope(text: str, post_date: dt.date) -> Result | None:
    """Britannica Tightrope. Highest score wins."""
    head = re.search(r"Tightrope", text, re.I)
    score = re.search(r"My Score:\s*([\d,]+)", text, re.I)
    if not head or not score:
        return None
    game_date = post_date
    d = re.search(r"\b([A-Za-z]{3,9})\.?\s+(\d{1,2}),\s*(\d{4})", text[head.end():])
    if d and _month(d.group(1)):
        try:
            game_date = dt.date(int(d.group(3)), _month(d.group(1)), int(d.group(2)))
        except ValueError:
            pass
    value = _int(score.group(1))
    return Result("tightrope", game_date, -value, 0, f"{value:,}")


def parse_strands(text: str, post_date: dt.date) -> Result | None:
    """NYT Strands. Fewest hints (light bulbs) wins; finding the spangram earlier breaks ties."""
    head = re.search(r"Strands\s*#\s*([\d,]+)", text, re.I)
    if not head:
        return None
    body = text[head.end():]
    found = re.findall("\U0001F535|\U0001F7E1|\U0001F4A1", body)  # blue word, yellow spangram, hint
    if "\U0001F7E1" not in found:
        return None
    hints = found.count("\U0001F4A1")
    words = [f for f in found if f != "\U0001F4A1"]
    spangram_at = words.index("\U0001F7E1") + 1  # which word the spangram was
    number = _int(head.group(1))
    display = f"{hints} hint{'' if hints == 1 else 's'}"
    return Result("strands", STRANDS_DAY1 + dt.timedelta(days=number - 1), hints, spangram_at, display)


_CONNECTIONS_ROW = re.compile("^[\U0001F7E8\U0001F7E9\U0001F7E6\U0001F7EA]{4}$")


def parse_connections(text: str, post_date: dt.date) -> Result | None:
    """NYT Connections. Solving all four groups beats any fail; then fewest mistakes wins."""
    head = re.search(r"Connections\s*(?:\n\s*)?Puzzle\s*#\s*([\d,]+)", text, re.I)
    if not head:
        return None
    rows = [ln.replace(" ", "") for ln in text[head.end():].splitlines()]
    rows = [ln for ln in rows if _CONNECTIONS_ROW.match(ln)]
    if not rows:
        return None
    solved = sum(1 for r in rows if len(set(r)) == 1)
    mistakes = len(rows) - solved
    if solved == 4:
        rank = mistakes
        display = "Perfect" if mistakes == 0 else f"{mistakes} mistake{'' if mistakes == 1 else 's'}"
    else:
        rank = 4 + (4 - solved)  # always below any solve
        display = f"Failed ({solved}/4 groups)"
    number = _int(head.group(1))
    return Result("connections", CONNECTIONS_DAY1 + dt.timedelta(days=number - 1), rank, 0, display)


def parse_nyt_mini(text: str, post_date: dt.date) -> Result | None:
    """NYT Mini or Midi Crossword (each is its own game). Fastest time wins."""
    m = re.search(
        r"solved the (\d{1,2})/(\d{1,2})/(\d{4}) New York Times (Mini|Midi) Crossword in (?:(\d+):)?(\d{1,2}):(\d{2})",
        text, re.I,
    )
    if not m:
        return None
    try:
        game_date = dt.date(int(m.group(3)), int(m.group(1)), int(m.group(2)))
    except ValueError:
        return None
    game = "nyt_midi" if m.group(4).lower() == "midi" else "nyt_mini"
    hours = int(m.group(5) or 0)
    seconds = hours * 3600 + int(m.group(6)) * 60 + int(m.group(7))
    shown = f"{hours}:{int(m.group(6)):02d}:{m.group(7)}" if hours else f"{int(m.group(6))}:{m.group(7)}"
    return Result(game, game_date, seconds, 0, shown)


def parse_geoguessr(text: str, post_date: dt.date) -> Result | None:
    """GeoGuessr Daily Challenge. Highest score (out of 25,000) wins."""
    m = re.search(r"GeoGuessr Daily\s*\S\s*(\d{1,2})/(\d{1,2})/(\d{4})\s*\S\s*([\d,]+)", text, re.I)
    if not m:
        return None
    try:
        game_date = dt.date(int(m.group(3)), int(m.group(1)), int(m.group(2)))
    except ValueError:
        return None
    value = _int(m.group(4))
    return Result("geoguessr", game_date, -value, 0, f"{value:,}")


def parse_kabloom(text: str, post_date: dt.date) -> Result | None:
    """Kabloom. Highest climb (questions reached, such as 7/8) wins. Dated by post day."""
    m = re.search(r"Kabloom\s*#\s*([\d,]+)[^\n\d]*(\d+)\s*/\s*(\d+)", text, re.I)
    if not m:
        return None
    reached, total = int(m.group(2)), int(m.group(3))
    if not 0 <= reached <= total:
        return None
    return Result("kabloom", post_date, -reached, 0, f"{reached}/{total}")


def parse_shrimply_countries(text: str, post_date: dt.date) -> Result | None:
    """Shrimply Countries. Fewest guesses wins; X/6 ranks below every solve. Dated by post day."""
    m = re.search(r"Shrimply Countries\s*#\s*([\d,]+)[^\n\dXx]*([1-9]|[Xx])\s*/\s*(\d+)", text, re.I)
    if not m:
        return None
    total = int(m.group(3))
    failed = m.group(2).upper() == "X"
    guesses = total + 1 if failed else int(m.group(2))
    if guesses < 1 or (not failed and guesses > total):
        return None
    return Result("shrimply_countries", post_date, guesses, 0, f"{'X' if failed else guesses}/{total}")


def parse_paintswirl(text: str, post_date: dt.date) -> Result | None:
    """PaintSwirl. Highest score wins (such as 229/300). Dated by post day."""
    m = re.search(r"PaintSwirl\s*#\s*([\d,]+)[^\n\d]*([\d,]+)\s*/\s*([\d,]+)", text, re.I)
    if not m:
        return None
    score, total = _int(m.group(2)), _int(m.group(3))
    if not 0 <= score <= total:
        return None
    return Result("paintswirl", post_date, -score, 0, f"{score:,}/{total:,}")


def parse_all(
    text: str,
    post_date: dt.date,
    krillion_day1: dt.date,
    hard_mode_tiebreak: bool = True,
) -> list[Result]:
    """Return every game result found in one message."""
    found = [
        parse_wordle(text, post_date, hard_mode_tiebreak),
        parse_maptap(text, post_date),
        parse_krillion(text, post_date, krillion_day1),
        parse_minute_cryptic(text, post_date),
        parse_draw_the_plot(text, post_date),
        parse_grey_is_odd(text, post_date),
        parse_daily_tens(text, post_date),
        parse_quizl(text, post_date),
        parse_tightrope(text, post_date),
        parse_strands(text, post_date),
        parse_connections(text, post_date),
        parse_nyt_mini(text, post_date),
        parse_geoguessr(text, post_date),
        parse_kabloom(text, post_date),
        parse_shrimply_countries(text, post_date),
        parse_paintswirl(text, post_date),
    ]
    return [r for r in found if r]
