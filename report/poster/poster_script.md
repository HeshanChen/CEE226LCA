# Poster presentation: script and Q&A

CEE226 Group 8. All numbers are the poster's: held-out (88 buildings) first, all 292 in brackets.

## 30-second version (for a quick visitor)

"We asked whether a large language model can estimate the embodied carbon of a building's envelope from the 48 features known at early design, before any LCA exists. On 292 North American buildings, a plain prompt gets only one building in five within ±20% of the reference LCA, worse than guessing one constant. By reading the model's answers and changing one thing at a time, we got to 35% on held-out buildings, as good as a machine-learning model trained on the data. So the answer is yes, with the right prompt: literature distilled into numbers, plus a benchmark by building type."

## 2-minute walkthrough (point to the poster as you go)

1. **[Question, top left]** "Our question: can an LLM estimate the embodied carbon of a building enclosure from 48 early-design features, before any LCA exists? We used 292 buildings with reference LCAs from Benke et al. 2025. The target is the enclosure, stages A1 to A3, per square metre of floor. A hit means the reference lies within ±20% of the estimate, and we score on 88 held-out buildings."
2. **[Why the plain prompt fails, left column]** "With a plain prompt, Claude Opus 5.5 hits only 20.5%, worse than one constant for every building, which gets 28%. Two reasons: it pulls every building toward about 55, so the slope is only 0.46; and it never considers HFC-blown XPS insulation, which alone is 15.5% of all enclosure carbon."
3. **[Method diagram, centre]** "So we worked in a loop: run the prompt three times on all 292 buildings, score it, read the 876 answers, change one thing, run again. Two changes made it worse: general method advice, and four whole papers in the context. What worked was literature distilled into numbers at the step where the model decides, that's v3 at 26%, and then weighing that literature take-off equally against a benchmark by building type, that's v4 at 35.2%."
4. **[Scatter, centre bottom]** "You can see it here: v3 bends the line toward the diagonal, and v4 centres the cloud on it."
5. **[Results, right]** "v4 reaches 35.2% on the held-out buildings, above the constant and level with machine learning trained on this dataset, 26 to 34%. As an extension, the whole building reaches 56.8%, using a mass route: material mass per square metre times a carbon factor per kilogram."
6. **[Takeaway, bottom right]** "So yes, with the right prompt. The errors are structured, so you can read them and fix them; literature helps when it is distilled into numbers; and what limits the envelope is the information in the features, which don't describe the wall assembly. The full prompt is on the printed sheet."

## 中文版（理解用）

1. 我们的问题：LLM 能不能在还没有任何 LCA 的早期设计阶段，只靠 48 个特征估出建筑外围护结构的隐含碳？数据是 Benke 等人 2025 年的 292 栋北美建筑，目标是围护 A1–A3、每平米楼面。参考值落在估算 ±20% 以内算命中，成绩按 88 栋测试楼算。
2. 普通 prompt 只命中 20.5%，比所有楼猜同一个值（28%）还差。原因有两个：一是把所有楼都往 55 左右拉，斜率只有 0.46；二是完全没考虑 HFC 发泡的 XPS 保温，而它占围护碳排的 15.5%。
3. 我们按循环做：每版跑 3 轮、打分、读 876 个回答，只改一处再跑。加方法建议、把四篇整篇文献放进上下文，都让结果变差。把文献提炼成数字、放在模型做决定的那一步有效（v3，26%）；再把这份文献清单估算和按建筑类型的基准值各占一半（v4，35.2%）。
4. 散点图：v3 把中位线往对角线掰，v4 把点云整体对准对角线。
5. v4 在测试楼上 35.2%，高于常数，和用这批数据训练的机器学习（26–34%）持平。延伸到整楼，用质量路线（每平米材料质量 × 每公斤碳排系数）达到 56.8%。
6. 结论：能，只要 prompt 用对。误差有规律，读得出来也改得掉；文献要提炼成数字才有用；限制围护精度的是信息，特征里没有墙体构造。完整 prompt 在打印的那张纸上。

## Q&A

**1. ±20% 命中是什么意思？为什么用这个指标？**
"A hit means the reference LCA lies within ±20% of our estimate. It's the course's metric, so results are comparable. We also track the median log error, the bias and the run-to-run variation, and they move the same way."

**2. 35% 是不是太低了？**
"On its own it sounds low, but compare: one constant for every building gets 28%, and a machine-learning model trained on this very dataset gets 26 to 34% on unseen buildings. So 35% is at the ceiling of what these 48 features support. The missing piece is the wall assembly, which no feature describes."

**3. Benchmark 是什么？是不是用了答案？**（最可能被问，口径要一致）
"It's a typical value by building type, the standard approach in the CLF benchmark reports. For North American enclosures the literature gives no independent value per building type; the published ones come from this same dataset, including our test buildings. So we computed it from the development buildings only, and the 88 test buildings never entered it. Where an independent value exists, it agrees: offices, about 78 in WBCSD and Arup, 79 in ours."

**4. 只用 benchmark 不就行了？**
"Alone it gets 25% on the held-out buildings, below the constant, and the literature take-off alone also gets 25%. Averaged, they reach 35.2%. The take-off brings building-specific information and noise; the benchmark removes the noise."

**5. 怎么保证没有过拟合、没有数据泄露？**
"88 buildings are held out, stratified by project type and climate, and no table was fitted on them. v4 was designed on the development buildings only, and every finding from the error analysis replicates on the development set alone. As an upper-bound check we even fitted the tables to the reference data itself: that only reaches 35.6%, in-sample."

**6. 为什么加文献反而变差？**
"The papers describe today's low-carbon products, like HFO-blown foam and recent EPDs, but the reference LCAs were modelled with the tool data of their year, which used HFC-blown XPS. The model read the papers and used them to justify the low end of its range. When we gave the same kind of knowledge as numbers at the step where it picks a value, it applied them."

**7. HFC 发泡的 XPS 是什么？为什么这么重要？**
"Extruded polystyrene insulation blown with HFC gases. It carries about 44 kg CO2e per kg, against about 1 for mineral wool. It was banned in Canada and several US states from 2021 and US-wide only from 2025, so LCA tools of that period modelled it. It's 15.5% of all enclosure carbon in this dataset, and the plain prompt never mentioned it."

**8. 30 个异常值去掉了吗？**
"No, they stay in every score. They're 30 reference values that don't describe the building: 13 LCAs that never assessed the enclosure, 11 new buildings with little or no glass in the inventory, and 6 partial renovations. Three fixed rules flag them from the reference data alone, never from our estimates. No prompt gets more than 5 of them right."

**9. 整楼为什么更容易？质量路线是什么？**
"Its values are less spread out, and the material mass almost fixes the result. The mass route is mass per square metre of floor times a carbon factor per kilogram: 0.37 for concrete, 0.49 for steel, 0.47 for wood. The example on the poster is a steel hospital: 1,574 kg per square metre gives 771; combined with the model's 500 and the benchmark's 521, the final is 642 against a reference of 722, a hit. The caveat is that the mass comes from the LCA's own inventory, so it isn't known at early design, which is why the whole building is an extension."

**10. 能不能做得更好？换个架构呢？**
"We checked. Fitting the tables to the reference data itself raises the envelope only from 32 to 35.6%, in-sample, and the fitted whole-building prompt drops to 52% on held-out buildings. No design we tried beats v4 on unseen buildings. The limit is the information in the features, not the model."

**11. 和机器学习比，LLM 的优势在哪？**
"It matches a trained model without being trained on the data; it only needs the prompt and a ten-value benchmark table. And every estimate comes with a readable take-off: areas, assemblies, intensities. That's how we found every error, and v3's answers name the building's largest material in 95% of cases."

**12. 用的什么模型？怎么跑的？**
"Claude Opus 5.5 as Claude Code subagents, medium reasoning effort. Each version ran three times on all 292 buildings, 876 answers per version. The subagents had no web access and never saw the reference values. v4's run-to-run variation is about 5%."

**13. 哪些特征最重要？**
"Ten early-design inputs are as informative as all 48. Building use matters more than climate. What's missing is the assembly: which wall, which glazing system, which insulation product."

**14. v4 有什么代价？**
"It's more compressed, with a slope of 0.36. It's better for typical buildings and worse for unusual ones; very light envelopes are overestimated."

**15. 实际能用吗？下一步做什么？**
"As a first estimate at early design for a typical building, yes, but not as a replacement for an LCA. Next, early-design datasets should record the wall type and the insulation product, and reference datasets should flag LCAs that skipped the enclosure."

**16. 结果在统计上显著吗？**
"On all 292 buildings, v4 beats v3 significantly, McNemar p = 0.035. On the 88 held-out buildings only v4 against the plain prompt is significant, also p = 0.035; 88 buildings is a small sample."
