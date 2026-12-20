import datetime as dt

from parsers import parse_all
from ranking import Entry, rank_game, rank_overall

DAY = dt.date(2026, 12, 9)
K1 = dt.date(2026, 7, 16)

SAMPLES = {
    "minute_cryptic": """Minute Cryptic - 9 December, 2026
"Slightly shifted what is budgeted after Q3 loss?" (6)
\U0001F7E3\U0001F7E3\U0001F7E3\U0001F7E3\U0001F7E3\U0001F7E3\U0001F7E3\U0001F7E3\U0001F7E3
\U0001F3C6 0 hints – 2 under the community par (213,320 solvers so far).
https://www.minutecryptic.com/?utm_source=share""",
    "wordle": """Wordle 1,999 3/6*

⬛⬛\U0001F7E8\U0001F7E9⬛
⬛\U0001F7E8⬛\U0001F7E9\U0001F7E9
\U0001F7E9\U0001F7E9\U0001F7E9\U0001F7E9\U0001F7E9""",
    "maptap": """[www.maptap.gg](https://www.maptap.gg) December 9
89\U0001F389 72\U0001F601 53\U0001F61F 73\U0001F601 8\U0001F47B
Final score: 510""",
    "krillion": """Krillion #148 \U0001F990
230

\U0001F41F\U0001FAE7\U0001F991⬛\U0001F991\U0001F991\U0001FAE7""",
    "draw_the_plot": """Draw the Plot \u00b7 December 10, 2026
\U0001F7E8 \U0001F7E8 \U0001F7E8 \U0001F7E8 \U0001F7E8
1,815 / 5,000
https://drawtheplot.com/?date=2026-12-10""",
    "grey_is_odd": """\u2B1B\u2B1C Grey is Odd - 6x6 LIV1 #4895
\u23F1\uFE0F Time: 02:30
\u2694\uFE0F Battle: 02:30 | \U0001F504 Restarts: 0 | \U0001F519 Undos: 0""",
    "daily_tens": """DailyTens #948

       \U0001F3C6   \u274C
       \U0001F3C6   \U0001F3C6
       \u274C   \U0001F3C6
       \u274C   \U0001F3C6
       \U0001F3C6   \U0001F3C6

https://dailytens.com/?ref=2280016""",
    "quizl": """Play: https://quizl.io

Quizl#1731 \U0001F7E5\U0001F7E9\U0001F7E9\U0001F7E9\U0001F7E5""",
    "tightrope": """Tightrope, a daily trivia game | Britannica

Dec. 10, 2026 

 T   I   G   H   T   R   O   P   E 
\u2705 \u2705 \u2705 \u2705 \u2705 \u2705 \u2705 \u2705 \U0001F494 \U0001F389

My Score: 1960
 https://www.britannica.com/quiz/tightrope""",
    "strands": """Strands #1014
\u201cWhy not both?\u201d
\U0001F535\U0001F4A1\U0001F535\U0001F4A1
\U0001F535\U0001F4A1\U0001F535\U0001F4A1
\U0001F535\U0001F4A1\U0001F535\U0001F7E1""",
    "connections": """Connections
Puzzle #1281
\U0001F7E8\U0001F7E8\U0001F7E8\U0001F7E8
\U0001F7E9\U0001F7E9\U0001F7E9\U0001F7E9
\U0001F7E6\U0001F7EA\U0001F7E6\U0001F7EA
\U0001F7E6\U0001F7E6\U0001F7EA\U0001F7EA
\U0001F7E6\U0001F7E6\U0001F7E6\U0001F7E6
\U0001F7EA\U0001F7EA\U0001F7EA\U0001F7EA""",
    "nyt_mini": """I solved the 12/13/2026 New York Times Mini Crossword in 2:33!
https://www.nytimes.com/crosswords/game/mini""",
    "nyt_midi": """I solved the 12/14/2026 New York Times Midi Crossword in 8:22!
https://www.nytimes.com/crosswords/game/midi""",
    "geoguessr": """GeoGuessr Daily \u00b7 12/15/2026 \u00b7 16,780 \U0001F948
\U0001F7E8\U0001F7E8\U0001F7E8\U0001F7E8\U0001F7E8\U0001F7E8\U0001F7E8\U0001F7E8\U0001F7E8\u2B1B
\U0001F7EA\U0001F7EA\U0001F7EA\U0001F7EA\U0001F7EA\u2B1B\u2B1B\u2B1B\u2B1B\u2B1B
\u2B1B\u2B1B\u2B1B\u2B1B\u2B1B\u2B1B\u2B1B\u2B1B\u2B1B\u2B1B
\U0001F7E8\U0001F7E8\U0001F7E8\U0001F7E8\U0001F7E8\U0001F7E8\U0001F7E8\U0001F7E8\u2B1B\u2B1B
\U0001F7E8\U0001F7E8\U0001F7E8\U0001F7E8\U0001F7E8\U0001F7E8\U0001F7E8\U0001F7E8\U0001F7E8\u2B1B
\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500
Now it's your turn! \U0001F447
www.geoguessr.com/dc/b8e4a6p1""",
    "kabloom": """Kabloom #52 \U0001F30B 7/8
\U0001F7E9\U0001F7E9\U0001F7E9\U0001F7E9\U0001F7E9\U0001F525\U0001F7E9\U0001F4A5
Burned my answer at Q6. Needed it at Q8.
Beat my climb \U0001F449 https://kabloom.io/#beat=52-7""",
    "shrimply_countries": """Shrimply Countries #84 \u00b7 2/6
\U0001F40B\U0001F7E7\U0001F990
https://shrimply.andromeda-projects.com""",
    "paintswirl": """PaintSwirl #23 \u2014 229/300
\U0001F7E9 73   \U0001F525 94   \U0001F7E8 62
https://paintswirl.com/""",
}

DATES = {"geoguessr": dt.date(2026, 12, 15), "nyt_midi": dt.date(2026, 12, 14), "nyt_mini": dt.date(2026, 12, 13), "connections": dt.date(2026, 12, 13), "strands": dt.date(2026, 12, 12), "tightrope": dt.date(2026, 12, 10), "krillion": dt.date(2026, 12, 10), "draw_the_plot": dt.date(2026, 12, 10)}


def test_samples():
    for game, text in SAMPLES.items():
        results = parse_all(text, DAY, K1)
        assert len(results) == 1, (game, results)
        r = results[0]
        assert r.game == game
        assert r.game_date == DATES.get(game, DAY), (game, r.game_date)
        print(f"{game:15} {r.display:18} key={r.rank_key},{r.rank_key2}")


def test_variants():
    r = parse_all("Wordle 2,001 X/6\n⬜⬜", dt.date(2026, 12, 11), K1)[0]
    assert r.rank_key == 7 and r.display == "X/6"
    r = parse_all("Minute Cryptic - 9 December, 2026\n3 hints – 1 over the community par", DAY, K1)[0]
    assert r.rank_key == 3 and r.display == "3 hints (+1)"
    r = parse_all("Minute Cryptic - 9 December, 2026\n1 hint – at par", DAY, K1)[0]
    assert r.display == "1 hint (par)"
    r = parse_all("www.maptap.gg December 31\nFinal score: 700", dt.date(2027, 1, 1), K1)[0]
    assert r.game_date == dt.date(2026, 12, 31)
    assert parse_all("just chatting about wordle today", DAY, K1) == []


def test_grey_ties():
    a = parse_all("Grey is Odd - 6x6 LIV1 #4896\nTime: 01:05\nRestarts: 1 | Undos: 2", DAY, K1)[0]
    assert a.rank_key == 65 and a.rank_key2 == 3 and a.display == "1:05"


def test_strands():
    r = parse_all(SAMPLES["strands"], dt.date(2026, 12, 12), K1)[0]
    assert (r.rank_key, r.rank_key2, r.display) == (5, 7, "5 hints")
    clean = parse_all("Strands #1015\n\u201cX\u201d\n" + "\U0001F7E1" + "\U0001F535" * 6, dt.date(2026, 12, 13), K1)[0]
    assert (clean.rank_key, clean.rank_key2, clean.display, clean.game_date) == (0, 1, "0 hints", dt.date(2026, 12, 13))


def test_connections():
    r = parse_all(SAMPLES["connections"], dt.date(2026, 12, 13), K1)[0]
    assert (r.rank_key, r.display, r.game_date) == (2, "2 mistakes", dt.date(2026, 12, 13))
    Y, G, B, P = "\U0001F7E8", "\U0001F7E9", "\U0001F7E6", "\U0001F7EA"
    perfect = parse_all(f"Connections\nPuzzle #1282\n{P*4}\n{B*4}\n{G*4}\n{Y*4}", dt.date(2026, 12, 14), K1)[0]
    assert (perfect.rank_key, perfect.display) == (0, "Perfect")
    fail = parse_all(f"Connections\nPuzzle #1282\n{Y*4}\n{G+B+P+Y}\n{G+B+P+Y}\n{G+B+P+Y}\n{G+B+P+Y}", dt.date(2026, 12, 14), K1)[0]
    assert (fail.rank_key, fail.display) == (7, "Failed (1/4 groups)")
    assert fail.rank_key > perfect.rank_key and fail.rank_key > r.rank_key


def test_nyt_mini():
    r = parse_all(SAMPLES["nyt_mini"], dt.date(2026, 12, 13), K1)[0]
    assert (r.rank_key, r.display, r.game_date) == (153, "2:33", dt.date(2026, 12, 13))
    slow = parse_all("I solved the 1/2/2027 New York Times Mini Crossword in 1:02:05!", dt.date(2027, 1, 2), K1)[0]
    assert (slow.rank_key, slow.display) == (3725, "1:02:05")


def test_shrimply_countries():
    r = parse_all(SAMPLES["shrimply_countries"], DAY, K1)[0]
    assert (r.rank_key, r.display) == (2, "2/6")
    fail = parse_all("Shrimply Countries #85 \u00b7 X/6\n\U0001F40B\U0001F40B", DAY, K1)[0]
    assert (fail.rank_key, fail.display) == (7, "X/6") and fail.rank_key > r.rank_key


def test_ranking():
    w = rank_game([Entry(1, "Sam", 3, 0, "3/6*"), Entry(2, "Blake", 3, 1, "3/6"),
                   Entry(3, "Jo", 4, 1, "4/6"), Entry(4, "Alex", 4, 1, "4/6")])
    # Sam beats 3; Blake beats 2; Alex and Jo tie and beat nobody.
    assert [(p.entry.name, p.place, p.points) for p in w] == [
        ("Sam", 1, 3), ("Blake", 2, 2), ("Alex", 3, 0), ("Jo", 3, 0)]
    solo = rank_game([Entry(2, "Blake", 150, 0, "2:30")])
    assert solo[0].points == 0  # playing alone earns nothing


def test_best_of():
    def game(*results):  # results: (user_id, name, points-as-rank)
        return rank_game([Entry(u, n, k, 0, "") for u, n, k in results])
    per_game = {
        # Blake plays 6 games, Sam plays only 4.
        "a": game((1, "Blake", 1), (2, "Sam", 2)),   # Blake +1
        "b": game((1, "Blake", 2), (2, "Sam", 1)),   # Sam +1
        "c": game((1, "Blake", 2), (2, "Sam", 1)),   # Sam +1
        "d": game((1, "Blake", 2), (2, "Sam", 1)),   # Sam +1
        "e": game((1, "Blake", 1)),                  # solo, 0
        "f": game((1, "Blake", 1)),                  # solo, 0
    }
    rows = rank_overall(per_game, best_n=4)
    assert [(r.name, r.points, r.games, r.counted) for r in rows] == [
        ("Sam", 3, 4, 4), ("Blake", 1, 6, 4)]


if __name__ == "__main__":
    test_samples()
    test_variants()
    test_grey_ties()
    test_strands()
    test_connections()
    test_nyt_mini()
    test_shrimply_countries()
    test_ranking()
    test_best_of()
    print("All tests passed")
