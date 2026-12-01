// build_pptx.js - the conference poster as an editable one-slide PowerPoint (48 x 36 in).
// Layout: slim cardinal header (CEE lockup only); three columns, the centre one widest and holding the
// research story. Every section is a lighter-red title block over a faint panel; the last panel of each
// column runs to the same bottom line.
// Type: exactly three sizes - 80 pt (poster title, key numbers), 40 pt (section titles, subtitle, key
// finding), 25 pt (everything else).
// Colours: one hue per prompt version (v1 blue, v2 amber, v3 green, v4 cardinal), purple for the whole
// building, gray for dead ends and misses. The figures from make_poster_figures.py use the same hues.
// The prompts are printed separately (report/poster/prompt_handout.pdf).
// Run: NODE_PATH=<dir with pptxgenjs,jszip> PPTX_SKILL=<pptx skill dir> node report/poster/build_pptx.js
const path = require("path");
const fs = require("fs");
const pptxgen = require("pptxgenjs");
const SKILL = process.env.PPTX_SKILL || "";
const PFIG = path.resolve(__dirname, "figs");
const ASSET = path.resolve(__dirname, "assets");

const THEME = { name: "Stanford Cardinal", headFontFace: "Cambria", bodyFontFace: "Arial",
  colors: { dk1: "1A1A1A", lt1: "FFFFFF", dk2: "4D4F53", lt2: "F7F2EF", accent1: "8C1515", accent2: "B5403B",
            accent3: "2E6DB4", accent4: "E0A100", accent5: "1F8A70", accent6: "6B4C9A", hlink: "8C1515", folHlink: "820000" } };
const CARD = "8C1515", SECRED = "B5403B", PANEL = "F8F3F0", LANE = "FFFFFF", INK = "1A1A1A", GRAY = "4D4F53", MUTED = "8F8C87", HAIR = "D9D6D0";
const VC = { v1: "2E6DB4", v2: "E0A100", docs: "8F8C87", v3: "1F8A70", v4: "8C1515", WB: "6B4C9A" };
const BIG = 80, MID = 40, TXT = 25;              // the only three type sizes

const W = 48, H = 36, M = 0.9, GAP = 0.8, HEAD = 4.25, TOP = HEAD + 0.55, LIMIT = H - 1.05;
const LW = 11.6, RW = 11.6, CW = W - 2 * M - 2 * GAP - LW - RW;
const SEC_H = 0.95, PAD = 0.38, SGAP = 0.4;

const pres = new pptxgen();
pres.defineLayout({ name: "POSTER", width: W, height: H });
pres.layout = "POSTER";
pres.theme = { headFontFace: THEME.headFontFace, bodyFontFace: THEME.bodyFontFace };
pres.title = "LLM embodied-carbon estimates - CEE226 poster";
pres.author = "CEE226 Group 8";
const slide = pres.addSlide();
slide.background = { color: "FFFFFF" };

// ---- deferred drawing: panels first, content on top ------------------------------------------
const OPS = [];
const later = fn => OPS.push(fn);
function pngSize(file) { const b = fs.readFileSync(file); return [b.readUInt32BE(16), b.readUInt32BE(20)]; }
function runs(s, base = {}) {
  return s.split(/(\*\*[^*]+\*\*)/).filter(Boolean).map(p => {
    const b = p.startsWith("**");
    return { text: b ? p.slice(2, -2) : p, options: { ...base, bold: b || !!base.bold } };
  });
}
function nlines(text, fs, w) {
  const per = Math.floor((w * 72) / (fs * 0.53));
  return text.split("\n").reduce((n, p) => n + Math.max(1, Math.ceil(p.replace(/\*\*/g, "").length / per)), 0);
}
function col(x, w) { return { x, w, y: TOP, cx: x + PAD, cw: w - 2 * PAD, cur: null }; }
const cols = { L: col(M, LW), C: col(M + LW + GAP, CW), R: col(M + LW + GAP + CW + GAP, RW) };
const SECS = [];
let SEC = 0;
function section(c, t) {
  close(c);
  const s = { c, t, n: ++SEC, yTitle: c.y, yBody: c.y + SEC_H };
  c.cur = s; SECS.push(s);
  c.y = s.yBody + PAD;
}
function close(c, yEnd) {
  if (!c.cur) return;
  c.cur.yEnd = yEnd !== undefined ? yEnd : c.y + PAD - 0.2;
  c.y = c.cur.yEnd + SGAP;
  c.cur = null;
}
function T(x, y, w, h, content, o = {}) {      // text box (deferred)
  const fs = o.fs || TXT;
  const body = typeof content === "string" ? runs(content, { fontSize: fs, color: o.color || INK, bold: !!o.bold, italic: !!o.italic }) : content;
  later(() => slide.addText(body, { x, y, w, h, margin: o.margin !== undefined ? o.margin : 0, valign: o.valign || "top", align: o.align || "left",
    isTextBox: true, fontFace: o.face, lineSpacingMultiple: o.ls || 1.05, fill: o.fill ? { color: o.fill } : undefined, objectName: o.name || "text" }));
}
function para(c, t, o = {}) {
  const fs = o.fs || TXT, w = o.w || c.cw, x = o.x || c.cx;
  const h = nlines(t, fs, w) * fs * 1.3 / 72 + 0.05;
  T(x, c.y, w, h, t, o);
  c.y += h + (o.gap !== undefined ? o.gap : 0.18);
}
function bullets(c, items, o = {}) {
  const w = o.w || c.cw, x = o.x || c.cx;
  items.forEach((it, i) => {
    const h = nlines(it, TXT, w - 0.55) * TXT * 1.3 / 72 + 0.04;
    const body = runs(it, { fontSize: TXT, color: INK });
    const bullet = o.numbered ? { type: "number", numberStartAt: i + 1 } : { indent: 24 };
    const y = c.y;
    later(() => slide.addText(body, { x, y, w, h, margin: 0, valign: "top", isTextBox: true, bullet, lineSpacingMultiple: 1.05, objectName: "bullet" }));
    c.y += h + 0.14;
  });
  c.y += 0.06;
}
function image(c, file, alt, o = {}) {
  const w = o.w || c.cw, x = o.x !== undefined ? o.x : c.cx + (c.cw - w) / 2;
  const [pw, ph] = pngSize(path.join(PFIG, file));
  const h = w * ph / pw, y = c.y;
  later(() => slide.addImage({ path: path.join(PFIG, file), x, y, w, h, altText: alt, objectName: file }));
  c.y += h + 0.12;
}
function bigNumber(x, y, w, num, label, color) {
  T(x, y, w, BIG * 1.12 / 72, num, { fs: BIG, bold: true, color, face: THEME.headFontFace });
  const lh = nlines(label, TXT, w) * TXT * 1.3 / 72;
  T(x, y + BIG * 1.12 / 72 + 0.02, w, lh, label, { color: GRAY });
  return BIG * 1.12 / 72 + 0.08 + lh;
}
function rect(x, y, w, h, fill, line = null, lw = 2, name = "rect", round = false, dash = null) {
  const ln = line ? { color: line, width: lw } : { color: fill, width: 0 };
  if (dash) ln.dashType = dash;
  later(() => slide.addShape(round ? pres.shapes.ROUNDED_RECTANGLE : pres.shapes.RECTANGLE, { x, y, w, h, rectRadius: round ? 0.1 : undefined,
    fill: { color: fill }, line: ln, objectName: name }));
}
function seg(x1, y1, x2, y2, o = {}) {           // horizontal or vertical segment; arrowhead at (x2, y2) if o.head
  const line = { color: o.color || GRAY, width: o.width || 3 };
  if (o.dash) line.dashType = o.dash;
  if (o.head) line[(x2 > x1 || y2 > y1) ? "endArrowType" : "beginArrowType"] = "triangle";
  later(() => slide.addShape(pres.shapes.LINE, { x: Math.min(x1, x2), y: Math.min(y1, y2), w: Math.abs(x2 - x1), h: Math.abs(y2 - y1), line, objectName: "connector" }));
}

// ---- header: slim cardinal band, CEE lockup only -----------------------------------------------
slide.addShape(pres.shapes.RECTANGLE, { x: 0, y: 0, w: W, h: HEAD, fill: { color: CARD }, line: { color: CARD, width: 0 }, objectName: "header" });
const [lw0, lh0] = pngSize(path.join(ASSET, "cee_white.png"));
const logoW = 7.4, logoH = logoW * lh0 / lw0;
const logoY = (HEAD - logoH) / 2, logoBase = logoY + logoH * 415 / 438;   // 415/438: baseline of the logo's last line, measured in the PNG
slide.addImage({ path: path.join(ASSET, "cee_white.png"), x: W - M - logoW, y: logoY, w: logoW, h: logoH,
  altText: "Stanford Civil and Environmental Engineering logo" });
const tw = W - 2 * M - logoW - 1.0;
slide.addText("Can an LLM estimate the embodied carbon of a building enclosure?", { x: M, y: logoY - 0.32, w: tw, h: 1.3,
  fontFace: THEME.headFontFace, fontSize: BIG, bold: true, color: "FFFFFF", margin: 0, valign: "top", isTextBox: true, fit: "none" });
slide.addText("Iterative prompt design for early-stage A1–A3 estimates on 292 North American buildings", { x: M, y: logoY - 0.32 + 1.4, w: tw, h: 0.75,
  fontSize: MID, color: "FFFFFF", margin: 0, valign: "top", isTextBox: true });
slide.addText("George Zheng · Zixuan Zhao · Heshan Chen · Fei Cheng · Jamie Liu   |   CEE226 · Group 8 · Fall 2026", { x: M, y: logoBase - 0.33, w: tw, h: 0.5,
  fontSize: TXT, color: "F2C4BF", margin: 0, valign: "top", isTextBox: true });

// ---- left: question, data, why the plain prompt fails -----------------------------------------
let c = cols.L;
section(c, "Question");
para(c, "Can an LLM estimate a building's embodied carbon from **48 early-design features**, before any LCA exists? Which prompt design makes it better?");
para(c, "Target: the **enclosure**, stages A1–A3, kgCO₂e per m² of floor; also the whole building, A–C.", { color: GRAY });
section(c, "Data");
bullets(c, ["**292** North American buildings with a reference LCA (Benke et al. 2025).",
  "**Hit** = reference within ±20% of the estimate. Scored on **88 held-out** buildings.",
  "**30 outliers**, kept in all scores: no enclosure in LCA (13), little or no glass (11), partial renovations (6)."]);
section(c, "Why the plain prompt fails");
{
  const half = (c.cw - 0.35) / 2, y0 = c.y;
  const a = bigNumber(c.cx, y0, half, "20.5%", "held-out hits (v1)", VC.v1);
  const b = bigNumber(c.cx + half + 0.35, y0, half, "0.46", "slope: all pulled to ~55", VC.v1);
  c.y = y0 + Math.max(a, b) + 0.2;
}
bullets(c, ["**HFC-blown XPS never considered**, yet 15.5% of all enclosure carbon.",
  "**Envelope area guessed** when not given.",
  "**No feature describes the wall assembly.**"]);
para(c, "**Where enclosure carbon comes from** (share of all A1–A3)", { color: SECRED, gap: 0.05 });
image(c, "poster_composition.png", "Share of enclosure A1-A3 carbon by material group; XPS insulation alone is 15.5 percent");
para(c, "**Failure modes by version**", { color: SECRED, gap: 0.08 });
image(c, "poster_failure_modes.png", "Median estimate over reference by group for prompt versions v1 to v4");
para(c, "Median estimate / reference by group, 262 buildings without outliers; v4 brings every group close to 1×.", { color: GRAY });
console.log("left content ends", c.y.toFixed(2));
close(c, LIMIT);

// ---- centre: the research story ---------------------------------------------------------------
c = cols.C;
section(c, "Method: one loop per prompt version");
drawLoop(c.cx, c.y, c.cw);
c.y += 2.55;
c.y = drawLanes(c.cx, c.y, c.cw) + 0.1;
section(c, "Pulling the points onto the line");
image(c, "poster_scatter.png", "Estimate versus reference for prompts v1, v3 and v4");
para(c, "The same 292 buildings in every panel (x = reference, y = that prompt's estimate); coloured = inside ±20%, grey = outside; black line = median per reference bin. v3's literature numbers bend the line toward the diagonal; v4 centres the cloud on it.", { color: GRAY });
{
  const qh = 1.55, y = c.y + 0.05;
  rect(c.cx, y, 0.14, qh, CARD, null, 0, "key finding bar");
  T(c.cx + 0.45, y, c.cw - 0.5, qh, "Literature helps when it is distilled into numbers at the step where the model decides, not as whole papers in the context.",
    { fs: MID, italic: true, color: CARD, face: THEME.headFontFace, valign: "middle", ls: 1.0 });
  c.y = y + qh + 0.1;
}
console.log("centre content ends", c.y.toFixed(2));
close(c, LIMIT);

function drawLoop(x0, y0, w) {
  const steps = [["1  Prompt vN", "prompt + 48 features"], ["2  Run", "Opus 5.5 · 292 × 3"], ["3  Score", "±20% vs reference"], ["4  Diagnose", "read 876 answers"]];
  const tint = ["F7E3E1", "EFC9C5", "E2A7A2", CARD];
  const n = steps.length, ov = 0.4, bw = (w + ov * (n - 1)) / n, bh = 1.55, notch = bh * 0.5;
  steps.forEach(([t, s], i) => {
    const x = x0 + i * (bw - ov);
    later(() => slide.addShape(i === 0 ? "homePlate" : "chevron", { x, y: y0, w: bw, h: bh, fill: { color: tint[i] },
      line: { color: PANEL, width: 3 }, objectName: "loop step " + (i + 1) }));
    const tx0 = x + (i === 0 ? 0.3 : notch + 0.05), tw0 = bw - (i === 0 ? 0.3 : notch + 0.05) - notch - 0.05;
    const dark = i === n - 1;
    T(tx0, y0 + 0.2, tw0, 0.5, t, { bold: true, color: dark ? "FFFFFF" : CARD, align: "center" });
    T(tx0, y0 + 0.78, tw0, 0.5, s, { color: dark ? "FFFFFF" : INK, align: "center" });
  });
  const ry = y0 + bh + 0.5, xa = x0 + w - bw / 2 - 0.2, xb = x0 + 1.0;
  seg(xa, y0 + bh, xa, ry, { color: CARD, width: 4 });
  seg(xa, ry, xb, ry, { color: CARD, width: 4 });
  seg(xb, ry, xb, y0 + bh + 0.04, { color: CARD, width: 4, head: true });
  rect(x0 + w / 2 - 3.6, ry - 0.27, 7.2, 0.54, PANEL, null, 0, "loop label bg");
  T(x0 + w / 2 - 3.6, ry - 0.27, 7.2, 0.54, "change one thing, run again", { bold: true, italic: true, color: CARD, align: "center", valign: "middle" });
}

function drawLanes(x0, y0, w) {
  // swimlanes: literature / prompt versions / analyses / held-out score; columns = turns of the loop
  const LL = 2.25, X0 = x0 + LL, WL = w - LL;
  const xs = [0.1, 0.3, 0.5, 0.7, 0.9].map(f => X0 + WL * f);      // v1 | v2 & docs | v3 | v4 | whole building
  const tileW = 3.25, tileH = 1.02;
  const lanes = [["Literature", 1.55], ["Prompt", 3.95], ["Analyses", 1.55], ["Held-out\nscore", 3.2]];
  // zones: the enclosure is the study, the whole building an extension
  const zl = xs[0] - tileW / 2, zr = xs[3] + tileW / 2, xd = (zr + xs[4] - tileW / 2) / 2, wr = xs[4] + tileW / 2, yb = y0 + 0.62;
  T(zl, y0, zr - zl, 0.5, "ENCLOSURE A1–A3 · main study", { bold: true, color: CARD, align: "center", valign: "bottom" });
  seg(zl, y0 + 0.62, zr, y0 + 0.62, { color: CARD, width: 4 });
  seg(zl, y0 + 0.62, zl, y0 + 0.8, { color: CARD, width: 4 });
  seg(zr, y0 + 0.62, zr, y0 + 0.8, { color: CARD, width: 4 });
  // whole building: a dashed bracket; its left side is the divider, drawn down through every lane below
  T(xd, y0 - 0.45, wr - xd, 0.95, "WHOLE BUILDING\nextension", { color: VC.WB, align: "center", valign: "bottom", italic: true, ls: 0.95 });
  seg(xd, yb, wr, yb, { color: VC.WB, width: 2.5, dash: "dash" });
  seg(wr, yb, wr, yb + 0.18, { color: VC.WB, width: 2.5 });
  y0 += 0.95;
  const ly = []; let y = y0;
  lanes.forEach(([name, h], i) => {
    ly.push([y, h]);
    rect(x0, y, w, h, LANE, "E6DFDA", 1.5, "lane " + name, true);
    T(x0 + 0.2, y, LL - 0.3, h, name, { bold: true, color: SECRED, valign: "middle" });
    y += h + 0.12;
  });
  const yEnd = y - 0.12;
  seg(xd, yb, xd, yEnd, { color: VC.WB, width: 2.5, dash: "dash" });
  const [yL, hL] = ly[0], [yP, hP] = ly[1], [yA, hA] = ly[2], [yS, hS] = ly[3];
  const yc = yP + hP / 2, off = 1.22;
  const tile = (cx, cy, label, colr, dead = false, mark = "") => {
    rect(cx - tileW / 2, cy - tileH / 2, tileW, tileH, dead ? "FFFFFF" : colr, colr, dead ? 3 : 0, "tile " + label, true);
    T(cx - tileW / 2 + 0.1, cy - tileH / 2, tileW - 0.2, tileH, label + mark, { bold: true, color: dead ? colr : "FFFFFF", align: "center", valign: "middle", ls: 0.95 });
  };
  const note = (cx, yy, hh, text) => {
    rect(cx - tileW / 2, yy + 0.16, tileW, hh - 0.32, "FFFFFF", "C9C6C1", 1.5, "note", true);
    T(cx - tileW / 2 + 0.1, yy + 0.16, tileW - 0.2, hh - 0.32, text, { color: GRAY, align: "center", valign: "middle", ls: 0.95 });
  };
  // main line v1 -> v3 -> v4, dashed to the whole building
  seg(xs[0] + tileW / 2, yc, xs[2] - tileW / 2, yc, { color: INK, width: 5, head: true });
  seg(xs[2] + tileW / 2, yc, xs[3] - tileW / 2, yc, { color: INK, width: 5, head: true });
  seg(xs[3] + tileW / 2, yc, xs[4] - tileW / 2, yc, { color: VC.WB, width: 4, dash: "dash", head: true });
  // forks from v1 to the two dead ends, and the returns to v1
  const xf = (xs[0] + tileW / 2 + xs[1] - tileW / 2) / 2;
  [[-off, "docs", "docs · papers"], [off, "v2", "v2 · advice"]].forEach(([dy, k, label]) => {
    const ty = yc + dy;
    seg(xf, yc, xf, ty + 0.2 * Math.sign(-dy), { color: MUTED, width: 3, dash: "dash" });
    seg(xf, ty + 0.2 * Math.sign(-dy), xs[1] - tileW / 2, ty + 0.2 * Math.sign(-dy), { color: MUTED, width: 3, dash: "dash", head: true });
    const ry = ty - 0.22 * Math.sign(-dy);
    seg(xs[1] - tileW / 2, ry, xs[0], ry, { color: MUTED, width: 3 });
    seg(xs[0], ry, xs[0], yc + Math.sign(dy) * tileH / 2, { color: MUTED, width: 3, head: true });
    tile(xs[1], ty, label, VC[k], true, "  ✗");
  });
  tile(xs[0], yc, "v1 · plain", VC.v1);
  tile(xs[2], yc, "v3 · literature numbers", VC.v3);
  tile(xs[3], yc, "v4 · literature + benchmark", VC.v4);
  tile(xs[4], yc, "whole building", VC.WB, true);
  T(xf + 0.12, yc - 0.55, 2.2, 0.45, "back to v1", { color: MUTED, italic: true });
  // literature lane -> prompt lane
  [[1, "4 whole papers", yc - off - tileH / 2], [2, "EPD + CLF numbers", yc - tileH / 2], [3, "25 facts + CLF\ntype benchmarks", yc - tileH / 2]].forEach(([i, text, yto]) => {
    note(xs[i], yL, hL, text);
    seg(xs[i], yL + hL - 0.16, xs[i], yto, { color: GRAY, width: 3, head: true });
  });
  // analyses lane -> prompt lane
  [[1, "error analysis of 876 answers", yc + off + tileH / 2], [2, "feature study · outliers · ceiling", null], [3, "recomputed\nwithout held-out", yc + tileH / 2],
    [4, "mass route\n= mass × F", yc + tileH / 2]].forEach(([i, text, yto]) => {
    note(xs[i], yA, hA, text);
    if (yto !== null) seg(xs[i], yA + 0.16, xs[i], yto, { color: GRAY, width: 3, head: true });
    else {                                     // into the v3 -> v4 transition
      const xm = (xs[2] + xs[3]) / 2;
      seg(xs[i] + tileW / 2, yA + hA / 2, xm, yA + hA / 2, { color: GRAY, width: 3 });
      seg(xm, yA + hA / 2, xm, yc, { color: GRAY, width: 3, head: true });
    }
  });
  // held-out score lane: columns
  const base = yS + hS - 0.2, maxH = hS - 1.15, scale = maxH / 60;
  const bars = [[xs[0], 20.5, 19.5, VC.v1], [xs[1] - 0.9, 15.9, 15.8, VC.docs], [xs[1] + 0.9, 18.2, 15.1, VC.v2],
    [xs[2], 26.1, 25.0, VC.v3], [xs[3], 35.2, 32.2, VC.v4], [xs[4], 56.8, 53.4, VC.WB, "C9BCE0"]];
  const cy28 = base - 28.4 * scale;
  seg(xs[0] - 1.1, cy28, xs[3] + 0.75, cy28, { color: GRAY, width: 2, dash: "dash" });
  T((xs[2] + xs[3]) / 2 - 0.85, cy28 - 0.5, 1.7, 0.45, "constant", { color: GRAY, align: "center", valign: "bottom", italic: true });
  bars.forEach(([cx, v, a, colr, fillc]) => {
    const bw = 1.0, bh = v * scale;
    rect(cx - bw / 2, base - bh, bw, bh, fillc || colr, fillc ? colr : null, fillc ? 2 : 0, "bar", false, fillc ? "dash" : null);
    T(cx - 0.85, base - bh - 0.92, 1.7, 0.44, `${v.toFixed(1)}%`, { bold: true, color: colr, align: "center", valign: "bottom", fill: LANE });
    T(cx - 0.85, base - bh - 0.48, 1.7, 0.42, `(${a.toFixed(1)})`, { color: MUTED, align: "center", valign: "bottom", fill: LANE });
  });
  T(x0 + 0.2, yS + hS - 0.62, LL - 0.3, 0.5, "(all 292)", { color: MUTED, valign: "middle" });
  return yEnd;
}

// ---- right: results, whole building, takeaways -------------------------------------------------
c = cols.R;
section(c, "Results");
{
  const y0 = c.y;
  const a = bigNumber(c.cx, y0, c.cw, "35.2%", "enclosure, final prompt v4: held-out hits (v1: 20.5%; all 292: 32.2%)", VC.v4);
  c.y = y0 + a + 0.25;
  T(c.cx, c.y, c.cw, 0.75, "Whole building (extension): 56.8%", { fs: MID, bold: true, color: VC.WB, face: THEME.headFontFace });
  c.y += 0.78;
  para(c, "held-out; all 292: 53.4%; model alone 46.6%", { color: GRAY });
}
para(c, "Held-out: 88 buildings no table was fitted on. One constant scores 28%; a trained model 26–34%.", { color: GRAY });
para(c, "**Extension: whole building, stages A–C**", { color: VC.WB, gap: 0.08 });
image(c, "poster_bands_wholebuilding.png", "Band figure for the whole building: model alone versus model plus mass route and benchmark");
para(c, "All 292 by reference (dot); bar = estimate ±20%, purple = hit. A tighter fit reaches 60.3%, in-sample.", { color: GRAY });
{
  const lines = ["**M = mass_total ÷ floor area × F**", "F (kgCO₂e/kg): concrete 0.37 · steel 0.49 · wood 0.47",
    "**FINAL = 0.2 A + 0.5 M + 0.3 B**", "A: model's own estimate · B: benchmark by building type",
    "e.g. steel hospital: 39,350 t / 25,000 m² = 1,574 kg/m² → M = 771; A = 500, B = 521 → FINAL 642 (reference 722, a hit)"];
  const hh = lines.reduce((s, l) => s + nlines(l, TXT, c.cw - 0.5) * TXT * 1.3 / 72, 0) + 0.4;
  rect(c.cx, c.y, c.cw, hh, "FFFFFF", VC.WB, 2.5, "formula box", true);
  let yy = c.y + 0.2;
  lines.forEach(l => {
    const h = nlines(l, TXT, c.cw - 0.5) * TXT * 1.3 / 72;
    T(c.cx + 0.25, yy, c.cw - 0.5, h, l, { color: l.startsWith("**") ? INK : GRAY });
    yy += h;
  });
  c.y += hh + 0.2;
}
section(c, "Takeaway");
para(c, "**Can an LLM estimate embodied carbon? Yes: with the right prompt, as well as a model trained on the data.** "
  + "A plain prompt hits one building in five, worse than one constant for all; literature distilled into numbers plus a "
  + "benchmark by building type lift it to one in three, with a readable take-off for every building. Given the material mass, "
  + "the whole building passes half. What holds it back is the information, not the model: early-design features do not "
  + "describe the wall assemblies.");
console.log("right content ends", c.y.toFixed(2));
close(c, LIMIT);

// ---- draw: panels and section titles, then all content ------------------------------------------
SECS.forEach(s => {
  slide.addShape(pres.shapes.RECTANGLE, { x: s.c.x, y: s.yBody, w: s.c.w, h: s.yEnd - s.yBody, fill: { color: PANEL },
    line: { color: PANEL, width: 0 }, objectName: "panel " + s.t });
  slide.addShape(pres.shapes.RECTANGLE, { x: s.c.x, y: s.yTitle, w: s.c.w, h: SEC_H, fill: { color: SECRED },
    line: { color: SECRED, width: 0 }, objectName: "section " + s.t });
  slide.addText([{ text: String(s.n).padStart(2, "0") + "   ", options: { color: "F6D3CF", bold: true } }, { text: s.t, options: { color: "FFFFFF", bold: true } }],
    { x: s.c.x + 0.32, y: s.yTitle, w: s.c.w - 0.6, h: SEC_H, fontFace: THEME.headFontFace, fontSize: MID, margin: 0, valign: "middle", isTextBox: true,
      objectName: "section title " + s.t });
});
OPS.forEach(fn => fn());

slide.addText("Data: Benke et al. (2025), Sci. Data (CC BY 4.0) · Model: Claude Opus 5.5 · Prompts: printed sheet · Code and model answers: github.com/HeshanChen/CEE226LCA",
  { x: M, y: H - 0.8, w: W - 2 * M, h: 0.5, fontSize: TXT, color: GRAY, margin: 0, valign: "middle", isTextBox: true });

console.log("content bottoms (in):", Object.entries(cols).map(([k, v]) => k + " " + SECS.filter(s => s.c === v).map(s => s.yEnd.toFixed(2)).join("/")).join(" | "),
  "| last content y:", Object.values(cols).map(v => v.y.toFixed(2)).join(", "), "| limit", LIMIT.toFixed(2));

(async () => {
  const out = path.resolve(__dirname, "poster.pptx");
  await pres.writeFile({ fileName: out });
  // pptxgenjs writes an <a:pPr> before every run of a mixed-format paragraph; keep only the first.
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
