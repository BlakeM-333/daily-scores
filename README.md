# Scorekeeper (scheduled version)

This version runs on GitHub's free scheduler every 10 minutes instead of on your PC. Each run reads #daily-scores, logs new results, reacts to them, posts the nightly recap and updates the leaderboard website.

## What players see

- They share results to #daily-scores exactly as before.
- New posts get a ✅ within about 10–30 minutes. 🔁 means you already have a score for that game today. ⏰ means the puzzle isn't from today.
- To fix a mistake, delete the post. The score disappears on the next run, and you can post again.
- The nightly recap posts shortly after midnight Central. GitHub sometimes runs late, so it can arrive a little after that.
- The full leaderboard is on the website. It replaces `/leaderboard`.

## One-time setup

1. **Create a GitHub account** at github.com/signup, if you don't have one.
2. **Create a repository.** Click **+** (top right), then **New repository**. Give it a name such as `daily-scores` and set it to **Public**, which free GitHub Pages needs. Leave everything else as it is, and click **Create repository**.
3. **Upload the files.** On the new repository's page, click **uploading an existing file**. Open this folder on your PC, select everything in it *except* `scorekeeper-workflow.yml`, drag it all into the browser, and click **Commit changes**.
   **Then add the schedule file.** Click **Add file > Create new file**. In the name box, type `.github/workflows/scorekeeper.yml` exactly; the slashes create the folders. Open `scorekeeper-workflow.yml` in Notepad, copy all of it, paste it into the big box, and click **Commit changes**.
4. **Add the bot's settings as secrets.** Go to **Settings > Secrets and variables > Actions > New repository secret** and add three secrets:
   - `DISCORD_TOKEN`: your bot token, copied from the `.env` file in your original scorekeeper folder.
   - `CHANNEL_ID`: the #daily-scores channel ID.
   - `RECAP_CHANNEL_ID`: the recap channel ID.
   Secrets are encrypted. Nobody can see them, even though the repository is public.
5. **Let the bot save scores.** Go to **Settings > Actions > General**, scroll to **Workflow permissions**, choose **Read and write permissions** and click **Save**.
6. **Turn on the website.** Go to **Settings > Pages**. Under **Build and deployment**, set Source to **Deploy from a branch**, choose branch **main** and folder **/docs**, and click **Save**. After a minute the page shows your site's link, which looks like `https://<your-username>.github.io/daily-scores/`.
7. **Test it.** Go to the **Actions** tab, click **Scorekeeper** on the left, then **Run workflow**. Within a minute it should finish with a green check, and new posts should get their ✅.
8. **Turn off the PC bot.** Close the Command Prompt window running the old bot. Running both would post the recap twice.

Optional: add the website link to the recap. Go to **Settings > Secrets and variables > Actions**, open the **Variables** tab, and add a variable named `LEADERBOARD_URL` with your site's link.

## Files

| File | What it is |
| --- | --- |
| `run.py` | The bot. One run checks the channel, then exits. |
| `parsers.py` | Reads each game's share text. Add new games here. |
| `ranking.py` | Placement points and best-4 scoring |
| `.github/workflows/scorekeeper.yml` | The schedule, which runs every 10 minutes. `scorekeeper-workflow.yml` on your PC is the copy you paste in during setup. |
| `data/scores.json` | Every logged score. The bot updates it. |
| `data/state.json` | Remembers which recap was posted last |
| `docs/index.html` | The leaderboard website (placeholder design) |
| `docs/data.json` | Standings the website reads. The bot updates it. |

## Settings

The defaults are at the top of `run.py`: time zone (America/Chicago), best 4 games count, Wordle Hard Mode breaks ties, and the Krillion date setting.
