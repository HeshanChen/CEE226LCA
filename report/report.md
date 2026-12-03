# Can an LLM Estimate the Embodied Carbon of a Building Enclosure? Error Analysis, Prompt Design and Fitting to Reference Data

CEE226 Group 8: George Zheng, Zixuan Zhao, Heshan Chen, Fei Cheng, Jamie Liu.
A CEE226 Group 8 course project. Its original title was *Climate- and Use-Specific Embodied Impacts of Exterior Wall Design: A Comparative LCA and Implications for LEED v5 Embodied Carbon Credits*; the LEED part was dropped.

> 中文版：[`report_zh.md`](report_zh.md). Both versions have the same content; the final prompt is the English text in Appendix A.
>
> Status: complete. Prompts v1–v5 were run 3 times on each of the 292 buildings, with an envelope-document domain condition (Section 8.2), a held-out evaluation (Section 9), a feature study (Section 10), an outlier and ceiling analysis (Section 12), and fitted prompts for the enclosure and the whole building (Section 14). v4 is the final enclosure prompt (best held-out result) and wb5 the final whole-building prompt; v5 and wb6 are fitted variants, in-sample (Appendix A).
> Every number in this report can be regenerated with the commands in Appendix B.

## 1. Summary

**Final result (the deliverable).** Can an LLM estimate the embodied carbon of a building enclosure from early-design features? Yes, with the right prompt. The final prompt, v4, has the model build a component take-off from literature data and weigh it equally against a benchmark by building type. Coverage is given on the 88 held-out buildings, which enter no table, with all 292 buildings in brackets.

- **Enclosure A1–A3 (main study):** **35.2%** of the held-out buildings fall within ±20% of the reference LCA (32.2%), against 20.5% (19.5%) for a plain prompt, 28.4% for one constant and 26–34% for machine learning trained on the dataset. No bias (0.98), run-to-run variation 5.3%, and every estimate comes with a readable take-off.
- **Whole building A–C (extension):** prompt wb5 combines the model's own estimate, a mass route (`mass_total` × carbon per kg) and a benchmark by building type: **56.8%** of the held-out buildings (53.4%). The model's own estimate alone covers 46.6% (44.5%). A tighter fit to all buildings (wb6) reaches 60.3%, in-sample.
- **Where v4's numbers come from:** the literature supplies the component data (intensities, assembly priors, wall and window ratios, the XPS rules). Typical values from the dataset fill only the gaps where no published number exists: the benchmark by use (published per-use values are analyses of this same dataset; the one independent value, offices at about 78 kgCO2e/m², matches ours, 79), the value for LCAs that did not assess the enclosure, and the envelope-to-floor ratio by storey count.
- **30 outliers (10.3%), kept in all scores** (Section 2.1):
  - 13 LCAs that never assessed the enclosure;
  - 11 new buildings whose inventory holds little or no glass;
  - 6 partial renovations: 5 that touched little of the enclosure and one re-cladding divided by a small renovated floor area.

  Their reference values describe the source study, not the building: every prompt places at most 5 of the 30 within ±20%.
- Full text of the final prompt: [`final_prompt.md`](final_prompt.md) (also Appendix A).

The LLM in this study is Claude Opus 5.5, run as a Claude Code subagent with medium reasoning effort. Given the 48 early-stage features of each of the 292 buildings in the CLF harmonized WBLCA dataset, it estimated the **cradle-to-gate (A1–A3) embodied carbon of the building enclosure**, in kgCO2e per m² of floor area.

With a plain prompt (v1, innate knowledge), only **19.5%** of the estimates land within ±20% of the reference LCA. RMSE is 79.7 kgCO2e/m² and the median absolute percentage error is 37.9%.

The error is not random. The model:

1. compresses every building toward a "typical" value of about 50–60 kgCO2e/m²;
2. misses the single largest material driver in the data, HFC-blown XPS insulation;
3. underestimates envelope area when it is not given;
4. misjudges renovations.

Its largest overestimates are mostly cases where the reference LCA itself is incomplete.

From this analysis we wrote prompt v2. It defines the enclosure the way the dataset classifies it, requires a component-by-component take-off, names the high-impact materials, forbids anchoring on a typical value, adds renovation guidance, and asks for a best estimate. The prompt is described in Section 6 and given in full in Appendix A.

Prompt v2 made the model **more consistent** (CV 19.0% → 13.8%) and **less compressed** (slope 0.46 → 0.55), but **less accurate**: coverage fell to 15.1% (McNemar p = 0.085), the median APE rose to 44.3%, and the bias went from 0.75 to 0.67. The model named XPS but kept assuming polyiso roofs, its bottom-up component intensities were low, and the renovation rule pushed estimates down (Section 7). In short, qualitative knowledge in a prompt is acknowledged but not applied; changing the numbers requires quantitative anchors at the step where each number is chosen.

Prompt v3 does exactly that (Section 8):
- an externally sourced table of component intensities at the step where intensities are chosen;
- the HFC-XPS modelling convention;
- a per-envelope sanity check;
- a renovation rule that no longer subtracts.

**v3 results.** On all 292 buildings, coverage is **25.0%** (v1 19.5%), RMSE 76.0, bias 0.86 and CV 12.5%. The improvement over v1 is consistent but borderline significant (McNemar p = 0.085, Wilcoxon p = 0.053); over v2 it is clearly significant (p = 0.002). The non-XPS part of the enclosure is now estimated without bias (0.99), and so are buildings whose envelope area is given (0.99). What remains is compression at the high end (buildings above 200 are at 0.38), more overestimation of light enclosures, and renovations.

**Held-out test set** (88 buildings, stratified split; Section 9). v3 reaches 26.1% coverage against 20.5% for v1, with RMSE 69.2 against 74.1, bias 0.86 against 0.75 and CV 11.2% against 19.2%. Its median log error is the same as v1's, and the v1–v3 difference is not significant at this size (McNemar p = 0.41). Every finding that motivated v2 and v3 replicates on the 204 dev buildings alone.

**Feature study** (Section 10). With prompt v3, a 10-feature early-design input set is as accurate as all 48 features, and removing `mass_total` or the LCA-derived fields does not hurt. Every difference between feature sets lies within the run-to-run spread. The limiting information is the assembly type, which no feature provides.


**Envelope documents in context** (Section 8.2). Following the TA's suggestion, we replaced the general whole-building papers with four envelope-focused documents, kept the v1 prompt, and ran once. The estimates got **worse**: the median log error rose by 0.090 (Wilcoxon p < 0.001) and the bias moved from 0.72 to 0.61. The documents describe current low-carbon products, while the reference LCAs used the tool data of their assessment years. v3 beats this condition on every metric.

**Climate and use** (Section 2, proposal RQ1). Building use matters (p < 10⁻⁶): medians of 53.6 for multifamily, 87.2 for offices and 157.2 kgCO2e/m² for transport hubs. Climate does not reach significance (p = 0.26): 80.6 warm, 85.9 zone 4, 95.1 cold.

**Hotspot agreement** (Section 11). v3 answers name the reference's top-1 hotspot in 94.6% of cases, against 60.5% when the same number of categories is named at random. They name 6.7 categories on average, though, not a ranked top 3.

**The ceiling and prompt v4** (Sections 12 and 13). One constant for every building covers 27%, and a machine-learning model trained on the dataset covers 26–34% in cross-validation. The final prompt, v4, therefore gives 50% weight each to the model's own take-off and to a benchmark by use fitted on the development set, and adds literature facts keyed to the features.

- It covers **32.2%** of all 292 buildings, **34.7%** after 30 rule-based outliers are removed, and **35.2%** of the 88 test buildings.
- It has no bias (0.98) and a run-to-run variation of 5.3%.
- The price is more compression: better for typical buildings, worse for unusual ones.

**Fitted variants and the whole building** (Section 14). Fitted to all reference values, the enclosure prompt v5 reaches 35.6% of all 292 buildings in-sample, a few points above v4, so fitting adds little. For the whole building, wb5 covers **56.8%** of the held-out buildings with its tables refitted on the development set (53.4% of all 292 with the printed tables), and a tighter in-sample fit that replaces the benchmark by a typical range for the building's mass (wb6) **60.3%**. There the inventory mass `mass_total`, a feature taken from the reference LCA itself, does most of the work.

**Scope relative to the proposal.** After the Nov 3 check-in we adopted the course's dataset-based design:
- The ground truth is the reported enclosure A1–A3 GWP of 292 real projects, not three modelled wall assemblies. The unit is per m² of floor area, and only GWP is evaluated.
- RQ1 (climate and use) is analysed from the data.
- Knowledge conditions: the innate baseline, the envelope-document domain condition and three prompt revisions. The ontology condition was not run. To limit cost we used 3 runs (1 for the document condition and the feature study) instead of 10.
- LEED: the LEED v5 credit-outcome evaluation was dropped. Hotspot agreement, the proposal's metric for it, is still reported (Section 11). The cost, regulation and performance drivers are left out.

## 2. Data and ground truth

**Source.** Benke et al. (2025), *A Harmonized Dataset of High-Resolution Embodied Life Cycle Assessment Results for Buildings in North America*, Scientific Data ([doi:10.1038/s41597-025-05216-0](https://doi.org/10.1038/s41597-025-05216-0); data on [figshare](https://figshare.com/articles/dataset/28462145), CC BY 4.0). The `full_lca_results.xlsx` file has 927,950 rows, one per material, element and life cycle stage, covering 292 projects.

**Scope.** We kept OmniClass element `Shell - Enclosure` and stage `A1-A3` (`GWP-calculation/sum_gwp.py`). That leaves 55,807 rows.

**Normalization.** The total GWP is divided by floor area: `bldg_cfa` for new construction, and `bldg_renovated_gfa + bldg_added_gfa` for the 49 renovations. This matches the dataset's own `eci_a_to_c_cfa` for all 292 projects. Note the difference from the proposal's functional unit (1 m² of wall): the dataset gives no wall area for most projects, and its enclosure element also includes windows, doors and roofs.

**Distribution.** The ground truth (`results/ground_truth.csv`) has a median of 78.0 kgCO2e/m², a mean of 95.6, and a range of 0.49–513.9. The 5th–95th percentile range is 10.5–255.7. The enclosure is a median 19% of the whole-building A–C total.

**What the enclosure carbon is made of** (share of all enclosure A1–A3 GWP; `GWP-calculation/enclosure_breakdown.py`):

| Material group | Share | Largest item |
|---|---|---|
| Insulation | 26.4% | XPS 15.5% of the enclosure total (59% of insulation) |
| Aluminum | 22.1% | extrusions 17.4% |
| Windows and frames | 9.7% | aluminum storefront / curtain wall 7.3% |
| Concrete | 8.9% | precast 3.4% |
| Glazing | 7.8% | IGU 4.0% |
| Steel | 6.6% | cold-formed framing 2.9% |
| Cladding | 6.5% | ACM 2.3% |
| Masonry | 5.0% | brick 1.9% |

XPS in this dataset carries **43.6 kgCO2e/kg**, against 1.2 for high-density mineral wool, 2.4 for fiberglass and 3.1 for polyiso. This is consistent with XPS made with HFC blowing agents, which the LCA tools of the assessment years (Tally, One Click LCA) modelled. 149 of the 292 projects contain XPS.

**Data-quality problems.** 30 of the 292 reference values (10.3%) do not describe a building's enclosure. The source LCA either did not assess the enclosure, left the windows out of its inventory, or divides a small amount of enclosure work by a floor area it does not match. Section 2.1 explains each of them. The 10 buildings without any window data were flagged from the start and are reported separately ("excl. incomplete") in Sections 4–9. The full rules came with Section 12, and from there on every result is given for all 292 buildings and for the cleaned 262.

**Climate and use (proposal RQ1).** New construction with complete references, 233 projects (231 with a climate zone), kgCO2e/m² floor area (`analysis/climate_use.py`):

| Use | n | Median |
|---|---|---|
| Multifamily | 44 | 53.6 |
| Warehouse | 20 | 64.5 |
| Healthcare | 12 | 73.0 |
| Office | 41 | 87.2 |
| Education | 45 | 89.3 |
| Laboratory | 18 | 93.3 |
| Public assembly | 27 | 95.8 |
| Public order and safety | 10 | 132.6 |
| Transportation hub | 9 | 157.2 |

- Use differs significantly (Kruskal–Wallis p = 2.7×10⁻⁷).
- Climate does not reach significance (p = 0.26): 80.6 in warm zones (1–3), 85.9 in zone 4, 95.1 in cold zones (5–8).
- Per m² of floor area, use (through glazing share and envelope-to-floor ratio) shapes enclosure carbon more than climate (through insulation).

![Figure 2.1: Where enclosure carbon comes from: share of enclosure A1–A3 GWP by material group, 292 projects. HFC-blown XPS insulation alone is 15.5%.](poster/figs/poster_composition.png)

### 2.1 The 30 outlier buildings, and what is wrong with their data

The 30 outliers are kept in every score; they are left out only where tables are fitted and in the failure analysis (262 buildings). Three rules flag a reference value (`analysis/outliers.py`). They look only at the reference LCA and the features, never at an LLM estimate, so the cleaned set does not depend on which buildings a prompt happens to get right. `analysis/outlier_details.py` opens the reference LCA of each flagged building; `analysis/outlier_details.md` lists every inventory item.

| Rule | What it flags | Buildings |
|---|---|---|
| R1 Incomplete inventory | new construction whose enclosure inventory has no window, glazing, curtain-wall or storefront GWP at all | 10 |
| R2 Out of scope | `lca_phys_scope` has no E: the source LCA did not set out to assess the enclosure | 13 |
| R3 Extreme value | log value outside Tukey's fences: below 11.6 or above 472 kgCO2e/m² | 18 (7 by this rule alone) |
| Any rule | R1 and R2 do not overlap; 11 of the 18 extreme values are also R1 or R2 | **30** |

**Who they are.**

- 11 new buildings, 9 minor renovations, 7 tenant improvements (interior fit-outs) and 3 major renovations. Renovations and fit-outs are 19 of the 30 but only 49 of all 292: 39% of them are flagged, against 4.5% of new buildings.
- Their enclosure inventories are sparse: a median of 28 material rows, against 156 for the other 262 buildings.
- All but two lie in the bottom quarter of the distribution (below 42 kgCO2e/m²). The exceptions are project 264 (141) and project 137 (514).

**Four kinds of problem.** None of them is something the 48 features describe:

| Problem | Buildings | What the value measures instead |
|---|---|---|
| The source LCA did not assess the enclosure | 13 (R2) | whatever enclosure-classified items an interior or structural study happened to include |
| Windows missing from a new building's inventory | 11 (10 R1, plus project 56) | the part of the enclosure that was modelled |
| Renovation or fit-out that touched little of the enclosure | 5 (R3) | a few new windows or some insulation, divided by the whole floor area |
| Whole facade divided by a small renovated floor area | 1 (project 137) | a full re-cladding per m² of the renovated floors only |

**R1: incomplete inventory (10 new buildings).** The reference model holds no glass at all. Seven are occupied buildings that would normally have windows, and those with a window-to-wall ratio report a substantial one (0.22–0.65). Their whole-building values are ordinary (229–681), so the structure was modelled and the enclosure was not, or only in part. The other three are open parking garages, where no glass is plausible: they have no thermal envelope and are atypical rather than wrong.

| Project | Building | Scope | Value | Largest items in the enclosure inventory (kgCO2e/m² floor) | What is wrong |
|---|---|---|---|---|---|
| 74 | new office, 2–5 storeys, WWR 0.65 | BSE | 0.6 | 2 rows: aluminium panel 0.5, mineral wool 0.1 | no glass despite 65% glazing; enclosure barely modelled (whole building 273) |
| 66 | new office, 2–5 storeys, WWR 0.46 | BSECF | 7.0 | roofing 1.4, aluminium panel 1.3, XPS 1.2, insulation 1.0 | no glass despite 46% glazing |
| 80 | new industrial building, 1 storey | BSE | 9.4 | 3 rows: aluminium panel 5.6, XPS 3.3, roofing 0.5 | three items, no openings |
| 234 | new hospital, 11–15 storeys, 64,500 m² | BSE | 15.5 | 4 rows: concrete 11.3, insulation 4.2 | no glass and no cladding on a high-rise hospital |
| 35 | new parking garage, 6–10 storeys | BSE | 17.2 | 4 rows: steel 11.1, concrete block 6.0 | open garage: no glass plausible |
| 27 | new parking garage, 6–10 storeys | BSE | 24.9 | concrete 10.3, rebar 4.5, mortar 2.5, steel sheet 2.0 | open garage |
| 217 | new school, 2–5 storeys, WWR 0.22 | BSECF | 27.0 | mineral wool 12.1, aluminium extrusions 8.3, terracotta 3.5 | window frames without glass |
| 91 | new warehouse, 1 storey, 570 m² | BSE | 29.2 | 6 rows: steel studs 16.1, coatings 6.7, aluminium sheet 6.4 | no glass and no insulation |
| 141 | new parking garage, 1 storey | BSE | 41.7 | 4 rows: concrete 28.8, concrete block 7.5, rebar 5.4 | open garage |
| 264 | new assembly building, 2–5 storeys, WWR 0.34 | BSECF | 141.4 | aluminium sheet 103.6, mineral wool 8.5, polyiso 6.8 | no glass, yet 104 of aluminium sheet, three times the aluminium of the top fifth |

**R2: the enclosure was not in the LCA's scope (13 renovations and fit-outs).** Their `lca_phys_scope` is interiors (CF) or structure and interiors (SCF): the study did not set out to assess the enclosure. The dataset still classifies a few of their items as Shell – Enclosure, giving values of 2.6–26.1. These items are what an interior or structural study touched: interior glazing and storefronts, steel studs, gypsum board, paint, a single insulation entry, even rebar.

| Project | Building | Scope | Value | Largest items (kgCO2e/m² floor) | What is wrong |
|---|---|---|---|---|---|
| 134 | office fit-out | CF | 2.6 | steel studs 1.8, steel 0.3, terracotta 0.2, glass 0.2 | interior study |
| 135 | laboratory, minor renovation, 43,500 m² | SCF | 2.7 | aluminium sheet 1.4, fiberglass 0.4, steel 0.4 | a few facade items over a large floor area |
| 163 | office, minor renovation, 1 storey | CF | 3.1 | glazing 1.6, cellulose 0.7, aluminium 0.6 | interior study, a few windows |
| 136 | assembly fit-out, 250 m² | CF | 4.3 | glass 2.9, fiberglass 0.7 | a 250 m² fit-out |
| 43 | school, minor renovation | CF | 6.8 | glazing 3.1, fiberglass 1.8, steel studs 0.8 | interior study |
| 104 | office fit-out, 21+ storeys | CF | 7.6 | mineral wool 5.6, other insulation 1.5, glazing 0.5 | insulation only |
| 122 | office, major renovation | SCF | 10.0 | mineral wool 2.7, storefront 1.5, steel studs 1.3 | structure and interiors only |
| 42 | school, minor renovation | CF | 10.4 | glazing 6.0, aluminium 2.1, doors 1.1 | interior study |
| 101 | office fit-out, 21+ storeys | CF | 11.6 | aluminium extrusions 8.1, glazing 2.3 | interior storefronts |
| 85 | office fit-out, 430 m² | CF | 12.9 | steel studs 4.3, storefront 2.6, windows 1.5 | a small fit-out |
| 205 | hotel, minor renovation, 950 m² | SCF | 13.2 | XPS 6.6, air barrier 2.1, rebar 1.9 | rebar classed as enclosure |
| 10 | office, major renovation | CF | 14.0 | one row: mineral wool 14.0 | a single insulation entry |
| 228 | office fit-out, 11–15 storeys | CF | 26.1 | glazing 6.8, gypsum board 6.5, steel studs 5.6, paint 1.9 | interior partitions classed as enclosure |

**R3: extreme values flagged by this rule alone (7).** Eight of the other extreme values are R2 buildings and three are R1 buildings.

| Project | Building | Scope | Value | Largest items (kgCO2e/m² floor) | What is wrong |
|---|---|---|---|---|---|
| 108 | store, minor renovation | SEC | 0.5 | one row: fiberglass 0.5 | the renovation barely touched the enclosure |
| 54 | apartments, major renovation and addition, 18,900 m² | BSE | 6.5 | glass 3.7, XPS 2.3, aluminium panel 0.4 | new windows and some insulation over the whole floor area |
| 99 | store, minor renovation | SEC | 6.5 | fiberglass 4.2, concrete 0.6, polyiso 0.5 | partial insulation upgrade |
| 103 | laboratory, minor renovation, 24,750 m² | SECF | 10.1 | glass 3.4, aluminium 3.0, polyiso 2.3, bitumen 0.9 | window and roof replacement over a large floor area |
| 56 | new office tower, 16–20 storeys, 67,500 m² | BSEC | 10.7 | aluminium extrusions 3.6, metal composite panel 2.1, insulation 1.4; glazing only 1.0 | almost no glass on a high-rise office: under-modelled |
| 146 | office fit-out, 1 storey | ECF | 11.3 | storefront 4.3, aluminium 3.6, glass 1.6 | a storefront replacement: a genuinely tiny enclosure scope |
| 137 | office tower, minor renovation, 16–20 storeys | BSECF | 513.9 | curtain wall 302, glass 97, aluminium sheet 40, steel 32 | full re-cladding (envelope 7,660 m²) divided by only 3,350 m² of renovated floor |

Project 137 is the only high outlier. Its envelope area is 2.3 times the floor area its value is divided by, against a median of 0.96 for all buildings, so the denominator inflates the value. The low renovation values are real but unrepresentative: the per-m² intensity of a project that touched a small part of the enclosure is not the enclosure carbon of a building.

**Effect on the results.** No prompt can estimate these values from the features. Every prompt places at most 5 of the 30 within ±20%, and v4 and v5 overestimate them a median 2.6 times:

| Prompt | Inside ±20% among the 30 | Coverage, all 292 | Coverage, cleaned 262 |
|---|---|---|---|
| v1 | 5 | 19.5% | 19.8% |
| v3 | 3 | 25.0% | 26.7% |
| v4 | 3 | 32.2% | 34.7% |
| v5 | 3 | 35.6% | 38.5% |

From Section 12 on, every result is given for all 292 buildings and for the cleaned 262. The benchmark tables of v4 and v5 were fitted without these 30, and v4 and v5 give buildings whose LCA did not assess the enclosure a fixed 8 kgCO2e/m².

**For anyone using this dataset's enclosure values as targets:**

- check that `lca_phys_scope` contains E;
- check that the enclosure inventory contains fenestration;
- treat per-m² values of renovations and fit-outs with care: their floor area is the renovated area, not the building's.

## 3. LLM experiment setup

- **Model.** Claude Opus 5.5, run as Claude Code subagents with reasoning effort *medium*. The course reference code uses the Gemini API, which we did not use. A pilot with Sonnet 5.5 (49 buildings, 1 run) only tested the pipeline.
- **Inputs.** All 48 features of `references/buildings_metadata_LLM.xlsx` (49 columns including `project_index`), plus the feature glossary. No papers, no benchmark tables and no ontology, i.e. the innate-knowledge condition.
- **Protocol.** 292 buildings × 3 runs = 876 estimates per prompt version. Each subagent answers one task file: the shared context plus 48–49 buildings. For each run, the buildings are shuffled with a fixed seed (1000 + run index) and split into 6 chunks. v1 and v2 use identical chunks, so results can be compared building by building.
- **Isolation.** A subagent may read only its task file and write only its answer files. It may not use web search, run code, or open any other file, so it cannot see the ground truth. Unlike separate API calls, the buildings in one task file share a context. The instructions ask the model to treat each building independently, and the per-run shuffle changes each building's neighbours from run to run.
- **Parsing.** We use the course parser (`RANGE_kgCO2e_per_m2: low - high`, last match wins), with one change: a lower bound of 0 is accepted. In v1, 11 answers for renovations and tenant fit-outs had a lower bound of 0 (for example "0 – 5"). These projects have true values of 2.6–26 kgCO2e/m², 10 of them below 14, so the course parser would have discarded exactly the low-carbon cases. Prompt v2 adds a `BEST_kgCO2e_per_m2` line.
- **Metrics.** The estimate for a building is the mean of its run midpoints. Accuracy is measured by ±20% coverage (truth within estimate ±20%, Wilson 95% CI), RMSE, MAE, MAPE, median APE, and the geometric mean of estimate/true (bias). Consistency is the coefficient of variation across runs. Results are also broken down by climate zone and primary use (RQ1). Scripts: `LLM-data-cleaning.py`, `make_fig1_bands.py`, `summarize_run.py`, `analysis/error_analysis.py`.

## 4. Baseline results (prompt v1)

All 876 answers parsed (`results/20261104_baseline-innate/`).

| Subset | n | ±20% coverage | RMSE | median APE | est/true (geo-mean) | CV across runs |
|---|---|---|---|---|---|---|
| All projects | 292 | 19.5% (CI 15.4–24.5%) | 79.7 | 37.9% | 0.75 | 19.0% |
| New construction | 243 | 18.9% | 77.4 | 37.5% | 0.76 | 17.3% |
| Excl. 10 incomplete ground truths | 282 | 20.2% | 80.5 | 37.3% | 0.72 | 19.1% |

For 63% of buildings the truth lies above the ±20% band (underestimate), and for 17.5% below it.

Figures: `results/20261104_baseline-innate/figures/fig1_bands_sorted.png` (bands), `fig2_estimate_vs_truth.png` (scatter), `fig3_ratio_by_group.png` (climate and use).

These results cannot be compared with the course's whole-building A–C results (34–46% coverage with Gemini). The scope, the model and the ground truth all differ.

## 5. Error analysis: why the model under- and overestimates

Source: `analysis/error_analysis_20261104_baseline-innate.md`, plus the per-material ground truth and the 876 reasoning texts.

### 5.1 The dominant pattern is compression, not uniform underestimation

| True value (kgCO2e/m²) | n | median est/true |
|---|---|---|
| < 25 | 36 | 1.58 (overestimate) |
| 25–50 | 43 | 1.09 |
| 50–100 | 114 | 0.76 |
| 100–200 | 72 | 0.54 |
| > 200 | 27 | 0.28 |

- The log–log slope of estimate on truth is **0.46**. A doubling of the true value raises the estimate by only about 37%.
- The SD of the estimates across buildings is 0.39 of the SD of the truth.
- The estimates span 1.7–168 kgCO2e/m²; the truth spans 0.5–514.
- Midpoints cluster at 42–62 kgCO2e/m².
- The 20 buildings with the largest errors contribute 68% of the squared error, and all 20 are underestimates.

The model leans on geometry more than the data justifies. The envelope-to-floor-area ratio correlates 0.62 with the log estimate but only 0.39 with the log truth, and mass per floor area 0.68 against 0.53. What it misses is the intensity per m² of envelope. In the truth this ranges from 19 to 278 kgCO2e per m² of envelope (5th–95th percentile); in the estimates, from 20 to 144. This intensity alone correlates −0.79 with the log error. It is set by material and assembly choice, and **none of the 48 features describes the wall assembly**.

### 5.2 Why the model underestimates

1. **HFC-blown XPS is the largest single cause, and the model never considers it.**
   - XPS is 15.5% of all enclosure carbon and appears in 149 projects. Yet the model mentions XPS in 0.6% of its answers (0.7% for projects that contain XPS), and HFC blowing agents in none.
   - Median est/true is 0.67 for projects with XPS against 0.80 without, and 0.59 where XPS is more than 30% of the truth.
   - With XPS removed from the truth, the median est/(truth − XPS) rises from 0.72 to 0.84. **XPS explains roughly half of the systematic underestimate.**
   - Example, project-198 (lodging, zone 4C): the true value is 361.8, of which XPS is 325.9. The model's take-off assumed a ~30 kgCO2e/m² roof and estimated 22–36.

2. **XPS also explains the climate pattern.**
   - Median est/true is 0.65 in cold zones (5–8) against 0.77 in warm zones (1–3).
   - XPS is present in 65–68% of projects in zones 5A and 5B (est/true 0.64–0.65), but in only 26–33% in zones 3B and 3C (0.83–0.86). Cold climates need more insulation, so an HFC-blown XPS layer weighs more.
   - The climate signal is therefore an insulation-material effect, not evidence that the model ignores climate.

3. **When the envelope area is missing, the model's own take-off is too small.**
   - `bldg_therm_env_area` is given for 160 projects. With it, median est/true is 0.81; without it, 0.65.
   - The gap is largest for tall buildings: 0.24 against 0.67 for 21+ storeys.
   - Example, project-198: the model assumed an envelope-to-floor ratio of about 0.6 for a 2–5 storey building. The median in the data for 2–5 storeys is 1.07, probably because the dataset's thermal envelope area includes the ground floor.

4. **Aluminum curtain wall has a heavy tail.**
   - Aluminum is 22% of the total. Single projects reach 300 kgCO2e/m² of floor area from curtain wall alone.
   - Example, project-137 (office, minor renovation): the true value is 513.9, of which 302 is new curtain wall. The model reasoned that a minor renovation keeps the existing curtain wall and estimated 35.

5. **Renovations are scoped too narrowly.**
   - 60% of major renovations are underestimated, and tenant improvements reach est/true 0.24. The model tends to assume the existing envelope stays.
   - The feature that measures how much new material was installed, `mass_total` per floor area (correlation 0.53 with the truth), is used in only 8.6% of answers.

6. **The v1 scope text was narrower than the dataset's enclosure.**
   - In the harmonized data, 11% of enclosure GWP was tagged "Superstructure" in the source tool (mostly roof XPS/PIR and roofing), and 9.6% "Undefined".
   - Exterior-wall framing, sheathing, interior gypsum on exterior walls, and slab-edge and below-grade insulation are also in the enclosure.
   - The v1 scope ("exterior walls and cladding, windows, curtain walls, doors, roofing, and their insulation") left much of this to interpretation.

### 5.3 Why the model overestimates

1. **Incomplete reference LCAs.** The 10 flagged new-construction projects with no fenestration GWP have a median est/true of 3.09. The model's answers for them are reasonable buildings; the reference is not. Project-74, for example, has WWR 0.65, a model estimate of 62, and a truth of 0.64.
2. **Little new enclosure work.** Below a truth of 25 kgCO2e/m² (median est/true 1.58), most projects are tenant improvements and minor renovations. The features do not say how much of the envelope was replaced.

### 5.4 Ruled out

R-values, WWR, building size, completion year and `lca_ec_reductions` each correlate weakly with the error (|r| ≤ 0.26). Consistency across runs is acceptable: the median CV is 17%, the mean 19%.


![Figure 5.1: Failure modes by version: median estimate/reference by group, 262 buildings without outliers, prompts v1–v4](poster/figs/poster_failure_modes.png)

## 6. Prompt v2

The v2 task text replaces v1. The system prompt and the shared context (glossary) are unchanged, and so are the model, effort, features, seeds and chunks. Full text: Appendix A, section D.

| Baseline finding (Section 5) | Prompt v2 change |
|---|---|
| 5.2.6: scope narrower than the dataset's enclosure | Scope written out to match the dataset: complete wall assemblies (cladding, framing, sheathing, insulation, barriers, interior gypsum), fenestration, the roof assembly above the deck, slab-edge and below-grade insulation; explicit exclusions |
| 5.1: geometry used, intensity guessed; 5.2.3: envelope area underestimated | Required method: (1) areas from `bldg_therm_env_area`, or a take-off with the envelope-to-floor ratio stated; (2) assemblies with insulation type and thickness; (3) a component intensity per m²; (4) sum and divide |
| 5.2.1–5.2.2: XPS missed, climate pattern; 5.2.4: curtain wall tail | Named high-impact materials: HFC-blown XPS (about 10× or more the GWP of mineral wool, fiberglass or polyiso per unit of thermal resistance), aluminum curtain wall (about 100–200 kgCO2e/m² of facade), IGU, precast, masonry |
| 5.1: compression toward a typical value | "Do not pull the estimate toward a typical building", with both tails named (> 200 and < 10 kgCO2e/m²) |
| 5.2.5, 5.3.2: renovations | Count only new materials; judge the extent of work from `bldg_proj_type`, `lca_phys_scope` and `mass_total` per floor area |
| Midpoint of a wide range used as the estimate (median relative range width 0.75) | `BEST_kgCO2e_per_m2` line before the `RANGE` line (RANGE stays last, so the course parser still works) |

**Sources for the material statements.** The XPS statement is qualitative and supported by external sources:
- The Alberta *PERSIST* insulation guide reports that XPS has the highest embodied GWP of common board insulations because of its HFC blowing agent ([alberta.ca](https://www.alberta.ca/system/files/custom_downloaded_images/tr-dtseries06insul2016.pdf)).
- Vermont's draft R408 embodied-carbon table lists XPS (HFC) at 55.5, against 1.7 for mineral wool batt and 4.1 for polyiso board ([publicservice.vermont.gov](https://publicservice.vermont.gov/sites/dps/files/documents/SECTION%20R408%20Insulation%20Embodied%20Carbon%20Calculation_DRAFT.pdf)).

The curtain wall range rests on aluminum-framed curtain wall EPDs, which report 117–134 kgCO2e/m² for A1–A3 ([One Click LCA EPD library](https://materials.oneclicklca.com/en/material/aluminium-framed-curtain-wall-system-double-glazed/661cc76cdc501e436af96490)). Arup's facade study reports 160–520 kgCO2e/m² over a wider boundary, A1–A5, B4 and C ([Arup](https://arup.com/globalassets/downloads/insights/the-carbon-foot-print-of-facades-the-significance-of-glass.pdf)).

**On fitting to this dataset.** The error analysis that motivated v2 used the same 292 buildings that v2 is evaluated on. The goal of this project is a prompt that transfers to other projects, not a calibration to these 292. We therefore kept v2 to statements that hold outside this dataset: scope definitions, method steps, and literature-backed material facts. It contains no dataset statistics such as medians or fitted factors. A held-out evaluation on another dataset would be the clean test (Section 9).

## 7. Results: prompt v2 vs v1

All 876 v2 answers parsed (`results/20261104_prompt-v2/`). The same buildings, seeds and chunks were used as for v1.

| Subset | Prompt | ±20% coverage | RMSE | median APE | MAPE | est/true (geo-mean) | CV across runs |
|---|---|---|---|---|---|---|---|
| All projects (292) | v1 | **19.5%** | **79.7** | **37.9%** | 96.0% | **0.75** | 19.0% |
| | v2 midpoint | 15.1% | 81.0 | 44.3% | **83.0%** | 0.67 | **13.8%** |
| | v2 BEST | 14.4% | 83.2 | 49.4% | 81.4% | 0.59 | 13.8% |
| New construction (243) | v1 | 18.9% | 77.4 | 37.5% | 93.4% | 0.76 | 17.3% |
| | v2 midpoint | 16.5% | 79.8 | 44.2% | 81.7% | 0.70 | 11.8% |
| Excl. 10 incomplete (282) | v1 | 20.2% | 80.5 | 37.3% | 57.8% | 0.72 | 19.1% |
| | v2 midpoint | 15.6% | 81.9 | 43.9% | 57.7% | 0.64 | 13.5% |

**Paired tests (same 292 buildings).**
- v2 errors are larger (Wilcoxon signed-rank on |log(est/true)|, p < 0.0001). v2 is closer to the truth for only 34% of buildings.
- The drop in coverage is not significant (McNemar p = 0.085): 31 buildings were inside the band only with v1, and 18 only with v2.

**Prompt v2 did not improve accuracy.** It improved consistency and reduced compression, but it made the underestimate worse. Diagnostics side by side are in `analysis/error_analysis_20261104_baseline-innate_vs_20261104_prompt-v2.md`.

| Failure mode (Section 5) | v1 | v2 | Effect of v2 |
|---|---|---|---|
| Compression: log–log slope (1 = none) | 0.46 | 0.55 | better |
| Compression: SD of estimates / SD of truth | 0.39 | 0.47 | better |
| Low-end overestimate (truth < 25): est/true | 1.58 | 1.27 | better |
| Consistency: mean CV across runs | 19.0% | 13.8% | better |
| XPS mentioned, among projects that have XPS | 0.7% | 39.6% | the model now names it |
| Projects with XPS: est/true | 0.67 | 0.58 | worse |
| Envelope area not given: est/true | 0.65 | 0.57 | worse |
| Cold zones 5–8 / warm zones 1–3: est/true | 0.65 / 0.77 | 0.61 / 0.69 | worse (gap similar) |
| Minor renovation / major renovation: est/true | 0.85 / 0.77 | 0.56 / 0.63 | worse |
| Flagged incomplete ground truth: est/true | 3.09 | 3.07 | unchanged (not an LLM error) |

### 7.1 Why v2 underestimates more

1. **Knowing a fact is not the same as applying it.**
   - v2 answers name XPS 50 times more often, but 89% of them still assume **polyiso** roof insulation.
   - XPS is mostly placed below grade or at slab edges: 274 mentions in that context against 114 at the roof.
   - In the reference LCAs, most XPS sits at roof or floor level (54.5% of XPS GWP was tagged "Superstructure" in Tally). The model's assumption matches common practice, but not how these LCA models were built.
   - As a result, the median roof intensity in the v2 take-offs is **35 kgCO2e/m²** (IQR 30–40), and projects with XPS got worse rather than better.
2. **The bottom-up intensities are biased low.**
   - Median component intensities in the v2 take-offs are 80 kgCO2e/m² for opaque walls (IQR 65–110), 35 for roofs, and 145 for glazing and curtain wall (IQR 126–320).
   - Converted to per m² of envelope (160 projects with envelope area), the median is 66.8 for v2 against 72.4 for v1 and **86.7 for the truth**.
   - An explicit take-off from early-stage information leaves out items that the reference LCA includes. The prompt's curtain-wall range (100–200 kgCO2e/m²) became the default value (median 145).
3. **The renovation rule backfired.** "Count only new enclosure materials" moved minor renovations from 0.85 to 0.56 and major renovations from 0.77 to 0.63. For a model that already underestimates, a rule that subtracts makes things worse.
4. **BEST is below the range midpoint** (median 0.93× the midpoint). The model's uncertainty is right-skewed, so its stated best estimate is the worse estimator here.

### 7.2 Lessons for prompt design

These lessons transfer beyond this dataset:

- A **structured, step-by-step method** makes the model more consistent (CV −27%) and less anchored on a typical value. It also exposes the model's component-level priors: if those are biased, the structure carries the bias straight into the total.
- **Qualitative knowledge** ("XPS is about 10× higher") gets repeated in the reasoning but does not change the numbers. To move an estimate, the prompt has to supply a **quantitative anchor at the step where the number is chosen**, together with the condition under which it applies (e.g. which insulation the LCA tool is likely to have modelled).
- **Instructions that subtract** (exclusions, "only new materials") should be paired with what to include, otherwise they amplify an existing low bias.
- Report the **range midpoint**, not a self-reported best value.

## 8. Prompt v3

v3 keeps what worked in v2: the scope definition, the step-by-step method, and the rule against anchoring on a typical value. It changes what Section 7 showed did not work. Full text: Appendix A, section E.

| v2 result (Section 7.1) | Prompt v3 change |
|---|---|
| XPS named but not applied; polyiso roofs assumed | Step 2 states the tool modelling convention: whole-building LCA models of this period (Tally, One Click LCA) often model roof and below-grade insulation as HFC-blown XPS. When the insulation type is unknown, the range must include that case, especially in colder climates |
| Low bottom-up component intensities | Step 3 gives a reference table of A1–A3 intensities per m² of component: 8 wall types, 3 fenestration groups, roof assemblies by insulation type (HFC XPS: 85–110 counting the product stage only, up to 335–410 when blowing-agent emissions are booked with the product), insulation per m²·RSI, and aluminum per kg. The model is told that complete assemblies include framing, attachments, barriers, sealants and trim, and not to go below the low end unless the assembly is clearly minimal |
| No sanity check on the total | Step 4: convert the total to per m² of envelope. For new construction with conventional walls and 30–40% glazing, a blended value below about 50 kgCO2e/m² of envelope signals a missing component or a missing high-carbon option |
| Ranges did not include high-carbon alternatives | Step 5: the range must include the plausible higher-carbon alternatives (the midpoint is the estimate) |
| The renovation rule subtracted | Step 6 is rewritten: renovations often include substantial new envelope work (re-cladding, new curtain wall or windows, re-roofing), so the model should not assume the existing envelope is kept unless the data says so |
| BEST less accurate than the midpoint | Back to a single `RANGE` line |

**Sources.** The reference values were compiled by a separate research subagent with web access into [`references/envelope_intensities_sources.md`](../references/envelope_intensities_sources.md), with source links, system boundaries and unit conversions. The sources include:
- CLF North American Material Baselines 2023 and 2025;
- PCI industry-average precast EPDs (2025);
- Kawneer curtain wall, storefront and window EPDs (2021);
- RDH Building Science wall assembly studies;
- the UBC fenestration study;
- SPRI, NAIMA and AEC industry EPDs (as reported in the CLF baselines);
- the Arup/Saint-Gobain facade study.

The research brief excluded the Benke et al. dataset and anything derived from it. The subagent also left out the CLF WBLCA Benchmark v2 results, because they probably share source models with the ground truth. Several wall values are assembly sums by the subagent and are marked as uncertain in that file. The "below about 50 per m² of envelope" threshold in step 4 is our own derivation from those component ranges, not a published benchmark.

### 8.1 Results: prompt v3 vs v2 and v1

All 876 v3 answers parsed (`results/20261104_prompt-v3/`). The model, effort, features, buildings, seeds and chunks are the same as for v1 and v2.

During run 2 a container restart interrupted the six subagents after 130 of the run's 292 answers. The remaining 162 buildings were answered by six continuation subagents, using the same prompt and only the missing buildings (`subagent_runs.py resume`, recorded in the run manifest). Those 162 buildings therefore shared a context with different neighbours than planned.

| Subset | Prompt | ±20% coverage | RMSE | median APE | est/true (geo-mean) | CV across runs |
|---|---|---|---|---|---|---|
| All projects (292) | v1 | 19.5% (15.4–24.5) | 79.7 | **37.9%** | 0.75 | 19.0% |
| | v2 | 15.1% (11.4–19.6) | 81.0 | 44.3% | 0.67 | 13.8% |
| | **v3** | **25.0% (20.4–30.3)** | **76.0** | 40.0% | **0.86** | **12.5%** |
| New construction (243) | v1 | 18.9% | 77.4 | 37.5% | 0.76 | 17.3% |
| | **v3** | **26.3%** | **74.1** | 38.0% | **0.91** | **10.9%** |
| Excl. 10 incomplete (282) | v1 | 20.2% | 80.5 | 37.3% | 0.72 | 19.1% |
| | **v3** | **25.9%** | **76.5** | 37.4% | **0.83** | **12.6%** |

**Paired tests (same 292 buildings).**
- **v3 vs v1:** 46 buildings are inside the band only with v3, and 30 only with v1 (McNemar p = 0.085). The median |log(est/true)| falls from 0.456 to 0.426 (Wilcoxon p = 0.053), and v3 is closer to the truth for 57% of buildings. The improvement is consistent but only borderline significant at 3 runs × 292 buildings.
- **v3 vs v2:** the improvement is significant (McNemar p = 0.002; Wilcoxon p < 0.0001), and v3 is closer for 66% of buildings.
- **Median APE:** v3 is slightly worse than v1 (40.0% against 37.9%) even though its log error is lower. This is because v3 moves estimates up, and APE penalises overestimates more than underestimates.
- **Over/underestimates:** with v1, 58% of buildings were underestimated by more than 20% and 18% overestimated by more than 20%. With v3 the figures are 46% and 29%. The bias is smaller and the errors are more balanced.

| Failure mode (Section 5) | v1 | v2 | v3 |
|---|---|---|---|
| Overall bias, est/true (geo-mean) | 0.75 | 0.67 | **0.86** |
| Compression: log–log slope (1 = none) | 0.46 | 0.55 | **0.59** |
| Compression: SD of estimates / SD of truth | 0.39 | 0.47 | **0.63** |
| Truth 50–100: est/true | 0.76 | 0.71 | **0.91** |
| Truth 100–200 / > 200: est/true | 0.54 / 0.28 | 0.51 / 0.27 | **0.69 / 0.38** |
| Truth < 25 / 25–50: est/true | 1.58 / 1.09 | **1.27 / 0.93** | 1.53 / 1.31 |
| XPS mentioned among projects that have XPS | 0.7% | 39.6% | **96.0%** |
| HFC / blowing agent mentioned | 0% | 4% | **88%** |
| Projects with XPS: est/true | 0.67 | 0.58 | **0.75** |
| Est/(truth − XPS) | 0.84 | 0.77 | **0.99** |
| Cold zones 5–8 / warm zones 1–3: est/true | 0.65 / 0.77 | 0.61 / 0.69 | **0.82 / 0.98** |
| Envelope area given / not given: est/true | 0.81 / 0.65 | 0.75 / 0.57 | **0.99 / 0.73** |
| Minor / major renovation: est/true | **0.85 / 0.77** | 0.56 / 0.63 | 0.74 / 0.71 |
| Tenant improvement: est/true | 0.24 | 0.26 | 0.26 |

**What worked.**
- **Quantitative anchors at the decision step.** XPS (with its blowing agent) is now named in 96% of answers for projects that contain XPS.
- **The non-XPS part of the enclosure is now unbiased.** est/(truth − XPS) went from 0.84 to 0.99.
- **When the envelope area is given, the estimate is unbiased overall** (0.99). The per-component reference values and the per-envelope check are what fixed the low bottom-up totals.
- **The climate gap closed for warm zones.** Warm zones are now at 0.98. Cold zones (0.82) remain underestimated because of thick HFC-XPS layers: projects where XPS is more than 30% of the truth are still at 0.61.

**What is left.**
1. **Compression is reduced but not removed** (slope 0.59). Buildings above 200 kgCO2e/m² are still at 0.38, and their extreme values (e.g. 300+ kgCO2e/m² of curtain wall or XPS) are not predictable from the features.
2. **Low-carbon buildings are now overestimated more.** In the truth 25–50 bin, est/true rose from 1.09 to 1.31. The "do not go below the low end" instruction and the per-envelope check push light enclosures up, which is the price of correcting the low bias.
3. **When the envelope area is missing, buildings are still underestimated** (0.73).
4. **Renovations still fall short of v1.** They recovered from v2 but not to v1's level, and tenant improvements are unchanged at 0.26.

**Best of the first three.** v3 is the best of prompts v1–v3 by coverage, RMSE, bias, log error and consistency (Appendix A, section E). The final prompt is v4 (Section 13).

![Figure 8.1: Estimate vs reference for v1, v3 and v4, the same 292 buildings in every panel; coloured = inside ±20%, grey = outside; black line = median per reference bin](poster/figs/poster_scatter.png)

![Figure 8.2: Coverage (95% CI) and median absolute log error, all 292 and test 88](figures/fig_prompts.png)

### 8.2 Comparison: envelope documents in context (domain knowledge)

The course design tests domain knowledge by placing reference documents in the context. Following the TA's suggestion at the check-in, we replaced the general whole-building papers with four envelope-focused documents:
- RDH Building Science's wall-assembly LCA (2025);
- the CLF 2023 North American Material Baselines;
- the Arup/Saint-Gobain study of facades and glass;
- a UBC study of fenestration embodied carbon (2022).

Each was truncated to 30k characters, as in the course pipeline. The task text is v1 unchanged, so the documents are the only difference from the baseline. The condition was run once and compared building by building with run 0 of v1 and v3, which use the same chunks and order (`analysis/domain_study.py`).

| Condition | Coverage | Median abs log | Bias | RMSE |
|---|---|---|---|---|
| v1 (innate) | 17.8% | 0.519 | 0.72 | 81.2 |
| v1 + documents | 15.8% | 0.609 | 0.61 | 85.3 |
| v3 | 24.3% | 0.461 | 0.86 | 77.8 |

**Results: the documents made the estimates worse.**
- The median log error rose by 0.090 (Wilcoxon p < 0.001), the bias moved from 0.72 to 0.61, and only 35% of buildings got closer. The drop in coverage (−2.1 points) is not significant (p = 0.48).
- v3 beats the document condition on every metric (coverage +8.6 points, McNemar p = 0.011; log error −0.148, p < 0.001).

**Why.** The documents were read: 22% of answers cite them, mostly to justify the low end of a range ("per RDH", "CLF baselines support the lower end"). But they describe **current** lower-carbon products: HFO-blown spray foam, recent EPD baselines and modern glazing. The reference LCAs were modelled with the tool data of their assessment years.
- XPS mentions fell from 0.7% of answers to zero.
- The ratio for projects with XPS fell from 0.64 to 0.50.
- The ratio without XPS also fell, from 0.78 to 0.68.

Like v2, this shows that more domain text does not correct a blind spot; it can deepen it when the text describes a different product vintage than the reference models. What worked in v3 was a short table of sourced intensities together with an explicit note on the modelling convention.

## 9. Held-out evaluation

**No suitable external dataset.** We looked for an independent dataset with the same structure (element-level enclosure A1–A3 results plus early-stage features for North American buildings) and found none:
- The CLF WBLCA Benchmark v2 results probably share source models with the Benke et al. dataset.
- The open CarbEnMats / Global Buildings Database ([Zenodo](https://zenodo.org/records/8363895)) has more than 1,200 case studies, but only 172 of them report an envelope A1–A3 value, and all of those are European (Belgium 105, Netherlands 47, Finland 19, UK 1). Its "envelope" covers only openings and finishes; exterior walls and roofs are counted under structure. For those 172 buildings the envelope area, WWR and U-values are empty, and the number of storeys is given for only 12%. We checked the data and decided not to map it.
- The Mendeley "virtual building database" ([link](https://data.mendeley.com/datasets/znbp3szd75/1)) is synthetic.

We therefore held out part of this dataset.

**Split.** `analysis/make_split.py` (seed 226) assigns 30% of the projects to a test set (88) and 70% to a dev set (204). It is stratified on input features only: new construction vs renovation × climate group (cold zones 5–8, zone 4, warm zones 1–3, other). The two sets are similar in median truth (78.8 / 74.6 kgCO2e/m²). The test set has fewer projects with XPS (43% against 54%) and 2 of the 10 flagged incomplete ground truths.

**The split was assigned after the v1–v3 runs.** The error analysis behind v2 and v3 had therefore looked at aggregate patterns across all 292 buildings, including the test buildings. To check that this did not drive the prompt design, we re-ran every diagnostic on the dev set alone (`analysis/error_analysis_…_dev.md`). Every finding used to revise the prompt replicates on dev:

| Finding behind a prompt change | All 292 | Dev only (204) |
|---|---|---|
| v1 compression: log–log slope | 0.46 | 0.44 |
| v1 est/true for truth > 200 / < 25 | 0.28 / 1.58 | 0.28 / 1.59 |
| XPS share of enclosure A1–A3 GWP | 15.5% | 14.7% |
| v1 est/true, projects with XPS vs without | 0.67 vs 0.80 | 0.66 vs 0.77 |
| v1 est/(truth − XPS) | 0.84 | 0.80 |
| v1 cold zones vs warm zones | 0.65 vs 0.77 | 0.64 vs 0.71 |
| v1 envelope area given vs not | 0.81 vs 0.65 | 0.79 vs 0.65 |
| v1 answers mentioning XPS | 0.6% | 0.5% |
| Flagged incomplete ground truths, v1 est/true | 3.09 | 3.09 |
| v2 answers naming polyiso for the roof; median roof intensity | 89%; 35 | 89%; 35 |
| v2 per m² envelope estimate vs truth | 66.8 vs 86.7 | 68.1 vs 85.5 |
| v2 minor renovation est/true (v1 → v2) | 0.85 → 0.56 | 0.79 → 0.40 |

The same prompt revisions would therefore have followed from the dev set alone. Neither prompt contains per-building information or statistics computed from this dataset. The v3 reference values come from external EPDs and baselines.

**Test-set results (88 buildings, never used to choose between prompts):** `analysis/compare_…md`

| Prompt | ±20% coverage (95% CI) | RMSE | median APE | median abs log error | est/true geo-mean | CV across runs |
|---|---|---|---|---|---|---|
| v1 | 20.5% (13.3–30.0) | 74.1 | **36.4%** | **0.393** | 0.75 | 19.2% |
| v2 | 18.2% (11.5–27.5) | 75.7 | 43.4% | 0.511 | 0.66 | 15.2% |
| **v3** | **26.1% (18.1–36.2)** | **69.2** | 37.0% | 0.400 | **0.86** | **11.2%** |

| Test-set pair | Inside only first / only second | McNemar p | abs log error (Wilcoxon p) | Second closer |
|---|---|---|---|---|
| v1 vs v3 | 9 / 14 | 0.41 | 0.393 → 0.400 (p = 0.38) | 55% |
| v2 vs v3 | 11 / 18 | 0.27 | 0.511 → 0.400 (p = 0.002) | 62% |
| v1 vs v2 | 9 / 7 | 0.80 | 0.393 → 0.511 (p = 0.0002) | 34% |

**Reading the held-out results.**
- On the test set, v3 improves coverage by 5.6 points, RMSE by 4.9 kgCO2e/m², the bias (0.75 → 0.86) and consistency (CV 19.2% → 11.2%).
- Its typical error (median |log error|) is the same as v1's, and none of the v1–v3 differences is significant at n = 88.
- v3 is clearly better than v2 (Wilcoxon p = 0.002), and v2's regression against v1 also replicates on the test set (p = 0.0002).
- The test set has fewer XPS projects, which is where v3 gains most. v1 also happens to do better on test than on dev (0.393 against 0.476 median abs log error).

**Conclusion.** v3 is the best prompt on all, dev and test buildings for coverage, RMSE, bias and consistency. Its advantage in typical error over the plain baseline is small and is not statistically established on the held-out set. A larger or external test set is needed to settle it.

## 10. Feature study: which inputs does the model need?

**Question.** The baseline analysis showed that the error comes from assembly and material choices, which none of the inputs describe (Section 5.1). Does the model need all 48 features, or would early-design information be enough? This is the feature-study iteration suggested by the course team: the full input set against smaller envelope-relevant subsets.

**Design.** Prompt v3 is kept fixed. The buildings, seeds, chunks, model (Opus 5.5) and effort (medium) are the same as before; only the feature list changes, and the glossary is filtered to match. The three floor-area fields are in every set, because the task defines the unit with them. To limit token use, each condition was run **once (run 0)** and compared building by building with run 0 of v3 on all 48 features (`analysis/feature_study.py`, `analysis/feature_study.md`).

| Condition | Features | Contents |
|---|---|---|
| all (= v3) | 48 | every column of `buildings_metadata_LLM.xlsx` |
| early | 39 | all minus the LCA-derived fields (`lca_*`) and `mass_total`, i.e. design-stage information only |
| env | 15 | climate zone, state, use, project type, floor area, storeys, height, envelope area, WWR, wall and roof R-values, structure summary, IBC type |
| min | 10 | climate zone, use, project type, floor area, storeys, WWR, wall and roof R-values (proposal 6.1) |
| no-lca | 40 | all minus the 8 `lca_*` fields |
| no-mass | 47 | all minus `mass_total` |

`mass_total` is the sum of the reference LCA's own inventory mass (stages A–C), so it is not known at early design and partly encodes the answer. It correlates 0.53 with the true value. Prompts v2 and v3 also suggested using it for renovations.

Leave-one-group-out ablations for the other seven groups (site, code year, use type, size, geometry, thermal, structure) were prepared (`FEATURE_SETS`), but we stopped them to limit token use. 50 answers of `no-geometry` exist but are not analysed.

**Results (run 0, all 292 buildings; paired with "all").**

| Condition | Features | ±20% coverage | median abs log error | est/true geo-mean | RMSE | Δ abs log error vs all | Wilcoxon p | McNemar p |
|---|---|---|---|---|---|---|---|---|
| all | 48 | 24.3% | 0.461 | 0.86 | 77.8 | – | – | – |
| early | 39 | 21.6% | 0.462 | 0.88 | 81.2 | +0.001 | 0.13 | 0.30 |
| env | 15 | 19.9% | 0.463 | 0.93 | 80.6 | +0.001 | 0.33 | 0.085 |
| min | 10 | **25.3%** | 0.476 | 0.81 | **77.3** | +0.015 | 0.81 | 0.83 |
| no-lca | 40 | **25.3%** | **0.441** | 0.90 | 78.6 | −0.020 | 0.57 | 0.77 |
| no-mass | 47 | 22.6% | 0.452 | 0.85 | 79.2 | −0.009 | 0.92 | 0.56 |

On the test split (88 buildings), the same picture holds: min has 30.7% coverage against 28.4% for all, and no difference in log error is significant. Two coverage drops on test, early −8.0 points (p = 0.065) and env −10.2 points (p = 0.049), do not survive the multiple comparisons (5 conditions × 3 splits). Their log errors do not differ (p = 0.08 and 0.11).

**How large is the noise?** Running the same prompt again changes the result by about as much as any feature set does. Across the three v3 runs, single-run coverage was 24.3 / 24.3 / 22.3% and the median abs log error 0.461 / 0.436 / 0.454 (spread 0.025). For v1 the spreads were 3.4 points and 0.048. Every feature-set difference above lies within this run-to-run spread (`analysis/figures/feature_study.png`).

**Conclusions.**
1. **Ten early-design inputs are as good as all 48.** Climate zone, use, project type, floor area, storeys, WWR and the R-values give the same accuracy as the full set. The other 38 features add nothing measurable, which is consistent with Section 5.1: the missing information is the assembly, and no subset provides it. For the proposal's question this is the practical result. An LLM estimate at schematic design needs only the information a designer already has.
2. **The model does not depend on the leakage-prone fields.** Removing `mass_total`, or all LCA-derived fields, does not make the estimates worse; the no-lca condition is in fact marginally better. The v1–v3 results are therefore not an artefact of features that encode the reference LCA.
3. **Prompt content matters more than feature selection.** Moving from v2 to v3 changed the median abs log error by 0.137 and coverage by 10 points (Section 8.1). No feature set changed either by more than 0.020 or 4.5 points.

![Figure 10.1: Feature sets vs all 48 features; grey band is run-to-run noise](figures/feature_study.png)

## 11. Hotspot agreement

Does the model name the materials that dominate a building's enclosure carbon?

Method: `analysis/hotspot_agreement.py`. The answers are prose with no structured hotspot list, so we use a proxy:
- reference hotspots: the 3 largest of 11 design-level material categories in each building's enclosure A1–A3;
- LLM hotspots: the categories an answer mentions (keyword match).

Excluding the 10 incomplete references:

| Condition | Top-1 named | Top-3 recall | Chance at same count | Categories named per answer | Precision |
|---|---|---|---|---|---|
| Typical-building guess (insulation, glass, aluminum) | 71.6% | 61.1% | 27.3% | 3.0 | 60.4% |
| v1 | 81.4% | 77.1% | 51.4% | 5.7 | 42.0% |
| v2 | 93.3% | 89.7% | 67.5% | 7.4 | 36.9% |
| v3 | 94.6% | 89.7% | 60.5% | 6.7 | 41.1% |

- The answers are **building-specific**: for the 80 buildings whose top-1 hotspot is not one of the three common categories, v3 names it in 82.1% of cases, where the typical-building guess scores 0%.
- The answers are **not a ranked top 3**: they name 6.7 categories on average, and their precision (41%) is below that of the typical guess (60%). A prompt meant for hotspot screening should ask for a ranked top-3 explicitly.

## 12. Outliers and what the features can support

After v3 the coverage was still 25%, well below the 34–46% reported for the course's whole-building task. Before revising the prompt again we asked two questions of the data itself.

### 12.1 Outliers

We flag reference values with three rules. They use only the reference LCA and the features, never an LLM estimate, so the cleaned set does not depend on which buildings happen to be estimated well (`analysis/outliers.py`).

| Rule | Definition | Buildings |
|---|---|---|
| Incomplete | new construction with no fenestration GWP | 10 |
| Out of scope | the LCA's physical scope (`lca_phys_scope`) has no enclosure, so its enclosure total is incidental | 13 |
| Extreme | log value outside Tukey's fences (below 11.6 or above 472 kgCO2e/m²) | 18 |
| Any rule | | **30 (10.3%)** |

- Section 2.1 explains, building by building, what is wrong with each of the 30 reference values.
- All 13 out-of-scope buildings are renovations or tenant improvements, with values of 3–26.
- The cleaned set has 262 buildings (181 dev, 81 test).
- Every later result is reported on all 292 and on the cleaned set.

### 12.2 How much coverage can these features support?

Three reference points (`analysis/ceiling.py`):

| Estimator | All 292 | Cleaned 262 |
|---|---|---|
| Best constant, whole building A–C (course reference task) | 34.6% | – |
| Best constant, enclosure A1–A3 | 27.1% | 30.2% |
| Random forest, 48 features, cross-validated | 26.0% | 34.0% |
| Gradient boosting, 48 features, cross-validated | 28.4% | 34.0% |
| Random forest, scored on its training buildings | 55.8% | 60.7% |
| Prompt v1 | 19.5% | 19.8% |
| Prompt v3 | 25.0% | 26.7% |

- **One constant for every building** already covers 27% of the enclosure values and 35% of the whole-building values. The whole-building target is easier because its values are less spread out (standard deviation of the log value 0.66, against 0.98 for the enclosure).
- **A machine-learning model trained on this very dataset**, with all 48 features, reaches only 26–28% (all) and 34% (cleaned) in cross-validation, a few points above the constant.
- The same model scored on its own training buildings reaches 56–61%. That is memorisation, not prediction.

Two things follow:

1. v3 (25.0%) and v1 (19.5%) were both **below** the constant. The bottom-up take-off adds building-specific information but also noise.
2. The features support roughly 30–35% coverage on unseen buildings. A prompt that honestly reaches the low thirties is at the limit of the data; coverage far above that could only come from fitting the buildings that are scored.

## 13. Prompt v4 (final): literature take-off and benchmark

v4 gives the model a second source of evidence and tells it how to weigh the two. It was designed on the cleaned development set only; the test buildings were not used.

### 13.1 Design

**Two sources, 50% each.**

- **A, bottom-up (50%):** the v3 take-off, i.e. areas × likely assemblies × sourced component intensities.
- **B, benchmark by building use (50%):** benchmarking by use is standard practice (CLF Embodied Carbon Benchmark Report), but we found no independent source that gives enclosure values per m² of floor for each North American use. The published per-use values are analyses of this same dataset, so they include our test buildings. We therefore fill this gap with the median of the 181 cleaned development buildings (`results/benchmarks_dev.json`). Where an independent value exists it agrees: WBCSD and Arup's office cases give 84 kgCO2e/m² for A1–A5, about 78 for A1–A3, against our 79.

The model reports A and B, then a range centred on 0.5A + 0.5B.

**Where the numbers come from.** The literature supplies the component data: intensities, assembly priors, wall-area and WWR ratios, and the XPS rules. Typical values from the dataset fill only the gaps where we found no published number: the benchmark by use and the value for LCAs that did not assess the enclosure (both from the reference values of the development buildings), and the envelope-to-floor ratio by storey count (from the features; no published table exists).

| Use | n | B | Use | n | B |
|---|---|---|---|---|---|
| Education | 38 | 91 | Warehouse | 15 | 62 |
| Office | 32 | 79 | Healthcare | 9 | 79 |
| Multifamily | 27 | 54 | Public safety | 8 | 161 |
| Public assembly | 20 | 94 | Transport hub | 6 | 153 |
| Laboratory | 17 | 95 | Other uses | 9 | 85 |

**An attention order for the features.** Inside the take-off the prompt ranks the features:

1. Envelope quantity (about half): envelope area, or storeys, height and floor area when it is missing; WWR.
2. Assembly class (about a third): use, IBC type, structural system.
3. Insulation convention (the rest): climate zone, R-values, LCA software, assessment year, state or province.

It also tells the model to leave out the seismic, wind, grid, foundation, occupancy and code-year fields. In the random forest of Section 12.2, use and structure are the most informative groups, and no group changes the error by more than 0.02 when dropped.

**Out-of-scope rule.** If `lca_phys_scope` has no enclosure (E), the model reports 8 kgCO2e/m² (the development median of such buildings is 7.6).

**Feature-keyed literature facts.** A research subagent compiled 25 fact cards, each tied to a feature the model sees, from sources independent of the ground-truth dataset (`references/feature_keyed_facts.md`). The prompt uses the ones that give a number at a decision step:

- **Geometry:** a reported thermal envelope area includes the ground slab. Typical envelope-to-floor ratios are 2.1 for one storey, 1.1 for 2–5, 0.7 for 6–10 and 0.4–0.5 above (medians of the features themselves); wall area per m² of floor is 0.2–0.5 by archetype (PNNL / DOE prototypes).
- **Assembly priors by use:** schools, hospitals and hotels are mostly masonry veneer; large offices precast or curtain wall; warehouses metal panel or tilt-up; plus typical WWR by use.
- **Insulation convention:** HFC-blown XPS was banned from 2021 in Canada and five US states, and US-wide only from 2025; at R-30 legacy XPS is about 195 kgCO2e/m² of roof against about 18 for low-GWP XPS.
- **Facade type:** punched windows in panel cladding have about half the per-m² intensity of an all-curtain-wall facade (74 vs 138 in one same-tool comparison).

One card was left out: it describes a real building that may be among the 292.

The 22 external sources are technical reports, regulations, LCA-tool data cards and trade articles, not peer-reviewed papers; the prompt draws on nine of them. One statement in the prompt, that offices above about 10 storeys usually have unitized curtain wall, was seen only in search snippets and is marked unverified in that file.

### 13.2 Choosing the weights

The weights were searched offline, with v3's estimates standing in for the take-off (`analysis/weight_search.py`). Every weight was scored by repeated 5-fold cross-validation inside the cleaned development set.

| Round | What | Dev CV coverage |
|---|---|---|
| 1 | Take-off alone | 27.1% |
| 1 | Use benchmark alone | 33.1% |
| 1 | Geometry benchmark alone (one intensity per m² of envelope) | 25.4% |
| 2 | Take-off + use benchmark, take-off weight 0.3–0.7 | 33–36% |
| 3 | Adding the geometry benchmark | no gain |
| 4 | Ridge benchmark on 11 feature groups | 30.4% |
| 4 | Per-feature correction factors on the take-off | 26.5% |

We chose equal weights and no extra factor (35.4% in development cross-validation). The surface is flat between 0.3 and 0.7, so the exact weight is not critical, and more elaborate fits did worse in cross-validation.

### 13.3 Results

v4 was run three times on all 292 buildings with the same chunks as v1–v3 (`analysis/v4_study.py`). Constant = 85 kgCO2e/m² (median of the cleaned development set).

| Estimator | All 292 | Test 88 | Cleaned 262 | Cleaned test 81 | Median abs log | Bias | RMSE | CV |
|---|---|---|---|---|---|---|---|---|
| Constant | 24.3% | 28.4% | 27.1% | 30.9% | 0.436 | 1.26 | 78.6 | – |
| v1 | 19.5% | 20.5% | 19.8% | 21.0% | 0.456 | 0.75 | 79.7 | 19.0% |
| v3 | 25.0% | 26.1% | 26.7% | 27.2% | 0.426 | 0.86 | 76.0 | 12.5% |
| **v4** | **32.2%** | **35.2%** | **34.7%** | **37.0%** | **0.370** | **0.98** | **73.0** | **5.3%** |

The last four columns are for all 292 buildings.

![Figure 13.1: Left: coverage of v1, v3 and v4 (95% CI) against the best constant and the cross-validated machine-learning ceiling. Right: coverage when v4's two sources are recombined with other weights.](figures/fig_v4.png)

**Accuracy.**

- v4 covers 32.2% of all buildings (CI 27.1–37.8%) and 34.7% of the cleaned set. That is 7.2 points above v3, and the gain is significant (McNemar p = 0.035; Wilcoxon on log error p < 0.001). v4 is closer than v3 for 61% of buildings.
- It is the first prompt above the constant (24.3%; McNemar p = 0.025), and it matches the machine-learning ceiling of Section 12.2.
- The bias is gone (0.98), and run-to-run variation fell from 12.5% to 5.3%.

**Held-out buildings.** The benchmark never saw the 88 test buildings. On them v4 covers 35.2% against 26.1% for v3 and 20.5% for v1. With 88 buildings only the comparison with v1 is significant (p = 0.035); against v3 the direction is the same but p = 0.24 for coverage and 0.059 for the log error.

**The combination is what works.** On the test set the take-off alone covers 25.0% and the benchmark alone 25.0%, both below the constant (28.4%); their average covers 35.2%. Recombining v4's own A and B with other weights puts the best take-off weight at 0.4–0.5, as the offline search predicted.

**The model followed the rule.** All 876 answers report a range centred on 0.5A + 0.5B. The out-of-scope rule was applied in 41 answers, 39 of them correctly (all 13 out-of-scope buildings in all three runs).

**What it costs.** v4 gains by leaning on the reference class, so it is more compressed than v3: the log–log slope falls from 0.59 to 0.36. Buildings between 50 and 100 are now unbiased (0.97), but buildings below 25 are overestimated 2.7× (v3: 1.5×), and buildings above 200 are estimated at 0.32 (v3: 0.38). v4 is the better estimator for a typical building and the worse one for an unusual building.

**What the literature facts did.** They did not change the take-off's error: v4's bottom-up value has the same median log error as v3 (0.424 vs 0.426, p = 0.65), and its values are about 11% lower. The facts made the reasoning more specific (areas split into roof, slab and wall; cladding chosen by use) without making it more accurate. The accuracy gain comes from the benchmark.

## 14. Fitted variants (v5, wb6) and the whole building (wb5)

We also built prompts whose tables are fitted to the reference data as closely as possible. Both are **in-sample by design**: their tables were fitted on the same reference values they are scored on. Their coverage shows how far an LLM can be steered toward a known dataset, not how well it generalises; v4 (Section 13) remains the held-out result.

### 14.1 Prompt v5 (enclosure)

**Design.** v5 keeps v4's take-off (Step A) and changes the rest (`analysis/fit_v5_tables.py`, `results/v5_tables.json`):

- **Calibration factor K.** The take-off is multiplied by the median ratio of reference value to v4's take-off, by primary use and by whether the envelope area is given (K from 0.88 to 1.81, overall 1.31). When the envelope area is missing, take-offs are lower and K is larger, as the error analysis found.
- **Benchmark B** by primary use and storeys, for example 131 kgCO2e/m² for one-storey offices, 71 for high-rise multifamily and 196 for 2–5-storey transport hubs.
- **FINAL = 0.5 × K × A + 0.5 × B**; out-of-scope LCAs keep the rule of v4.

Both tables were fitted on all 262 cleaned buildings. Among the designs we simulated with v4's own take-off, this one held up best when the take-off was re-sampled (tables fitted on two runs, scored on the third).

**Answer-guided literature.** We searched for published passages whose numbers agree with the fitted values, so that the prompt could quote them (`references/answer_guided_passages.md`).

- No peer-reviewed paper reports archetype-level enclosure values close to the targets. The closest numbers come from reports derived from the same dataset (CLF calculator documentation, CLF Embodied Carbon Benchmark Report) and from industry studies (WBCSD & Arup 2021, BDP Quadrangle 2024).
- Peer-reviewed support exists only for the direction of the calibration: a complete inventory gives 18–42% higher results than a typical detailed LCA (Zimmermann et al. 2019), and process LCAs underestimate by up to 50% (Heinonen et al. 2016, Building and Environment).

The prompt quotes these passages next to its tables, but the numbers it applies are the fitted ones.

**Results** (3 runs, same chunks as v1–v4; `analysis/v5_study.py`):

| Estimator | All 292 | Cleaned 262 | Median abs log | Bias | CV |
|---|---|---|---|---|---|
| v4 | 32.2% | 34.7% | 0.370 | 0.98 | 5.3% |
| **v5 (in-sample)** | **35.6%** | **38.5%** | **0.320** | 1.07 | 5.0% |

- v5 coverage on all buildings: CI 30.3–41.3%.
- The model applied the tables in 99.8–100% of answers.
- Against v4, coverage rises by 3.4 points (McNemar p = 0.17) and the log error falls (p = 0.004). Both gains are in-sample.
- Small enclosures are still overestimated (2.9× below 25), and large ones underestimated (0.36× above 200).

![Figure 14.1: Enclosure A1–A3, every building in the course's band format: one row per building, sorted by the reference value (dots); bar = estimate ±20%; green when the reference lies inside the band. Left: v4 (32.2%). Right: v5, fitted (35.6%, in-sample).](figures/fig_bands_enclosure.png)

### 14.2 The whole building (A–C)

The course reference results (34–46% coverage) are for the whole-building A–C intensity. To compare, we applied the same approach to that target (prompt wb5; `analysis/fit_wb_tables.py`, `analysis/wb_study.py`). It combines three sources:

- **A**, the model's own estimate, element group by element group (20%);
- **M**, a mass route (50%): `mass_total` per m² of floor times a fitted carbon factor per kg of material (0.37 for concrete, 0.49 for steel and 0.47 for wood structures; 0.68 and 1.49 kgCO2e/kg for LCAs without substructure or without structure);
- **B**, a benchmark by primary use and structural material (30%).

The weights were chosen with a simulated take-off, because no whole-building estimates of the model existed yet. The prompt was run once.

| Estimator | Coverage, all 292 |
|---|---|
| Best constant (414 for every building) | 34.6% |
| Course reference: innate (Gemini, 10 runs) | 34.2% |
| Course reference: domain (papers) | 45.2% |
| Course reference: domain + ontology | 45.9% |
| Model's own estimate only (A) | 44.5% |
| Mass route only (M) | 50.3% |
| Benchmark only (B) | 45.5% |
| wb5: 0.2 A + 0.5 M + 0.3 B (in-sample) | 53.4% |
| **wb6: 0.9 M′ + 0.1 A, kept inside the typical range (in-sample; Section 14.3)** | **60.3%** |
| Random forest on the 48 features, cross-validated | 57.2% |

**Held-out.** With F and B refitted on the development buildings only and the estimate recomputed from each answer's own A (`analysis/wb_heldout.py`), wb5 covers **56.8%** of the 88 held-out buildings. The model's own estimate alone covers 46.6%, the mass route 43.2%, the benchmark 42.0% and one constant (the development median, 441) 36.4%: the combination beats each of its parts.

**Results with the printed tables.** wb5 covers 53.4% of all buildings (156 of 292; CI 47.7–59.1%) and 55.9% without the 13 extreme values, with no bias (1.04). The model applied all three steps in 100% of answers. Three caveats:

- With the printed tables the result is in-sample; the held-out numbers are above.
- `mass_total` is the inventory mass of the reference LCA itself, so it is not known at early design, and it does most of the work.
- The model's own estimate was written in the same answer as M and B, so its 44.5% may be anchored by them.

**Why the whole building is easier.** Its values are less spread out (standard deviation of the log value 0.66, against 0.98 for the enclosure). Moreover, `mass_total` nearly fixes the whole-building result: carbon per kg varies with a log standard deviation of only 0.46. For the enclosure, the inventory mass of the whole building says little, which is why the same approach reaches 35.6% there and 53.4–60.3% for the whole building.

![Figure 14.2: Whole building A–C, every building sorted by reference value. Left: the model's own estimate only (44.5% of all 292; 46.6% held-out). Right: wb5, combining the own estimate, the mass route and the benchmark (53.4% of all 292 with the printed tables; 56.8% of the held-out buildings with development tables).](poster/figs/poster_bands_wholebuilding.png)

### 14.3 wb6 (V6): keeping the extremes on the curve

In wb5's band figure (Figure 14.2) the highest values are underestimated and the lowest overestimated: the log–log slope of estimate on reference is 0.59. Splitting wb5 into its sources shows why:

- For the 15% of buildings with the highest reference values, the model's own estimate is 0.57 times the reference and the benchmark 0.61 times; the mass route is 0.86 times.
- For the lowest 15%, the benchmark overestimates 1.7 times.

The benchmark and the own estimate pull every building toward the average; only the mass route keeps the spread. wb6 (`analysis/fit_wb6_tables.py`, `analysis/wb6_study.py`) therefore:

- **drops the benchmark** by use and structure;
- **calibrates the mass route** with two tables: a carbon factor per kg by structural system (`str_sys_summary`) × use (0.24–0.59 kgCO2e/kg) and a regional factor (0.84–1.08). M′ = mass intensity × F × K;
- **tells the model the typical range** for the building's mass intensity band: the typical (median) result and the 5th–95th percentile range, in eight bands, e.g. 1,600–2,000 kg/m²: typical 656, range 315–896 kgCO2e/m². The prompt states that heavy buildings should not be pulled down toward the average, nor light ones up;
- takes **FINAL = 0.9 M′ + 0.1 A** and moves it to the nearest end of the typical range if it falls outside.

The design was chosen offline with wb5's evidence lines, then run once (292 buildings, Opus 5.5, medium effort).

| wb5 vs wb6 (in-sample, one run each) | wb5 | wb6 |
|---|---|---|
| Coverage, all 292 | 53.4% | **60.3%** |
| Coverage without the 13 extremes | 55.9% | 62.7% |
| Log–log slope (1 = no pull toward the average) | 0.59 | 0.81 |
| Lowest 15% of references inside the band | 29.5% | 47.7% |
| Highest 15% of references inside the band | 31.8% | 61.4% |
| Median estimate / reference, reference below 250 | 1.49 | 1.12 |
| Median estimate / reference, reference 700 or more | 0.76 | 0.93 |
| Median abs log error | 0.182 | 0.152 |
| Bias (geometric mean estimate / reference) | 1.04 | 1.00 |

**Results.** wb6 covers 60.3% of all buildings (176 of 292; CI 54.6–65.7%), 6.9 points more than wb5: 66 buildings move into the band and 46 out (McNemar p = 0.07).

- The slope rises from 0.59 to 0.81. The share of the highest 15% inside the band rises from 31.8% to 61.4%, and of the lowest 15% from 29.5% to 47.7%.
- The model applied the tables in 100% of answers: M′ within 5% of the table value, the range centred on the combination, and the typical-range rule applied to all 27 buildings that needed it.
- Its own estimate alone remains compressed (slope 0.65; none of the highest 15% inside), which is why it gets only 10%.

Two caveats:

- **The gain is mostly fitting.** With the tables fitted on the development set only, the same arithmetic on the run's evidence lines covers 52.3% of the 88 test buildings, against 63.6% in-sample (wb5: 61.4%).
- **The typical range costs a few buildings whose inventory mass is incomplete.** Two major renovations with reference values near 400 kgCO2e/m² are held at the lowest range end, 126.

**The enclosure does not follow.** Stretching v5's estimates, or giving more weight to its calibrated take-off, steepens the curve but lowers coverage from 35.6% to 29–34%. Finer calibration tables add at most 3 points and barely change the slope (0.39 to 0.41). The enclosure has no feature that, like the inventory mass, fixes the scale of the result: the rank correlation of v5 with the reference is 0.60, against 0.79 for wb5. A feasibility check (`analysis/enclosure_v6_feasibility.md`) shows why. v5's misses sit inside every use, structure and storey group, not in particular groups. The top 20% are high mainly because of HFC-blown XPS insulation (38% of their excess) and aluminium curtain wall (18%), which no feature predicts (AUC at most 0.73, against 0.86–0.88 for the inventory mass of the whole building). Every simulated typical-range design stays within 2 points of v5, so an enclosure V6 was not run.

![Figure 14.3: Whole building A–C: wb5 (left, 53.4%) against wb6 (right, 60.3%), both in-sample. wb5 pulls every building toward the average: the highest values are underestimated and the lowest overestimated (slope 0.59). wb6 rests on the mass route and keeps the estimate inside the typical range for the building's mass, so the bands follow the reference curve at both ends (slope 0.81).](figures/fig_bands_wholebuilding_wb6.png)

## 15. Limitations and next steps

- **Missing assembly information.** No feature describes the wall assembly, so a ceiling on accuracy remains whatever the prompt says. Adding assembly type to the inputs, as the proposal intended (section 6.1), is the most promising change.
- **Subagents vs. API calls.** Answers within one task file share a context, so they are not as independent as separate API calls. In v3 run 2, 162 buildings were answered in continuation tasks after a container restart (Section 8.1).
- **Held-out split assigned after the runs.** The dev-only replication (Section 9) shows that the prompt design did not depend on the test buildings. Even so, only a dataset the prompts have never been checked against can fully rule out overfitting.
- **Statistical power.** With 3 runs, the v3-vs-v1 gain is borderline on all 292 buildings (McNemar p = 0.085) and not significant on the 88 test buildings (p = 0.41). More runs per building or more buildings would settle it.
- **Feature study with one run.** Each feature condition was run once, and 7 of the 9 leave-one-group-out ablations were stopped to limit token use. The conclusion "no feature set matters" rests on differences that lie within the run-to-run spread; it is a null result, not proof that the features are irrelevant.
- **Functional unit.** Results are per m² of floor area, not per m² of wall, and the enclosure includes windows, doors and roofs.
- **Ground-truth quality.** It is uneven: 10 projects are flagged, and tool data vintages differ (HFC XPS).
- **Hotspot agreement is a proxy.** It is based on whether an answer mentions a material category, not on a ranked top 3.
- **The document condition was run once,** with four documents truncated to 30k characters; other documents could behave differently.
- **v5, wb5 and wb6 are in-sample.** Their tables and literature passages were chosen with the reference values they are scored on. wb5 and wb6 were run once each and rely on `mass_total`, which is not known at early design. With its tables fitted on the development set only, wb6 covers 52.3% of the 88 test buildings, against 63.6% in-sample.
- **Half of v4 is a statistical benchmark.** Half of a v4 estimate is a group median from the same dataset. Its development-set numbers are partly in-sample, the test-set numbers are the fair ones, and on another building stock the benchmark table would have to be refitted.
- **Coverage favours central values.** One constant already covers a quarter of the buildings, so coverage should be read against that constant.
- **Model dependence.** Results depend on the model and its version (Claude Opus 5.5, effort medium).
- **Next steps:**
  - evaluate the final prompt on an external dataset or a new project set (e.g. map the CarbEnMats/GBDB enclosure fields to this feature set);
  - add assembly-type inputs (cladding, insulation type, glazing system), the information the feature study shows is missing;
  - finish the remaining leave-one-group-out ablations (`FEATURE_SETS` in `experiment_config.py`, already prepared);
  - test domain context with CLF Material Baselines and EPDs;
  - extend to 10 runs per building (the proposal protocol), with seeds 1003–1009.

## Appendix A. Prompts

See [`appendix_prompts.md`](appendix_prompts.md): system prompt, shared context, task texts v1, v2, v3, **v4 (final enclosure prompt, best held-out)**, v5 (fitted variant, in-sample), **wb5 (final whole-building prompt)** and wb6 (fitted variant, in-sample), an example building block, and the subagent instruction template.

## Appendix B. Reproduction

```bash
python GWP-calculation/sum_gwp.py
```

```bash
python GWP-calculation/enclosure_breakdown.py
```

```bash
python subagent_runs.py prepare --run-name 20261104_prompt-v3 --runs 3 --model-label "claude-opus-5-5 (Claude Code subagent)" --effort medium
```

Then start one Claude Code subagent per `results/<run>/subagent/tasks/*.instructions.txt` (model Opus, effort medium), and collect the answers:

```bash
python subagent_runs.py collect --run-name 20261104_prompt-v3
```

```bash
python LLM-data-cleaning.py 20261104_prompt-v3
```

```bash
python make_fig1_bands.py 20261104_prompt-v3
```

```bash
python summarize_run.py 20261104_prompt-v3
```

```bash
python analysis/error_analysis.py 20261104_baseline-innate 20261104_prompt-v2 20261104_prompt-v3
```

```bash
python analysis/make_split.py
```

```bash
python analysis/compare_runs.py 20261104_baseline-innate 20261104_prompt-v2 20261104_prompt-v3
```

```bash
python analysis/error_analysis.py --split dev 20261104_baseline-innate 20261104_prompt-v2 20261104_prompt-v3
```

```bash
python analysis/feature_study.py
python analysis/outliers.py; python analysis/ceiling.py
python analysis/weight_search.py        # benchmarks and evidence weights, development set only
# set PROMPT_VERSION = "v4" in experiment_config.py, then prepare / run / collect as above
python analysis/v4_study.py 20261116_prompt-v4
python analysis/fit_v5_tables.py; python analysis/v5_study.py 20261116_prompt-v5                 # PROMPT_VERSION = "v5"
python analysis/fit_wb_tables.py; python analysis/wb_study.py 20261116_wholebuilding-wb5         # PROMPT_VERSION = "wb5"
python analysis/fit_wb6_tables.py; python analysis/wb6_study.py 20261116_wholebuilding-wb6       # PROMPT_VERSION = "wb6"
```

```bash
python report/make_prompt_appendix.py
```

Feature-study runs are prepared with `--feature-set <name> --runs 1`. Interrupted runs can be continued with `python subagent_runs.py resume --run-name <run> [--runs 0]`.
