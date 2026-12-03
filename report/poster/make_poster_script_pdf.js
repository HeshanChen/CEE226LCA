// make_poster_script_pdf.js - the poster presentation script on one printable Letter page.
// Content follows report/poster/poster_script.md (English text to speak, Chinese cues); all numbers are the poster's.
// Run: node report/poster/make_poster_script_pdf.js  ->  report/poster/poster_script.pdf
const fs = require("fs");
const path = require("path");
const { chromium } = require("playwright");

const walk = [
  ["左上 · Question", "Our question: can an LLM estimate the embodied carbon of a building enclosure from 48 early-design features, before any LCA exists? We used 292 buildings with reference LCAs from Benke et al. 2025. The target is the enclosure, stages A1 to A3, per square metre of floor. A hit means the reference lies within ±20% of the estimate, and we score on 88 held-out buildings."],
  ["左栏 · 普通 prompt 为什么失败", "With a plain prompt, Claude Opus 5.5 hits only 20.5%, worse than one constant for every building, which gets 28%. Two reasons: it pulls every building toward about 55, so the slope is only 0.46; and it never considers HFC-blown XPS insulation, which alone is 15.5% of all enclosure carbon."],
  ["中间 · 方法图", "So we worked in a loop: run the prompt three times on all 292 buildings, score it, read the 876 answers, change one thing, run again. Two changes made it worse: general method advice, and four whole papers in the context. What worked was literature distilled into numbers at the step where the model decides, that's v3 at 26%, and then weighing that literature take-off equally against a benchmark by building type, that's v4 at 35.2%."],
  ["中下 · 散点图", "You can see it here: v3 bends the line toward the diagonal, and v4 centres the cloud on it."],
  ["右栏 · Results", "v4 reaches 35.2% on the held-out buildings, above the constant and level with machine learning trained on this dataset, 26 to 34%. As an extension, the whole building reaches 56.8%, using a mass route: material mass per square metre times a carbon factor per kilogram."],
  ["右下 · Takeaway", "So yes, with the right prompt. The errors are structured, so you can read them and fix them; literature helps when it is distilled into numbers; and what limits the envelope is the information in the features, which don't describe the wall assembly. The full prompt is on the printed sheet."],
];

const qa = [
  ["Benchmark 是什么？是不是用了答案？（口径要一致）", "It's a typical value by building type, the standard approach in the CLF benchmark reports. For North American enclosures the literature gives no independent value per building type; the published ones come from this same dataset, including our test buildings. So we computed it from the development buildings only, and the 88 test buildings never entered it. Where an independent value exists, it agrees: offices, about 78 in WBCSD and Arup, 79 in ours."],
  ["35% 是不是太低了？", "Compare: one constant for every building gets 28%, and a machine-learning model trained on this very dataset gets 26 to 34% on unseen buildings. So 35% is at the ceiling of what these 48 features support. The missing piece is the wall assembly, which no feature describes."],
  ["只用 benchmark 不就行了？", "Alone it gets 25% on the held-out buildings, below the constant, and the literature take-off alone also 25%. Averaged, they reach 35.2%: the take-off brings building-specific information and noise, the benchmark removes the noise."],
  ["怎么保证没有过拟合、数据泄露？", "88 buildings are held out, stratified by project type and climate, and no table was fitted on them. v4 was designed on the development buildings only, and every finding from the error analysis replicates on the development set alone."],
  ["能不能做得更好？换个架构呢？", "We checked. Fitting the tables to the reference data itself raises the envelope only from 32 to 35.6%, in-sample, and the fitted whole-building prompt drops to 52% on held-out buildings. No design we tried beats v4 on unseen buildings. The limit is the information in the features, not the model."],
  ["30 个异常值去掉了吗？", "No, they stay in every score: 13 LCAs that never assessed the enclosure, 11 new buildings with little or no glass in the inventory, and 6 partial renovations. Three fixed rules flag them from the reference data alone, never from our estimates. No prompt gets more than 5 of them right."],
  ["为什么加文献反而变差？", "The papers describe today's low-carbon products, but the reference LCAs were modelled with the tool data of their year, which used HFC-blown XPS. The model used the papers to justify the low end. Given as numbers at the step where it picks a value, the same knowledge was applied."],
  ["整楼为什么更容易？质量路线是什么？", "Its values are less spread out, and the material mass almost fixes the result: mass per m² of floor × carbon per kg (concrete 0.37, steel 0.49, wood 0.47). Steel hospital: 1,574 kg/m² → 771; with the model's 500 and the benchmark's 521, final 642 against a reference of 722, a hit. Caveat: the mass comes from the LCA's own inventory, so it isn't known at early design."],
  ["LLM 比机器学习好在哪？", "It matches a trained model without being trained on the data, and every estimate comes with a readable take-off: areas, assemblies, intensities. v3's answers name the building's largest material in 95% of cases."],
];

const esc = s => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
const html = `<!doctype html><html><head><meta charset="utf-8"><style>
@page { size: Letter; margin: 0.4in 0.45in 0.4in; }
* { box-sizing: border-box; }
body { margin: 0; color: #1a1a1a; font-family: "DejaVu Sans", Arial, "Noto Sans CJK SC", sans-serif; font-size: 8.35pt; line-height: 1.3; }
.head { border-bottom: 2.5px solid #8C1515; padding-bottom: 3px; margin-bottom: 5px; display: flex; justify-content: space-between; align-items: baseline; }
.head h1 { font-family: "DejaVu Serif", Georgia, serif; font-size: 13pt; color: #8C1515; margin: 0; }
.head .sub { font-size: 7.8pt; color: #4d4f53; white-space: nowrap; }
.nums { background: #f4f1ee; border-left: 3px solid #8C1515; padding: 4px 7px; margin-bottom: 6px; font-size: 7.8pt; line-height: 1.38; }
.nums b { color: #8C1515; }
.grid { display: grid; grid-template-columns: 1fr 1fr; column-gap: 0.22in; }
h2 { font-size: 9.2pt; color: #8C1515; margin: 0 0 3px; padding-bottom: 1px; border-bottom: 1px solid #e3d9d3; }
h2 span { font-weight: normal; color: #4d4f53; font-size: 7.6pt; }
.pitch { font-size: 8.6pt; margin: 0 0 7px; font-style: italic; }
ol { margin: 0; padding-left: 15px; }
li { margin: 0 0 4.5px; }
.cue { display: inline-block; font-size: 7pt; font-weight: bold; color: #fff; background: #B5403B; border-radius: 2px; padding: 0 4px; margin-right: 3px; }
.q { margin: 0 0 4.2px; }
.q b { color: #8C1515; }
.note { margin-top: 5px; padding: 4px 6px; border: 1.2px solid #8C1515; border-radius: 3px; font-size: 7.6pt; }
</style></head><body>
<div class="head"><h1>Poster presentation · what to say</h1><div class="sub">CEE226 Group 8 · numbers: held-out 88 first, all 292 in brackets</div></div>
<div class="nums">
<b>Data</b> 292 buildings · 48 early-design features · 88 held-out (no table fitted on them) · hit = reference within ±20% of the estimate · 30 outliers (13 no enclosure in LCA / 11 little or no glass / 6 partial renovations), kept in all scores<br>
<b>Enclosure</b> v1 plain 20.5% (19.5) · v2 advice 18.2% (15.1) · whole papers 15.9% (15.8) · v3 literature numbers 26.1% (25.0) · <b>v4 final 35.2% (32.2)</b> · one constant 28.4% · ML trained on the data 26–34% · slope v1 0.46 → v3 0.59 → v4 0.36 · v4 run-to-run CV 5.3% · XPS = 15.5% of enclosure carbon<br>
<b>Whole building</b> <b>wb5 56.8% (53.4)</b> · model alone 46.6% (44.5) · FINAL = 0.2 A + 0.5 M + 0.3 B, M = mass ÷ floor area × F · <b>Upper-bound check</b> (fitted, in-sample): enclosure 35.6%, whole building 60.3% (held-out 52.3%)
</div>
<div class="grid">
<div>
<h2>30 seconds <span>· 路过的人</span></h2>
<p class="pitch">"${esc("We asked whether a large language model can estimate the embodied carbon of a building's envelope from the 48 features known at early design, before any LCA exists. On 292 North American buildings, a plain prompt gets only one building in five within ±20% of the reference LCA, worse than guessing one constant. By reading the model's answers and changing one thing at a time, we got to 35% on held-out buildings, as good as a machine-learning model trained on the data. So the answer is yes, with the right prompt: literature distilled into numbers, plus a benchmark by building type.")}"</p>
<h2>2 minutes <span>· 边讲边指海报</span></h2>
<ol>${walk.map(([cue, t]) => `<li><span class="cue">${esc(cue)}</span>${esc(t)}</li>`).join("")}</ol>
<div class="note"><b>措辞注意：</b> say "No design we tried beats v4 on unseen buildings", not "no architecture can". If someone cites a model trained on all the data at 56–61%: that is memorisation of its own training buildings, not prediction.</div>
</div>
<div>
<h2>Q&amp;A <span>· 最可能被问的</span></h2>
${qa.map(([q, a], i) => `<p class="q"><b>${i + 1}. ${esc(q)}</b> ${esc(a)}</p>`).join("")}
</div>
</div>
</body></html>`;

(async () => {
  const tmp = path.join(__dirname, "_script.html");
  fs.writeFileSync(tmp, html);
  const browser = await chromium.launch();
  const page = await browser.newPage();
  await page.goto("file://" + tmp, { waitUntil: "load" });
  const out = path.join(__dirname, "poster_script.pdf");
  await page.pdf({ path: out, format: "Letter", printBackground: true, preferCSSPageSize: true });
  await browser.close();
  fs.unlinkSync(tmp);
  console.log("wrote", out);
})();
