"""Public player analytics, derived from the official ranking engine."""
from collections import defaultdict
from hashlib import sha256

def profile_key(user_id):
    return sha256(("daily-scores-profile:" + str(user_id)).encode()).hexdigest()[:24]

def build_profiles(results_by_date, today, finalized=lambda day: True):
    profiles = {}
    for day, (games, overall) in sorted(results_by_date.items()):
        for row in overall:
            key = profile_key(row.user_id)
            p = profiles.setdefault(key, {"name": row.name, "history": [], "games": {}})
            p["name"] = row.name
            p["history"].append({"date": day, "points": row.points, "place": row.place,
                                 "games": row.games, "roll": row.roll, "finalized": finalized(day), "win": row.place == 1 and row.points > 0 and finalized(day)})
        for game, placed in games.items():
            for row in placed:
                p = profiles[profile_key(row.entry.user_id)]
                g = p["games"].setdefault(game, {"played": 0, "firsts": 0, "wins": 0,
                    "points": 0, "place_sum": 0, "best": "", "_best": None})
                g["played"] += 1
                g["firsts"] += int(row.place == 1)
                g["wins"] += int(row.place == 1 and row.points > 0)
                g["points"] += row.points
                g["place_sum"] += row.place
                rank = (row.entry.rank_key, row.entry.rank_key2)
                if g["_best"] is None or rank < g["_best"]:
                    g["_best"], g["best"] = rank, row.entry.display
    for p in profiles.values():
        for g in p["games"].values():
            del g["_best"]
    return profiles
