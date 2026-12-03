// build_talk.js - 3-slide talk (4-5 minutes): envelope, whole building, results.
// English and Chinese scripts are in each slide's speaker notes and on two backup slides at the end.
// Uses v1-v5 (enclosure) and wb5 (whole building); the later wb6 is deliberately not used.
// Run: NODE_PATH=<dir with pptxgenjs,jszip> PPTX_SKILL=<pptx skill dir> node report/talk/build_talk.js
const path = require("path");
const fs = require("fs");
const pptxgen = require("pptxgenjs");
const SKILL = process.env.PPTX_SKILL || "";
const FIG = path.resolve(__dirname, "../figures");
const WFIG = path.resolve(__dirname, "../weekly/figures");
const PFIG = path.resolve(__dirname, "../poster/figs");

const THEME = { name: "Stanford Cardinal", headFontFace: "Cambria", bodyFontFace: "Arial",
  colors: { dk1: "1A1A1A", lt1: "FFFFFF", dk2: "4D4F53", lt2: "F4F1EE", accent1: "8C1515", accent2: "B1040E",
            accent3: "2A78D6", accent4: "EDA100", accent5: "175E54", accent6: "820000", hlink: "8C1515", folHlink: "820000" } };
const HEX = THEME.colors;
const W = 13.333, M = 0.6, TOP = 1.45, BOT = 6.8;
const pres = new pptxgen();
pres.layout = "LAYOUT_WIDE";
pres.theme = { headFontFace: THEME.headFontFace, bodyFontFace: THEME.bodyFontFace };
pres.title = "LLM estimates of embodied carbon - CEE226 Group 8";
pres.author = "CEE226 Group 8";
const C = pres.SchemeColor;

// ---- layout -------------------------------------------------------------------------------
pres.defineSlideMaster({
  title: "CONTENT", background: { color: C.background1 },
  objects: [
    { placeholder: { options: { name: "title", type: "title", x: M, y: 0.35, w: 12.1, h: 0.8, fontFace: THEME.headFontFace,
      fontSize: 28, bold: true, color: C.accent1, margin: 0, valign: "middle", align: "left" }, text: "" } },
    { text: { text: "CEE226 Group 8 · LLM estimates of embodied carbon · Benke et al. (2025) dataset, 292 buildings",
      options: { x: M, y: 7.0, w: 9, h: 0.3, fontSize: 10, color: C.text2, margin: 0, valign: "middle" } } },
    { placeholder: { options: { name: "tag", type: "body", x: 9.7, y: 7.0, w: 2.5, h: 0.3, fontSize: 10, color: C.text2,
      align: "right", valign: "middle", margin: 0 }, text: "" } },
  ],
  slideNumber: { x: 12.35, y: 7.0, w: 0.4, h: 0.3, fontSize: 10, color: C.text2, align: "right" },
});

// ---- helpers --------------------------------------------------------------------------------
function pngSize(file) { const b = fs.readFileSync(file); return [b.readUInt32BE(16), b.readUInt32BE(20)]; }
function runs(s, base = {}) {                  // "**bold** text" -> runs
  return s.split(/(\*\*[^*]+\*\*)/).filter(Boolean).map(p => {
    const b = p.startsWith("**");
    return { text: b ? p.slice(2, -2) : p, options: { ...base, bold: b || !!base.bold } };
  });
}
function bullets(s, items, box, { fs = 15, gap = 6, color = C.text1 } = {}) {
  const out = [];
  items.forEach((it, i) => {
    const r = runs(it, { fontSize: fs, color });
    r[0].options.bullet = { indent: 16 };
    r[0].options.paraSpaceAfter = gap;
    if (i < items.length - 1) r[r.length - 1].options.breakLine = true;
    out.push(...r);
  });
  s.addText(out, { ...box, margin: 0, valign: "top", isTextBox: true, objectName: "bullets" });
}
function h3(s, text, box) {
  s.addText(text, { ...box, fontSize: 17, bold: true, color: C.accent1, margin: 0, valign: "bottom", isTextBox: true });
}
function image(s, file, box, alt, dir = FIG) {
  const p = path.join(dir, file);
  const [pw, ph] = pngSize(p);
  let w = box.w, h = w * ph / pw;
  if (h > box.h) { h = box.h; w = h * pw / ph; }
  s.addImage({ path: p, x: box.x + (box.w - w) / 2, y: box.y, w, h, altText: alt, objectName: file });
  return h;
}
function chartOpts(title, max) {
  return { showTitle: true, title, titleFontSize: 14, titleColor: HEX.dk1, titleFontFace: "+mn-lt",
    barGrouping: "stacked", barGapWidthPct: 45, showValue: true, dataLabelPosition: "inEnd",
    dataLabelColor: "FFFFFF", dataLabelFontSize: 12, dataLabelFontBold: true, dataLabelFontFace: "+mn-lt",
    dataLabelFormatCode: '0.0"%"', valAxisMinVal: 0, valAxisMaxVal: max, valAxisMajorUnit: 10,
    valAxisLabelFormatCode: '0"%"', valAxisLabelFontSize: 10, valAxisLabelColor: HEX.dk2, valAxisLabelFontFace: "+mn-lt",
    catAxisLabelFontSize: 11, catAxisLabelColor: HEX.dk1, catAxisLabelFontFace: "+mn-lt",
    valGridLine: { color: "E3DFDA", size: 0.75 }, catGridLine: { style: "none" },
    showLegend: true, legendPos: "b", legendFontSize: 10, legendColor: HEX.dk2, legendFontFace: "+mn-lt" };
}

// ---- scripts ------------------------------------------------------------------------------------
const EN = [
  `Our question: can a large language model estimate the embodied carbon of a building's envelope at early design, before any LCA exists? We used the 292 North American buildings of the Benke et al. 2025 dataset. For each building, Claude Opus 5.5 gets 48 early-design features and gives a range for the cradle-to-gate carbon of the enclosure, per square metre of floor. A hit means the reference LCA lies within plus or minus 20 percent of the estimate. We score on 88 held-out buildings that no table was fitted on.

Thirty reference values cannot be estimated from the features: LCAs that never assessed the enclosure, new buildings with little or no glass in the inventory, and partial renovations. We keep them in every score.

With a plain prompt, only one building in five was a hit: 20.5 percent. The model pulls every building toward a typical value, so light envelopes are overestimated and heavy ones underestimated. It also never considered HFC-blown XPS insulation, which alone is 15.5 percent of enclosure carbon.

So we changed the prompt one step at a time. Method advice and four whole papers in the context made it worse. Literature distilled into sourced component numbers, at the step where the model picks them, raised it to 26 percent. Weighing that take-off equally against a benchmark by building type, as the CLF benchmark reports do, raised it to 35.2 percent. Where the literature gives no benchmark number, we computed it from the development buildings only.`,
  `The whole building, stages A to C, is our extension, and we ran two versions. In the first, the model does everything itself: it estimates each element group from the 48 features with its own knowledge. That alone puts 46.6 percent of the held-out buildings within plus or minus 20 percent.

In the second, the model's estimate is combined with two more lines: a mass route, the total material mass per square metre of floor times a carbon factor per kilogram, about 0.37 for concrete, 0.49 for steel and 0.47 for wood structures, weighted 50 percent; and a benchmark by building type, 30 percent. The model's own estimate keeps 20 percent. That reaches 56.8 percent of the held-out buildings, 53.4 of all 292.

The whole building is easier than the envelope: its values are less spread out, and the material mass nearly fixes the result. One caveat: that mass comes from the reference LCA itself, so it would not be known at early design. In the figure, each row is a building sorted by its reference value; purple is a hit.`,
  `So, can an LLM estimate embodied carbon? Yes, with the right prompt. On the envelope, the held-out hit rate rose from 20.5 percent with the plain prompt to 35.2 percent with the final prompt. For scale: one constant for every building covers 28 percent, and a machine-learning model trained on this dataset reaches 26 to 34 percent. The LLM, never trained on these data, matches a trained model, and every estimate comes with a readable take-off. On the whole building, the model alone reaches 46.6 percent and the combined prompt 56.8.

Even fitting the tables to the reference data itself barely moves this: 35.6 percent on the envelope, in-sample. No design we tried does better on unseen buildings, so the limit is the information in the features.

Three lessons. One: the model's errors are structured, so reading its reasoning tells you which fix to make. Two: literature helps when it is distilled into numbers at the step where the model chooses them; general advice and long documents did not help. Three: what holds the envelope back is the information, not the model: the features do not describe the wall and insulation assembly. Thank you.`];
const ZH = [
  `我们的问题是：在早期设计阶段、还没有任何 LCA 的时候，大语言模型能不能估出建筑外围护结构的隐含碳？我们用的是 Benke 等人 2025 年数据集里的 292 栋北美建筑。每栋楼，模型 Claude Opus 5.5 拿到 48 个早期设计特征，给出围护结构从摇篮到大门阶段、每平米楼面的碳排范围。如果参考 LCA 的数值落在估算的正负 20% 以内，就算命中。成绩按 88 栋测试楼来算，这些楼不参与任何表格的拟合。

有 30 栋楼的参考值没法从特征估出来：有的 LCA 根本没评估围护，有的新建楼清单里几乎没有玻璃，还有的是局部改造。这 30 栋保留在所有成绩里。

用最简单的 prompt，只有五分之一命中，20.5%。模型把所有楼都往一个典型值拉，轻的围护被高估，重的被低估。它还完全没考虑 HFC 发泡的 XPS 保温，而光这一种材料就占围护碳排的 15.5%。

所以我们一次改一处。加方法建议、把四篇完整文献放进上下文，反而更差；把文献提炼成有出处的构件数值，放在模型选数字的那一步，提高到 26%；再把这份清单估算和按建筑类型的基准值各占一半，这是 CLF 基准报告的做法，提高到 35.2%。文献里没有的基准数值，我们只用开发集的楼来算。`,
  `整楼 A 到 C 阶段是我们的延伸，做了两个版本。第一个版本完全由模型自己来：它根据 48 个特征，凭自己的知识逐个构件组估算。光这样，测试楼里就有 46.6% 落在正负 20% 以内。

第二个版本在模型估算之外再加两条线：一是质量路线，每平米楼面的材料总质量乘以每公斤的碳排系数，混凝土结构大约 0.37，钢结构 0.49，木结构 0.47，占 50%；二是按建筑类型的基准值，占 30%；模型自己的估算保留 20%。这样测试楼命中 56.8%，全部 292 栋是 53.4%。

整楼比围护容易：数值没那么分散，而且材料质量基本决定了结果。需要说明的是，这个质量来自参考 LCA 本身，早期设计时其实拿不到。图里每一行是一栋楼，按参考值从低到高排，紫色表示命中。`,
  `所以，LLM 能估算隐含碳吗？能，只要 prompt 用对。围护结构上，测试楼命中率从最简单 prompt 的 20.5%，提高到最终 prompt 的 35.2%。做个参照：所有楼都猜同一个数能命中 28%；用这个数据集训练的机器学习模型是 26% 到 34%。没用这批数据训练过的 LLM 做到了训练模型的水平，而且每个估算都附带一份看得懂的构件清单。整楼上，模型单独做是 46.6%，组合后是 56.8%。

就算把表格直接拟合到参考数据上，围护也只到 35.6%，还是样本内。我们试过的任何设计在没见过的楼上都没有更好，所以上限是特征里的信息决定的。

三点体会：第一，模型的错误是有规律的，读它的推理过程就知道该改哪里；第二，文献要提炼成数字、放在模型选数字的那一步才有用，泛泛的指导和长篇文献没有用；第三，限制围护精度的是信息，不是模型：早期特征里没有墙体和保温的构造。谢谢大家。`];
const TIME = ["1:45", "1:30", "1:30"];
const TIME_ZH = ["约 1 分 45 秒", "约 1 分 30 秒", "约 1 分 30 秒"];
function notes(s, i) {
  s.addNotes(`EN (about ${TIME[i]})\n\n${EN[i]}\n\n中文（${TIME_ZH[i]}）\n\n${ZH[i]}`);
}

// ---- slide 1: envelope ----------------------------------------------------------------------
let s = pres.addSlide({ masterName: "CONTENT" });
s.addText("Envelope: the model compresses, the prompt corrects it", { placeholder: "title" });
s.addText("1 · Envelope (A1–A3)", { placeholder: "tag" });
s.addShape(pres.shapes.RECTANGLE, { x: M, y: TOP, w: W - 2 * M, h: 0.72, fill: { color: C.background2 },
  line: { color: C.background2, width: 0 }, objectName: "task strip" });
s.addText(runs("**Task:** 48 early-design features → enclosure carbon, A1–A3, kgCO₂e per m² floor · Claude Opus 5.5 · " +
  "**hit** = reference LCA within ±20% of the estimate · scored on **88 held-out** buildings, all 292 in brackets · **30 outliers kept in all scores**",
  { fontSize: 14, color: C.text1 }), { x: M + 0.2, y: TOP + 0.04, w: W - 2 * M - 0.4, h: 0.64, margin: 0, valign: "middle",
  isTextBox: true });
const LW = 5.9, RX = M + LW + 0.45, RW = W - M - RX;
h3(s, "Plain prompt (v1): 20.5% hits (19.5%)", { x: M, y: 2.35, w: LW, h: 0.4 });
bullets(s, ["**Compression:** every building pulled toward a typical value (slope 0.46).",
  "**Blind spot:** never considers HFC-blown XPS insulation, 15.5% of all enclosure carbon."],
  { x: M, y: 2.85, w: LW, h: 1.0 }, { fs: 14, gap: 4 });
image(s, "poster_scatter.png", { x: M, y: 4.08, w: LW, h: 2.7 }, "Estimate against reference for v1, v3 and v4: v3 bends the median line toward the diagonal, v4 centres the cloud on it", PFIG);
h3(s, "How the prompt changed (held-out 88; all 292 in brackets)", { x: RX, y: 2.35, w: RW, h: 0.4 });
const steps = [
  ["v1", "Plain prompt, innate knowledge (19.5%)", "20.5%", false],
  ["v2", "+ qualitative method advice: worse (15.1%)", "18.2%", false],
  ["docs", "+ 4 whole papers in the context: worse (15.8%)", "15.9%", false],
  ["v3", "+ literature numbers where the model picks them (25.0%)", "26.1%", false],
  ["v4", "literature take-off 50% + **benchmark** by building type 50%, final (32.2%)", "35.2%", true]];
const rowH = 0.78;
steps.forEach(([v, label, num, hi], i) => {
  const y = 2.88 + i * rowH;
  s.addShape(pres.shapes.RECTANGLE, { x: RX, y, w: RW, h: rowH - 0.1, fill: { color: hi ? C.background2 : C.background1 },
    line: { color: "E3DFDA", width: 0.75 }, objectName: "step " + v });
  s.addShape(pres.shapes.OVAL, { x: RX + 0.15, y: y + (rowH - 0.1 - 0.5) / 2, w: 0.5, h: 0.5,
    fill: { color: hi ? C.accent1 : C.text2 }, line: { color: hi ? C.accent1 : C.text2, width: 0 }, objectName: "badge " + v });
  s.addText(v, { x: RX + 0.15, y: y + (rowH - 0.1 - 0.5) / 2, w: 0.5, h: 0.5, fontSize: 13, bold: true, color: C.background1,
    align: "center", valign: "middle", margin: 0, isTextBox: true });
  s.addText(runs(label, { fontSize: 14, color: C.text1 }), { x: RX + 0.8, y, w: RW - 2.05, h: rowH - 0.1, margin: 0,
    valign: "middle", isTextBox: true });
  s.addText(num, { x: RX + RW - 1.2, y, w: 1.05, h: rowH - 0.1, fontFace: THEME.headFontFace, fontSize: 22, bold: true,
    color: hi ? C.accent1 : C.text1, align: "right", valign: "middle", margin: 0, isTextBox: true });
});
notes(s, 0);

// ---- slide 2: whole building --------------------------------------------------------------------
s = pres.addSlide({ masterName: "CONTENT" });
s.addText("Whole building: the material mass carries the estimate", { placeholder: "title" });
s.addText("2 · Whole building (A–C)", { placeholder: "tag" });
const L2 = 6.3;
h3(s, "Two versions, held-out 88 (all 292 in brackets)", { x: M, y: TOP, w: L2, h: 0.4 });
const ver = [["46.6%", "1 · Model alone (44.5%)", "The LLM estimates each element group from the 48 features with its own knowledge, no tables.", false],
  ["56.8%", "2 · Model + mass route + benchmark (53.4%)", "Own estimate 20% · mass route 50%: mass_total / floor area × carbon per kg (concrete 0.37, steel 0.49, wood 0.47) · benchmark by building type 30%.", true]];
ver.forEach(([num, head, body, hi], i) => {
  const y = TOP + 0.52 + i * 1.42, h = 1.3;
  s.addShape(pres.shapes.RECTANGLE, { x: M, y, w: L2, h, fill: { color: hi ? C.background2 : C.background1 },
    line: { color: "E3DFDA", width: 0.75 }, objectName: "version " + (i + 1) });
  s.addText(num, { x: M + 0.15, y, w: 1.55, h, fontFace: THEME.headFontFace, fontSize: 30, bold: true,
    color: hi ? C.accent1 : C.text1, align: "left", valign: "middle", margin: 0, isTextBox: true });
  s.addText([{ text: head, options: { fontSize: 15, bold: true, color: C.text1, breakLine: true } },
    { text: body, options: { fontSize: 12.5, color: C.text2 } }], { x: M + 1.75, y: y + 0.08, w: L2 - 1.9, h: h - 0.16, margin: 0,
    valign: "middle", isTextBox: true });
});
h3(s, "Why the whole building is easier than the envelope", { x: M, y: 4.85, w: L2, h: 0.4 });
bullets(s, ["Values are less spread out, and the material mass nearly fixes the result.",
  "**Caveat:** mass_total comes from the reference LCA itself, so it is not known at early design. The held-out score uses tables fitted on the other buildings."],
  { x: M, y: 5.35, w: L2, h: 1.45 }, { fs: 14, gap: 5 });
image(s, "poster_bands_wholebuilding.png", { x: M + L2 + 0.35, y: TOP, w: W - 2 * M - L2 - 0.35, h: BOT - TOP },
  "Band figure, whole building, all 292: the model alone covers 44.5 percent, the model plus mass route and benchmark 53.4 percent", PFIG);
notes(s, 1);

// ---- slide 3: results ---------------------------------------------------------------------------
s = pres.addSlide({ masterName: "CONTENT" });
s.addText("Results: yes, 35.2% on the envelope, 56.8% on the whole building", { placeholder: "title" });
s.addText("3 · Results", { placeholder: "tag" });
const CW = (W - 2 * M - 0.4) / 2;
s.addChart(pres.charts.BAR, [
  { name: "Our prompts", labels: ["Constant", "v1", "v2", "docs", "v3", "v4"], values: [null, 20.5, 18.2, 15.9, 26.1, 35.2] },
  { name: "One constant for every building", labels: ["Constant", "v1", "v2", "docs", "v3", "v4"], values: [28.4, null, null, null, null, null] }],
  { x: M, y: TOP, w: CW, h: 3.35, barDir: "col", chartColors: [HEX.accent1, "8F8C87"],
    ...chartOpts("Envelope A1–A3: held-out buildings within ±20%", 40), objectName: "envelope chart" });
const WBL = ["One constant", "Model alone", "+ mass route + benchmark"];
s.addChart(pres.charts.BAR, [
  { name: "Ours (Claude Opus 5.5)", labels: WBL, values: [null, 46.6, 56.8] },
  { name: "One constant for every building", labels: WBL, values: [36.4, null, null] }],
  { x: M + CW + 0.4, y: TOP, w: CW, h: 3.35, barDir: "col", chartColors: [HEX.accent1, "8F8C87"],
    ...chartOpts("Whole building A–C: held-out buildings within ±20%", 60), objectName: "whole building chart" });
s.addText(runs("Held-out: 88 buildings no table was fitted on (all 292: v4 **32.2%**, whole building **53.4%**). Upper-bound check: fitting the tables to the reference data itself " +
  "reaches only 35.6% (envelope) and 60.3% (whole building) in-sample, 52.3% held-out; no design we tried does better.", { fontSize: 12, color: C.text2 }),
  { x: M, y: TOP + 3.42, w: W - 2 * M, h: 0.45, margin: 0, valign: "top", isTextBox: true });
const lessons = [["Errors are structured", "Compression and blind spots (XPS). Reading the model's reasoning shows which fix to make."],
  ["Numbers, not advice", "Sourced numbers at the step where the model picks them help; general advice and long documents did not."],
  ["Features set the ceiling", "One constant covers 28%, a model trained on the data 26–34%. Going further needs the wall and insulation assembly."]];
const LWc = (W - 2 * M - 0.6) / 3;
lessons.forEach(([head, body], i) => {
  const x = M + i * (LWc + 0.3), y = 5.42;
  s.addShape(pres.shapes.RECTANGLE, { x, y, w: LWc, h: 1.35, fill: { color: C.background2 }, line: { color: C.background2, width: 0 },
    objectName: "lesson " + (i + 1) });
  s.addShape(pres.shapes.OVAL, { x: x + 0.15, y: y + 0.15, w: 0.42, h: 0.42, fill: { color: C.accent1 },
    line: { color: C.accent1, width: 0 }, objectName: "lesson badge " + (i + 1) });
  s.addText(String(i + 1), { x: x + 0.15, y: y + 0.15, w: 0.42, h: 0.42, fontSize: 14, bold: true, color: C.background1,
    align: "center", valign: "middle", margin: 0, isTextBox: true });
  s.addText(head, { x: x + 0.7, y: y + 0.12, w: LWc - 0.85, h: 0.48, fontSize: 15, bold: true, color: C.accent1, margin: 0,
    valign: "middle", isTextBox: true });
  s.addText(body, { x: x + 0.2, y: y + 0.62, w: LWc - 0.4, h: 0.68, fontSize: 12.5, color: C.text1, margin: 0, valign: "top",
    isTextBox: true });
});
notes(s, 2);

// ---- backup: the scripts ------------------------------------------------------------------------
function scriptSlide(title, tag, texts, heads, fs) {
  const sl = pres.addSlide({ masterName: "CONTENT" });
  sl.addText(title, { placeholder: "title" });
  sl.addText(tag, { placeholder: "tag" });
  const cw = (W - 2 * M - 0.6) / 3;
  texts.forEach((t, i) => {
    const x = M + i * (cw + 0.3);
    sl.addText(heads[i], { x, y: TOP - 0.05, w: cw, h: 0.4, fontSize: 14, bold: true, color: C.accent1, margin: 0,
      valign: "bottom", isTextBox: true });
    sl.addText(t.split("\n\n").map((p, j, a) => ({ text: p, options: { breakLine: j < a.length - 1, paraSpaceAfter: 5 } })),
      { x, y: TOP + 0.45, w: cw, h: BOT - TOP - 0.45, fontSize: fs, color: C.text1, margin: 0, valign: "top", isTextBox: true,
        objectName: "script " + (i + 1) });
  });
  sl.addNotes("Backup slide: the full speaker script, also in the notes of slides 1-3. Not presented.");
}
scriptSlide("Speaker script (English) · backup", "Backup · script EN", EN,
  [`Slide 1 · Envelope (about ${TIME[0]})`, `Slide 2 · Whole building (about ${TIME[1]})`, `Slide 3 · Results (about ${TIME[2]})`], 10.5);
scriptSlide("讲稿（中文）· 备用", "备用 · 中文讲稿", ZH,
  [`第 1 页 · 围护结构（${TIME_ZH[0]}）`, `第 2 页 · 整楼（${TIME_ZH[1]}）`, `第 3 页 · 结果（${TIME_ZH[2]}）`], 11);

(async () => {
  const out = path.resolve(__dirname, "talk.pptx");
  await pres.writeFile({ fileName: out });
  // pptxgenjs writes an <a:pPr> before every run of a mixed-format paragraph; keep only the first.
  const JSZip = require("jszip");
  const zip = await JSZip.loadAsync(fs.readFileSync(out));
  for (const name of Object.keys(zip.files).filter(n => /^ppt\/slides\/slide\d+\.xml$/.test(n))) {
    let xml = await zip.file(name).async("string");
    xml = xml.replace(/(<\/a:r>)<a:pPr\b[^>]*?(?:\/>|>[\s\S]*?<\/a:pPr>)/g, "$1");
    zip.file(name, xml);
  }
  fs.writeFileSync(out, await zip.generateAsync({ type: "nodebuffer", compression: "DEFLATE" }));
  if (SKILL) {
    const { applyTheme } = require(path.join(SKILL, "scripts/apply_theme.js"));
    await applyTheme(out, THEME);
  }
  fs.writeFileSync(path.resolve(__dirname, "script.md"),
    "# Speaker script / 讲稿 (3 slides, 4-5 minutes)\n\nGenerated by `report/talk/build_talk.js`; the same text is in the speaker notes of `talk.pptx`.\n\n" +
    EN.map((t, i) => `## Slide ${i + 1} (about ${TIME[i]})\n\n### English\n\n${t}\n\n### 中文（${TIME_ZH[i]}）\n\n${ZH[i]}\n`).join("\n"));
  const words = EN.join(" ").split(/\s+/).length;
  console.log("wrote", out, `| English script ${words} words (about ${(words / 135).toFixed(1)} min at 135 wpm)`);
})();
