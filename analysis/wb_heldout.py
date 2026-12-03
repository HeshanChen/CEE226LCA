#!/usr/bin/env python3
"""
wb_heldout.py - whole building A-C, prompt wb5, scored on the 88 held-out buildings.

wb5's printed tables (results/wb_tables.json) were fitted on all buildings, so its 53.4% is in-sample.
Here the same tables (F per kg by structure, benchmark B by use and structure) are refitted on the
development buildings only, and the estimate is recomputed from each answer's own value A:
FINAL = 0.2 A + 0.5 M + 0.3 B, averaged over the three runs. The test buildings enter no table.

Writes analysis/wb_heldout.md.
"""
import sys
from pathlib import Path

import numpy as np
import pandas as pd

sys.path.insert(0, str(Path(__file__).resolve().parent))
from _common_fit import load  # noqa: E402
from fit_v5_tables import cell_table  # noqa: E402
from fit_wb_tables import FULL, W_A, W_B, W_M, apply_tables, wb_features, wb_truth  # noqa: E402
from wb_study import parts  # noqa: E402

RUN = "20261116_wholebuilding-wb5"


def dev_tables(W, F, mi, dev):
    """The tables of fit_wb_tables.tables(), fitted on development buildings only (Tukey fences from them too)."""
    lw_all = np.log(W)
    q1, q3 = lw_all[dev].quantile(.25), lw_all[dev].quantile(.75)
    ext = (lw_all < q1 - 1.5 * (q3 - q1)) | (lw_all > q3 + 1.5 * (q3 - q1))
    fit = W.index[dev & ~ext]
    lf, lw = np.log(W / mi), lw_all
    full = fit[F.loc[fit, "scope"] == FULL]
    part = fit[F.loc[fit, "scope"] != FULL]
    return {"F_structure": cell_table(lf, F, ["struct"], full),
            "F_overall": float(np.exp(lf.loc[full].median())),
            "F_scope": {k: float(np.exp(v)) for k, v in lf.loc[part].groupby(F.loc[part, "scope"]).median().items()},
            "B_use_structure": cell_table(lw, F, ["use", "struct"], full),
            "B_use": cell_table(lw, F, ["use"], full),
            "B_overall": float(np.exp(lw.loc[full].median())),
            "B_scope": {k: float(np.exp(v)) for k, v in lw.loc[part].groupby(F.loc[part, "scope"]).median().items()}}, fit


def cov(e, t):
    e, t = e.reindex(t.index), t
    return 100 * float(((t >= .8 * e) & (t <= 1.2 * e)).mean())


def main():
    t, area, m, b, split = load()
    W = wb_truth(t.index)
    F = wb_features(m)
    mi = m.mass_total / area
    dev = split.reindex(t.index).eq("dev")
    test = W.index[~dev]
    T, fit = dev_tables(W, F, mi, dev)
    M, B = apply_tables(F, T, mi)
    P = parts(RUN)
    A = P.groupby("project_index").A.mean()
    final = (W_A * P.A + W_M * P.project_index.map(M) + W_B * P.project_index.map(B)).groupby(P.project_index).mean()
    const = float(np.exp(np.log(W[dev]).median()))
    rows = [("Model's own estimate A", A), ("Mass route M (dev tables)", M), ("Benchmark B (dev tables)", B),
            ("wb5: 0.2 A + 0.5 M + 0.3 B (dev tables)", final),
            (f"One constant ({const:.0f}, development median)", pd.Series(const, index=W.index))]
    Wt = W[test]
    out = ["# Whole building, wb5, on the 88 held-out buildings", "",
           f"Tables refitted on {len(fit)} development buildings (Tukey fences from the development set); "
           "the estimate is recomputed from each answer's own A and averaged over the three runs. "
           "The test buildings enter no table.", "",
           "| Estimator | Held-out 88 |", "|---|---|"]
    out += [f"| {name} | {cov(e, Wt):.1f}% |" for name, e in rows]
    out += ["", "For comparison, wb5 as run (tables fitted on all buildings) covers 53.4% of all 292 buildings, "
            "in-sample; the model's own estimate alone covers 44.5%."]
    p = Path(__file__).resolve().parent / "wb_heldout.md"
    p.write_text("\n".join(out) + "\n")
    print("\n".join(out))


if __name__ == "__main__":
    main()
