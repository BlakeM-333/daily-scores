import datetime as dt
import io
import unittest
from pathlib import Path

import numpy as np
from PIL import Image, ImageDraw

from wordle_image import GRAY, GREEN, YELLOW, parse_wordle_image, read_grid

DAY = dt.date(2026, 12, 13)
G, Y, R = GREEN, YELLOW, GRAY


def card(rows, light=False, scale=1.0):
    """A made-up Wordle card in the same layout as Discord's."""
    colors = {G: (106, 170, 100) if light else (83, 141, 78),
              Y: (201, 180, 88) if light else (181, 159, 59),
              R: (120, 124, 126) if light else (58, 58, 60)}
    im = Image.new("RGB", (600, 500), (255, 255, 255) if light else (22, 22, 22))
    draw = ImageDraw.Draw(im)
    draw.text((280, 30), "Wordle No. 2003", fill=(20, 20, 20) if light else (230, 230, 230))
    draw.ellipse((40, 140, 240, 340), fill=(32, 65, 204))
    for i in range(6):
        for j in range(5):
            x, y = 300 + j * 48, 80 + i * 48
            if i < len(rows):
                draw.rectangle((x, y, x + 43, y + 43), fill=colors[rows[i][j]])
            else:
                draw.rectangle((x, y, x + 43, y + 43), outline=(211, 214, 218) if light else (60, 60, 60), width=2)
    if scale != 1:
        im = im.resize((int(600 * scale), int(500 * scale)))
    buf = io.BytesIO()
    im.save(buf, "JPEG", quality=80)
    return buf.getvalue()


class WordleImageTest(unittest.TestCase):
    def test_real_discord_card(self):
        data = (Path(__file__).parent / "fixtures" / "wordle_discord_card.jpg").read_bytes()
        self.assertEqual(read_grid(data), [[Y, R, Y, Y, R], [G, G, Y, R, R], [G, G, Y, G, R],
                                           [G, G, R, G, G], [G, G, G, G, G]])
        result = parse_wordle_image(data, DAY)
        self.assertEqual((result.game, result.display, result.rank_key, result.game_date),
                         ("wordle", "5/6", 5, DAY))

    def test_variants(self):
        self.assertEqual(parse_wordle_image(card([[R, Y, R, R, G]] * 6), DAY).display, "X/6")
        self.assertEqual(parse_wordle_image(card([[Y, R, R, G, R], [G, G, R, G, Y], [G] * 5], light=True), DAY).display, "3/6")
        self.assertEqual(parse_wordle_image(card([[G] * 5], scale=0.5), DAY).display, "1/6")
        self.assertEqual(parse_wordle_image(card([[R, R, Y, R, R], [G] * 5], scale=2.0), DAY).display, "2/6")

    def test_not_a_finished_wordle(self):
        self.assertIsNone(parse_wordle_image(card([[R, R, Y, R, R], [G, G, G, Y, R]]), DAY))
        buf = io.BytesIO()
        Image.fromarray((np.random.default_rng(1).random((400, 400, 3)) * 255).astype("uint8")).save(buf, "PNG")
        self.assertIsNone(parse_wordle_image(buf.getvalue(), DAY))
        buf = io.BytesIO()
        Image.new("RGB", (400, 300), (83, 141, 78)).save(buf, "PNG")
        self.assertIsNone(parse_wordle_image(buf.getvalue(), DAY))
        self.assertIsNone(parse_wordle_image(b"not an image", DAY))


if __name__ == "__main__":
    unittest.main()
