#!/usr/bin/env python3
"""
make_poster_figures.py - figures sized for the 48 x 36 in poster (fonts readable at poster scale).

Writes report/poster/figs/:
  poster_scatter.png        enclosure: estimate vs reference for v1, v3, v4, with the median per reference bin
  poster_failure_modes.png  enclosure: median estimate / reference by group, cleaned set (no outliers), v1-v4
  poster_bands_wholebuilding.png  whole building band figure: model alone vs model + mass route + benchmark (wb5)
The fitted versions (enclosure v5, whole building wb6) are deliberately not drawn: v4 is the final enclosure prompt.
"""
import sys
from pathlib import Path

import matplotlib
matplotlib.use("Agg")
import matplotlib.pyplot as plt
import numpy as np
import pandas as pd

ROOT = Path(__file__).resolve().parents[2]
sys.path.insert(0, str(ROOT / "analysis"))
from _common_fit import load  # noqa: E402
from feature_study import estimates  # noqa: E402
from outliers import flags  # noqa: E402
from fit_wb_tables import wb_truth  # noqa: E402
from wb_study import parts as wb_parts  # noqa: E402

OUT = Path(__file__).resolve().parent / "figs"
OUT.mkdir(exist_ok=True)
RUNS = {"v1": "20261104_baseline-innate", "v2": "20261104_prompt-v2", "v3": "20261104_prompt-v3",
        "v4": "20261116_prompt-v4"}
COL = {"v1": "#2E6DB4", "v2": "#E0A100", "v3": "#1F8A70", "v4": "#8C1515", "v5": "#5E0E0E"}   # distinct hues, v4 = cardinal
NAME = {"v1": "v1 · plain prompt", "v2": "v2 · method advice", "v3": "v3 · literature numbers",
        "v4": "v4 · literature + benchmark", "v5": "v5 · fitted tables"}
INK, INK2, GRID, OFF = "#1A1A1A", "#4D4F53", "#E4E1DC", "#C9C6C1"
INSIDE, OUTSIDE = "#6B4C9A", "#C9C6C1"   # whole building: purple hits, gray misses
plt.rcParams.update({"font.family": "DejaVu Sans", "axes.edgecolor": INK2, "axes.labelcolor": INK,
                     "xtick.color": INK2, "ytick.color": INK2})


def save(fig, name):
    fig.savefig(OUT / f"{name}.png", dpi=300, facecolor="white", bbox_inches="tight")
    plt.close(fig)
    print("wrote", OUT / f"{name}.png")


def scatter(t, est):
    keys = ["v1", "v3", "v4"]
    fig, axes = plt.subplots(1, 3, figsize=(21.0, 9.4), sharey=True)
    lo, hi = 0.4, 800
    bins = [0, 25, 50, 100, 200, 1e9]
    for ax, k in zip(axes, keys):
        e = est[k].reindex(t.index)
        inside = (t >= .8 * e) & (t <= 1.2 * e)
        x = np.array([lo, hi])
        ax.fill_between(x, x / 1.2, x / 0.8, color=COL[k], alpha=0.13, linewidth=0, zorder=1)
        ax.plot(x, x, color=INK2, linewidth=1.2, zorder=2)
        ax.scatter(t[~inside], e[~inside], s=34, color="#D9D6D0", edgecolor="white", linewidth=0.4, zorder=3)
        ax.scatter(t[inside], e[inside], s=40, color=COL[k], edgecolor="white", linewidth=0.4, zorder=4)
        g = pd.cut(t, bins)
        mx, my = np.exp(np.log(t).groupby(g).median()), np.exp(np.log(e).groupby(g).median())
        ax.plot(mx, my, color=INK, linewidth=4.5, zorder=5)
        ax.scatter(mx, my, s=150, color=COL[k], edgecolor=INK, linewidth=2.2, zorder=6)
        ax.set_xscale("log"); ax.set_yscale("log"); ax.set_xlim(lo, hi); ax.set_ylim(lo, hi)
        ticks = [1, 10, 100]
        ax.set_xticks(ticks, [str(v) for v in ticks], fontsize=21); ax.set_yticks(ticks, [str(v) for v in ticks], fontsize=21)
        ax.minorticks_off()
        ax.grid(True, color=GRID, linewidth=0.7, zorder=0)
        ax.spines[["top", "right"]].set_visible(False)
        slope = float(np.polyfit(np.log(t), np.log(e), 1)[0])
        ax.set_title(NAME[k], loc="left", fontsize=26, fontweight="bold", color=COL[k])
        ax.text(0.04, 0.97, f"{100 * inside.mean():.1f}% inside ±20%\nslope {slope:.2f}", transform=ax.transAxes,
                va="top", fontsize=23, color=INK)
        ax.set_xlabel("Reference LCA, kgCO$_2$e/m$^2$", fontsize=21)
    axes[0].set_ylabel("LLM estimate, kgCO$_2$e/m$^2$", fontsize=21)
    fig.tight_layout(w_pad=1.2)
    save(fig, "poster_scatter")


def failure_modes(t, est, b, m, keep):
    cz = m.site_clim_zone.fillna("")
    rows = [("With XPS insulation", b["XPS [kgCO2e/m2]"] > 0), ("Without XPS", b["XPS [kgCO2e/m2]"] == 0),
            ("Cold zones 5–8", cz.str.match(r"Zone [5-8]")), ("Warm zones 1–3", cz.str.match(r"Zone [1-3]")),
            ("Envelope area given", m.bldg_therm_env_area.notna()), ("Envelope area not given", m.bldg_therm_env_area.isna())]
    keys = list(RUNS)
    fig, ax = plt.subplots(figsize=(11.6, 8.7))
    ax.grid(True, axis="x", color=GRID, linewidth=0.7, zorder=0)
    ax.spines[["top", "right", "left"]].set_visible(False)
    off = np.linspace(-0.3, 0.3, len(keys))
    for ri, (lab, mask) in enumerate(rows):
        idx = keep[mask.reindex(keep).fillna(False).values]
        ax.axhspan(ri - 0.42, ri + 0.42, color="#F4F1EE" if ri % 2 == 0 else "white", zorder=0)
        for ki, k in enumerate(keys):
            r = float(np.exp(np.median(np.log(est[k].reindex(idx) / t.loc[idx]))))
            ax.hlines(ri + off[ki], 1, r, color=COL[k], linewidth=2.2, alpha=0.55, zorder=2)
            ax.scatter(r, ri + off[ki], s=150, color=COL[k], edgecolor="white", linewidth=1.4, zorder=3,
                       label=NAME[k] if ri == 0 else None)
        ax.text(1.46, ri, f"n = {len(idx)}", va="center", fontsize=19, color=INK2)
    ax.axvline(1, color=INK, linewidth=1.4, zorder=1)
    ax.set_xscale("log")
    ax.set_xticks([0.6, 0.8, 1, 1.25], ["0.6×", "0.8×", "1×", "1.25×"], fontsize=21)
    ax.minorticks_off()
    ax.set_xlim(0.5, 1.62)
    ax.set_yticks(range(len(rows)), [r[0] for r in rows], fontsize=22)
    ax.set_ylim(len(rows) - 0.5, -0.5)
    ax.set_xlabel("Median estimate / reference (1× = unbiased)", fontsize=21)
    ax.legend(loc="upper center", bbox_to_anchor=(0.36, 1.19), ncol=2, frameon=False, fontsize=21, handletextpad=0.2,
              columnspacing=1.2)
    fig.tight_layout()
    save(fig, "poster_failure_modes")


def bands(panels, truth, name, unit):
    fig, axes = plt.subplots(1, len(panels), figsize=(10.0, 11.0), sharey=True)
    t = truth.dropna()
    order = t.sort_values().index
    rows = np.arange(len(order))
    for ax, (title, est) in zip(axes, panels):
        e = est.reindex(order)
        lo, hi = 0.8 * e, 1.2 * e
        hit = ((t.loc[order] >= lo) & (t.loc[order] <= hi)).to_numpy()
        for inside, col in [(False, OUTSIDE), (True, INSIDE)]:
            msk = hit == inside
            ax.barh(rows[msk], (hi - lo).to_numpy()[msk], left=lo.to_numpy()[msk], height=0.9, color=col, alpha=0.35 if inside else 0.45,
                    linewidth=0, zorder=1)
            ax.scatter(e.to_numpy()[msk], rows[msk], marker="|", s=14, color=col, linewidths=1.0, zorder=2)
        ax.scatter(t.loc[order].to_numpy(), rows, s=5, color=INK, zorder=3, linewidths=0)
        k, n = int(hit.sum()), len(order)
        ax.set_xscale("log")
        x0 = max(0.3, min(lo.min(), t.min()) * 0.8)
        x1 = max(hi.max(), t.max()) * 1.15
        ax.set_xlim(x0, x1)
        ticks = [v for v in (1, 10, 100, 1000) if x0 <= v <= x1]
        ax.set_xticks(ticks, [f"{v:,}" for v in ticks], fontsize=17)
        ax.minorticks_off()
        ax.set_ylim(-1, n)
        ax.set_yticks([])
        ax.spines[["top", "right", "left"]].set_visible(False)
        ax.grid(axis="x", color=GRID, linewidth=0.6, zorder=0)
        ax.set_title(f"{title}\n{100 * k / n:.1f}% inside ±20%", loc="left", fontsize=19, color=INK)
        ax.set_xlabel(unit, fontsize=17)
    axes[0].set_ylabel(f"{len(order)} buildings, sorted by reference", fontsize=17)
    fig.tight_layout(w_pad=0.8)
    save(fig, name)


def composition(t, area, b):
    """Share of all enclosure A1-A3 GWP by material group, XPS highlighted (poster version)."""
    groups = ["Insulation", "Aluminum", "Windows and frames", "Concrete", "Glazing", "Steel", "Cladding", "Masonry"]
    tot = {g: float((b[f"{g} [kgCO2e/m2]"] * area.reindex(b.index)).sum()) for g in groups}
    allg = [c for c in b.columns if c.endswith("[kgCO2e/m2]") and c != "XPS [kgCO2e/m2]"]
    total = float(sum((b[c] * area.reindex(b.index)).sum() for c in allg))
    xps = float((b["XPS [kgCO2e/m2]"] * area.reindex(b.index)).sum()) / total * 100
    share = {g: tot[g] / total * 100 for g in groups}
    fig, ax = plt.subplots(figsize=(10.8, 3.9))
    ys = np.arange(len(groups))
    ax.barh(ys, [share[g] for g in groups], color="#C9C6C1", height=0.72, zorder=2)
    ax.barh(0, xps, color="#8C1515", height=0.72, zorder=3)
    ax.text(xps / 2, 0, f"XPS {xps:.1f}%", color="white", va="center", ha="center", fontsize=19, fontweight="bold", zorder=4)
    for y, g in zip(ys, groups):
        ax.text(share[g] + 0.4, y, f"{share[g]:.1f}%", va="center", fontsize=19, color=INK)
    ax.set_yticks(ys, ["Windows & frames" if g == "Windows and frames" else g for g in groups], fontsize=19)
    ax.invert_yaxis()
    ax.set_xlim(0, 31)
    ax.set_xticks([])
    ax.spines[["top", "right", "bottom"]].set_visible(False)
    fig.tight_layout()
    save(fig, "poster_composition")


def main():
    t, area, m, b, split = load()
    f, _ = flags()
    keep = t.index[~f.outlier]
    est = {k: estimates(r) for k, r in RUNS.items()}
    scatter(t, est)
    failure_modes(t, est, b, m, keep)
    composition(t, area, b)
    W = wb_truth(t.index)
    P = wb_parts("20261116_wholebuilding-wb5").groupby("project_index")
    bands([("Model alone", P.A.mean()), ("+ mass route + benchmark", P.mid.mean())], W, "poster_bands_wholebuilding",
          "kgCO$_2$e/m$^2$, log scale")


if __name__ == "__main__":
    main()
