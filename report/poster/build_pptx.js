// build_pptx.js - the conference poster as an editable one-slide PowerPoint (48 x 36 in), three columns.
// Text, tables, the method diagram and shapes are native; figures are 300-dpi PNGs from
// report/poster/make_poster_figures.py (and fig_composition from report/make_figures.py).
// The prompts are not on the poster: they are printed separately (report/poster/prompt_handout.pdf).
// Logos: Stanford (identity.stanford.edu art sheet) and CEE lockup (cee.stanford.edu), white versions.
// Run: NODE_PATH=<dir with pptxgenjs,jszip> PPTX_SKILL=<pptx skill dir> node report/poster/build_pptx.js
const path = require("path");
const fs = require("fs");
const pptxgen = require("pptxgenjs");
const SKILL = process.env.PPTX_SKILL || "";
const FIG = path.resolve(__dirname, "../figures");
const PFIG = path.resolve(__dirname, "figs");
const ASSET = path.resolve(__dirname, "assets");

const THEME = { name: "Stanford Cardinal", headFontFace: "Cambria", bodyFontFace: "Arial",
  colors: { dk1: "1A1A1A", lt1: "FFFFFF", dk2: "4D4F53", lt2: "F4F1EE", accent1: "8C1515", accent2: "B1040E",
            accent3: "2A78D6", accent4: "EDA100", accent5: "175E54", accent6: "820000", hlink: "8C1515", folHlink: "820000" } };
const VC = { v1: "2A78D6", v2: "EDA100", v3: "E04F39", v4: "175E54", v5: "8C1515", D: "8F8C87", WB: "4D4F53" };

const W = 48, H = 36, M = 0.9, GAP = 0.8, HEAD = 6.1, TOP = HEAD + 0.55, LIMIT = H - 0.95;
const COLW = (W - 2 * M - 2 * GAP) / 3;
const BODY = 30, CAP = 22, H2 = 58, H3 = 34;

const pres = new pptxgen();
pres.defineLayout({ name: "POSTER", width: W, height: H });
pres.layout = "POSTER";
pres.theme = { headFontFace: THEME.headFontFace, bodyFontFace: THEME.bodyFontFace };
pres.title = "LLM embodied-carbon estimates - CEE226 poster";
pres.author = "CEE226 Group 8";
const C = pres.SchemeColor;
const slide = pres.addSlide();
slide.background = { color: "FFFFFF" };

// ---- helpers -------------------------------------------------------------------------
function pngSize(file) { const b = fs.readFileSync(file); return [b.readUInt32BE(16), b.readUInt32BE(20)]; }
function runs(s, base = {}) {             // "**bold** text" -> text runs
  return s.split(/(\*\*[^*]+\*\*)/).filter(Boolean).map(p => {
    const b = p.startsWith("**");
    return { text: b ? p.slice(2, -2) : p, options: { ...base, bold: b || !!base.bold } };
  });
}
function lines(text, fs, w) {             // rough line count for Arial at size fs in a box w inches wide
  const perLine = Math.floor((w * 72) / (fs * 0.53));
  return text.split("\n").reduce((n, p) => n + Math.max(1, Math.ceil(p.replace(/\*\*/g, "").length / perLine)), 0);
}
const cols = [0, 1, 2].map(i => ({ x: M + i * (COLW + GAP), y: TOP }));

function h2(c, t) {
  slide.addShape(pres.shapes.RECTANGLE, { x: c.x, y: c.y, w: COLW, h: 0.12, fill: { color: C.accent1 }, line: { color: C.accent1, width: 0 }, objectName: "rule " + t });
  slide.addText(t, { x: c.x, y: c.y + 0.2, w: COLW, h: 0.95, fontFace: THEME.headFontFace, fontSize: H2, bold: true,
    color: C.accent1, margin: 0, valign: "top", isTextBox: true, objectName: "h2 " + t });
  c.y += 1.3;
}
function h3(c, t) {
  const h = lines(t, H3, COLW) * H3 * 1.2 / 72;
  slide.addText(t, { x: c.x, y: c.y, w: COLW, h, fontSize: H3, bold: true, color: C.text1, margin: 0, valign: "top", isTextBox: true });
  c.y += h + 0.12;
}
function para(c, t, fs = BODY, color = C.text1, w = COLW, x = c.x) {
  const h = lines(t, fs, w) * fs * 1.25 / 72 + 0.1;
  slide.addText(runs(t), { x, y: c.y, w, h, fontSize: fs, color, margin: 0, valign: "top", isTextBox: true, lineSpacingMultiple: 1.05 });
  c.y += h + 0.18;
  return h + 0.18;
}
function bullets(c, items, numbered = false, fs = BODY, w = COLW, x = c.x) {
  const y0 = c.y;
  items.forEach((it, i) => {
    const h = lines(it, fs, w - 0.45) * fs * 1.25 / 72 + 0.08;
    const bullet = numbered ? { type: "number", numberStartAt: i + 1 } : { indent: 26 };
    slide.addText(runs(it, { fontSize: fs, color: C.text1 }), { x, y: c.y, w, h, margin: 0, valign: "top",
      bullet, isTextBox: true, lineSpacingMultiple: 1.05 });
    c.y += h + 0.12;
  });
  c.y += 0.1;
  return c.y - y0;
}
function image(c, file, cap, alt, scale = 1, dir = PFIG, w0 = COLW, x0 = c.x) {
  const [pw, ph] = pngSize(path.join(dir, file));
  const w = w0 * scale, h = w * ph / pw;
  slide.addImage({ path: path.join(dir, file), x: x0 + (w0 - w) / 2, y: c.y, w, h, altText: alt, objectName: file });
  c.y += h + 0.1;
  if (cap) para(c, cap, CAP, C.text2, w0, x0);
  else c.y += 0.15;
}
function stats(c, items, cardH = 2.3) {
  const w = (COLW - 0.3 * (items.length - 1)) / items.length;
  items.forEach(([big, small], i) => {
    const x = c.x + i * (w + 0.3);
    slide.addShape(pres.shapes.RECTANGLE, { x, y: c.y, w, h: cardH, fill: { color: C.background2 }, line: { color: C.background2, width: 0 } });
    slide.addText(big, { x: x + 0.25, y: c.y + 0.12, w: w - 0.5, h: 1.05, fontFace: THEME.headFontFace, fontSize: 80, bold: true, color: C.accent1, margin: 0, isTextBox: true });
    slide.addText(small, { x: x + 0.25, y: c.y + 1.2, w: w - 0.5, h: cardH - 1.3, fontSize: 23, color: C.text2, margin: 0, valign: "top", isTextBox: true });
  });
  c.y += cardH + 0.3;
}
function callout(c, t) {
  const h = lines(t, 32, COLW - 0.7) * 32 * 1.25 / 72 + 0.6;
  slide.addShape(pres.shapes.RECTANGLE, { x: c.x, y: c.y, w: COLW, h, fill: { color: C.accent1 }, line: { color: C.accent1, width: 0 } });
  slide.addText(runs(t, { color: C.background1 }), { x: c.x + 0.35, y: c.y + 0.3, w: COLW - 0.7, h: h - 0.6, fontSize: 32, margin: 0, valign: "middle", isTextBox: true });
  c.y += h + 0.3;
}
function table(c, rows) {
  const data = rows.map((r, i) => r.map((cell, j) => ({
    text: cell,
    options: { fontSize: i === 0 ? 22 : 26, bold: i === 0 || r[0].startsWith("v4"), align: j === 0 ? "left" : "right",
      color: i === 0 ? C.text2 : (r[0].startsWith("v4") ? C.accent1 : C.text1),
      border: [{ type: "none" }, { type: "none" }, { pt: i === 0 ? 3 : 1.5, color: i === 0 ? "4D4F53" : "D9D6D0" }, { type: "none" }],
      margin: [6, 6, 6, 6] } })));
  data.slice(1).forEach((r, i) => {          // coloured dot per version
    const key = rows[i + 1][0].slice(0, 2);
    r[0].text = [{ text: "● ", options: { color: VC[key], fontSize: 26 } }, { text: rows[i + 1][0], options: { fontSize: 26, bold: key === "v4", color: key === "v4" ? C.accent1 : C.text1 } }];
  });
  const cw = [5.6, 2.05, 1.8, 2.05, 1.45, 1.92];
  slide.addTable(data, { x: c.x, y: c.y, w: COLW, colW: cw, rowH: 0.62 });
  c.y += 0.62 * rows.length + 0.3;
}

// ---- diagram primitives ---------------------------------------------------------------
function rbox(x, y, w, h, fill, line = null, name = "box") {
  slide.addShape(pres.shapes.ROUNDED_RECTANGLE, { x, y, w, h, rectRadius: 0.12, fill: { color: fill },
    line: line ? { color: line, width: 2.5 } : { color: fill, width: 0 }, objectName: name });
}
function tx(x, y, w, h, content, o = {}) {
  slide.addText(typeof content === "string" ? runs(content, { fontSize: o.fs || 20, color: o.color || C.text1, bold: !!o.bold, italic: !!o.italic }) : content,
    { x, y, w, h, margin: 0, valign: o.valign || "middle", align: o.align || "left", isTextBox: true, fontFace: o.face,
      lineSpacingMultiple: o.ls || 1.0, objectName: o.name || "label" });
}
// straight horizontal or vertical segment from (x1,y1) to (x2,y2); head at the (x2,y2) end if head is true
function seg(x1, y1, x2, y2, { color = "4D4F53", width = 3, head = false, dash = null } = {}) {
  const lineOpt = { color, width };
  if (dash) lineOpt.dashType = dash;
  const fwd = x2 > x1 || y2 > y1;
  if (head) lineOpt[fwd ? "endArrowType" : "beginArrowType"] = "triangle";
  slide.addShape(pres.shapes.LINE, { x: Math.min(x1, x2), y: Math.min(y1, y2), w: Math.abs(x2 - x1), h: Math.abs(y2 - y1),
    line: lineOpt, objectName: "connector" });
}
function node(cx, cy, r, color, label) {
  slide.addShape(pres.shapes.OVAL, { x: cx - r, y: cy - r, w: 2 * r, h: 2 * r, fill: { color }, line: { color: "FFFFFF", width: 3 },
    objectName: "node " + label });
  tx(cx - r, cy - r, 2 * r, 2 * r, label, { fs: 24, bold: true, color: "FFFFFF", align: "center", name: "node label " + label });
}

// ---- header --------------------------------------------------------------------------
slide.addShape(pres.shapes.RECTANGLE, { x: 0, y: 0, w: W, h: HEAD, fill: { color: C.accent1 }, line: { color: C.accent1, width: 0 }, objectName: "header" });
const [lw, lh] = pngSize(path.join(ASSET, "stanford_white.png"));
const sw = 7.2, sh = sw * lh / lw;
slide.addImage({ path: path.join(ASSET, "stanford_white.png"), x: M, y: 0.5, w: sw, h: sh, altText: "Stanford University logo" });
const [cw0, ch0] = pngSize(path.join(ASSET, "cee_white.png"));
const cw_ = 8.2, ch_ = cw_ * ch0 / cw0;
slide.addImage({ path: path.join(ASSET, "cee_white.png"), x: W - M - cw_, y: (HEAD - ch_) / 2, w: cw_, h: ch_, altText: "Stanford Civil and Environmental Engineering logo" });
slide.addText("Can an LLM estimate the embodied carbon of a building enclosure?", { x: M, y: 0.5 + sh + 0.25, w: W - 2 * M - cw_ - 1.2, h: 1.5,
  fontFace: THEME.headFontFace, fontSize: 86, bold: true, color: C.background1, margin: 0, valign: "top", isTextBox: true, fit: "none" });
slide.addText([{ text: "Error analysis and prompt design for early-stage estimates on 292 North American buildings: enclosure A1–A3 and whole building A–C", options: { fontSize: 38, breakLine: true } },
  { text: "George Zheng · Zixuan Zhao · Heshan Chen · Fei Cheng · Jamie Liu   |   CEE226 · Group 8 · Fall 2026", options: { fontSize: 32 } }],
  { x: M, y: 0.5 + sh + 1.85, w: W - 2 * M - cw_ - 1.2, h: 1.3, color: C.background1, margin: 0, valign: "top", isTextBox: true });

// ---- column 1: question, data, method ----------------------------------------------------
let c = cols[0];
h2(c, "Question");
para(c, "Envelope choices lock in much of a building's embodied carbon at schematic design, before any LCA exists. Can an LLM, given only 48 early-stage features, estimate the **enclosure's cradle-to-gate (A1–A3) embodied carbon**, and that of the **whole building (A–C)**? Which prompt design makes it better?", 28);
h2(c, "Data & ground truth");
bullets(c, ["292 US/Canadian projects (Benke et al., Sci. Data 2025): 928k material rows and 48 early-stage features each.",
  "Ground truth: OmniClass **Shell – Enclosure**, stage **A1–A3**, kgCO₂e per m² floor (median 78, range 0.5–514). HFC-blown XPS insulation alone is 15.5% of it.",
  "**30 outliers removed (10.3%)**, by rules on the reference data only: 13 LCAs that never assessed the enclosure; 11 new buildings with no or almost no glass modelled; 5 renovations that touched little of it; 1 re-cladding divided by a small floor area. No prompt hits more than 5 of them."],
  false, 27);
h2(c, "Method: one loop per prompt version");
drawMethod(c.x, c.y, COLW, LIMIT - c.y);
c.y = LIMIT;

function drawMethod(x0, y0, w, hAvail) {
  // Part A: the loop that every version goes through
  tx(x0, y0, w, 0.5, "**Every version is one turn of this loop**", { fs: 26, color: C.text1 });
  const by = y0 + 0.65, bh = 2.25, gapA = 0.5, bw = (w - 3 * gapA) / 4;
  const steps = [["① Prompt vN", "task text + 48 features + feature glossary"],
    ["② Run", "Claude Opus 5.5 subagents · 292 buildings × 3 runs · task file only"],
    ["③ Score", "range midpoint vs reference LCA · ±20% coverage, bias, slope"],
    ["④ Diagnose", "read 876 reasoning texts · errors by feature and material"]];
  steps.forEach(([t, s], i) => {
    const x = x0 + i * (bw + gapA);
    rbox(x, by, bw, bh, i === 3 ? "8C1515" : "F4F1EE", i === 3 ? null : "8C1515", "loop step " + (i + 1));
    tx(x + 0.18, by + 0.12, bw - 0.36, 0.6, t, { fs: 25, bold: true, color: i === 3 ? "FFFFFF" : C.accent1, valign: "top" });
    tx(x + 0.18, by + 0.75, bw - 0.36, bh - 0.85, s, { fs: 18.5, color: i === 3 ? "FFFFFF" : C.text1, valign: "top", ls: 1.05 });
    if (i < 3) seg(x + bw + 0.04, by + bh / 2, x + bw + gapA - 0.04, by + bh / 2, { color: "8C1515", width: 4.5, head: true });
  });
  const ry = by + bh + 0.65, x1c = x0 + bw / 2, x4c = x0 + 3 * (bw + gapA) + bw / 2;
  seg(x4c, by + bh, x4c, ry, { color: "8C1515", width: 4.5 });
  seg(x4c, ry, x1c, ry, { color: "8C1515", width: 4.5 });
  seg(x1c, ry, x1c, by + bh + 0.04, { color: "8C1515", width: 4.5, head: true });
  rbox(x0 + w / 2 - 3.6, ry - 0.33, 7.2, 0.66, "FFFFFF", null, "loop label bg");
  tx(x0 + w / 2 - 3.6, ry - 0.33, 7.2, 0.66, "change one thing, run again", { fs: 24, italic: true, bold: true, color: C.accent1, align: "center" });

  // Part B: what each turn changed
  const yB = ry + 0.6;
  tx(x0, yB, w, 0.5, "**What each turn changed** (share within ±20% on 88 held-out buildings; all 292 in small print)", { fs: 25, color: C.text1 });
  const rows = [
    { k: "v1", t: "**Plain prompt**, innate knowledge", s: "Found: all pulled toward ~55 · HFC-XPS never considered · envelope area guessed", v: "20.5%", a: "19.5%" },
    { k: "v2", dead: true, t: "**+ scope, step-by-step take-off, named materials**", s: "Advice repeated but not applied: dropped, back to v1", v: "18.2%", a: "15.1%" },
    { k: "D", dead: true, lit: true, t: "**Literature as whole documents in context**", s: "whole-building papers → 4 envelope documents: worse, dropped", v: "15.9%", a: "15.8%" },
    { k: "v3", lit: true, t: "**Literature distilled into the prompt**", s: "numbers from EPDs and CLF baselines, given where the model picks them", v: "26.1%", a: "25.0%" },
    { k: "side" },
    { k: "v4", lit: true, t: "**Literature take-off 50% + benchmark 50%** (final)", s: "+ 25 feature-keyed facts · benchmark from the development buildings", v: "35.2%", a: "32.2%" },
    { k: "WB", t: "**Same loop on the whole building, A–C**", s: "model alone 46.6% → + mass route + benchmark (tables from development buildings)", v: "56.8%", a: "53.4%" }];
  const rowH = (y0 + hAvail - (yB + 0.65)) / rows.length;
  const sx = x0 + 0.62, pillW = 2.35, cardR = x0 + w - pillW - 0.2;
  const yc = i => yB + 0.65 + rowH * i + rowH / 2;
  // spine: v1 -> v3 -> v4 -> v5 solid, v5 -> whole building dashed
  seg(sx, yc(0), sx, yc(5), { color: "4D4F53", width: 7 });
  seg(sx, yc(5), sx, yc(6), { color: "4D4F53", width: 5, dash: "dash" });
  rows.forEach((r, i) => {
    const y = yc(i), ch = rowH - 0.2;
    if (r.k === "side") {
      const items = ["**Feature study**\n10 inputs are enough", "**Outliers**\n30 flagged by rules", "**Data ceiling**\nconstant 27%, ML 34%", "**Held-out split**\n88 test buildings"];
      const bx0 = x0 + 1.35, bw2 = (x0 + w - bx0 - 3 * 0.22) / 4;
      items.forEach((s, j) => {
        const bx = bx0 + j * (bw2 + 0.22);
        rbox(bx, y - ch / 2, bw2, ch, "F4F1EE", null, "side analysis " + (j + 1));
        tx(bx + 0.12, y - ch / 2, bw2 - 0.24, ch, s, { fs: 18.5, align: "center", ls: 1.0 });
      });
      seg(bx0 - 0.05, y, sx + 0.1, y, { color: "8F8C87", width: 3, head: true });
      return;
    }
    const dead = !!r.dead, nx = dead ? sx + 1.05 : sx, cx0 = dead ? sx + 1.75 : sx + 0.75;
    if (dead) {
      seg(sx, y, nx - 0.42, y, { color: "8F8C87", width: 3, dash: "dash" });
      // return arrow: from the node up, back to the spine
      seg(nx, y - 0.42, nx, y - rowH / 2 + 0.02, { color: "8F8C87", width: 3 });
      seg(nx, y - rowH / 2 + 0.02, sx + 0.08, y - rowH / 2 + 0.02, { color: "8F8C87", width: 3, head: true });
    }
    rbox(cx0, y - ch / 2, cardR - cx0, ch, dead ? "FFFFFF" : "F4F1EE", dead ? "C9C6C1" : null, "card " + r.k);
    const tagW = r.lit ? 1.75 : 0;
    tx(cx0 + 0.2, y - ch / 2 + 0.05, cardR - cx0 - 0.35 - tagW, ch * 0.5, r.t, { fs: 23, color: dead ? "4D4F53" : C.text1, valign: "bottom" });
    if (r.lit) {
      rbox(cardR - tagW - 0.1, y - ch / 2 + 0.1, tagW, 0.38, dead ? "8F8C87" : "4D4F53", null, "literature tag " + r.k);
      tx(cardR - tagW - 0.1, y - ch / 2 + 0.1, tagW, 0.38, "LITERATURE", { fs: 14, bold: true, color: "FFFFFF", align: "center" });
    }
    tx(cx0 + 0.2, y + 0.04, cardR - cx0 - 0.35, ch * 0.46, r.s, { fs: 19, color: "4D4F53", italic: dead, valign: "top" });
    node(nx, y, 0.42, VC[r.k], r.k === "WB" ? "WB" : r.k);
    rbox(cardR + 0.2, y - ch / 2, pillW, ch, dead ? "E4E1DC" : VC[r.k], null, "pill " + r.k);
    tx(cardR + 0.2, y - ch / 2 + 0.06, pillW, ch * 0.6, (dead ? "✗ " : "") + r.v, { fs: 32, bold: true, color: dead ? "4D4F53" : "FFFFFF", align: "center", face: THEME.headFontFace, valign: "bottom" });
    tx(cardR + 0.2, y + ch * 0.12, pillW, ch * 0.36, "all 292: " + r.a, { fs: 16, color: dead ? "4D4F53" : "FFFFFF", align: "center", valign: "top" });
  });
}

// ---- column 2: why the model fails, and how the prompts fixed it ---------------------------
c = cols[1];
h2(c, "Why the plain prompt fails");
stats(c, [["19.5%", "within ±20% (prompt v1)"], ["0.46", "log–log slope of estimate on reference (1 = ideal)"], ["0.75", "median estimate / reference"]]);
h3(c, "Root causes, from 876 reasoning texts");
bullets(c, ["**HFC-blown XPS is never considered**: mentioned in 0.6% of answers, yet it explains about half of the underestimate and the cold-climate gap.",
  "**Envelope area**: estimates are 0.81 of the reference when it is given, 0.65 when the model has to guess it.",
  "**Curtain-wall tail** and **renovations** scoped too narrowly.",
  "The intensity per m² of envelope drives the error (r = −0.79), and **no feature describes the wall assembly**."], true, 28);
image(c, "poster_failure_modes.png", "Failure modes by prompt version (median estimate / reference by group, 262 buildings without the outliers). v3 removes most of the bias in each group; v4 brings every group close to 1×.",
  "Failure modes by prompt version");
h2(c, "Pulling the points onto the line");
image(c, "poster_scatter.png", "Estimate vs reference, all 292 buildings (diagonal = perfect, band = ±20%; coloured = inside the band, black line = median per reference bin). The literature numbers of v3 bend the median line toward the diagonal (slope 0.46 → 0.59); v4 centres the cloud on it and puts the most buildings inside the band (19.5% → 32.2%), at the price of a flatter top end.",
  "Estimate versus reference for prompts v1, v3 and v4");
callout(c, "**Lesson.** Literature works when it is distilled into the prompt: numbers and facts at the step where the model picks them (v3, v4). Whole documents in the context, or general advice, made the estimates worse.");

// ---- column 3: results --------------------------------------------------------------------
c = cols[2];
h2(c, "Results");
stats(c, [["20.5%", "enclosure, plain prompt v1 (all 292: 19.5%)"], ["35.2%", "enclosure, final prompt v4 (all 292: 32.2%)"], ["56.8%", "whole building (all 292: 53.4%)"]], 2.35);
para(c, "Share of the 88 held-out buildings whose reference LCA lies within ±20% of the estimate; all 292 buildings in brackets. The benchmark tables were fitted on the other 204 buildings only (whole building: recomputed from the run\'s answers with such tables).", 22, C.text2);
h3(c, "Enclosure prompts (3 runs each)");
table(c, [["Prompt", "Held-out 88", "All 292", "|log| med.", "Bias", "CV"],
  ["v1 plain", "20.5%", "19.5%", "0.456", "0.75", "19.0%"],
  ["v2 method", "18.2%", "15.1%", "0.563", "0.67", "13.8%"],
  ["v3 literature numbers", "26.1%", "25.0%", "0.426", "0.86", "12.5%"],
  ["v4 literature + benchmark", "35.2%", "32.2%", "0.370", "0.98", "5.3%"]]);
para(c, "|log| med., bias and CV on all 292. One constant for every building covers 28.4% of the held-out buildings; a model trained on the data reaches 26–34% in cross-validation.", 21, C.text2);
h3(c, "Whole building, stages A–C");
{
  const iw = 8.8, gx = c.x + iw + 0.4, gw = COLW - iw - 0.4, y0 = c.y;
  image(c, "poster_bands_wholebuilding.png", null, "Band figure for the whole building: model alone versus model plus mass route and benchmark", 1, PFIG, iw, c.x);
  const yImg = c.y;
  c.y = y0 + 0.2;
  bullets(c, ["All 292 buildings, sorted by reference value. Bar = estimate ±20%, dot = reference, green = inside.",
    "**Model alone**: 46.6% of the held-out buildings (all 292: 44.5%).",
    "**+ mass route + benchmark**: 56.8% held-out (all 292: 53.4%). Mass route = material mass × carbon per kg.",
    "Course reference results: 34–46%.",
    "A more tightly fitted version (typical range by material mass) reaches 60.3% on all buildings, in-sample."], false, 22, gw, gx);
  c.y = Math.max(c.y, yImg);
}
h2(c, "Takeaways");
bullets(c, ["**Errors are structured**: compression and blind spots (HFC-XPS). Reading the model's reasoning shows which fix to make.",
  "**Literature, distilled**: whole documents in context made the estimates worse; the same kind of literature, distilled into numbers and facts in the prompt, is the basis of v3 and of v4's take-off (held-out 20.5% → 26.1% → 35.2%).",
  "**The features set the ceiling** for the enclosure (one constant 28%, a trained model 26–34%); v4 reaches it. Going further needs the wall and insulation assembly.",
  "**The whole building is easier**: the material mass carries the estimate, but mass_total is unknown at early design."], true, 28);

// ---- footer --------------------------------------------------------------------------
slide.addText("Data: Benke et al. (2025) Sci. Data 12, doi:10.1038/s41597-025-05216-0 (CC BY 4.0). Intensities: CLF North American Material Baselines 2023/2025, PCI, Kawneer and RDH EPDs; stock facts: PNNL and DOE prototypes. Model: Claude Opus 5.5 (medium effort), Claude Code subagents. Prompts: see the printed sheet. Code and model answers: github.com/HeshanChen/CEE226LCA",
  { x: M, y: H - 0.75, w: W - 2 * M, h: 0.45, fontSize: 20, color: C.text2, margin: 0, isTextBox: true });

console.log("column bottoms (in):", cols.map(k => k.y.toFixed(2)).join(", "), "| limit", LIMIT.toFixed(2));

(async () => {
  const out = path.resolve(__dirname, "poster.pptx");
  await pres.writeFile({ fileName: out });
  // pptxgenjs writes an <a:pPr> before every run of a mixed-format paragraph; only the first
  // one is valid OOXML (later ones reset the bullet). Keep the first pPr of each paragraph.
  const JSZip = require("jszip");
  const zip = await JSZip.loadAsync(fs.readFileSync(out));
  const name = "ppt/slides/slide1.xml";
  let xml = await zip.file(name).async("string");
  xml = xml.replace(/(<\/a:r>)<a:pPr\b[^>]*?(?:\/>|>[\s\S]*?<\/a:pPr>)/g, "$1");
  zip.file(name, xml);
  fs.writeFileSync(out, await zip.generateAsync({ type: "nodebuffer", compression: "DEFLATE" }));
  if (SKILL) {
    const { applyTheme } = require(path.join(SKILL, "scripts/apply_theme.js"));
    await applyTheme(out, THEME);
  }
  console.log("wrote", out);
})();
