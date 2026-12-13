import datetime as dt
import json
import os
import tempfile
import unittest
from pathlib import Path
from unittest.mock import patch
with patch.dict(os.environ, {"DISCORD_TOKEN":"offline-test","CHANNEL_ID":"offline-test"}):
    import run
from test_daily_rolls import sample, A, B, DAY, NEXT

class ReleaseTests(unittest.TestCase):
    def test_main_export_pause_preserves_finalized_wins(self):
        with tempfile.TemporaryDirectory() as tmp:
            root=Path(tmp)
            scores,state,site,config=[root/x for x in ("scores.json","state.json","data.json","roll-config.json")]
            scores.write_text(json.dumps([{**row,"message_id":str(i)} for i,row in enumerate(sample(DAY))]))
            snapshot={DAY:{"status":"final","rolls":{A:10,B:90}}}
            state.write_text(json.dumps({"roll_launch":DAY,"roll_snapshots":snapshot,"last_recap":NEXT}))
            with patch.multiple(run,SCORES_FILE=scores,STATE_FILE=state,SITE_FILE=site,ROLL_CONFIG_FILE=config),patch.dict(os.environ,{"DAILY_ROLL_LAUNCH":"","DAILY_ROLL_PAUSED":"true"},clear=False),patch.object(run,"api",return_value={}) as api,patch.object(run,"fetch_messages",return_value=[]),patch.object(run,"refresh_rolls") as fetch:
                run.main()
                fetch.assert_not_called()
                self.assertEqual(api.call_count,1)
            data=json.loads(site.read_text())
            self.assertEqual(data["roll_launch"],DAY)
            self.assertEqual(data["roll_history"],snapshot)
            self.assertTrue(data["profiles"][B]["history"][0]["win"])
            self.assertFalse(data["profiles"][A]["history"][0]["win"])
            self.assertFalse(json.loads(config.read_text())["enabled"])
    def test_main_export_includes_rolls_when_active(self):
        with tempfile.TemporaryDirectory() as tmp:
            root=Path(tmp)
            scores,state,site,config=[root/x for x in ("scores.json","state.json","data.json","roll-config.json")]
            scores.write_text(json.dumps([{**row,"message_id":str(i)} for i,row in enumerate(sample(DAY))]))
            state.write_text(json.dumps({"last_recap":"9999-01-01"}))
            snapshot={DAY:{"status":"final","rolls":{A:10,B:90}}}
            with patch.multiple(run,SCORES_FILE=scores,STATE_FILE=state,SITE_FILE=site,ROLL_CONFIG_FILE=config),patch.dict(os.environ,{"DAILY_ROLL_LAUNCH":DAY,"DAILY_ROLL_PAUSED":"false","DAILY_ROLL_URL":"https://bzxojhgtumzpdyrxvbmv.supabase.co","DAILY_ROLL_KEY":"sb_publishable_test"},clear=False),patch.object(run,"api",return_value={}),patch.object(run,"fetch_messages",return_value=[]),patch.object(run,"refresh_rolls",return_value=snapshot):
                run.main()
            data=json.loads(site.read_text())
            self.assertEqual(data["roll_history"],snapshot)
            self.assertTrue(data["profiles"][B]["history"][0]["win"])
            self.assertTrue(json.loads(config.read_text())["enabled"])
