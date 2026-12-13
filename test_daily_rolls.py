import datetime as dt
import os
import unittest
from unittest.mock import patch
import requests
from ranking import Entry, rank_game, rank_overall
from profiles import profile_key
from daily_rolls import refresh_rolls, fetch_roll_day
with patch.dict(os.environ, {"DISCORD_TOKEN":"offline-test","CHANNEL_ID":"offline-test"}):
    from run import website_data, recap_embed

A,B,C=map(profile_key,["a","b","c"])
DAY="2026-12-12"
NEXT="2026-12-13"
GAME=rank_game([Entry("a","A",1,0,"1"),Entry("b","B",1,0,"1"),Entry("c","C",2,0,"2")])
def rows(rolls):
    return [(r.name,r.place,r.points) for r in rank_overall({"wordle":GAME},4,rolls)]
def sample(day):
    return [{"user_id":u,"user_name":u.upper(),"game":"wordle","game_date":day,"rank_key":rank,"rank_key2":0,"display":str(rank),"created_at":day+"T12:00:00+00:00"} for u,rank in [("a",1),("b",1),("c",2)]]
class RollTests(unittest.TestCase):
    def test_points_first(self):
        self.assertEqual(rows({A:1,B:2,C:420}),[("B",1,1),("A",2,1),("C",3,0)])
    def test_equal_rolls(self):
        self.assertEqual(rows({A:42,B:42}),[("A",1,1),("B",1,1),("C",3,0)])
    def test_missing_rolls(self):
        self.assertEqual(rows({B:1}),[("B",1,1),("A",2,1),("C",3,0)])
        self.assertEqual(rows({}),[("A",1,1),("B",1,1),("C",3,0)])
    def test_outage_preserves_cache_and_retries(self):
        def fail(*args): raise requests.Timeout()
        old={DAY:{"status":"provisional","rolls":{B:80}}}
        result=refresh_rolls({DAY},NEXT,DAY,old,"url","key",fail)
        self.assertEqual(result[DAY],{"status":"unavailable","rolls":{B:80}})
        result=refresh_rolls({DAY},NEXT,DAY,result,"url","key",lambda *args:{A:90,B:80})
        self.assertEqual(result[DAY]["status"],"final")
        self.assertEqual(refresh_rolls({DAY},NEXT,DAY,result,"url","key",fail)[DAY],result[DAY])
    def test_successful_empty_not_outage(self):
        r=refresh_rolls({DAY},NEXT,DAY,{},"url","key",lambda *args:{})
        self.assertEqual(r[DAY],{"status":"final","rolls":{}})
    def test_history_career_and_recap(self):
        before="2026-12-11"
        scores=sample(before)+sample(DAY)+sample(NEXT)
        snapshots={DAY:{"status":"final","rolls":{B:90,A:10}},NEXT:{"status":"provisional","rolls":{A:420}}}
        data=website_data(scores,dt.date.fromisoformat(NEXT),snapshots,DAY)
        self.assertEqual([r["place"] for r in data["days"][before]["overall"]],[1,1,3])
        self.assertEqual([r["name"] for r in data["days"][DAY]["overall"]],["B","A","C"])
        self.assertEqual(data["profiles"][A]["history"][-1]["win"],False)
        self.assertEqual(data["profiles"][B]["history"][1]["win"],True)
        for row in data["all_time"]:
            hist=data["profiles"][row["profile_key"]]["history"]
            self.assertEqual(row["wins"],sum(x["win"] for x in hist))
            self.assertEqual(row["points"],sum(x["points"] for x in hist))
        self.assertIn("Roll 90",recap_embed(scores,dt.date.fromisoformat(DAY),snapshots)["fields"][0]["value"])
    def test_invalid_response(self):
        with patch("daily_rolls.requests.post") as post:
            post.return_value.json.return_value=[{"profile_key":A,"game_date":DAY,"value":421}]
            with self.assertRaises(ValueError): fetch_roll_day("url","key",DAY)
    def test_launch_disabled(self):
        self.assertEqual(refresh_rolls({DAY},NEXT,None,{},"",""),{})

    def test_persistent_outage_and_partial_response(self):
        import json
        initial={DAY:{"status":"provisional","rolls":{A:106}}}
        # Simulate serialized cache restoration on successive deployments.
        for next_day in [NEXT,"2026-12-14"]:
            initial=refresh_rolls(set(),next_day,DAY,json.loads(json.dumps(initial)),"url","key",lambda *args:{})
            self.assertEqual(initial[DAY],{"status":"unavailable","rolls":{A:106}})
        result=refresh_rolls(set(),"2026-12-15",DAY,json.loads(json.dumps(initial)),"url","key",lambda u,k,d:{A:106,B:200} if d==DAY else {})
        self.assertEqual(result[DAY],{"status":"final","rolls":{A:106,B:200}})
