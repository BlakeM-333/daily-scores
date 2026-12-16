import unittest

from profiles import profile_key
from ranking import Entry, Placed, rank_overall


class TauntScoring(unittest.TestCase):
    def setUp(self):
        self.games = {
            str(i): [
                Placed(1, x, Entry(1, "A", 1, 0, "")),
                Placed(2, y, Entry(2, "B", 2, 0, "")),
            ]
            for i, (x, y) in enumerate([(4, 4), (4, 4), (4, 3), (3, 3), (2, 1)])
        }
        self.a, self.b = profile_key(1), profile_key(2)

    def test_after_best_four_before_roll_and_replay(self):
        rolls = {self.a: 100, self.b: 200}
        self.assertEqual(rank_overall(self.games)[0].points, 15)
        for cost in (1, 2, 2):
            board = rank_overall(self.games, rolls=rolls, taunt_costs={self.a: cost})
            self.assertEqual([r.name for r in board], ["B", "A"])
            self.assertEqual(board[1].points, 15 - cost)
        self.assertEqual(rank_overall(self.games)[0].points, 15)

    def test_unresolved_tie_and_shared_costs(self):
        board = rank_overall(self.games, taunt_costs={self.a: 2, self.b: 1})
        self.assertEqual([(r.place, r.points) for r in board], [(1, 13), (1, 13)])

    def test_invalid_cost(self):
        for cost in (-1, 3, True, 1.5):
            with self.assertRaises(ValueError):
                rank_overall(self.games, taunt_costs={self.a: cost})

    def test_text_taunt_export_and_recap(self):
        import datetime as dt
        import os
        from unittest.mock import patch
        with patch.dict(os.environ, DISCORD_TOKEN='test', CHANNEL_ID='test'):
            from run import website_data, recap_embed
        day = dt.date(2026, 12, 16)
        d = day.isoformat()
        scores = [dict(game_date=d, game="wordle", user_id=i, user_name=str(i),
                       rank_key=i, rank_key2=0, display=str(i), created_at=d) for i in (1,2,3)]
        costs = {self.a: 1}
        rolls = {d: {"rolls": {self.a: 12, self.b: 99}, "status": "final"}}
        export = website_data(scores, day, rolls, d, {d: costs})
        rows = export["days"][d]["overall"]
        self.assertEqual(rows[0]["profile_key"], self.b)
        self.assertEqual((rows[1]["gross"], rows[1]["points"]), (2,1))
        self.assertEqual(export["profiles"][self.a]["history"][0]["points"], 1)
        self.assertEqual(next(r["points"] for r in export["all_time"] if r["profile_key"]==self.a), 1)
        self.assertIn("Taunts −1", recap_embed(scores, day, rolls, costs)["fields"][0]["value"])

    def test_combined_and_separate_receipts(self):
        import os
        from unittest.mock import patch
        with patch.dict(os.environ, DISCORD_TOKEN='test', CHANNEL_ID='test'):
            from run import taunt_costs
        with patch('run.requests.post') as post:
            day='2026-12-16'
            for costs in ([1,1],[2],[1,2]):
                post.return_value.json.return_value=[dict(actor=self.a,day=day,cost=c) for c in costs]
                if sum(costs)>2:
                    with self.assertRaises(ValueError):
                        taunt_costs('https://example.invalid','test')
                else:
                    self.assertEqual(taunt_costs('https://example.invalid','test'),{day:{self.a:2}})
