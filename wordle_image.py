"""Read a Wordle score from an image of the grid, such as the card that
Discord's built-in Wordle shares.

It finds the green, yellow and gray tiles, checks that they form a grid five
tiles wide, and counts the filled rows. A fully green last row means solved in
that many guesses; six rows without one means a failed puzzle (X/6).

The card shows no Hard Mode marker, and the puzzle number is drawn as text, so
the score is dated by the day it was posted.
"""
from __future__ import annotations

import datetime as dt
import io

import numpy as np
from PIL import Image

from parsers import Result

GREEN, YELLOW, GRAY = 1, 2, 3


def _classify(rgb: np.ndarray) -> np.ndarray:
    """Label each pixel as a green, yellow or gray tile colour, or 0 for anything else."""
    r, g, b = (rgb[..., i].astype(np.int16) for i in range(3))
    hi = np.maximum(np.maximum(r, g), b)
    lo = np.minimum(np.minimum(r, g), b)
    sat = hi - lo
    labels = np.zeros(rgb.shape[:2], dtype=np.uint8)
    # Green tiles: green clearly highest (dark mode #538d4e / #618c56, light mode #6aaa64).
    labels[(g > r + 20) & (g > b + 20) & (g > 90) & (g < 200)] = GREEN
    # Yellow tiles: red and green high, blue low (#b59f3b, #c9b458).
    labels[(r > 140) & (g > 120) & (b < 110) & (r - b > 70) & (abs(r - g) < 45)] = YELLOW
    # Gray tiles: little colour, mid brightness (#3a3a3c dark mode, #787c7e light mode).
    labels[(sat < 14) & (hi >= 48) & (hi <= 140)] = GRAY
    return labels


def _solid(mask: np.ndarray, r: int = 3) -> np.ndarray:
    """Keep only pixels whose whole (2r+1)-square neighbourhood is in the mask.

    This drops thin lines, such as the outlines of empty rows and text edges,
    and keeps filled tiles.
    """
    k = 2 * r + 1
    ii = np.pad(mask.astype(np.int32), ((1, 0), (1, 0))).cumsum(0).cumsum(1)
    box = ii[k:, k:] - ii[:-k, k:] - ii[k:, :-k] + ii[:-k, :-k]
    out = np.zeros_like(mask)
    out[r:mask.shape[0] - r, r:mask.shape[1] - r] = box == k * k
    return out


def _runs(profile: np.ndarray, threshold: float) -> list[tuple[int, int]]:
    """Return (start, end) spans where profile stays above threshold."""
    above = profile > threshold
    runs, start = [], None
    for i, on in enumerate(above):
        if on and start is None:
            start = i
        elif not on and start is not None:
            runs.append((start, i))
            start = None
    if start is not None:
        runs.append((start, len(above)))
    return runs


def read_grid(data: bytes) -> list[list[int]] | None:
    """Return the filled rows as lists of tile colours, or None if no Wordle grid is found."""
    try:
        img = Image.open(io.BytesIO(data)).convert("RGB")
    except Exception:
        return None
    if max(img.size) > 1600:  # keep the work small
        img.thumbnail((1600, 1600))
    labels = _classify(np.asarray(img))
    tiles = _solid(labels > 0)
    if tiles.sum() < 300:
        return None

    cols = _runs(tiles.sum(axis=0), tiles.sum(axis=0).max() * 0.35)
    cols = [c for c in cols if c[1] - c[0] >= 6]
    if len(cols) != 5:
        return None
    widths = [c[1] - c[0] for c in cols]
    size = float(np.median(widths))
    if max(widths) > size * 1.35 or min(widths) < size * 0.65:
        return None

    band = tiles[:, cols[0][0]:cols[-1][1]]
    rows = _runs(band.sum(axis=1), band.sum(axis=1).max() * 0.35)
    rows = [r for r in rows if size * 0.65 <= r[1] - r[0] <= size * 1.35]
    if not 1 <= len(rows) <= 6:
        return None

    grid = []
    for top, bottom in rows:
        row = []
        for left, right in cols:
            h, w = bottom - top, right - left
            cell = labels[top + h // 4: bottom - h // 4, left + w // 4: right - w // 4]
            counts = np.bincount(cell.ravel(), minlength=4)[1:]
            if counts.max() < cell.size * 0.5:
                return None  # not a clean tile
            row.append(int(counts.argmax()) + 1)
        grid.append(row)
    return grid


def parse_wordle_image(data: bytes, post_date: dt.date, hard_mode_tiebreak: bool = True) -> Result | None:
    grid = read_grid(data)
    if not grid:
        return None
    solved = all(t == GREEN for t in grid[-1])
    if solved:
        guesses = len(grid)
    elif len(grid) == 6:
        guesses = 7  # failed
    else:
        return None  # unfinished, or not a Wordle grid
    shown = "X" if guesses == 7 else str(guesses)
    return Result(
        game="wordle",
        game_date=post_date,
        rank_key=guesses,
        rank_key2=1 if hard_mode_tiebreak else 0,  # Hard Mode isn't shown on the card
        display=f"{shown}/6",
    )
