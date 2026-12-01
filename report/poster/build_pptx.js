// build_pptx.js - the conference poster as an editable one-slide PowerPoint (48 x 36 in).
// Layout: slim cardinal header (CEE lockup only); three columns, the centre one widest and holding the
// research story (one loop per prompt version, and the estimates pulled onto the line). Context and
// diagnosis on the left, results and supporting figures on the right. Section headings are numbered
// cardinal blocks.
// Colour system: a cardinal ramp marks the enclosure versions (v1 light -> v4 dark), gray marks dead ends,
// misses and baselines, teal marks the whole building. Figures from make_poster_figures.py use the same.
// The prompts are printed separately (report/poster/prompt_handout.pdf).
// Run: NODE_PATH=<dir with pptxgenjs,jszip> PPTX_SKILL=<pptx skill dir> node report/poster/build_pptx.js
const path = require("path");
const fs = require("fs");
const pptxgen = require("pptxgenjs");
const SKILL = process.env.PPTX_SKILL || "";
const PFIG = path.resolve(__dirname, "figs");
const ASSET = path.resolve(__dirname, "assets");

const THEME = { name: "Stanford Cardinal", headFontFace: "Cambria", bodyFontFace: "Arial",
  colors: { dk1: "1A1A1A", lt1: "FFFFFF", dk2: "4D4F53", lt2: "F4F1EE", accent1: "8C1515", accent2: "B1040E",
            accent3: "17616B", accent4: "E0928C", accent5: "BE433C", accent6: "820000", hlink: "8C1515", folHlink: "820000" } };
const CARD = "8C1515", INK = "1A1A1A", GRAY = "4D4F53", MUTED = "8F8C87", HAIR = "D9D6D0", TEAL = "17616B";
const VC = { v1: "E0928C", v2: "B8B5B0", docs: "B8B5B0", v3: "BE433C", v4: "8C1515", WB: TEAL };

const W = 48, H = 36, M = 0.9, GAP = 0.85, HEAD = 4.25, TOP = HEAD + 0.6, LIMIT = H - 1.0;
const LW = 11.5, RW = 11.5, CW = W - 2 * M - 2 * GAP - LW - RW;

const pres = new pptxgen();
pres.defineLayout({ name: "POSTER", width: W, height: H });
pres.layout = "POSTER";
pres.theme = { headFontFace: THEME.headFontFace, bodyFontFace: THEME.bodyFontFace };
pres.title = "LLM embodied-carbon estimates - CEE226 poster";
pres.author = "CEE226 Group 8";
const slide = pres.addSlide();
slide.background = { color: "FFFFFF" };

// ---- helpers ------------------------------------------------------------------------------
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
const cols = { L: { x: M, y: TOP, w: LW }, C: { x: M + LW + GAP, y: TOP, w: CW }, R: { x: M + LW + GAP + CW + GAP, y: TOP, w: RW } };
let SEC = 0;
function section(c, t) {                       // numbered cardinal block
  SEC += 1;
  const h = 0.98;
  slide.addShape(pres.shapes.RECTANGLE, { x: c.x, y: c.y, w: c.w, h, fill: { color: CARD }, line: { color: CARD, width: 0 }, objectName: "section " + t });
  slide.addText([{ text: String(SEC).padStart(2, "0") + "   ", options: { color: "F2C4BF", bold: true } }, { text: t, options: { color: "FFFFFF", bold: true } }],
    { x: c.x + 0.32, y: c.y, w: c.w - 0.6, h, fontFace: THEME.headFontFace, fontSize: 42, margin: 0, valign: "middle", isTextBox: true, objectName: "section title " + t });
  c.y += h + 0.38;
}
function h3(c, t, fs = 30, color = INK) {
  const h = nlines(t, fs, c.w) * fs * 1.2 / 72;
  slide.addText(runs(t, { fontSize: fs, color, bold: true }), { x: c.x, y: c.y, w: c.w, h, margin: 0, valign: "top", isTextBox: true });
  c.y += h + 0.15;
}
function para(c, t, fs = 28, color = INK, w = c.w, x = c.x) {
  const h = nlines(t, fs, w) * fs * 1.28 / 72 + 0.08;
  slide.addText(runs(t, { fontSize: fs, color }), { x, y: c.y, w, h, margin: 0, valign: "top", isTextBox: true, lineSpacingMultiple: 1.05 });
  c.y += h + 0.2;
}
function bullets(c, items, { fs = 27, numbered = false, w = c.w, x = c.x, gap = 0.16 } = {}) {
  items.forEach((it, i) => {
    const h = nlines(it, fs, w - 0.5) * fs * 1.27 / 72 + 0.06;
    slide.addText(runs(it, { fontSize: fs, color: INK }), { x, y: c.y, w, h, margin: 0, valign: "top", isTextBox: true,
      bullet: numbered ? { type: "number", numberStartAt: i + 1 } : { indent: 26 }, lineSpacingMultiple: 1.05 });
    c.y += h + gap;
  });
  c.y += 0.1;
}
function image(c, file, alt, w = c.w, x = c.x) {
  const [pw, ph] = pngSize(path.join(PFIG, file));
  const h = w * ph / pw;
  slide.addImage({ path: path.join(PFIG, file), x, y: c.y, w, h, altText: alt, objectName: file });
  c.y += h + 0.12;
  return h;
}
function bigNumber(x, y, w, num, label, color = CARD, fs = 84, lfs = 23) {
  slide.addText(num, { x, y, w, h: fs * 1.15 / 72, fontFace: THEME.headFontFace, fontSize: fs, bold: true, color, margin: 0, valign: "top", isTextBox: true });
  const lh = nlines(label, lfs, w) * lfs * 1.25 / 72 + 0.05;
  slide.addText(runs(label, { fontSize: lfs, color: GRAY }), { x, y: y + fs * 1.15 / 72 + 0.05, w, h: lh, margin: 0, valign: "top", isTextBox: true });
  return fs * 1.15 / 72 + 0.1 + lh;
}
function tx(x, y, w, h, content, o = {}) {
  slide.addText(typeof content === "string" ? runs(content, { fontSize: o.fs || 22, color: o.color || INK, bold: !!o.bold, italic: !!o.italic }) : content,
    { x, y, w, h, margin: 0, valign: o.valign || "middle", align: o.align || "left", isTextBox: true, fontFace: o.face,
      lineSpacingMultiple: o.ls || 1.0, objectName: o.name || "label" });
}
function hline(x, y, w, color = HAIR, width = 1.5, dash = null) {
  const line = { color, width };
  if (dash) line.dashType = dash;
  slide.addShape(pres.shapes.LINE, { x, y, w, h: 0, line, objectName: "rule" });
}
function vline(x, y, h, color = HAIR, width = 1.5, dash = null) {
  const line = { color, width };
  if (dash) line.dashType = dash;
  slide.addShape(pres.shapes.LINE, { x, y, w: 0, h, line, objectName: "rule" });
}
function arrow(x1, y1, x2, y2, color, width) {
  const line = { color, width };
  line[(x2 > x1 || y2 > y1) ? "endArrowType" : "beginArrowType"] = "triangle";
  slide.addShape(pres.shapes.LINE, { x: Math.min(x1, x2), y: Math.min(y1, y2), w: Math.abs(x2 - x1), h: Math.abs(y2 - y1), line, objectName: "arrow" });
}

// ---- header: slim cardinal band, CEE lockup only ----------------------------------------------
slide.addShape(pres.shapes.RECTANGLE, { x: 0, y: 0, w: W, h: HEAD, fill: { color: CARD }, line: { color: CARD, width: 0 }, objectName: "header" });
const [lw0, lh0] = pngSize(path.join(ASSET, "cee_white.png"));
const logoW = 7.4, logoH = logoW * lh0 / lw0;
slide.addImage({ path: path.join(ASSET, "cee_white.png"), x: W - M - logoW, y: (HEAD - logoH) / 2, w: logoW, h: logoH,
  altText: "Stanford Civil and Environmental Engineering logo" });
const tw = W - 2 * M - logoW - 1.0;
slide.addText("Can an LLM estimate the embodied carbon of a building enclosure?", { x: M, y: 0.48, w: tw, h: 1.35,
  fontFace: THEME.headFontFace, fontSize: 84, bold: true, color: "FFFFFF", margin: 0, valign: "top", isTextBox: true, fit: "none" });
slide.addText("Iterative prompt design for early-stage A1–A3 estimates on 292 North American buildings", { x: M, y: 1.93, w: tw, h: 0.65,
  fontSize: 38, color: "FFFFFF", margin: 0, valign: "top", isTextBox: true });
slide.addText("George Zheng · Zixuan Zhao · Heshan Chen · Fei Cheng · Jamie Liu   |   CEE226 · Group 8 · Fall 2026", { x: M, y: 2.7, w: tw, h: 0.55,
  fontSize: 28, color: "F2C4BF", margin: 0, valign: "top", isTextBox: true });

// ---- left: question, data, why the plain prompt fails -----------------------------------------
let c = cols.L;
section(c, "Question");
para(c, "Can an LLM estimate a building's embodied carbon from **48 early-design features**, before any LCA exists? Which prompt design makes it better?", 31);
para(c, "Target: the **enclosure**, stages A1–A3, kgCO₂e per m² floor; also the whole building, A–C.", 26, GRAY);
c.y += 0.25;
section(c, "Data");
bullets(c, ["**292** North American buildings with a reference LCA (Benke et al. 2025).",
  "**Hit** = reference within ±20% of the estimate. Scored on **88 held-out** buildings.",
  "**30 outliers** removed: LCAs without the enclosure (13), no glass modelled (11), partial renovations (6)."], { fs: 28 });
c.y += 0.25;
section(c, "Why the plain prompt fails");
{
  const half = (c.w - 0.4) / 2, y0 = c.y;
  const h1 = bigNumber(c.x, y0, half, "20.5%", "held-out buildings within ±20% (v1)", "B4534C", 96, 23);
  const h2_ = bigNumber(c.x + half + 0.4, y0, half, "0.46", "log–log slope: all pulled toward ~55", "B4534C", 96, 23);
  c.y = y0 + Math.max(h1, h2_) + 0.2;
}
bullets(c, ["**HFC-blown XPS never considered**, yet 15.5% of all enclosure carbon.",
  "**Envelope area guessed** when not given.",
  "**No feature describes the wall assembly.**"], { fs: 27 });
h3(c, "Failure modes by version", 28, CARD);
image(c, "poster_failure_modes.png", "Median estimate over reference by group for prompt versions v1 to v4");
para(c, "Median estimate / reference by group, 262 buildings without outliers. v4 brings every group close to 1×.", 21, GRAY);

// ---- centre: the research story ---------------------------------------------------------------
c = cols.C;
section(c, "Method: one loop per prompt version");
drawLoop(c.x, c.y, c.w);
c.y += 2.95;
c.y = drawPath(c.x, c.y, c.w) + 0.4;
section(c, "Pulling the points onto the line");
image(c, "poster_scatter.png", "Estimate versus reference for prompts v1, v3 and v4");
para(c, "Each dot is a building, coloured when inside ±20%; black line = median per reference bin. v3's literature numbers bend the line toward the diagonal; v4 centres the cloud on it.", 22, GRAY);
{
  const qh = 1.35;
  slide.addShape(pres.shapes.RECTANGLE, { x: c.x, y: c.y + 0.1, w: 0.14, h: qh, fill: { color: CARD }, line: { color: CARD, width: 0 }, objectName: "key finding bar" });
  tx(c.x + 0.45, c.y + 0.1, c.w - 0.5, qh, "Literature helps when it is **distilled into numbers at the step where the model decides**, not when whole papers sit in the context.",
    { fs: 34, italic: true, color: CARD, face: THEME.headFontFace, ls: 1.05 });
  c.y += qh + 0.3;
}

function drawLoop(x0, y0, w) {
  // one row of arrow shapes: the loop every prompt version goes through
  const steps = [["Prompt vN", "task text + 48 features"], ["Run", "Claude Opus 5.5 · 292 × 3"],
    ["Score", "±20% hits vs reference LCA"], ["Diagnose", "read 876 answers"]];
  const tint = ["F7E3E1", "F0CBC7", "E6ABA6", "8C1515"];
  const n = steps.length, ov = 0.38, bw = (w + ov * (n - 1)) / n, bh = 1.6;
  steps.forEach(([t, s], i) => {
    const x = x0 + i * (bw - ov);
    slide.addShape(i === 0 ? "homePlate" : "chevron", { x, y: y0, w: bw, h: bh, fill: { color: tint[i] }, line: { color: "FFFFFF", width: 3 },
      objectName: "loop step " + (i + 1) });
    const dark = i === n - 1;
    tx(x + (i === 0 ? 0.35 : 0.75), y0 + 0.14, bw - 1.2, 0.6, `${i + 1}  ${t}`, { fs: 28, bold: true, color: dark ? "FFFFFF" : CARD, valign: "top" });
    tx(x + (i === 0 ? 0.35 : 0.75), y0 + 0.74, bw - 1.2, 0.55, s, { fs: 21, color: dark ? "FFFFFF" : INK, valign: "top" });
  });
  // return path: diagnose -> prompt
  const ry = y0 + bh + 0.42, xa = x0 + w - bw / 2, xb = x0 + 0.9;
  vline(xa, y0 + bh, ry - y0 - bh, CARD, 4);
  hline(xb, ry, xa - xb, CARD, 4);
  arrow(xb, ry, xb, y0 + bh + 0.04, CARD, 4);
  slide.addShape(pres.shapes.RECTANGLE, { x: x0 + w / 2 - 4.1, y: ry - 0.3, w: 8.2, h: 0.6, fill: { color: "FFFFFF" }, line: { color: "FFFFFF", width: 0 }, objectName: "loop label bg" });
  tx(x0 + w / 2 - 4.1, ry - 0.3, 8.2, 0.6, "change one thing, run again", { fs: 26, italic: true, bold: true, color: CARD, align: "center" });
}

function drawPath(x0, y0, w) {
  // compact rows: version | change | bar of held-out coverage (scale 0-60%)
  const rows = [
    { k: "v1", t: "Plain prompt", s: "innate knowledge", v: 20.5, a: 19.5 },
    { k: "v2", dead: true, t: "+ step-by-step method", s: "advice repeated, not applied → dropped, back to v1", v: 18.2, a: 15.1 },
    { k: "docs", dead: true, lit: true, t: "Whole papers in context", s: "made it worse → dropped, back to v1", v: 15.9, a: 15.8 },
    { k: "v3", lit: true, t: "Literature distilled into numbers", s: "EPD and CLF values where the model picks them", v: 26.1, a: 25.0 },
    { k: "side" },
    { k: "v4", lit: true, t: "Literature take-off + benchmark", s: "50 / 50 · benchmark from development buildings", v: 35.2, a: 32.2 },
    { k: "WB", t: "Same loop: whole building A–C", s: "model alone 46.6% → + mass route + benchmark", v: 56.8, a: 53.4 }];
  const labW = 1.55, textW = 9.6, barX = x0 + labW + textW + 0.35, barW = x0 + w - barX - 2.3, scale = barW / 60;
  const rowH = 1.36, sideH = 0.66;
  // header row
  tx(x0, y0, labW + textW, 0.5, "What each turn changed", { fs: 25, bold: true, color: INK });
  tx(barX, y0, 28.4 * scale - 0.15, 0.5, "held-out (grey: all 292)", { fs: 18, color: GRAY });
  let y = y0 + 0.62;
  hline(x0, y, w, INK, 2);
  const yTopBars = y;
  const yEndEnclosure = yTopBars + rowH * (rows.length - 2) + sideH;   // all rows except the whole building
  vline(barX + 28.4 * scale, yTopBars, yEndEnclosure - yTopBars, GRAY, 2, "dash");
  tx(barX + 28.4 * scale + 0.12, yTopBars - 0.5, 3.6, 0.45, "one constant: 28.4%", { fs: 18, color: GRAY, align: "left", valign: "bottom" });
  rows.forEach(r => {
    if (r.k === "side") {
      tx(x0 + labW, y, w - labW, sideH, "↳ before v4: feature study (10 inputs enough) · 30 outliers flagged · data ceiling · 88 held-out split",
        { fs: 19, italic: true, color: GRAY });
      y += sideH;
      hline(x0, y, w, HAIR, 1.5);
      return;
    }
    const col = VC[r.k], dead = !!r.dead, mid = y + rowH / 2;
    tx(x0, y, labW, rowH, r.k, { fs: 34, bold: true, color: col, face: THEME.headFontFace });
    tx(x0 + labW, y + 0.14, textW, 0.6, r.t, { fs: 28, bold: true, color: dead ? MUTED : INK, valign: "bottom" });
    tx(x0 + labW, y + 0.78, textW, 0.45, r.s, { fs: 21, color: dead ? MUTED : GRAY, italic: dead, valign: "top" });
    if (r.lit) {
      slide.addShape(pres.shapes.ROUNDED_RECTANGLE, { x: x0 + labW + textW - 2.05, y: y + 0.24, w: 1.95, h: 0.4, rectRadius: 0.08,
        fill: { color: "FFFFFF" }, line: { color: dead ? MUTED : CARD, width: 1.75 }, objectName: "literature tag " + r.k });
      tx(x0 + labW + textW - 2.05, y + 0.24, 1.95, 0.4, "LITERATURE", { fs: 15, bold: true, color: dead ? MUTED : CARD, align: "center" });
    }
    // bars: all 292 (thin, grey) under held-out (thick, coloured)
    slide.addShape(pres.shapes.RECTANGLE, { x: barX, y: mid - 0.27, w: r.v * scale, h: 0.42, fill: { color: col }, line: { color: col, width: 0 }, objectName: "bar " + r.k });
    slide.addShape(pres.shapes.RECTANGLE, { x: barX, y: mid + 0.2, w: r.a * scale, h: 0.1, fill: { color: "C9C6C1" }, line: { color: "C9C6C1", width: 0 }, objectName: "bar all " + r.k });
    slide.addText(`${r.v.toFixed(1)}%`, { x: barX + r.v * scale + 0.1, y: mid - 0.42, w: 1.55, h: 0.56, fontSize: 32, bold: true,
      color: dead ? MUTED : (r.k === "v1" ? "C2665F" : col), fontFace: THEME.headFontFace, margin: [0, 0, 0, 4], valign: "middle",
      fill: { color: "FFFFFF" }, isTextBox: true, objectName: "value " + r.k });
    slide.addText(`${r.a.toFixed(1)}%`, { x: barX + r.a * scale + 0.1, y: mid + 0.12, w: 0.9, h: 0.32, fontSize: 17, color: MUTED,
      margin: [0, 0, 0, 3], valign: "middle", fill: { color: "FFFFFF" }, isTextBox: true, objectName: "value all " + r.k });
    y += rowH;
    hline(x0, y, w, HAIR, 1.5);
  });
  return y;
}

// ---- right: results, whole building, takeaways -------------------------------------------------
c = cols.R;
section(c, "Results");
{
  const y0 = c.y;
  const a = bigNumber(c.x, y0, c.w, "35.2%", "enclosure, final prompt v4, held-out (v1: 20.5%; all 292: 32.2%)", CARD, 140, 25);
  c.y = y0 + a + 0.3;
  const b = bigNumber(c.x, c.y, c.w, "56.8%", "whole building, held-out (model alone 46.6%; all 292: 53.4%)", TEAL, 118, 25);
  c.y += b + 0.15;
}
para(c, "Held-out: 88 buildings no table was fitted on. One constant for every building scores 28%; a model trained on the data 26–34%.", 22, GRAY);
h3(c, "Whole building, stages A–C", 30, TEAL);
image(c, "poster_bands_wholebuilding.png", "Band figure for the whole building: model alone versus model plus mass route and benchmark", c.w * 0.92, c.x + c.w * 0.04);
para(c, "All 292 buildings sorted by reference (black dot); bar = estimate ±20%, teal = hit. A more tightly fitted version reaches 60.3% on all buildings, in-sample.", 20, GRAY);
c.y += 0.15;
section(c, "Takeaways");
bullets(c, ["**Errors are structured**: compression and material blind spots.",
  "**Literature works when distilled** into numbers at the decision step, not as whole documents.",
  "**The features set a ceiling** near a third; going further needs the wall and insulation assembly.",
  "**The whole building is easier**: the material mass carries the estimate."], { fs: 28, numbered: true });

// ---- footer ------------------------------------------------------------------------------------
slide.addText("Data: Benke et al. (2025) Sci. Data 12, doi:10.1038/s41597-025-05216-0 (CC BY 4.0). Intensities: CLF North American Material Baselines 2023/2025, PCI, Kawneer and RDH EPDs; stock facts: PNNL and DOE prototypes. Model: Claude Opus 5.5 (medium effort). Prompts: see the printed sheet. Code and model answers: github.com/HeshanChen/CEE226LCA",
  { x: M, y: H - 0.78, w: W - 2 * M, h: 0.5, fontSize: 19, color: GRAY, margin: 0, isTextBox: true });

console.log("column bottoms (in):", Object.values(cols).map(k => k.y.toFixed(2)).join(", "), "| limit", LIMIT.toFixed(2));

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
