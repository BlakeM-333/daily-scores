"""Fetch validated roll snapshots. Never turn a failed request into an empty roll day."""
import datetime as dt
import re
import requests

def fetch_roll_day(url, key, day):
    response = requests.post(url.rstrip("/") + "/rest/v1/rpc/daily_roll_results",
                             headers={"apikey": key}, json={"p_date": day}, timeout=10)
    response.raise_for_status()
    rows = response.json()
    if not isinstance(rows, list):
        raise ValueError("Invalid roll response")
    result = {}
    for row in rows:
        if not isinstance(row, dict):
            raise ValueError("Invalid roll row")
        p, value = row.get("profile_key"), row.get("value")
        if not isinstance(p, str) or not re.fullmatch(r"[0-9a-f]{24}", p) or type(value) is not int or not 1 <= value <= 420 or row.get("game_date") != day or p in result:
            raise ValueError("Invalid roll row")
        result[p] = value
    return result

def refresh_rolls(days, today, launch, snapshots, url, key, fetch=fetch_roll_day):
    """Final snapshots are immutable; current and failed days never finalize."""
    if not launch:
        return {}
    if not url or not key:
        raise ValueError("Roll backend configuration incomplete")
    start = dt.date.fromisoformat(launch)
    today_date = dt.date.fromisoformat(today)
    active = {d for d in days if start <= dt.date.fromisoformat(d) <= today_date}
    if today_date >= start:
        active.add(today)
    output = {d: v for d, v in snapshots.items() if d >= launch and d <= today}
    active.update(d for d,v in output.items() if v.get('status') != 'final')
    for day in sorted(active):
        old = output.get(day)
        if old and old.get("status") == "final":
            continue
        try:
            values = fetch(url, key, day)
            if old and any(values.get(k) != v for k,v in old.get('rolls', {}).items()):
                raise ValueError('Incomplete or conflicting roll snapshot')
            output[day] = {"status": "final" if day < today else "provisional", "rolls": values}
        except (requests.RequestException, ValueError, TypeError, KeyError):
            output[day] = {"status": "unavailable", "rolls": old.get("rolls", {}) if old else {}}
    return output
