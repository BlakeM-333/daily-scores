import unittest
from ranking import Entry, rank_game, rank_overall
from profiles import build_profiles, profile_key

class ProfileTests(unittest.TestCase):
    def test_ties_solo_best_and_renames(self):
        game1 = rank_game([Entry("a","Old",2,0,"2/6"), Entry("b","B",2,0,"2/6"), Entry("c","C",5,0,"5/6")])
        game2 = rank_game([Entry("a","New",1,0,"1/6")])
        data = {"2026-12-01":({"wordle":game1},rank_overall({"wordle":game1})),
                "2026-12-02":({"wordle":game2},rank_overall({"wordle":game2}))}
        p = build_profiles(data,"2026-12-02")[profile_key("a")]
        self.assertEqual(p["name"],"New")
        self.assertEqual([r["win"] for r in p["history"]],[True,False])
        self.assertEqual(p["games"]["wordle"],{"played":2,"firsts":2,"wins":1,"points":1,"place_sum":2,"best":"1/6"})
        self.assertNotIn("a",build_profiles(data,"2026-12-02"))
    def test_empty(self):
        self.assertEqual(build_profiles({},"2026-12-02"),{})
    def test_same_name_distinct_profiles(self):
        rows=rank_game([Entry("a","Same",1,0,"1"),Entry("b","Same",2,0,"2")])
        self.assertEqual(len(build_profiles({"2026-12-01":({"g":rows},rank_overall({"g":rows}))},"2026-12-01")),2)

if __name__ == "__main__":
    unittest.main()
