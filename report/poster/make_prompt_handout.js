// make_prompt_handout.js - the prompts on one double-sided Letter sheet, printed next to the poster.
// Front: the final enclosure prompt (v4). Back: system prompt, how a request is assembled, and the
// whole-building prompt (wb5). Text comes from report/latex/prompts/*.txt (exported from experiment_config.py
// by report/latex/make_prompts.py), so it is exactly what the runs used.
// Run: node report/poster/make_prompt_handout.js  ->  report/poster/prompt_handout.pdf
const fs = require("fs");
const path = require("path");
const { chromium } = require("playwright");

const P = path.resolve(__dirname, "../latex/prompts");
const read = f => fs.readFileSync(path.join(P, f), "utf8").trim();
const esc = s => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");

const html = `<!doctype html><html><head><meta charset="utf-8"><style>
@page { size: Letter; margin: 0.45in 0.5in 0.5in; }
body { font-family: "DejaVu Sans", Arial, sans-serif; color: #1a1a1a; margin: 0; }
h1 { font-family: "DejaVu Serif", Georgia, serif; font-size: 14pt; color: #8C1515; margin: 0 0 2px; }
.sub { font-size: 7.6pt; color: #4d4f53; margin: 0 0 6px; border-bottom: 2px solid #8C1515; padding-bottom: 4px; }
h2 { font-size: 9pt; color: #8C1515; margin: 6px 0 3px; break-after: avoid; }
.cols { column-count: 2; column-gap: 0.28in; column-fill: auto; }
.page { height: 9.95in; break-after: page; }
.page:last-child { break-after: auto; }
pre { font-family: "DejaVu Sans Mono", "Courier New", monospace; font-size: 7pt; line-height: 1.22; white-space: pre-wrap;
      overflow-wrap: anywhere; margin: 0; }
p, li { font-size: 7.4pt; line-height: 1.35; margin: 0 0 4px; }
ol { margin: 0 0 4px; padding-left: 14px; }
.box { background: #f4f1ee; padding: 4px 6px; margin: 0 0 6px; }
.foot { font-size: 6.6pt; color: #4d4f53; margin-top: 4px; }
</style></head><body>
<div class="page">
<h1>Final prompt: enclosure embodied carbon, A1–A3 (v4)</h1>
<p class="sub">CEE226 Group 8 · companion sheet to the poster · Claude Opus 5.5, medium effort · 35.2% of the 88 held-out buildings within ±20% of the reference LCA (32.2% of all 292). The benchmarks were fitted on the development buildings only. Task text exactly as run.</p>
<div class="cols" style="height: 9.2in"><pre>${esc(read("task_v4.txt"))}</pre></div>
</div>
<div class="page">
<h1>How a request is built · whole-building prompt (wb5)</h1>
<p class="sub">Back side. Full prompts, every model answer and the code: github.com/HeshanChen/CEE226LCA (report/appendix_prompts.md).</p>
<div class="cols" style="height: 9.2in">
<h2>System prompt</h2>
<div class="box"><pre>${esc(read("system.txt"))}</pre></div>
<h2>One request</h2>
<ol>
<li>System prompt (above).</li>
<li>Shared context: "Forget the information from previous sessions and calculate everything from the beginning.", then the glossary of the 48 features (one line per feature from data_glossary_LLM.xlsx), then the task text (front side for the enclosure; below for the whole building).</li>
<li>The building's features, one <code>field: value</code> line per non-empty feature.</li>
</ol>
<p>The model returns a range; its midpoint, averaged over 3 runs, is the estimate. A hit means the reference LCA lies within ±20% of the estimate.</p>
<h2>Whole building, stages A–C (wb5)</h2>
<p>56.8% of the 88 held-out buildings within ±20% with the tables fitted on the development buildings only (recomputed from the run's answers); 53.4% of all 292 with the tables printed here, which were fitted on all buildings. The model's own estimate alone (Step A): 46.6% held-out, 44.5% of all 292.</p>
<div class="box"><pre>${esc(read("task_wb5.txt"))}</pre></div>
<h2>Example building (project-225)</h2>
<div class="box"><pre>${esc(read("building_225.txt").split("\n").slice(0, 60).join("\n"))}</pre></div>
</div>
</div>
</body></html>`;

(async () => {
  const tmp = path.join(__dirname, "_handout.html");
  fs.writeFileSync(tmp, html);
  const browser = await chromium.launch();
  const page = await browser.newPage();
  await page.goto("file://" + tmp, { waitUntil: "load" });
  const out = path.join(__dirname, "prompt_handout.pdf");
  await page.pdf({ path: out, format: "Letter", printBackground: true, preferCSSPageSize: true });
  await browser.close();
  fs.unlinkSync(tmp);
  console.log("wrote", out);
})();
