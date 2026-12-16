"""Placement and overall-points math, kept separate so it can be tested.

Per game: you earn 1 point for each player you finish ahead of. Playing alone
earns 0, and tied players don't count as beating each other.
Overall: only your best `best_n` game scores of the day count, so skipping a
game never costs you anything.
"""
from __future__ import annotations

from collections import defaultdict
from dataclasses import dataclass


@dataclass
class Entry:
    user_id: int
    name: str
    rank_key: float
    rank_key2: float
    display: str


@dataclass
class Placed:
    place: int
    points: int
    entry: Entry


def rank_game(entries: list[Entry]) -> list[Placed]:
    """Competition ranking (1, 1, 3). Points = number of players you beat."""
    ordered = sorted(entries, key=lambda e: (e.rank_key, e.rank_key2, e.name.lower()))
    keys = [(e.rank_key, e.rank_key2) for e in ordered]
    out: list[Placed] = []
    prev_key, place = None, 0
    for i, e in enumerate(ordered, 1):
        key = keys[i - 1]
        if key != prev_key:
            place, prev_key = i, key
        beaten = sum(1 for k in keys if k > key)
        out.append(Placed(place, beaten, e))
    return out


@dataclass
class OverallRow:
    place: int
    user_id: int
    name: str
    points: int
    games: int      # games played
    counted: int    # games that counted (at most best_n)
    roll: int | None = None


def rank_overall(per_game: dict[str, list[Placed]], best_n: int = 4, rolls: dict[str, int] | None = None, *, taunt_costs: dict[str, int] | None = None) -> list[OverallRow]:
    scores: dict[int, list[int]] = defaultdict(list)
    names: dict[int, str] = {}
    for placed in per_game.values():
        for p in placed:
            scores[p.entry.user_id].append(p.points)
            names[p.entry.user_id] = p.entry.name
    totals = {u: sum(sorted(pts, reverse=True)[:best_n]) for u, pts in scores.items()}
    from profiles import profile_key
    # Costs are the authoritative daily totals by profile key, never message text.
    # Recompute from gross points on every refresh so a replay cannot charge twice.
    if taunt_costs:
        for user in totals:
            cost = taunt_costs.get(profile_key(user), 0)
            if type(cost) is not int or not 0 <= cost <= 2 or cost > totals[user]:
                raise ValueError("Invalid daily taunt deduction")
            totals[user] -= cost
    rolls = rolls or {}
    keys = {u: (totals[u], rolls.get(profile_key(u), 0)) for u in totals}
    ordered = sorted(totals, key=lambda u: (-keys[u][0], -keys[u][1], names[u].lower()))
    out: list[OverallRow] = []
    prev, place = None, 0
    for i, u in enumerate(ordered, 1):
        if keys[u] != prev:
            place, prev = i, keys[u]
        n = len(scores[u])
        out.append(OverallRow(place, u, names[u], totals[u], n, min(n, best_n), rolls.get(profile_key(u))))
    return out
