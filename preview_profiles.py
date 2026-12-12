"""Generate local website data without contacting Discord. Run from repository root."""
import os
os.environ.setdefault("DISCORD_TOKEN", "local-preview")
os.environ.setdefault("CHANNEL_ID", "local-preview")
from run import load, save, SCORES_FILE, SITE_FILE, website_data, TZ
import datetime as dt
if __name__ == "__main__":
    scores = load(SCORES_FILE, [])
    current = load(SITE_FILE, {})
    today = dt.date.fromisoformat(current["today"]) if current.get("today") else dt.datetime.now(TZ).date()
    save(SITE_FILE, website_data(scores, today))
    print("Local preview data generated. Do not commit docs/data.json.")
