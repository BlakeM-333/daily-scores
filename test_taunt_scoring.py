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
