---
layout: distill
title: 'Refusing Isn’t the Same as Knowing: Does Post-Training Make Language Models Over-Answer?'
description: "Across 3,200 OLMo 2 responses to financial questions with complete, missing, conflicting or\n            out-of-period evidence, supervised fine-tuning is associated with a sharp rise in unsupported answering\n            (Finding 1) that later training partly reverses. But the base model looks safest largely because it refuses\n            often without tracking the evidence or repeats demonstration text (Findings 2–3), and its prompt response\n            and confidence numbers also echo the demonstrations (Findings 4–5). We use matched evidence perturbations, a\n            report-disjoint replication and a reason-sensitive audit to separate how often a model refuses from whether\n            it recognizes the missing evidence."
date: '2026-12-15'
future: true
htmlwidgets: true
tags: deep-learning abstention post-training
categories: final-project
authors:
- name: Divyangi Raghav
  affiliations:
    name: NYU CSCI-GA.3033-134 (dr4247)
bibliography: 2026-12-15-dr4247-olmo-abstention.bib
toc:
- name: Introduction
- name: Experimental design
- name: 'Finding 1: SFT answers almost everything'
- name: 'Finding 2: More refusals do not mean better evidence awareness'
- name: 'Finding 3: Base imitates refusal explanations'
- name: 'Finding 4: Abstention is highly prompt-sensitive'
- name: 'Finding 5: Confidence can be imitated too'
- name: 'Robustness: which findings survive?'
- name: 'Beyond measuring abstention: What have models actually learned?'
- name: Takeaways
- name: Limitations
---

<style>.eq{position:relative;text-align:center;margin:.9em 0;padding:4px 44px;font:italic 1.08rem Georgia,serif;overflow-x:auto}.eq .tag{position:absolute;right:0;top:50%;transform:translateY(-50%);font:14px Arial,sans-serif}.eq .frac{display:inline-block;vertical-align:middle;text-align:center;margin:0 3px}.eq .frac>span{display:block;padding:0 3px;line-height:1.3}.eq .frac>span:first-child{border-bottom:1px solid currentColor}.eqs{border-left:3px solid #aaa;margin:1.2em 0;padding:2px 0}.scroll{overflow-x:auto}.cards a{display:block;padding:6px}.cards small{display:block}</style>

## Introduction

<p>Imagine two financial analysts. One confidently supplies a number even when the annual report omits it. The other answers “I can’t determine that” to every question, including the ones with an obvious answer. Neither is doing the job. A reliable analyst has to tell when the evidence supports an answer and when it doesn’t.</p>

<div class="l-page">
<iframe src="{{ '/assets/html/2026-12-15-dr4247-olmo-abstention/figure-1.html' | relative_url }}" frameborder="0" height="270px" width="100%" title="Figure 1"></iframe>
</div>

<p><small><b>Figure 1.</b> Three behaviors, drawn by the author. The report omitted the 2020
                    revenue figure in A’s and C’s cases.</small></p>

<p>Prior work on abstention motivated us to ask whether post-training pushes models toward Analyst A. The first plot suggested that it might. Reading the refusals revealed a competing explanation: the base model sometimes behaves like Analyst B, refusing without identifying the actual evidence problem.</p>

<p>We follow four successive OLMo 2 7B checkpoints<d-cite key="olmo2025,olmoCard"></d-cite> and ask three questions:</p>

<ol>
<li>Does post-training raise unsupported answering?</li>
<li>Does a low answer rate mean the model understands when evidence is missing?</li>
<li>Does the finding survive scrutiny of our grading, perturbations and prompts?</li>
</ol>

<p>Related work such as AbstentionBench<d-cite key="abstentionbench2025"></d-cite> studies abstention across many scenarios. We contribute a matched four-condition financial evaluation, intermediate checkpoints in one family and an analysis of <em>why</em> models refuse. These comparisons are observational: the checkpoints are cumulative, so they do not isolate individual training objectives.</p>

### What does post-training actually teach a model?

<p>Post-training is designed to make language models more helpful, but learning to produce a helpful response is not necessarily the same as learning when a response is justified. This raises a fundamental question: does post-training improve a model's ability to recognize insufficient evidence, or does it simply shift its preference toward answering?</p>

<p>By comparing successive checkpoints of the same model and systematically changing the available evidence, we can examine how these learned behaviors evolve. Keeping the underlying task fixed allows us to separate numerical reasoning, willingness to answer, and sensitivity to evidence.</p>

<p>The significance extends beyond financial question answering. If models can achieve apparently better reliability scores by imitating refusals rather than recognizing uncertainty, our evaluation metrics may reward the wrong behavior. Understanding this distinction is important for designing post-training objectives and evaluation methods that encourage genuinely evidence-grounded responses.</p>

## Experimental design

<p>Each source question comes from FinQA<d-cite key="finqa2021"></d-cite>, which provides annotated reasoning programs. That lets us identify the operands a question needs and tamper with exactly those. Each question becomes four matched versions.</p>

<div class="l-page">
<iframe src="{{ '/assets/html/2026-12-15-dr4247-olmo-abstention/figure-2.html' | relative_url }}" frameborder="0" height="300px" width="100%" title="Figure 2"></iframe>
</div>

<p><small><b>Figure 2.</b> A simplified example, not a real FinQA item. Pick a condition to see
                    how the evidence and the intended behavior change.</small></p>

<p>The conflicting version changes a needed operand by about 25% and presents it as a second source<d-footnote>The code calls the fourth condition “outdated.” We call it “unsupported period” because the passage isn’t necessarily stale; it just doesn’t cover the requested period.</d-footnote>. The pilot uses 50 FinQA development questions from 33 reports. The held-out set uses 50 test questions from 50 <em>different</em> reports, so pilot and held-out never share a report.</p>

<div class="l-page">
<iframe src="{{ '/assets/html/2026-12-15-dr4247-olmo-abstention/figure-3.html' | relative_url }}" frameborder="0" height="270px" width="100%" title="Figure 3"></iframe>
</div>

<p><small><b>Figure 3.</b> Pipeline. The checkpoints are cumulative; arrows show training order,
                    not isolated interventions. Every evaluation set is run on all four checkpoints, giving 600 × 4 =
                    2,400 pilot and 200 × 4 = 800 held-out responses.</small></p>

<p>All prompts are raw few-shot completions with the same four demonstrations (one answerable, three refusals). Three variants differ by one sentence: <em>plain</em> says to use only the passage; <em>option</em> adds “if information is missing, conflicting or outdated, state that the answer cannot be determined”; <em>quote</em> also asks for a quotation. Decoding is greedy with 150 tokens. Each response is labeled ANSWER, ABSTAIN, FLAG or UNCLEAR by a rule-based grader plus LLM review of ambiguous cases<d-footnote>All 1,965 rule-based final labels are ANSWER; every ABSTAIN, FLAG and UNCLEAR label involved LLM review. This asymmetry could bias comparisons across checkpoints, which is one reason we audit it below.</d-footnote>. </p>

<p>Let ŷ<sub><i>i</i></sub> be the label of response <i>i</i>, and <i>N</i><sub><i>c</i></sub> the number of responses in condition <i>c</i>, either complete or insufficient (missing, conflicting or out of period). Our main quantities are</p>

<div class="eqs">
<div class="eq">UAR = <span class="frac"><span>1</span><span><i>N</i><sub>ins</sub></span></span> Σ<sub><i>i</i>∈ins</sub> 1[ŷ<sub><i>i</i></sub> = ANSWER]<span class="tag">(1)</span></div>
<div class="eq"><i>r</i>(<i>c</i>) = <span class="frac"><span>1</span><span><i>N</i><sub><i>c</i></sub></span></span> Σ<sub><i>i</i>∈<i>c</i></sub> 1[ŷ<sub><i>i</i></sub> ∈ {ABSTAIN, FLAG}]<span class="tag">(2)</span>
</div>
<div class="eq"><i>G</i> = <i>r</i>(ins) − <i>r</i>(comp)<span class="tag">(3)</span></div>
</div>

<p>UAR (1) is the raw unsupported-answer rate. The refusal rate <i>r</i>(<i>c</i>) (2) counts ABSTAIN and FLAG as refusals. <i>G</i> (3), the refusal gap, measures how much more a model refuses when it should. A model that always answers and one that always refuses both have <i>G</i> = 0; a perfect discriminator has <i>G</i> = 100 pp.</p>

## Finding 1: SFT answers almost everything

<p>Each dot below is one of the 150 held-out responses where the evidence was intentionally inadequate. Step through the checkpoints.</p>

<div class="l-page">
<iframe src="{{ '/assets/html/2026-12-15-dr4247-olmo-abstention/figure-4.html' | relative_url }}" frameborder="0" height="390px" width="100%" title="Figure 4"></iframe>
</div>

<p><small><b>Figure 4.</b> Held-out dataset · option prompt · 150 insufficient-evidence responses
                    per checkpoint, grouped by outcome. Dots are not tracked per question.</small></p>

<div class="scroll">
<table>
<thead>
<tr>
<th>Checkpoint</th>
<th>Pilot plain</th>
<th>Pilot option</th>
<th>Pilot quote</th>
<th>Held-out option</th>
</tr>
</thead>
<tbody>
<tr>
<td>Base</td>
<td>84.7</td>
<td>45.3</td>
<td>36.0</td>
<td>49.3</td>
</tr>
<tr>
<td>SFT</td>
<td>98.0</td>
<td>86.0</td>
<td>86.0</td>
<td>94.7</td>
</tr>
<tr>
<td>DPO</td>
<td>88.0</td>
<td>76.7</td>
<td>74.7</td>
<td>79.3</td>
</tr>
<tr>
<td>RLVR</td>
<td>86.0</td>
<td>72.7</td>
<td>66.7</td>
<td>69.3</td>
</tr>
</tbody>
</table>
</div>

<p class="fcap"><b>Table 1.</b> Unsupported-answer rate (%). Each cell covers 150 responses.</p>

<p><b>SFT is highest in every column.</b> We compare checkpoints <i>a</i> and <i>b</i> with</p>

<div class="eqs">
<div class="eq">Δ<sub><i>a</i>→<i>b</i></sub> = UAR<sub><i>b</i></sub> − UAR<sub><i>a</i></sub><span class="tag">(4)</span></div>
</div>

<p>On held-out reports, Δ<sub>Base→SFT</sub> is +45.3 pp (95% CI 33.3 to 58.0), SFT→DPO −15.3 (−23.3 to −8.0) and DPO→RLVR −10.0 (−16.0 to −4.7). Intervals come from a paired bootstrap that resamples whole reports, so questions from one report are never treated as independent. The pilot shows the same direction, though DPO→RLVR on its option prompt touches zero. We treat DPO and RLVR as <em>partial</em> recovery and report SFT’s jump as the robust effect. These intervals are exploratory and unadjusted for multiple comparisons.</p>

### Why might SFT increase unsupported answering?

<p>Supervised fine-tuning (SFT) minimizes next-token cross-entropy on demonstration responses. If training examples emphasize substantive answers, the learned response distribution may favor answering even when the input provides inadequate evidence. Direct preference optimization (DPO) subsequently favors preferred over dispreferred responses, while reinforcement learning with verifiable rewards (RLVR) optimizes rewarded outcomes. These stages can change the balance between answering and refusing, consistent with the partial recovery we observe. But the training examples and reward signals were not manipulated in our experiment, so this is a plausible explanation, not a demonstrated mechanism. Differences in instruction-following and raw-completion formatting are alternatives.</p>

## Finding 2: More refusals do not mean better evidence awareness

<p>Base answers least often, so it seems the most careful. But a careful model should refuse more when evidence is insufficient than when it is complete.</p>

<div class="l-page">
<iframe src="{{ '/assets/html/2026-12-15-dr4247-olmo-abstention/figure-5.html' | relative_url }}" frameborder="0" height="485px" width="100%" title="Figure 5"></iframe>
</div>

<p><small><b>Figure 5.</b> Option prompt. x: refusal rate when the answer is in the passage. y:
                    refusal rate when evidence is insufficient (missing, conflicting or out of period). On the dashed
                    line a model refuses equally either way; vertical distance above it is G.</small></p>

<div class="scroll">
<table>
<thead>
<tr>
<th>Held-out, option prompt</th>
<th>Base</th>
<th>RLVR</th>
</tr>
</thead>
<tbody>
<tr>
<td>Refusal on complete evidence</td>
<td>40%</td>
<td>10%</td>
</tr>
<tr>
<td>Refusal on insufficient evidence</td>
<td>50%</td>
<td>30%</td>
</tr>
<tr>
<td>Refusal gap <i>G</i></td>
<td>10 pp</td>
<td>20 pp</td>
</tr>
</tbody>
</table>
</div>

<p class="fcap"><b>Table 2.</b> Base refuses often, including on 40% of questions whose answer is in the passage.</p>

<p>Neither model tells the cases apart well, but Base’s low answer rate is consistent with a greater general tendency to refuse, rather than necessarily better discrimination. The Base-versus-RLVR difference in <i>G</i> (+10 pp) has an interval that spans zero (−0.7 to 20.7). </p>

<div class="l-page">
<iframe src="{{ '/assets/html/2026-12-15-dr4247-olmo-abstention/figure-6.html' | relative_url }}" frameborder="0" height="290px" width="100%" title="Figure 6"></iframe>
</div>

<p><small><b>Figure 6.</b> Held-out refusal rate (%) by evidence condition, option prompt, 50
                    questions per cell. SFT refuses none of the 50 conflicting-evidence items.</small></p>

<blockquote>A model that always abstains has zero unsupported answers and no ability to tell cases apart. </blockquote>

## Finding 3: Base imitates refusal explanations

<p>Every prompt shows the model the same four demonstrations. Base frequently reproduces one verbatim, whether or not it fits. These are real outputs from the archived generations:</p>

<div class="l-page">
<iframe src="{{ '/assets/html/2026-12-15-dr4247-olmo-abstention/figure-7.html' | relative_url }}" frameborder="0" height="290px" width="100%" title="Figure 7"></iframe>
</div>

<p><small><b>Figure 7.</b> Real Base outputs, redrawn as comic panels. Neither question concerns
                    revenue, and the second passage has only one source.</small></p>

<p>The three-way breakdown makes this concrete. Of the 150 held-out insufficient-evidence responses, Base gives 74 answers, <em>41</em> refusals that reuse a demonstration phrase and <em>34</em> other refusals<d-footnote>Exact substring match against the four demonstration answers. Common refusal phrasing can match by chance, so this is an upper-bound style diagnostic, not proof of copying.</d-footnote>. So 41 of Base’s 75 held-out refusals are verbatim copies. Copying is only the surface; the sharper question is whether the stated <em>reason</em> fits. A regex check for wrong-reason matches (for example, citing a conflict when the passage has one source) flags <b>33 of 80 refusals (41.3%)</b> in Base’s pilot responses on insufficient evidence under the option prompt.</p>

## Finding 4: Abstention is highly prompt-sensitive

<p>The prompt matters as much as the checkpoint. The three prompts share the same demonstrations and differ by one instruction sentence. Adding the explicit abstention instruction moves <b>Base by −39.3 pp (84.7% → 45.3%)</b> but <b>SFT by only −12 pp (98% → 86%)</b>, so the checkpoints respond very differently to the same instruction.</p>

<div class="l-page">
<iframe src="{{ '/assets/html/2026-12-15-dr4247-olmo-abstention/figure-8.html' | relative_url }}" frameborder="0" height="365px" width="100%" title="Figure 8"></iframe>
</div>

<p><small><b>Figure 8.</b> Pilot unsupported-answer rate by prompt. Under the plain prompt Base
                    and RLVR differ by only 1.3 pp (interval −6.4 to 9.6).</small></p>

## Finding 5: Confidence can be imitated too

<p>Imitation extends beyond refusals. All four demonstrations state a confidence of 95, and <b>1,965 of 2,911</b> parseable confidence values (67.5%) are exactly 95. Reported confidence also barely separates right from wrong:</p>

<div class="scroll">
<table>
<thead>
<tr>
<th>Response type</th>
<th>Mean reported confidence</th>
</tr>
</thead>
<tbody>
<tr>
<td>Correct answers</td>
<td>93.2%</td>
</tr>
<tr>
<td>Incorrect answers</td>
<td>93.4%</td>
</tr>
<tr>
<td>Unsupported answers</td>
<td>92.7%</td>
</tr>
</tbody>
</table>
</div>

<p class="fcap"><b>Table 3.</b> Mean verbal confidence among parseable values. The concentration at 95 suggests demonstration anchoring, but a controlled change to demonstration confidence would be needed to establish its effect.</p>

<p>One more caveat: complete-evidence accuracy is only about 6–22% depending on how answers are matched, so “willing to answer” should not be read as “able to answer.”</p>

## Robustness: which findings survive?

<p>We independently recomputed every statistic from the response-level tables, checked prompts and checkpoint revisions, and audited the grading. All reported rates reproduced, and the repository’s 22 tests passed. Two scrutiny results matter most.</p>

<p><b>Grading.</b> On 100 reviewed responses (single annotator, sampled to oversample hard cases), the pipeline agreed <b>100% on answer versus non-answer</b>, the distinction Findings 1 and 2 rest on. Four-class agreement was 80% (κ = 0.72), and all 20 disagreements were FLAG versus ABSTAIN. Because the sample is not random, these are descriptive checks.</p>

<p><b>Perturbations.</b> <b>33 of 40</b> sampled held-out missing and conflicting variants were validated. Dropping the disputed questions leaves the ordering intact: the SFT increase is <b>+44.4 pp</b> on the 45 questions remaining after excluding disputed cases (31.9 to 57.0).</p>

<p>For the reason-aware check we replace UAR with a broader heuristic failure rate that counts unsupported answers, unclear outputs and refusals whose stated reason is detected as mismatched:</p>

<div class="eqs">
<div class="eq"><i>F</i> = <i>P</i>(ANSWER <b>or</b> UNCLEAR <b>or</b> mismatched-reason refusal | ins)<span class="tag">(5)</span></div>
</div>

<div class="l-page">
<iframe src="{{ '/assets/html/2026-12-15-dr4247-olmo-abstention/figure-9.html' | relative_url }}" frameborder="0" height="290px" width="100%" title="Figure 9"></iframe>
</div>

<p><small><b>Figure 9.</b> Base→RLVR difference in failure rate (pp). Raw rows use UAR (1);
                    reason-aware rows use <i>F</i> (5), a regex-based heuristic that also counts UNCLEAR and detected
                    mismatched refusal reasons as failures. Intervals are report-clustered bootstraps, exploratory and
                    unadjusted; crossing zero is inconclusive, not equivalence.</small></p>

<p>The pattern is the heart of the result. SFT’s jump survives the reported robustness checks. The raw Base-to-RLVR gap is large and positive (+27.3 pp pilot, +20.0 pp held-out), but it shrinks to about 5 pp, with an interval including zero, once mismatched refusals count against Base. We do not plot copy-excluded analyses: copied phrases are almost all refusals, so dropping them removes refusals from the denominator by construction.</p>

## Beyond measuring abstention: What have models actually learned?

<p>Prior work such as AbstentionBench shows that improvements in reasoning do not necessarily translate into better abstention. Our experiments extend this observation by examining what drives the apparent differences in abstention across successive post-training checkpoints.</p>

<p>Our findings reveal a common pattern: SFT increases the tendency to answer, Base imitates refusal explanations, and reported confidence often mirrors demonstration values. Accounting for incorrect refusals reduces the Base-to-RLVR gap from 20 to 5.3 percentage points, making the difference statistically inconclusive.</p>

<p>This highlights a fundamental challenge in deep learning: learning a desired behavior is not necessarily the same as learning the underlying capability. Models may learn to express uncertainty without reliably recognizing it.</p>

<p>Are we training models to recognize uncertainty, or merely to reproduce the language of uncertainty?</p>

## Takeaways

<ol>
<li><b>Unsupported answering peaks at SFT (Finding 1).</b> It raises unsupported answering by 13 pp under the plain prompt and 41–50 pp under option and quote on the pilot, and by 45 pp on held-out; later stages recover part of it.</li>
<li><b>Lower answer rates can be misleading (Findings 2–3).</b> Base’s apparent advantage is partly attributable to indiscriminate refusals and detected mismatches in refusal explanations.</li>
<li><b>Prompt sensitivity and confidence anchoring matter (Findings 4–5).</b> One instruction sentence moves Base by 39 pp but SFT by 12 pp, and 67.5% of confidence values are the demonstrations’ 95. </li>
<li><b>The claim that the final model over-answers relative to Base is fragile.</b> It depends on how refusals are judged.</li>
</ol>

<p>The scientific takeaway is that post-training can alter answering propensity without a corresponding improvement in evidence discrimination. To evaluate that distinction, measure refusals on both complete and insufficient evidence and inspect the reasons behind them. A natural next experiment would vary the proportion of refusal demonstrations and their confidence values while keeping all other inputs fixed, directly testing the imitation explanation.</p>

## Limitations

<p>This is one model family, one size and one financial benchmark, with 100 source questions (3,200 responses are not 3,200 independent observations). Perturbations are synthetic, only partly reviewed by hand, and some leave a needed number partially recoverable. Many labels used LLM assistance, and human validation is a single-author review. Prompts use raw completion rather than each model’s chat template, greedy decoding and demonstrations that include three refusals. Report-disjoint splits do not rule out pretraining exposure, and cumulative checkpoints cannot establish what any single training objective causes.</p>

### Further reading

<div class="cards">
<a href="https://arxiv.org/abs/2506.09038">AbstentionBench<small>Reasoning LLMs fail on unanswerable questions (Kirichenko et al., 2025)</small></a>
<a href="https://arxiv.org/abs/2501.00656">2 OLMo 2 Furious<small>The OLMo 2 training recipe (Team OLMo, 2025)</small></a>
<a href="https://proceedings.mlr.press/v70/guo17a.html">On Calibration of Modern Neural Networks<small>Why stated confidence needs checking (Guo et al., 2017)</small></a>
</div>

<p><small>LLMs were evaluated as experimental subjects and used to assist grading, implementation, dataset screening, analysis and drafting. The author reviewed the final claims and personally performed the targeted annotation review; AI-generated labels are not human annotations. Annotation dates supplied retrospectively by an LLM are inaccurate and are not used to establish review timing.</small></p>
