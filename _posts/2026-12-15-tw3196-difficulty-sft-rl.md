---
layout: distill
title: "How Does Training-Problem Difficulty Shape What SFT and RL Do to a Small Reasoning Model?"
description: We fine-tune Qwen3-1.7B-Base on math problems of different difficulty, first with SFT and then with GRPO, and compare pass@k curves, training signals, output distributions and weight updates. SFT teaches the model to solve some problems it could not solve before, while RL mostly sharpens what it can already do. RL works best on problems the model solves about half the time, and a random-reward control shows that the gains come from the reward.
date: 2026-12-15
future: true
htmlwidgets: true
tags: deep-learning reinforcement-learning sft reasoning
categories: final-project

mermaid:
  enabled: true
  zoomable: true

authors:
  - name: Yuqing Wu
    affiliations:
      name: NYU CSCI-GA.3033-134
  - name: Tingxuan Wu
    affiliations:
      name: NYU CSCI-GA.3033-134 (tw3196)

bibliography: 2026-12-15-tw3196-difficulty-sft-rl.bib

toc:
  - name: Introduction
  - name: Setup
  - name: Results
    subsections:
      - name: SFT expands what the model can solve
      - name: RL sharpens instead of expanding
      - name: Why the 5-7 bin works best
      - name: Control with a random reward
      - name: How the output distribution changes
      - name: How the weights change
  - name: Limitations
  - name: Conclusion
  - name: Code and data
---

<!-- Draft written for Yuqing and Tingxuan. Lines marked TODO need a check before submission. -->

## Introduction

Post-training a language model for math usually has two stages: supervised fine-tuning (SFT) on worked solutions, and reinforcement learning (RL) with a verifiable reward, such as GRPO <d-cite key="shao2024deepseekmath"></d-cite>. A recurring question is what each stage actually does. Recent work argues that RL with verifiable rewards mostly *sharpens* the model: it raises pass@1 but does not increase pass@k at large k, so it does not let the model solve problems it could not solve before <d-cite key="yue2025rlreasoning"></d-cite>.

Most of these studies use one fixed training set. We ask a narrower question: **does the difficulty of the training problems change what SFT and RL do?** For example, does SFT on hard problems teach more new skills than SFT on easy ones? Does RL on problems the model almost never solves expand its abilities, or does it just waste compute?

To study this on a course budget (300 A100 hours), we use one small model, Qwen3-1.7B-Base <d-cite key="qwen3"></d-cite>, and math problems from DeepScaleR, and we vary only the difficulty of the training data.

## Setup

{% include figure.liquid path="assets/img/2026-12-15-tw3196-difficulty-sft-rl/setup.png" class="img-fluid rounded z-depth-1" caption="Figure 1: Pipeline. Difficulty is measured by the model itself: the base model for SFT, and each SFT model for RL." %}

**Difficulty bins.** Following e3 <d-cite key="setlur2025e3"></d-cite>, we let the base model answer each problem 10 times (T 0.6, top-p 0.95) and count correct answers. Problems are *easy* (7–10 correct), *medium* (3–6), *hard* (1–2) or *never* (0).

**SFT.** Qwen3-8B writes one verified-correct solution per training problem. We train three SFT models, SFT-easy, SFT-medium and SFT-hard, with the same number of problems and steps each. We use `checkpoint-120` of each run.

**RL.** Difficulty depends on the model, so before RL we re-score a new block of problems with each SFT model (10 tries, T 1.0). We then run GRPO (Dr. GRPO loss <d-cite key="liu2025drgrpo"></d-cite> without a KL penalty, TRL, 8 rollouts per problem, 64 problems per step, learning rate 3e-6, 150 steps, 4,096-token limit) on problems the SFT model solves 1–2, 3–4 or 5–7 times out of 10. From SFT-medium we train on all three bins. From SFT-hard we train on 1–2 and 5–7.

**Evaluation.** A held-out block of 800 problems, 200 per base-model bin (easy, medium, hard, never), that no training step touches. Each model answers every problem 64 times, and we report the unbiased pass@k estimator <d-cite key="chen2021codex"></d-cite> for k from 1 to 64. We sample at T 1.0 for the curves in the figures, and we also ran every model at T 0.6 (Table 1). Both temperatures give the same trends.

## Results

### SFT expands what the model can solve

{% include figure.liquid path="assets/img/2026-12-15-tw3196-difficulty-sft-rl/sft_passk.png" class="img-fluid rounded z-depth-1" caption="Figure 2: pass@k of the base model (grey, dotted) and the three SFT models (green), by base-model difficulty." %}

All three SFT models beat the base model, and the gap is largest on hard problems. On *never* problems, which the base model failed in all 10 scoring tries, pass@64 rises from about 0.44 to about 0.49–0.57 (Table 1). So SFT on teacher solutions does teach the model to solve some new problems.

The three SFT models are very similar. SFT-easy is slightly worse, probably because the base model already solves easy problems, so there is less to learn. At T 0.6, SFT-hard is the best on *never* problems at large k (pass@64 0.565 against 0.490 for SFT-medium), which is the one place where training difficulty clearly matters for SFT.

SFT also changes which problems count as hard. Figure 3 shows where each base-model group lands when SFT-medium or SFT-hard re-scores it: about a quarter of the base-model *never* problems become solvable, and about a third of base *hard* problems become *never*. This is why we re-score with the SFT model before RL.

{% include figure.liquid path="assets/img/2026-12-15-tw3196-difficulty-sft-rl/rescoring_shift.png" class="img-fluid rounded z-depth-1" caption="Figure 3: Where each base-model difficulty group goes when the SFT model re-scores it (200 problems per group)." %}

### RL sharpens instead of expanding

{% include figure.liquid path="assets/img/2026-12-15-tw3196-difficulty-sft-rl/rl_passk.png" class="img-fluid rounded z-depth-1" caption="Figure 4: pass@k of the RL models. Top: RL from SFT-medium on bins 1-2, 3-4 and 5-7 (green is the SFT start). Bottom: RL from SFT-hard on bins 1-2 and 5-7 (dashed)." %}

Two patterns stand out in Figure 4.

1. **At k = 1, the 5–7 bin is best.** RL from SFT-medium on 5–7 raises pass@1 on easy problems from about 0.84 to 0.88, and on medium problems from about 0.45 to 0.52. It beats the 1–2 bin everywhere, and the 3–4 bin on easy and medium problems. The 3–4 bin is only slightly better on hard problems.
2. **At k = 64, the SFT start is often on top.** On hard and never problems the green SFT curve ends above every RL curve. At T 0.6, pass@64 on hard problems drops from 0.919 (SFT-medium) to 0.870 (RL on 1–2) and 0.825 (RL on 5–7).

So RL makes the model more reliable on problems it can already solve, but it slightly *shrinks* the set of problems it can solve with many tries. This matches the sharpening picture of Yue et al. <d-cite key="yue2025rlreasoning"></d-cite>, and it holds for every training difficulty we tried, including the hardest bin.

The starting point matters little. Figure 5 compares the same RL bins from SFT-medium (solid) and SFT-hard (dashed): the curves almost overlap, likely because the two SFT models are already very similar.

{% include figure.liquid path="assets/img/2026-12-15-tw3196-difficulty-sft-rl/rl_start.png" class="img-fluid rounded z-depth-1" caption="Figure 5: Same RL bin, different SFT start. Top: bin 5-7. Bottom: bin 1-2." %}

<div class="l-page" markdown="1">

| Model | easy pass@1 | easy pass@64 | medium pass@1 | medium pass@64 | hard pass@1 | hard pass@64 | never pass@1 | never pass@64 |
|---|---|---|---|---|---|---|---|---|
| Base | 0.812 | 1.000 | 0.393 | 1.000 | 0.124 | 0.937 | 0.023 | 0.442 |
| SFT-medium | 0.851 | 1.000 | 0.461 | 0.977 | 0.202 | 0.919 | 0.054 | 0.490 |
| SFT-hard | 0.855 | 1.000 | 0.477 | 0.977 | 0.196 | 0.913 | 0.051 | **0.565** |
| RL medium × 1–2 | 0.847 | 0.982 | 0.436 | 0.977 | 0.213 | 0.870 | 0.053 | 0.480 |
| RL medium × 5–7 | 0.878 | 0.998 | **0.505** | 0.990 | 0.200 | 0.825 | 0.048 | 0.455 |
| RL hard × 1–2 | 0.875 | 1.000 | 0.473 | 0.995 | – | – | 0.039 | 0.480 |
| RL hard × 5–7 | **0.883** | 1.000 | 0.504 | 0.965 | **0.217** | 0.860 | 0.055 | 0.445 |

</div>

*Table 1: pass@1 and pass@64 at T 0.6 (64 samples per problem, 200 problems per group). The hard group of RL hard × 1–2 did not finish within our compute budget.*

Part of the large-k drop may come from length. RL makes answers longer, and with a 4,096-token limit more answers are cut off before they reach a final answer (Figure 6). On *never* problems, 12% of base-model answers are cut off, 34% for SFT-medium and 49% for RL medium × 5–7.

{% include figure.liquid path="assets/img/2026-12-15-tw3196-difficulty-sft-rl/length_truncation.png" class="img-fluid rounded z-depth-1" caption="Figure 6: Share of answers cut off at 4,096 tokens (left) and mean answer length (right), by model and difficulty group (T 0.6)." %}

### Why the 5-7 bin works best

GRPO compares the 8 answers to the same problem. If all 8 are wrong, or all 8 are right, every answer gets zero advantage and the problem gives no gradient. Figure 7 tracks the share of such groups during training.

{% include figure.liquid path="assets/img/2026-12-15-tw3196-difficulty-sft-rl/zero_advantage.png" class="img-fluid rounded z-depth-1" caption="Figure 7: Share of groups with zero advantage (left), all wrong (middle) and all right (right) during RL. The table gives the first and last 10 steps." %}

- **Bin 1–2 (too hard):** about 40% of the groups are all wrong for the whole run. The model struggles and only pushes this share down a little (40% to 37–38%).
- **Bin 5–7:** at the start, about 95% of the groups are mixed, so almost every problem gives a learning signal, and the model mostly learns to get more answers right. As it improves, the problems become easier for it: by the end about 25% of groups are all right.
- **Bin 3–4** sits in between.

So problems that are too hard and problems that become too easy both waste compute, and the bin where the model is right about half the time gives the most useful signal. We did not use dynamic sampling as in DAPO <d-cite key="yu2025dapo"></d-cite>, which drops zero-advantage groups and samples new ones, because that would give the runs different compute budgets. Watching the zero-advantage share and moving the difficulty as the model improves is a natural next step.

### Control with a random reward

Shao et al. <d-cite key="shao2026spurious"></d-cite> found that RL with verifiable rewards can improve some Qwen models even when the reward is random, and that the effect does not carry over to other model families. If that happened here, our RL gains might not come from the reward at all. So we repeated RL from SFT-medium on bin 5–7 with a reward of 0 or 1 chosen at random (probability 0.5 each), keeping every other setting the same, and compared the two runs on our 500-problem validation set (8 answers per problem, T 0.6).

{% include figure.liquid path="assets/img/2026-12-15-tw3196-difficulty-sft-rl/random_reward.png" class="img-fluid rounded z-depth-1" caption="Figure 8: RL from SFT-medium on bin 5-7 with the correctness reward (orange) and a random reward (brown, dash-dot). Validation set, T 0.6, 8 answers per problem." %}

With the correctness reward, pass@1 rises from 0.534 to about 0.57–0.59. With the random reward it falls at every checkpoint, to 0.392 by step 100, and pass@8 drops from 0.90 to 0.76. On the hardest validation problems pass@1 roughly halves (0.139 to 0.071). The random-reward model first writes shorter answers and then much longer ones (1,727 tokens on average at step 100, with 23% cut off), which suggests it is drifting rather than learning.

So in our setting the gains from RL come from the reward signal. This does not contradict Shao et al.: they found the effect mainly in Qwen2.5-Math, which already has strong reasoning habits that a random reward can amplify, while our model is a different base model that starts from SFT. Because of our compute budget, the random-reward run stopped at step about 115 (validated up to step 100), and this comparison is on the validation set, not the test set.

### How the output distribution changes

<!-- TODO (Yuqing): check this section against your notebooks and add the exact definitions you used (e.g. how answers are grouped, and the Shen et al. citation). -->

Pass@k only says whether a correct answer appears. To see *how* the answers change, we group the 64 answers to each problem by final answer and measure the number of distinct answers, the share of the most common answer (mode share), the entropy of the answer distribution, and the share of answers with no final answer.

{% include figure.liquid path="assets/img/2026-12-15-tw3196-difficulty-sft-rl/output_distribution.png" class="img-fluid rounded z-depth-1" caption="Figure 9: Answer-distribution statistics by difficulty group. Top: base model and the three SFT models. Bottom: SFT-medium and its RL runs." %}

SFT barely changes these statistics. RL clearly narrows the distribution: fewer distinct answers, a larger mode share and lower entropy, most strongly for the 5–7 bin. RL on bins 1–2 and 5–7 also raises the share of answers without a final answer on hard and never problems, consistent with the truncation in Figure 6 (bin 3–4 does not).

We also sort each problem's change into the categories of Shen et al. (2026): ground-truth amplification, tail discovery, top-k correction, ground-truth regression, wrong-mode amplification and other (Figure 10). SFT produces more *tail discovery* on never problems, where a correct answer that was rare enters the top 3. RL produces more *ground-truth amplification* on easy and medium problems, especially on bin 5–7, but also more *wrong-mode amplification* on never problems than SFT did, where the model becomes more confident in a wrong answer.

{% include figure.liquid path="assets/img/2026-12-15-tw3196-difficulty-sft-rl/change_types.png" class="img-fluid rounded z-depth-1" caption="Figure 10: Types of output-distribution change. Top: SFT against the base model. Bottom: RL against its SFT start." %}

Finally, we relate each problem's entropy change to its accuracy change (Figures 11 and 12). The change in pass@1 is negatively correlated with the change in entropy (r between −0.42 and −0.51 for the RL runs). However, simply resampling the SFT model gives a similar correlation (r about −0.54), so much of this is a property of the measurement rather than of RL. The change in pass@8 shows almost no correlation with entropy (|r| ≤ 0.07). In other words, RL's lower entropy goes with more reliable answers, but not with solving more problems.

{% include figure.liquid path="assets/img/2026-12-15-tw3196-difficulty-sft-rl/entropy_pass1.png" class="img-fluid rounded z-depth-1" caption="Figure 11: Per-problem change in entropy against change in share of correct answers. The first column resamples the SFT model as a baseline." %}

{% include figure.liquid path="assets/img/2026-12-15-tw3196-difficulty-sft-rl/entropy_pass8.png" class="img-fluid rounded z-depth-1" caption="Figure 12: Per-problem change in entropy against change in pass@8." %}

### How the weights change

<!-- TODO (Yuqing): check the description of the masks and the random baselines. -->

Following Zhu et al. <d-cite key="zhu2025path"></d-cite>, we compare each fine-tuned model with its starting model, matrix by matrix. For each matrix we mark which entries changed, and we compare these updates with a *principal mask* (the largest entries of a low-rank reconstruction of the starting weights) and a *low-magnitude mask* (the smallest starting weights). We also measure how much the top singular subspaces rotate.

{% include figure.liquid path="assets/img/2026-12-15-tw3196-difficulty-sft-rl/weights_medium.png" class="img-fluid rounded z-depth-1" caption="Figure 13: Weight updates of SFT-medium (against the base model) and its three RL runs (against SFT-medium). Left: masks for layer 3 q_proj. Middle: principal angles of the top-k singular subspaces. Right: overlap of the update with each mask, by layer." %}

SFT changes many more entries than RL. For both, the update overlaps more with the low-magnitude mask than a random update would, and less with the principal mask, and the top singular subspaces rotate by less than 2 degrees. This matches Zhu et al.'s finding that RL updates avoid the principal directions. Across training difficulties, the RL updates look almost the same: the RL bin changed accuracy, but not the pattern of the weight update. The RL runs from SFT-hard look the same (Figure 14).

{% include figure.liquid path="assets/img/2026-12-15-tw3196-difficulty-sft-rl/weights_hard.png" class="img-fluid rounded z-depth-1" caption="Figure 14: The same analysis for SFT-hard and its RL runs." %}

## Limitations

- **One model, one seed.** All results are from Qwen3-1.7B-Base with one seed per run, so small differences between runs (a few points of pass@k) may not be significant.
- **Similar SFT models.** Our SFT sets are small and use the same teacher, so the three SFT models end up close to each other. This limits how much the SFT difficulty can matter.
- **Length limit.** The 4,096-token limit cuts off many answers on hard problems, and more so after RL. We reran four RL runs with an 8,192-token limit for about 50 steps; finishing those runs would show how much of the large-k drop comes from truncation.
- **Short RL.** 150 steps is short. Longer training might change the picture, especially for the 1–2 bin, which learns slowly.
- **Random-reward control.** It covers one cell (SFT-medium, bin 5–7), stopped early, and is measured on the validation set.

## Conclusion

Training-problem difficulty matters more for RL than for SFT, but neither stage changes the basic picture:

- **SFT expands.** SFT on teacher solutions lets the model solve some problems it could not solve before, and the difficulty of the SFT data matters little, with a small edge for hard data on never-solved problems.
- **RL sharpens.** RL raises pass@1 but lowers pass@k at large k on hard problems, for every training difficulty we tried.
- **The best RL problems are the ones the model solves about half the time.** Bin 5–7 gives the most learning signal, while bin 1–2 wastes about 40% of its groups.
- **The reward matters.** A random reward makes the model steadily worse, so our RL gains come from the reward signal.

Natural next steps are an adaptive curriculum that tracks the zero-advantage share, more rollouts or dynamic sampling for hard problems, a longer length limit, and larger and more different SFT sets.

## Code and data

- Training, RL and analysis code: [github.com/ywu20/sft_rl_difficulty_sodl_project](https://github.com/ywu20/sft_rl_difficulty_sodl_project) <!-- TODO (Yuqing): make this repo public before submitting -->
- Evaluation code, HPC scripts and result summaries: [github.com/Winnie1221/sodl-eval](https://github.com/Winnie1221/sodl-eval)
- Data on Hugging Face: difficulty bins `yuqing-wu/sodl-difficulty-bins`, SFT data `yuqing-wu/sodl-sft-data`, evaluation rollouts `TW3196/sodl-eval-rollouts`, T 1.0 pass@64 runs `TW3196/sodl-test-pass64-t1`, and the 8k-token RL reruns `TW3196/sodl-rl-sft_{medium,hard}_{1-2,5-7}_8k`.

*Contributions: Yuqing Wu built the difficulty bins, SFT data, SFT and RL training, and the output-distribution and weight analyses. Tingxuan Wu ran the pass@k evaluations, the 8k-token RL reruns and the random-reward control.* <!-- TODO: both check this line -->
