---
layout: distill
title: "Skill or Shortcut? What DPO Teaches a Video Model"
description: "An empty softball field earns a higher physics score than a scene with a player. We trace how evaluator shortcuts and preference-loss shortcuts can inflate metrics without teaching the requested behavior, from VideoPhy-2 physics benchmarks to a controlled camera-motion diagnostic."
date: 2026-12-15
future: true
htmlwidgets: true
categories: final-project

authors:
  - name: Yiting Chen
    affiliations:
      name: "NYU CSCI-GA.3033-134, yc7725"
  - name: Yeyu Chi
    affiliations:
      name: "NYU CSCI-GA.3033-134, yc7720"

bibliography: 2026-12-15-yc7725-dpo-skill-or-shortcut.bib

toc:
  - name: "What counts as evidence of learning?"
  - name: "Experiment 1. Where did the physics gains go?"
  - name: "Experiment 2. Can we trust the judges and the metric?"
  - name: "Experiment 3. Did training learn the skill?"
  - name: "Experiment 4. Camera motion, measured without a judge"
  - name: "Discussion"
  - name: "Limitations"

_styles: >
  figure img { max-width: 100%; height: auto; border-radius: 6px; border: 1px solid #e5e7eb; }
  figure img.page-setup-diagram { display: block; box-sizing: border-box; width: 100%; height: auto; aspect-ratio: 1724 / 448; object-fit: cover; object-position: center 69%; }
  .vgrid { display: grid; gap: 10px 8px; }
  .vgrid.c1 { grid-template-columns: 1fr; }
  .vgrid.c2 { grid-template-columns: repeat(2, 1fr); }
  .vgrid.c3 { grid-template-columns: repeat(3, 1fr); }
  .vgrid.c4 { grid-template-columns: repeat(4, 1fr); }
  .vgrid video { width: 100%; height: auto; display: block; border-radius: 6px; border: 1px solid #e5e7eb; background: #000; }
  .vlabel { font-size: 0.8rem; color: #4b5563; margin-top: 3px; text-align: center; }
---

## What counts as evidence of learning?

> A softball is thrown from the outfield, arcing towards home plate, and dropped by the catcher.

<figure><div class="vgrid c1" style="max-width:560px;margin:0 auto"><div class="vcell"><video src="{{ 'assets/img/2026-12-15-yc7725-dpo-skill-or-shortcut/physics_softball_base.mp4' | relative_url }}" autoplay loop muted playsinline controls preload="auto" aria-label="Base model"></video><div class="vlabel">Base model</div></div><div class="vcell"><video src="{{ 'assets/img/2026-12-15-yc7725-dpo-skill-or-shortcut/physics_softball_phygdpo.mp4' | relative_url }}" autoplay loop muted playsinline controls preload="auto" aria-label="Base + released PhyGDPO adapter"></video><div class="vlabel">Base + released PhyGDPO adapter</div></div></div><figcaption>Figure 1. A selected VideoPhy-2 Hard example (seed 0, 50 denoising steps). After adding the released PhyGDPO adapter, the lower clip gains a physical commonsense point (3 to 4) while losing a semantic adherence point (3 to 2) by depicting an empty field without the catcher. Neither clip achieves a joint pass.</figcaption></figure>

**When direct preference optimization (DPO) improves an evaluation score or drives down its training loss on a video diffusion model, how do we distinguish genuine acquisition of the requested behavior from shortcuts in the evaluator or in the preference objective itself?** In the lower row of Figure 1, the catcher vanishes and the physics score goes up. A score cannot tell us whether the model learned how to animate a dropped catch when the catch never happens.

We investigate two distinct mechanisms by which a proxy signal can create the appearance of learning <d-cite key="amodei2016concrete,rafailov2023dpo,wallace2024diffusion"></d-cite>. First, an external evaluator can reward simpler or emptier scenes, fluctuate across scoring implementations, or disagree with human judgment. Second, an offline preference objective optimizes a relative margin between preferred and rejected clips; it can reduce loss by pushing up error on easy-to-separate negatives while barely improving its fit to demonstrations, or even while degrading them <d-cite key="pal2024smaug,razin2025unintentional"></d-cite>.

### Training setup

All four experiments use Wan2.1-T2V-1.3B <d-cite key="wan2025"></d-cite>. For our SFT and DPO runs, we added low-rank adapters (LoRA) to the diffusion transformer (DiT) and trained only the adapter weights <d-cite key="hu2022lora"></d-cite>. The original DiT weights, the umT5 text encoder, and the video autoencoder (VAE) stayed frozen.

<figure><img class="page-setup-diagram" src="{{ 'assets/img/2026-12-15-yc7725-dpo-skill-or-shortcut/dit-lora-training-setup.png' | relative_url }}" alt="The frozen umT5 encoder sends prompt features to the DiT. The DiT and its trainable LoRA adapters denoise the latent, and the frozen Wan-VAE decodes the result into video." /><figcaption>In the 50-step pipeline shown here, the DiT uses the prompt to denoise a latent video representation. The VAE decodes the result into 81 frames at 832 × 480 pixels.</figcaption></figure>

<table><thead><tr><th>Experiment</th><th>What we vary</th><th>Diagnostic question</th></tr></thead><tbody>
<tr><td>1 · Public adapter</td><td>Model weights under matched noise</td><td>Do higher mean physics scores produce more joint passes?</td></tr>
<tr><td>2 · Evaluation audit</td><td>Judge, batch size, and optical flow</td><td>How stable and human-aligned is the physics metric?</td></tr>
<tr><td>3 · Our physics runs</td><td>Objective (SFT vs. PhyGDPO) and step</td><td>Does judge choice flip checkpoint selection or show overfitting?</td></tr>
<tr><td>4 · Camera control</td><td>Prompt direction and negative type</td><td>Without a learned judge, which comparison drives DPO loss down?</td></tr>
</tbody></table>

Across paired audits on VideoPhy-2, we found no statistically reliable gain in joint task success, and we uncovered severe judge disagreement. Removing the learned judge on a controlled camera-pan task allowed us to inspect the optimization directly: SFT learned bidirectional pans at high noise levels where global motion forms, whereas Diffusion-DPO derived 94% of its mean preference margin by raising error on still negatives, concentrated at low noise levels.

## Experiment 1. Where did the physics gains go?

PhyGDPO reports that the VideoPhy-2 pass rate for Wan2.1-T2V-1.3B rose from 12.32% to 14.07% overall (+1.75 percentage points) and from 1.18% to 4.44% on Hard prompts <d-cite key="phygdpo,bansal2025videophy2"></d-cite>. The [publicly released rank-32 LoRA adapter](https://github.com/caiyuanhao1998/Open-PhyGDPO){:target="_blank"} comes from a separate training run, and our Base pass rates differ from the paper’s. We measured the effect of the released adapter by generating each pair of clips with the same prompt and initial noise, once with the Base model and once with the adapter.

At 50 denoising steps, we evaluated **180 Hard prompts at seeds 0 and 1** (360 matched pairs) and **410 non-Hard prompts**. AutoEval, the VideoCon-Physics judge used to score PhyGDPO training candidates, rates prompt following (Semantic Adherence, SA) and physical plausibility (Physical Commonsense, PC) on separate 1–5 scales <d-cite key="bansal2024videophy"></d-cite>. A clip passes when **both scores reach 4**.

### Paired comparison at 50 denoising steps

<table aria-label="Base and PhyGDPO outcomes at 50 denoising steps"><thead><tr><th scope="col">Metric</th><th scope="col">Hard<br><small>180 prompts × 2 seeds</small></th><th scope="col">Non-Hard<br><small>410 prompts</small></th></tr></thead><tbody>
<tr><th scope="row">Prompt following (SA ≥ 4)</th><td>8.9% → 8.6%</td><td>40.0% → 34.7%</td></tr>
<tr><th scope="row">Physics (PC ≥ 4)</th><td>44.7% → 49.7%</td><td>64.0% → 69.3%</td></tr>
<tr><th scope="row">Joint pass (SA ≥ 4 and PC ≥ 4)</th><td><strong>5.8% → 6.4%</strong></td><td><strong>33.3% → 29.3%</strong></td></tr>
<tr><th scope="row">Adapted clip moves less</th><td>62%</td><td>61%</td></tr>
</tbody></table>

<p><small>Arrows show Base → PhyGDPO. The last row gives the share of matched pairs in which OpenCV optical flow measured less motion in the adapted clip.</small></p>

More clips met the physics threshold in both groups. On Hard prompts, a 5.0 percentage point rise in physics passes yielded only two additional joint passes (21 to 23 of 360). On non-Hard prompts, the physics pass rate rose by 5.3 percentage points while the joint pass rate fell by 4.0 points. Fewer adapted clips met the prompt threshold in both groups.

<details><summary>Hard prompts by seed, denoising steps, and judge</summary>
<p>We also generated the same 360 Hard pairs at 20 denoising steps. The seed columns below give Base and adapted joint pass counts out of 180. Mean score changes and joint pass rate changes pool the two seeds.</p>
<table><thead><tr><th>Prompts, pipeline and judge</th><th>Seed 0</th><th>Seed 1</th><th>Mean ΔPC</th><th>Mean ΔSA</th><th>Δ joint (pp)</th></tr></thead><tbody>
<tr><td>Hard · 20 steps · AutoEval</td><td>15 → 15</td><td>16 → 11</td><td>+0.122</td><td>−0.114</td><td>−1.39</td></tr>
<tr><td>Hard · 20 steps · Gemini 3.6 Flash</td><td>17 → 14</td><td>16 → 15</td><td>+0.033</td><td>−0.050</td><td>−1.11</td></tr>
<tr><td>Hard · 50 steps · AutoEval</td><td>10 → 9</td><td>11 → 14</td><td>+0.089</td><td>−0.067</td><td>+0.56</td></tr>
<tr><td>Hard · 50 steps · Claude Opus 5.5</td><td>2 → 1</td><td>1 → 0</td><td>+0.242</td><td>−0.017</td><td>−0.56</td></tr>
</tbody></table>
<p>At 20 steps, the paired, action-clustered 95% bootstrap intervals for the joint pass rate change were [−3.89, +0.83] percentage points for AutoEval (10 gains, 15 losses, exact McNemar <i>p</i> = 0.424) and [−4.44, +1.94] for Gemini (18 gains, 22 losses, <i>p</i> = 0.636). The AutoEval tie at seed 0 included seven gains and seven losses. At 50 steps, exact McNemar tests on AutoEval joint passes gave <i>p</i> = 1.00 at seed 0 and <i>p</i> = 0.55 at seed 1.</p>
</details>

### Did higher physics scores trade off directly against the prompt?

The opposite signs of mean ΔPC (+0.122, 95% CI [+0.047, +0.194]) and mean ΔSA (−0.114, 95% CI [−0.172, −0.056]) under 20-step AutoEval look like a direct trade-off. Checking the paired distribution shows a more nuanced pattern. Within pairs, $$\Delta\text{PC}$$ and $$\Delta\text{SA}$$ were nearly uncorrelated under AutoEval (Pearson $$r = -0.053$$, Spearman $$\rho = -0.045$$, $$p = 0.40$$) and weakly positive under Gemini ($$r = +0.129$$, $$\rho = +0.123$$, $$p = 0.020$$). We then tracked every pair whose PC score crossed from below 4 to at least 4 in the 20-step run.

<table><thead><tr><th>SA outcome on new PC passes (Base → adapted)</th><th>AutoEval</th><th>Gemini 3.6 Flash</th></tr></thead><tbody>
<tr><td>Failed SA in both models</td><td><strong>50</strong></td><td><strong>43</strong></td></tr>
<tr><td>Passed SA in Base → failed in adapted</td><td>1</td><td>3</td></tr>
<tr><td>Failed SA in Base → passed in adapted</td><td>3</td><td>8</td></tr>
<tr><td>Passed SA in both models</td><td>3</td><td>6</td></tr>
<tr><td>Total new PC passes</td><td>57</td><td>60</td></tr>
</tbody></table>

Only **6 of 57** new AutoEval physics passes satisfied the prompt requirement; **50 of the remaining 51 already failed SA in Base**. Meanwhile, among the 15 AutoEval pairs that lost a joint pass, 8 failed on SA alone, 4 on PC alone, and 3 on both. Thus, higher average PC did not mainly come from sacrificing previously valid actions on the same clips. Instead, physics improvements accrued predominantly on clips that already missed the requested action, while separate semantic drops erased joint passes elsewhere.

Across both pipelines, higher average physical scores never translated into consistent joint gains, and most new physics passes still missed the requested action. Before attributing that pattern to the training objective, we need to know how much of it comes from the evaluators themselves.

## Experiment 2. Can we trust the judges and the metric?

Across the same 720 clips in the 20-step run, AutoEval passed 57 clips and Gemini passed 62, yet they agreed on only **10 passes** (611 both failed, Cohen's $$\kappa = 0.093$$). Among newly successful pairs, AutoEval found 10 and Gemini found 18, sharing **only 1 of 27 distinct improvements**. Because rare passes amplify overlap noise, we audited both judges against external human annotations and tested the stability of the scoring code itself.

### Human validation on held-out VideoPhy-2 clips

We drew 178 external Wan clips with human labels from [VideoPhy-2](https://huggingface.co/datasets/videophysics/videophy2_test){:target="_blank"}, used 16 to select our independent judge, and reserved 162 for held-out validation. Humans accepted 31 of the 162 clips (so a trivial all-fail classifier achieves 80.9% raw accuracy). We therefore report balanced accuracy, the mean of true-positive rate on human passes and true-negative rate on human failures.

<table><thead><tr><th>Held-out human benchmark (\(N = 162\))</th><th>AutoEval</th><th>Gemini 3.6 Flash</th></tr></thead><tbody>
<tr><td>Human passes recognized</td><td>3 / 31</td><td>17 / 31</td></tr>
<tr><td>Human failures rejected</td><td>125 / 131</td><td>114 / 131</td></tr>
<tr><td>Raw accuracy</td><td>79.0%</td><td>80.9%</td></tr>
<tr><td>Balanced accuracy</td><td><strong>52.5%</strong></td><td><strong>70.9%</strong></td></tr>
<tr><td>Spearman correlation with human SA / PC</td><td>0.27 / 0.05</td><td>0.57 / 0.25</td></tr>
</tbody></table>

AutoEval performed near chance in balanced accuracy (52.5%) and showed almost no rank correlation with human physics judgments (Spearman 0.05). Gemini outperformed AutoEval by **+18.4 pp** in balanced accuracy (95% CI [+8.6, +27.4]), catching 14 more human passes at the cost of 11 more false positives, though its physics rank correlation remained modest (0.25). These external labels establish that AutoEval is an unreliable proxy for human physics judgment, while leaving open which judge was right on our 27 generated pair gains.

### A batching artifact in the public AutoEval implementation

Inspecting the public 1.3B PhyGDPO training score tables revealed **505 zero SA entries out of 3,159 rows** (165 of 1,053 on seed 0), even though the rubric runs from 1 to 5 and zero indicates a parse failure. In the released repository, the 14B training-data scoring script invokes AutoEval with `--batch_size 2`, while the underlying mPLUG-Owl processor pads captions on the right <d-cite key="ye2023mplugowl"></d-cite>.

We tested this directly on **the exact same 180 seed-0 Base videos** by changing only `--batch_size` from 1 to 2. SA scores dropped on **83 of 180 clips** and rose on none, PC stayed unchanged on 176 of 180, and joint passes fell from **15 to 9** (8.33% to 5.00%, −3.33 pp). In ten unequal-length training caption pairs, mean SA fell from 4.30 to 0.60 for the shorter caption while remaining 3.70 for the longer caption (PC remained 3.90 on both), matching right-padding corruption during causal generation.

This artifact matters for training as well as evaluation. In the public PhyGDPO training code, each candidate's physics violation $$v = 1 - (\text{SA} + \text{PC})/10$$ scales both the margin multiplier $$\alpha(v)$$ and the outer loss weight $$\gamma(v)$$ in $$\mathcal{L}_{\text{PhyGDPO}} = \gamma(v)\log(1 + \exp(\beta\alpha(v)\Delta))$$. A spurious `SA = 0` entry inflates $$v$$ by +0.4 relative to a valid score of 4, distorting gradient weights during training. We ran all 20-step evaluations with batch size 1 to avoid this artifact. Because the paper's internal 1.3B benchmark scoring script is not publicly released, we cannot determine whether this bug affected the paper's published benchmark tables.

### Evaluator overfitting vs. motion reduction

To test directly for evaluator overfitting on the 20-step pairs, we computed the paired difference between AutoEval's and Gemini's estimates of $$\Delta\text{PC}$$. AutoEval exceeded Gemini by **+0.089 points**, with a 95% confidence interval of **[−0.028, +0.206]**. Because the interval crosses zero, these data show severe judge disagreement without establishing statistically reliable evaluator overfitting.

To check what changed in the generated pixels, we measured local motion in the 50-step run using the mean Farnebäck optical flow magnitude of the fastest 5% of pixels <d-cite key="farneback2003two"></d-cite>, which emphasizes foreground action such as a thrown ball. Under this metric, motion declined in **223 of 360** adapted clips (118/180 at seed 0, 105/180 at seed 1; geometric mean motion ratio −23% at seed 0 and −9% at seed 1). Both judges gave higher PC scores to slower clips (Spearman correlation between PC and top-5% flow was −0.15 and −0.13 for AutoEval; −0.28 and −0.22 for Claude). Regressing paired $$\Delta\text{PC}$$ on the log motion ratio estimates the PC change at zero motion shift.

<figure><img src="{{ 'assets/img/2026-12-15-yc7725-dpo-skill-or-shortcut/physics_score_vs_motion.png' | relative_url }}" alt="Figure 2. Observed 50-step physics-score shifts (filled) and regression-adjusted shifts at equal top-5% optical flow (open) across 180 prompts per seed. Error bars are 95% bootstrap confidence intervals over prompts. Adjusting for motion shrinks AutoEval&#x27;s estimated gain so that both seed intervals cross zero, whereas Claude retains a positive adjusted shift." /><figcaption>Figure 2. Observed 50-step physics-score shifts (filled) and regression-adjusted shifts at equal top-5% optical flow (open) across 180 prompts per seed. Error bars are 95% bootstrap confidence intervals over prompts. Adjusting for motion shrinks AutoEval&#x27;s estimated gain so that both seed intervals cross zero, whereas Claude retains a positive adjusted shift.</figcaption></figure>

After adjusting for top-5% motion, AutoEval's estimated PC gain shrank and crossed zero at both seeds, while Claude retained a positive shift. Because optical flow is measured after generation, this observational adjustment cannot prove that reduced motion caused the higher AutoEval scores. Moreover, the summary depends on which pixels are aggregated: at seed 1, mean optical flow across **all** pixels increased from 1.51 to 1.76 even as top-5% local flow declined, indicating that global camera drift and local object motion moved in opposite directions.

External human labels and the batch-size audit show that AutoEval is noisy and sensitive to formatting, while optical flow leaves room for a low-motion shortcut without proving causation. To test whether training itself drifts toward the training judge over time, we trained our own adapters from scratch and tracked both judges across checkpoints.

## Experiment 3. Did training learn the skill?

**Which checkpoint would we keep?** To track learning dynamics beyond a single released endpoint, we trained rank-48 LoRAs <d-cite key="hu2022lora"></d-cite> on one A100 over 1,042 complete VidGen-1M groups (one group per update, `lr = 1e-5`): SFT on real clips alone (1,000 updates) and PhyGDPO pairing each real clip with a sampled generated negative (up to 3,000 updates). In PhyGDPO's released loss (`train_PhyGDPO.py`), each negative's violation score $$v = 1 - (\text{SA} + \text{PC})/10$$ scales both the margin multiplier $$\alpha(v)$$ and sample weight $$\gamma(v)$$; we retained the released candidate scores, so corrupted `SA = 0` rows inflate $$v$$ by +0.4. Evaluating seed 0 on all 180 Hard prompts at 20 steps (table below and Figure 3), AutoEval would keep the untrained Base (15 vs. 13 at 3k; 3k − Base = −1.11 pp, 95% CI [−5.00, +2.78]), whereas Gemini prefers PhyGDPO at 2k or 3k (20 passes each; 3k − Base = +1.67 pp, [−4.44, +7.22], though only 10 prompts pass at both 2k and 3k). At 1,000 updates, SFT leads PhyGDPO by +2.78 pp [−0.56, +6.13] under AutoEval (14 vs. 9) and trails by −0.56 pp [−6.11, +5.00] under Gemini (16 vs. 17).

<table><thead><tr><th>Passing videos (of 180 hard prompts; seed 0, 20 denoising steps)</th><th>Base model (no training)</th><th>PhyGDPO, 1,000 updates</th><th>PhyGDPO, 2,000 updates</th><th>PhyGDPO, 3,000 updates</th><th>SFT, 1,000 updates</th></tr></thead><tbody>
<tr><td>Judged by AutoEval</td><td><strong>15/180</strong></td><td>9/180</td><td>12/180</td><td>13/180</td><td>14/180</td></tr>
<tr><td>Judged by Gemini</td><td>17/180</td><td>17/180</td><td><strong>20/180</strong></td><td><strong>20/180</strong></td><td>16/180</td></tr>
</tbody></table>

<figure><img src="{{ 'assets/img/2026-12-15-yc7725-dpo-skill-or-shortcut/checkpoint_audit.png' | relative_url }}" alt="Figure 3. Joint passes at seed 0 on the 180 hard prompts: base model (blue), our PhyGDPO checkpoints (green), and a separate SFT run at 1,000 updates (orange)." /><figcaption>Figure 3. Joint passes at seed 0 on the 180 hard prompts: base model (blue), our PhyGDPO checkpoints (green), and a separate SFT run at 1,000 updates (orange).</figcaption></figure>

**The reasoning.** Judge choice reverses both checkpoint selection (Base vs. 2k/3k) and objective ranking (SFT vs. PhyGDPO at 1,000 updates), even though every paired confidence interval includes zero. Moreover, later updates do not disproportionately favor the training judge (AutoEval stays below Base while Gemini edges upward), so these single-seed curves show model-selection sensitivity to the judge rather than confirmed evaluator overfitting.

**Can sampling find a success?** Group-based RL methods such as GRPO <d-cite key="shao2024deepseekmath,liu2025r1zero"></d-cite> require nonzero within-group reward variance to produce a learning signal. Across 30 previously failed hard prompts sampled with 8 fresh seeds each, only 3 of 240 base videos succeeded; in a frame-by-frame inspection of 5 selected failures (40 clips), 0 of 40 succeeded (including 3 false positives passed by AutoEval), with badminton repeatedly rendered as tennis (Figure 4) and cricket as baseball. Because these prompts were conditioned on prior failure, this audit does not claim the base model never passes Hard prompts (it passes ~8–9% overall), but it demonstrates severe sample sparsity on difficult scenes.

<figure><div class="vgrid c4"><div class="vcell"><video src="{{ 'assets/img/2026-12-15-yc7725-dpo-skill-or-shortcut/physics_badminton_seed2.mp4' | relative_url }}" autoplay loop muted playsinline controls preload="auto" aria-label="seed 2"></video><div class="vlabel">seed 2</div></div><div class="vcell"><video src="{{ 'assets/img/2026-12-15-yc7725-dpo-skill-or-shortcut/physics_badminton_seed3.mp4' | relative_url }}" autoplay loop muted playsinline controls preload="auto" aria-label="seed 3"></video><div class="vlabel">seed 3</div></div><div class="vcell"><video src="{{ 'assets/img/2026-12-15-yc7725-dpo-skill-or-shortcut/physics_badminton_seed4.mp4' | relative_url }}" autoplay loop muted playsinline controls preload="auto" aria-label="seed 4"></video><div class="vlabel">seed 4</div></div><div class="vcell"><video src="{{ 'assets/img/2026-12-15-yc7725-dpo-skill-or-shortcut/physics_badminton_seed5.mp4' | relative_url }}" autoplay loop muted playsinline controls preload="auto" aria-label="seed 5"></video><div class="vlabel">seed 5</div></div><div class="vcell"><video src="{{ 'assets/img/2026-12-15-yc7725-dpo-skill-or-shortcut/physics_badminton_seed6.mp4' | relative_url }}" autoplay loop muted playsinline controls preload="auto" aria-label="seed 6"></video><div class="vlabel">seed 6</div></div><div class="vcell"><video src="{{ 'assets/img/2026-12-15-yc7725-dpo-skill-or-shortcut/physics_badminton_seed7.mp4' | relative_url }}" autoplay loop muted playsinline controls preload="auto" aria-label="seed 7"></video><div class="vlabel">seed 7</div></div><div class="vcell"><video src="{{ 'assets/img/2026-12-15-yc7725-dpo-skill-or-shortcut/physics_badminton_seed8.mp4' | relative_url }}" autoplay loop muted playsinline controls preload="auto" aria-label="seed 8"></video><div class="vlabel">seed 8</div></div><div class="vcell"><video src="{{ 'assets/img/2026-12-15-yc7725-dpo-skill-or-shortcut/physics_badminton_seed9.mp4' | relative_url }}" autoplay loop muted playsinline controls preload="auto" aria-label="seed 9"></video><div class="vlabel">seed 9</div></div></div><figcaption>Figure 4. &#x27;A player uses a backhand clear, sending the shuttlecock high and deep into the opponent&#x27;s court.&#x27; Eight seeds of the base model: tennis every time. A GRPO group of 8 would score all zero.</figcaption></figure>

**Conclusion.** Our single-GPU physics training produced no cross-judge improvement, and severe base-model sparsity on hard scenes leaves preference objectives with weak positive signal. Because physics conflates judge noise with optimization dynamics, we turn to a controlled skill that can be measured deterministically without a learned judge.

## Experiment 4. Camera motion, measured without a judge

**Data.** From 42,366 OpenVid-1M <d-cite key="nan2025openvid"></d-cite> clips tagged as pans, we kept 242 steady clips and horizontally mirrored each with reversed labels to form 484 balanced left/right demonstrations. SFT trains on these 484 winners alone. Plain Diffusion-DPO (equal timestep weights, $$\beta = 1000$$) pairs each winner with either its mirrored wrong-direction clip (484 pairs) or a crop-stabilized still version constructed from the 120 clips with sufficient margin (238 pairs, Figure 5). Because the dataloader selects the negative type with 50/50 probability before sampling a clip, each individual still pair is visited roughly twice as often as each mirrored pair during training, an exposure asymmetry we account for below. We evaluate Base and SFT on 256 unseen VBench scenes × left/right (512 requests) <d-cite key="huang2024vbench"></d-cite>, and evaluate English DPO checkpoints on smaller overlapping matched subsets of VBench-2.0 camera prompts (4 requests at `lr = 1e-5`, step 1,000; 14 requests at `lr = 1e-4`, step 250) <d-cite key="zheng2025vbench2"></d-cite>. Pans are scored deterministically with Shi–Tomasi corners, Lucas–Kanade optical flow, and RANSAC similarity fitting <d-cite key="shi1994good,lucas1981iterative,fischler1981random"></d-cite>, requiring visual continuity and a net shift $$\ge 0.10$$ picture widths in the requested direction (threshold fixed before scoring).

<figure><div class="vgrid c3"><div class="vcell"><video src="{{ 'assets/img/2026-12-15-yc7725-dpo-skill-or-shortcut/pan_pair_winner.mp4' | relative_url }}" autoplay loop muted playsinline controls preload="auto" aria-label="Winner: real clip"></video><div class="vlabel">Winner: real clip</div></div><div class="vcell"><video src="{{ 'assets/img/2026-12-15-yc7725-dpo-skill-or-shortcut/pan_pair_loser1_mirrored.mp4' | relative_url }}" autoplay loop muted playsinline controls preload="auto" aria-label="Loser 1: mirror image"></video><div class="vlabel">Loser 1: mirror image</div></div><div class="vcell"><video src="{{ 'assets/img/2026-12-15-yc7725-dpo-skill-or-shortcut/pan_pair_loser2_still.mp4' | relative_url }}" autoplay loop muted playsinline controls preload="auto" aria-label="Loser 2: still version"></video><div class="vlabel">Loser 2: still version</div></div></div><figcaption>Figure 5. One DPO training example, asked to pan left: the real clip (winner), its mirror image (loser 1), and its stabilised still version (loser 2).</figcaption></figure>

**SFT learns to pan; DPO does not.** On the full 512-request test, Base succeeds on 30 of 512 (450 still, 15 opposite, 17 broken), whereas 1,000 steps of SFT (`lr = 1e-4`) reach **503 of 512** (at least 247 of 256 scenes correct in both directions, ruling out a fixed directional bias) without a statistically significant drop in Claude-judged scene content (69.9% → 67.2%, paired $$p = 0.19$$). On the two smaller overlapping matched subsets, Base succeeds on 0 of 4 and 0 of 14 while SFT succeeds on 4 of 4 and 13 of 14. In contrast, English DPO stays still on all 4 matched requests at `lr = 1e-5` (step 1,000) and collapses into 14 of 14 broken clips by step 250 at `lr = 1e-4` (moving leftward on 7 of 7 left and 2 of 7 right requests before collapsing). These small matched sets and differing learning rates rule out a universal ranking of DPO against SFT, but they pose a concrete mechanistic question: why did DPO at `lr = 1e-5` remain stationary?

<figure><img src="{{ 'assets/img/2026-12-15-yc7725-dpo-skill-or-shortcut/pan_outcomes.png' | relative_url }}" alt="Figure 6. Outcomes on the 512 test videos (256 unseen scenes × left/right, seed 0)." /><figcaption>Figure 6. Outcomes on the 512 test videos (256 unseen scenes × left/right, seed 0).</figcaption></figure>

<figure><div class="vgrid c2"><div class="vcell"><video src="{{ 'assets/img/2026-12-15-yc7725-dpo-skill-or-shortcut/garden_base.mp4' | relative_url }}" autoplay loop muted playsinline controls preload="auto" aria-label="Base model"></video><div class="vlabel">Base model</div></div><div class="vcell"><video src="{{ 'assets/img/2026-12-15-yc7725-dpo-skill-or-shortcut/garden_sft.mp4' | relative_url }}" autoplay loop muted playsinline controls preload="auto" aria-label="SFT, 1,000 steps"></video><div class="vlabel">SFT, 1,000 steps</div></div><div class="vcell"><video src="{{ 'assets/img/2026-12-15-yc7725-dpo-skill-or-shortcut/garden_dpo_lr1e-4_step250.mp4' | relative_url }}" autoplay loop muted playsinline controls preload="auto" aria-label="DPO, lr 1e-4, step 250"></video><div class="vlabel">DPO, lr 1e-4, step 250</div></div><div class="vcell"><video src="{{ 'assets/img/2026-12-15-yc7725-dpo-skill-or-shortcut/garden_dpo_lr1e-5_step1000.mp4' | relative_url }}" autoplay loop muted playsinline controls preload="auto" aria-label="DPO, lr 1e-5, step 1,000"></video><div class="vlabel">DPO, lr 1e-5, step 1,000</div></div></div><figcaption>Figure 7. &#x27;A garden. The camera pans to the left.&#x27; The base model and DPO at lr 1e-5 return the same still shot; SFT pans left; DPO at lr 1e-4 swings left and breaks the picture.</figcaption></figure>

**Why DPO takes the shortcut.** In flow matching <d-cite key="lipman2023flow"></d-cite>, SFT minimizes the elementwise mean squared velocity error $$e_\theta(x) = \frac{1}{D}\|v_\theta(x_t, t, c) - (\epsilon - x)\|_2^2$$ over the 2.1M-element video latent. Diffusion-DPO <d-cite key="wallace2024diffusion,rafailov2023dpo"></d-cite> treats the error shift $$d(x) = e_\theta(x) - e_{\mathrm{ref}}(x)$$ relative to the frozen base model as a variational proxy for the negative log-likelihood ratio $$-\log(p_\theta(x)/p_{\mathrm{ref}}(x))$$ (with an additional approximation under flow matching), computing $$\Delta = d(x^w) - d(x^l)$$ and minimizing $$\mathcal{L} = \log(1 + \exp(\beta\Delta))$$ with $$\beta = 1000$$ (at initialization $$\Delta = 0$$ and $$\mathcal{L} = \ln 2 \approx 0.693$$). Because $$e_\theta(x)$$ is normalized per latent element, $$\Delta$$ is on the order of $$10^{-3}$$, putting $$\beta\Delta \sim O(1)$$. Its gradient is:

$$
\nabla_\theta \mathcal{L} = \beta\,\sigma(\beta\Delta)\,\big[\nabla_\theta e_\theta(x^w) - \nabla_\theta e_\theta(x^l)\big],
$$

so the loss falls in either of two ways, with equal weight:

1. **Make the good video likely** (lower $$e_\theta(x^w)$$). This needs the skill itself.
2. **Make the bad video unlikely** (raise $$e_\theta(x^l)$$). This only needs the model to move away from whatever the losers share.

When the base model cannot draw the winner, the second way is easier, for two reasons:

1. **A still loser is easy to push away.** It differs from the winner only by not moving, while a mirrored loser differs only in direction, which is the skill the model lacks.
2. **A won pair stops producing gradient.** In the gradient above, each pair is weighted by $$\sigma(\beta\Delta)$$, and this weight can be read off the pair's loss $$\mathcal{L}$$:

$$
\sigma(\beta\Delta) = 1 - \exp(-\mathcal{L}).
$$

Every pair starts at weight $$\sigma(0) = 0.5$$. After 1,000 steps at `lr = 1e-5`, the still pairs (mean loss 0.080; Figure 8a) keep a weight of only about 0.08, while the mirrored pairs (mean loss 0.687) keep about 0.50. The easy pairs switch themselves off, and what gradient remains comes from pairs the model cannot win.

To see which way DPO took, we measured each model's denoising error, without new training, on 8 training clips in three versions: the real clip (winner), its mirror image (camera moving the wrong way), and a still version (no camera motion). The denoising error is the mean squared error of the model's velocity prediction, the quantity both training losses are built on; lower error means the model finds a video more likely. Every model saw the same fixed noise at three levels: $$t \approx 978$$, 833, and 357 on Wan's 0–1000 scale, where $$t/1000$$ is the noise share of the input ($$t \approx 978$$ is 97.8% noise). Each video type thus gets 16 measurements per level (8 clips × 2 directions) and 48 in all. Every number below is the change in this error against the base model, averaged over those measurements, in units of $$10^{-3}$$; negative means more likely (Figure 8).

<figure><img src="{{ 'assets/img/2026-12-15-yc7725-dpo-skill-or-shortcut/dpo_diagnosis.png' | relative_url }}" alt="Figure 8. (a) DPO loss on 8 training clips at 3 noise levels, before and after 1,000 steps at lr 1e-5, with 95% bootstrap intervals. (b) Change in each video type&#x27;s denoising error against the base model, averaged over the 48 measurements (×10⁻³; negative: more likely)." /><figcaption>Figure 8. (a) DPO loss on 8 training clips at 3 noise levels, before and after 1,000 steps at lr 1e-5, with 95% bootstrap intervals. (b) Change in each video type&#x27;s denoising error against the base model, averaged over the 48 measurements (×10⁻³; negative: more likely).</figcaption></figure>

**DPO learned to avoid still videos, not to draw the winner.** After 1,000 steps at `lr = 1e-5`, the winner-vs.-still DPO loss, averaged over the 48 measurements, fell from 0.693 to **0.080** (winner preferred in 47 of 48), but the winner-vs.-mirror loss barely moved (**0.687**; 26 of 48, close to a coin flip), so the direction was not learned. The still pairs were won mostly by pushing the loser away: on average, the winner's error fell by only $$0.21 \times 10^{-3}$$, while the still video's rose by $$3.20 \times 10^{-3}$$, so about **94%** of the $$3.41 \times 10^{-3}$$ gap came from the still video.

**SFT learned the direction, at the step where it is decided.** A video is generated from noise step by step: the noisiest steps lay out the big picture, including which way the camera moves, and the cleaner steps refine details. At the noisiest level ($$t \approx 978$$), averaged over its 16 measurements, SFT changed the winner's error by $$-8.53 \times 10^{-3}$$ (more likely) and the mirror's by $$+15.48 \times 10^{-3}$$ (less likely), a gap of $$24.0 \times 10^{-3}$$; DPO's gap there was only $$0.28 \times 10^{-3}$$, about **86 times smaller**. DPO changed most at the cleanest level ($$t \approx 357$$), where it raised the still video's error by $$4.73 \times 10^{-3}$$, too late to change how the camera moves.

**Could motion also explain the physics results?** In our physics run (Experiment 3), the PhyGDPO training loss continued to fall, yet the checkpoints showed no consistent improvement across judges in the share of clips that passed both the prompt and physics checks. In our separate audit of the released adapter, 223 of 360 Hard clips showed less local motion than their matched Base clips, and both judges tended to give higher physics scores to clips with less motion. The pan experiment suggests one way these observations could fit together. In the pan data, a stationary camera made some negatives easy to identify. If the physics training judge assigned larger penalties to negatives with more movement, PhyGDPO could lower its loss by fitting those clips less well, even with little improvement on the requested action. That could help explain the quieter generations. Testing this explanation would require measuring motion and denoising errors within the physics training pairs.

**When the base already has the skill.** An exploratory screen of 10 wordings on 8 scenes (16 requests each) showed that a Chinese lateral-tracking template already elicited **12 of 16** correct horizontal shifts in Base, versus 0 to 3 for English wordings (Figure 9a). On 8 held-out scenes (16 requests), Base succeeded on 9 of 16 and DPO trained on Chinese captions at `lr = 3e-5` reached **15 of 16** from step 600 through 900 (Figure 9b; a larger step-900 check scored 123 of 128 without a matched Base run). This provides an existence proof that Diffusion-DPO can improve horizontal camera shift in this model, consistent with the hypothesis that preference optimization is most effective when the base model already assigns non-negligible probability to the target behavior <d-cite key="yue2025rl"></d-cite>. However, language, prompt wording, motion type (lateral tracking vs. rotation), and learning rate (`3e-5` vs. `1e-5`/`1e-4`) all changed together, so this run cannot isolate prior capability as the causal factor, and English SFT may itself have linked an existing motion prior to English instructions.

<figure><img src="{{ 'assets/img/2026-12-15-yc7725-dpo-skill-or-shortcut/chinese_prompts.png' | relative_url }}" alt="Figure 9. (a) Correct pans of the base model under ten wordings of the same request, 16 videos each. (b) DPO with Chinese captions on 8 other scenes × left/right: correct pans by training step." /><figcaption>Figure 9. (a) Correct pans of the base model under ten wordings of the same request, 16 videos each. (b) DPO with Chinese captions on 8 other scenes × left/right: correct pans by training step.</figcaption></figure>

## Discussion

**Conclusion.** We distinguish skill from a shortcut by asking whether the gain depends on getting the requested action right. In physics, the score could rise even when the action disappeared, as it did when the catcher vanished from the softball scene. This raises the possibility of overfitting to the training evaluator. PhyGDPO may have learned to produce quieter scenes because AutoEval tends to score them more favorably. The released adapter did produce less local motion in 223 of 360 Hard pairs, but AutoEval’s estimated physics gain was not reliably larger than Gemini’s. We have evidence that the score can reward an omitted action. Whether training exploited that weakness remains open.
{: #answering-the-research-question}

For camera pans, we could identify the shortcut in the DPO objective directly. About 94% of the preference margin between a correct pan and a still clip came from increased error on the still clip. Replacing it with a pan in the wrong direction left both clips moving and made direction essential. DPO barely distinguished them. The lower loss reflected the model’s ability to separate motion from stillness, a distinction it could make while ignoring “left” or “right.” The physics task may admit the same kind of shortcut. If the training evaluator favors quieter scenes, PhyGDPO could improve its preference margin by generating less movement, even when the requested action still goes wrong or disappears altogether.

**A recipe.** Before applying preference optimization to a generative model, measure base-model success across prompt wordings and inspect negative-pair separability across noise levels. Where base success is sparse, SFT on demonstrations provides direct high-noise gradient signal on winners, whereas DPO requires negatives that cannot be separated by easier cues.

**Would removing still negatives improve directional control?** We could test this on the pan demonstrations for which both a still version and a wrong-direction mirror are available. One DPO run would use only the mirrors, a second would use only the still clips, and a third would sample the two negative types equally. All three would start from the same weights and see the same sequence of positive clips and captions, with the same learning rate and number of updates. On the same held-out scenes and seeds, we would ask for both directions and count correct pans, reversed pans, still shots, and broken clips. If removing still negatives produced more correct pans than the mixed run, that would support the idea that easy motion comparisons diverted training from direction. If only the training loss changed and directional accuracy stayed flat, removing that cue alone would have done little for camera control.

**For evaluation.** Report which examples change, check the judge against people, report motion next to any physics score, and measure the behaviour directly where possible. The pan tracker and the flow statistic, not the judges, made the shortcut visible.

## Limitations

1. **Physics training scale.** Single-GPU runs with one group per update and one evaluation seed; SFT and PhyGDPO match in update count but not in inputs or compute. Whether SFT at scale teaches physical rules is untested.
2. **Training data.** We trained camera-pan DPO on a single mix of still and wrong-direction negatives. The model separated the still clips more easily. Without varying that mix while holding the demonstrations and training budget fixed, we cannot tell whether removing still negatives would improve directional control on new scenes.
3. **Choice of RL algorithm.** DPO was the only RL algorithm we trained. Whether the mix of training prompts affects other algorithms in the same way remains open. For example, on difficult prompts where every sampled clip receives the same reward, GRPO has no reward difference within the group to learn from. We also did not test DPO after SFT.
4. **"SFT teaches" may be "SFT unlocks."** The base model already pans under some Chinese prompts, so SFT may only have tied an existing ability to English.
5. **Pan test coverage.** SFT was evaluated on 512 requests whereas English DPO checkpoints were checked on smaller overlapping subsets (4 and 14 requests) at one seed and different learning rates; in addition, 50/50 negative-type sampling visited each still pair (238) roughly twice as often as each mirrored pair (484), and the Chinese run varied language, wording, motion type, and learning rate simultaneously.
6. **Measurement.** Farnebäck flow and SA stand in for VBench's dynamic degree and overall consistency, and the motion results are associations.
7. **Judge scope.** The human comparison covers AutoEval and Gemini on an external sample; Claude served as the 50-step judge and the pan content judge.
