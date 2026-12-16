import datetime as dt
import json
import os
import tempfile
import unittest
from pathlib import Path
from unittest.mock import patch

with patch.dict(os.environ, {"DISCORD_TOKEN": "offline-test", "CHANNEL_ID": "offline-test"}):
    import run
from parsers import parse_all

DAILY = {9733: {"date": "2026-12-15", "size": "7x7", "level": "liv3", "id": 9733},
         34710: {"date": "2026-12-14", "size": "7x7", "level": "liv3", "id": 34710}}
DAILY_POST = "Grey is Odd - 7x7 LIV3 #9733\nTime: 05:53\nBattle: 05:53 | Restarts: 0 | Undos: 0"
OTHER_POST = "Grey is Odd - 6x6 LIV1 #13580\nTime: 01:49\nBattle: 01:49 | Restarts: 0 | Undos: 0"
WRONG_LEVEL = "Grey is Odd - 7x7 LIV4 #9733\nTime: 03:00\nRestarts: 0 | Undos: 0"
K1 = dt.date(2026, 7, 16)


def grey(text, day=dt.date(2026, 12, 15)):
    return parse_all(text, day, K1)[0]


class GreyDailyCheckTest(unittest.TestCase):
    def setUp(self):
        patcher = patch.multiple(run, _grey_daily=DAILY, _grey_daily_failed=False)
        patcher.start()
        self.addCleanup(patcher.stop)

    def test_parser_records_the_puzzle(self):
        self.assertEqual(grey(DAILY_POST).puzzle, "7x7|liv3|9733")
        self.assertEqual(grey("Gray is Odd - 7 x 7 Liv 3 #9733\nTime: 02:32\n").puzzle, "7x7|liv3|9733")

    def test_daily_is_accepted_and_dated_by_the_list(self):
        verdict, result = run.check_grey_daily(grey(DAILY_POST, dt.date(2026, 12, 16)))
        self.assertEqual((verdict, result.game_date), ("ok", dt.date(2026, 12, 15)))

    def test_other_puzzles_are_rejected(self):
        self.assertEqual(run.check_grey_daily(grey(OTHER_POST))[0], "not_daily")
        self.assertEqual(run.check_grey_daily(grey(WRONG_LEVEL))[0], "not_daily")

    def test_unavailable_list_defers(self):
        with patch.multiple(run, _grey_daily=None, _grey_daily_failed=True):
            self.assertEqual(run.check_grey_daily(grey(DAILY_POST))[0], "unknown")


class GreyDailyRunTest(unittest.TestCase):
    def test_run_keeps_the_daily_and_drops_a_different_puzzle(self):
        now = dt.datetime(2026, 12, 16, 5, 30, tzinfo=dt.timezone.utc)

        class Now(dt.datetime):
            @classmethod
            def now(cls, tz=None):
                return now

        def msg(mid, uid, text, reactions=()):
            return {"id": mid, "author": {"id": uid, "username": uid}, "content": text, "attachments": [],
                    "embeds": [], "timestamp": "2026-12-16T04:00:00+00:00",
                    "reactions": [{"emoji": {"name": e}, "me": True} for e in reactions]}

        old = {"message_id": "2", "user_id": "turkey", "user_name": "BigTurkey18", "game": "grey_is_odd",
               "game_date": "2026-12-15", "rank_key": 109, "rank_key2": 0, "display": "1:49",
               "created_at": "2026-12-16T04:00:00+00:00"}
        calls = []
        with tempfile.TemporaryDirectory() as tmp:
            tmp = Path(tmp)
            (tmp / "scores.json").write_text(json.dumps([old]))
            (tmp / "state.json").write_text(json.dumps({"last_recap": "2026-12-15"}))
            with patch.multiple(run, SCORES_FILE=tmp / "scores.json", STATE_FILE=tmp / "state.json",
                                SITE_FILE=tmp / "data.json", _grey_daily=DAILY, _grey_daily_failed=False), \
                    patch.dict(os.environ, {"DAILY_ROLL_LAUNCH": "", "DAILY_ROLL_PAUSED": "true"}), \
                    patch.object(run.dt, "datetime", Now), \
                    patch.object(run, "api", side_effect=lambda m, p, **k: calls.append((m, p)) or {}), \
                    patch.object(run, "fetch_messages", return_value=[
                        msg("1", "datt", DAILY_POST), msg("2", "turkey", OTHER_POST, ["✅"])]):
                run.main()
            saved = json.loads((tmp / "scores.json").read_text())
        self.assertEqual([(s["user_id"], s["game_date"], s["display"]) for s in saved if s["game"] == "grey_is_odd"],
                         [("datt", "2026-12-15", "5:53")])
        self.assertIn(("DELETE", "/channels/offline-test/messages/2/reactions/%E2%9C%85/@me"), calls)
        self.assertTrue(any(m == "PUT" and "/messages/2/reactions/%F0%9F%9A%AB" in p for m, p in calls))
        self.assertTrue(any(m == "PUT" and "/messages/1/reactions/%E2%9C%85" in p for m, p in calls))


if __name__ == "__main__":
    unittest.main()
