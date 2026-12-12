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

class ExportTests(unittest.TestCase):
    def test_latest_name_and_totals_reconcile(self):
        import datetime as dt
        import os
        from unittest.mock import patch
        with patch.dict(os.environ, {"DISCORD_TOKEN": "offline-test", "CHANNEL_ID": "offline-test"}):
            from run import website_data
        scores = [
            {"user_id":"a","user_name":"Old","game":"wordle","game_date":"2026-12-02","rank_key":2,"rank_key2":0,"display":"2/6","created_at":"2026-12-02T12:00:00+00:00"},
            {"user_id":"b","user_name":"B","game":"wordle","game_date":"2026-12-02","rank_key":4,"rank_key2":0,"display":"4/6","created_at":"2026-12-02T13:00:00+00:00"},
            {"user_id":"a","user_name":"New","game":"wordle","game_date":"2026-12-01","rank_key":1,"rank_key2":0,"display":"1/6","created_at":"2026-12-02T14:00:00+00:00"},
        ]
        result = website_data(scores, dt.date(2026,12,2))
        key = profile_key("a")
        p = result["profiles"][key]
        career = next(r for r in result["all_time"] if r["profile_key"] == key)
        self.assertEqual(p["name"], "New")
        self.assertEqual(career["name"], "New")
        self.assertEqual(career["points"], sum(r["points"] for r in p["history"]))
        self.assertEqual(career["days"], len(p["history"]))
        self.assertEqual(career["wins"], sum(r["win"] for r in p["history"]))
        self.assertEqual(p["games"]["wordle"]["best"], "1/6")
        self.assertEqual(result["days"]["2026-12-02"]["overall"][0]["profile_key"], key)
        self.assertNotIn("a", result["profiles"])

if __name__ == "__main__":
    unittest.main()
