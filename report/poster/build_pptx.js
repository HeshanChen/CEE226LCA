// build_pptx.js - the conference poster as an editable one-slide PowerPoint (48 x 36 in).
// Layout: slim white header (CEE lockup only); three columns, the centre one widest and holding the
// research story (one loop per prompt version, and the estimates pulled onto the line). Context and
// diagnosis on the left, results and supporting figures on the right.
// Text, tables and the method diagram are native; figures are 300-dpi PNGs from make_poster_figures.py.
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
            accent3: "2A78D6", accent4: "EDA100", accent5: "175E54", accent6: "820000", hlink: "8C1515", folHlink: "820000" } };
const VC = { v1: "2A78D6", v2: "EDA100", v3: "E04F39", v4: "175E54", D: "8F8C87", WB: "4D4F53" };
const CARD = "8C1515", INK = "1A1A1A", GRAY = "4D4F53", LIGHT = "F4F1EE";

const W = 48, H = 36, M = 0.9, GAP = 0.85, HEAD = 4.25, TOP = HEAD + 0.55, LIMIT = H - 1.0;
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

function h2(c, t) {
  slide.addShape(pres.shapes.LINE, { x: c.x, y: c.y, w: c.w, h: 0, line: { color: CARD, width: 4 }, objectName: "rule " + t });
  slide.addText(t, { x: c.x, y: c.y + 0.14, w: c.w, h: 0.9, fontFace: THEME.headFontFace, fontSize: 50, bold: true,
    color: CARD, margin: 0, valign: "top", isTextBox: true, objectName: "h2 " + t });
  c.y += 1.2;
}
function h3(c, t, fs = 32) {
  const h = nlines(t, fs, c.w) * fs * 1.2 / 72;
  slide.addText(runs(t, { fontSize: fs, color: INK, bold: true }), { x: c.x, y: c.y, w: c.w, h, margin: 0, valign: "top", isTextBox: true });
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
  slide.addText(num, { x, y, w, h: fs * 1.15 / 72, fontFace: THEME.headFontFace, fontSize: fs, bold: true, color, margin: 0,
    valign: "top", isTextBox: true });
  const lh = nlines(label, lfs, w) * lfs * 1.25 / 72 + 0.05;
  slide.addText(runs(label, { fontSize: lfs, color: GRAY }), { x, y: y + fs * 1.15 / 72 + 0.05, w, h: lh, margin: 0, valign: "top", isTextBox: true });
  return fs * 1.15 / 72 + 0.1 + lh;
}
function rbox(x, y, w, h, fill, line = null, lw = 2.5, name = "box") {
  slide.addShape(pres.shapes.ROUNDED_RECTANGLE, { x, y, w, h, rectRadius: 0.12, fill: { color: fill },
    line: line ? { color: line, width: lw } : { color: fill, width: 0 }, objectName: name });
}
function tx(x, y, w, h, content, o = {}) {
  slide.addText(typeof content === "string" ? runs(content, { fontSize: o.fs || 22, color: o.color || INK, bold: !!o.bold, italic: !!o.italic }) : content,
    { x, y, w, h, margin: 0, valign: o.valign || "middle", align: o.align || "left", isTextBox: true, fontFace: o.face,
      lineSpacingMultiple: o.ls || 1.0, objectName: o.name || "label" });
}
function seg(x1, y1, x2, y2, { color = GRAY, width = 3, head = false, dash = null } = {}) {
  const line = { color, width };
  if (dash) line.dashType = dash;
  if (head) line[(x2 > x1 || y2 > y1) ? "endArrowType" : "beginArrowType"] = "triangle";
  slide.addShape(pres.shapes.LINE, { x: Math.min(x1, x2), y: Math.min(y1, y2), w: Math.abs(x2 - x1), h: Math.abs(y2 - y1), line, objectName: "connector" });
}
function node(cx, cy, r, color, label) {
  slide.addShape(pres.shapes.OVAL, { x: cx - r, y: cy - r, w: 2 * r, h: 2 * r, fill: { color }, line: { color: "FFFFFF", width: 3 }, objectName: "node " + label });
  tx(cx - r, cy - r, 2 * r, 2 * r, label, { fs: 28, bold: true, color: "FFFFFF", align: "center", name: "node label " + label });
}

// ---- header: white, slim, CEE lockup only --------------------------------------------------
const [lw0, lh0] = pngSize(path.join(ASSET, "cee_cardinal.png"));
const logoW = 7.4, logoH = logoW * lh0 / lw0;
slide.addImage({ path: path.join(ASSET, "cee_cardinal.png"), x: W - M - logoW, y: (HEAD - logoH) / 2 - 0.05, w: logoW, h: logoH,
  altText: "Stanford Civil and Environmental Engineering logo" });
const tw = W - 2 * M - logoW - 1.0;
slide.addText("Can an LLM estimate the embodied carbon of a building enclosure?", { x: M, y: 0.5, w: tw, h: 1.35,
  fontFace: THEME.headFontFace, fontSize: 84, bold: true, color: CARD, margin: 0, valign: "top", isTextBox: true, fit: "none" });
slide.addText("Iterative prompt design for early-stage A1–A3 estimates on 292 North American buildings", { x: M, y: 1.95, w: tw, h: 0.65,
  fontSize: 38, color: INK, margin: 0, valign: "top", isTextBox: true });
slide.addText("George Zheng · Zixuan Zhao · Heshan Chen · Fei Cheng · Jamie Liu   |   CEE226 · Group 8 · Fall 2026", { x: M, y: 2.72, w: tw, h: 0.55,
  fontSize: 28, color: GRAY, margin: 0, valign: "top", isTextBox: true });
slide.addShape(pres.shapes.LINE, { x: M, y: HEAD - 0.2, w: W - 2 * M, h: 0, line: { color: CARD, width: 6 }, objectName: "header rule" });

// ---- left: question, data, why the plain prompt fails -----------------------------------------
let c = cols.L;
h2(c, "Question");
para(c, "Can an LLM estimate a building's embodied carbon from **48 early-design features**, before any LCA exists? Which prompt design makes it better?", 32);
para(c, "Target: the **enclosure**, stages A1–A3, kgCO₂e per m² floor; also the whole building, A–C.", 27, GRAY);
c.y += 0.45;
h2(c, "Data");
bullets(c, ["**292** North American buildings with a reference LCA (Benke et al. 2025).",
  "**Hit** = reference within ±20% of the estimate. Scored on **88 held-out** buildings.",
  "**30 outliers** removed: LCAs without the enclosure (13), no glass modelled (11), partial renovations (6)."], { fs: 29 });
c.y += 0.45;
h2(c, "Why the plain prompt fails");
{
  const half = (c.w - 0.4) / 2, y0 = c.y;
  const h1 = bigNumber(c.x, y0, half, "20.5%", "held-out buildings within ±20% (v1)", CARD, 100, 24);
  const h2_ = bigNumber(c.x + half + 0.4, y0, half, "0.46", "log–log slope: all pulled toward ~55", CARD, 100, 24);
  c.y = y0 + Math.max(h1, h2_) + 0.25;
}
bullets(c, ["**HFC-blown XPS never considered**, yet 15.5% of all enclosure carbon.",
  "**Envelope area guessed** when not given.",
  "**No feature describes the wall assembly.**"], { fs: 28 });
c.y += 0.3;
h3(c, "Failure modes by version", 30);
image(c, "poster_failure_modes.png", "Median estimate over reference by group for prompt versions v1 to v4");
para(c, "Median estimate / reference by group, 262 buildings without outliers. v4 brings every group close to 1×.", 22, GRAY);

// ---- centre: the research story ---------------------------------------------------------------
c = cols.C;
h2(c, "From 20.5% to 35.2%: one loop per prompt version");
drawLoop(c.x, c.y, c.w);
c.y += 3.55;
const pathH = 15.6;
drawPath(c.x, c.y, c.w, pathH);
c.y += pathH + 0.25;
h3(c, "Pulling the points onto the line", 32);
image(c, "poster_scatter.png", "Estimate versus reference for prompts v1, v3 and v4");
para(c, "Each dot is a building (coloured: inside ±20%); black line: median per reference bin. The literature numbers of v3 bend the line toward the diagonal; v4 centres the cloud on it.", 22, GRAY);

function drawLoop(x0, y0, w) {
  const bh = 1.95, gapA = 0.62, bw = (w - 3 * gapA) / 4, by = y0 + 0.05;
  const steps = [["① Prompt vN", "task text + 48 features"], ["② Run", "Claude Opus 5.5 · 292 buildings × 3 runs"],
    ["③ Score", "±20% hits vs the reference LCA"], ["④ Diagnose", "read 876 answers: what went wrong?"]];
  steps.forEach(([t, s], i) => {
    const x = x0 + i * (bw + gapA);
    rbox(x, by, bw, bh, "FFFFFF", CARD, 3, "loop step " + (i + 1));
    tx(x + 0.22, by + 0.12, bw - 0.44, 0.62, t, { fs: 29, bold: true, color: CARD, valign: "top" });
    tx(x + 0.22, by + 0.8, bw - 0.44, bh - 0.9, s, { fs: 24, color: INK, valign: "top", ls: 1.05 });
    if (i < 3) seg(x + bw + 0.05, by + bh / 2, x + bw + gapA - 0.05, by + bh / 2, { color: CARD, width: 5, head: true });
  });
  const ry = by + bh + 0.7, x1c = x0 + bw / 2, x4c = x0 + 3 * (bw + gapA) + bw / 2;
  seg(x4c, by + bh, x4c, ry, { color: CARD, width: 5 });
  seg(x4c, ry, x1c, ry, { color: CARD, width: 5 });
  seg(x1c, ry, x1c, by + bh + 0.05, { color: CARD, width: 5, head: true });
  rbox(x0 + w / 2 - 4.2, ry - 0.34, 8.4, 0.68, "FFFFFF", null, 0, "loop label bg");
  tx(x0 + w / 2 - 4.2, ry - 0.34, 8.4, 0.68, "change one thing, run again", { fs: 28, italic: true, bold: true, color: CARD, align: "center" });
}

function drawPath(x0, y0, w, hAvail) {
  tx(x0, y0, w * 0.6, 0.55, "**What each turn changed**", { fs: 30 });
  tx(x0 + w * 0.45, y0, w * 0.55, 0.55, "large: 88 held-out buildings · small: all 292", { fs: 22, color: GRAY, align: "right" });
  const rows = [
    { k: "v1", t: "**Plain prompt**, innate knowledge", s: "everything pulled toward ~55 · XPS never considered", v: "20.5%", a: "19.5%" },
    { k: "v2", dead: true, t: "**+ step-by-step method, named materials**", s: "advice repeated, not applied → back to v1", v: "18.2%", a: "15.1%" },
    { k: "D", dead: true, lit: true, t: "**Whole documents in context**", s: "papers in the context made it worse → back to v1", v: "15.9%", a: "15.8%" },
    { k: "v3", lit: true, t: "**Literature distilled into the prompt**", s: "EPD and CLF numbers where the model picks them", v: "26.1%", a: "25.0%" },
    { k: "side" },
    { k: "v4", lit: true, t: "**Literature take-off + benchmark by use**", s: "50 / 50 · benchmark from the development buildings", v: "35.2%", a: "32.2%" },
    { k: "WB", t: "**Same loop, whole building A–C**", s: "model alone 46.6% → + mass route + benchmark", v: "56.8%", a: "53.4%" }];
  const top = y0 + 0.75, rowH = (y0 + hAvail - top) / rows.length;
  const sx = x0 + 0.6, pillW = 3.0, cardR = x0 + w - pillW - 0.25;
  const yc = i => top + rowH * i + rowH / 2;
  seg(sx, yc(0), sx, yc(5), { color: GRAY, width: 8 });
  seg(sx, yc(5), sx, yc(6), { color: GRAY, width: 6, dash: "dash" });
  rows.forEach((r, i) => {
    const y = yc(i), ch = rowH - 0.22;
    if (r.k === "side") {
      const items = ["**Feature study**\n10 inputs enough", "**30 outliers**\nflagged by rules", "**Data ceiling**\nconstant 28%", "**Held-out split**\n88 buildings"];
      const bx0 = x0 + 1.45, bw2 = (x0 + w - bx0 - 3 * 0.25) / 4;
      items.forEach((s, j) => {
        const bx = bx0 + j * (bw2 + 0.25);
        rbox(bx, y - ch / 2, bw2, ch, LIGHT, null, 0, "side analysis " + (j + 1));
        tx(bx + 0.12, y - ch / 2, bw2 - 0.24, ch, s, { fs: 21, align: "center" });
      });
      seg(bx0 - 0.05, y, sx + 0.1, y, { color: "8F8C87", width: 3.5, head: true });
      return;
    }
    const dead = !!r.dead, nx = dead ? sx + 1.1 : sx, cx0 = dead ? sx + 1.85 : sx + 0.8;
    if (dead) {
      seg(sx, y, nx - 0.45, y, { color: "8F8C87", width: 3.5, dash: "dash" });
      seg(nx, y - 0.45, nx, y - rowH / 2 + 0.02, { color: "8F8C87", width: 3.5 });
      seg(nx, y - rowH / 2 + 0.02, sx + 0.1, y - rowH / 2 + 0.02, { color: "8F8C87", width: 3.5, head: true });
    }
    rbox(cx0, y - ch / 2, cardR - cx0, ch, dead ? "FFFFFF" : LIGHT, dead ? "C9C6C1" : null, 2.5, "card " + r.k);
    const tagW = r.lit ? 2.05 : 0;
    tx(cx0 + 0.25, y - ch / 2 + 0.05, cardR - cx0 - 0.45 - tagW, ch * 0.52, r.t, { fs: 28, color: dead ? GRAY : INK, valign: "bottom" });
    tx(cx0 + 0.25, y + 0.06, cardR - cx0 - 0.45, ch * 0.44, r.s, { fs: 22, color: GRAY, italic: dead, valign: "top" });
    if (r.lit) {
      rbox(cardR - tagW - 0.12, y - ch / 2 + 0.12, tagW, 0.42, dead ? "8F8C87" : GRAY, null, 0, "literature tag " + r.k);
      tx(cardR - tagW - 0.12, y - ch / 2 + 0.12, tagW, 0.42, "LITERATURE", { fs: 16, bold: true, color: "FFFFFF", align: "center" });
    }
    node(nx, y, 0.47, VC[r.k], r.k);
    const pc = dead ? "8F8C87" : VC[r.k];
    rbox(cardR + 0.25, y - ch / 2, pillW, ch, "FFFFFF", pc, 4, "pill " + r.k);
    tx(cardR + 0.25, y - ch / 2 + 0.04, pillW, ch * 0.62, (dead ? "✗ " : "") + r.v, { fs: 44, bold: true, color: pc, align: "center", face: THEME.headFontFace, valign: "bottom" });
    tx(cardR + 0.25, y + ch * 0.13, pillW, ch * 0.34, "all 292: " + r.a, { fs: 18, color: GRAY, align: "center", valign: "top" });
  });
}

// ---- right: results, whole building, takeaways -------------------------------------------------
c = cols.R;
h2(c, "Results");
{
  const y0 = c.y;
  const a = bigNumber(c.x, y0, c.w, "35.2%", "enclosure, final prompt v4, held-out (v1: 20.5%; all 292: 32.2%)", CARD, 140, 25);
  c.y = y0 + a + 0.3;
  const b = bigNumber(c.x, c.y, c.w, "56.8%", "whole building, held-out (model alone 46.6%; all 292: 53.4%)", GRAY, 118, 25);
  c.y += b + 0.2;
}
para(c, "Held-out: 88 buildings that no table was fitted on. One constant for every building scores 28%; a model trained on the data 26–34%.", 22, GRAY);
c.y += 0.45;
h3(c, "Whole building, stages A–C", 30);
image(c, "poster_bands_wholebuilding.png", "Band figure for the whole building: model alone versus model plus mass route and benchmark");
para(c, "All 292 buildings sorted by reference (dot); bar = estimate ±20%, green = hit. Mass route = material mass × carbon per kg. A more tightly fitted version reaches 60.3% on all buildings, in-sample.", 20, GRAY);
c.y += 0.55;
h2(c, "Takeaways");
bullets(c, ["**Errors are structured**: compression and material blind spots.",
  "**Literature works when distilled** into numbers at the decision step, not as whole documents.",
  "**The features set a ceiling** near a third; going further needs the wall and insulation assembly.",
  "**The whole building is easier**: the material mass carries the estimate."], { fs: 29, numbered: true });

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
