---
layout: distill
title: How Does Training Data Difficulty Affect SFT and RL?
description: We examined the effects of training data difficulty on SFT and RL by performing SFT on Qwen3-1.7B-Base on math problems of different difficulties, then fine-tuning the SFT checkpoints with GRPO. We then analyzed the pass@k scores, output distribution, and weights of the checkpoints trained.
date: 2026-12-15
future: true
htmlwidgets: true
tags: sft reinforcement-learning reasoning
categories: final-project
mermaid:
  enabled: true
  zoomable: false
authors:
  - name: Yuqing Wu
    affiliations:
      name: New York University
  - name: Tingxuan Wu
    affiliations:
      name: New York University
bibliography: 2026-12-15-tw3196-difficulty-sft-rl.bib
toc:
  - name: Introduction
  - name: Methods
  - name: Experimental Results
    subsections:
      - name: Pass@k Evaluation
      - name: Output distribution analysis
      - name: Weights Analysis
  - name: Takeaways & Future Steps
  - name: Code and Data
---
## Introduction

Today, LLM post-training is mainly composed of two stages: SFT fine-tuning and RLVR post-training <d-cite key="deepseek2025r1,lambert2024tulu3"></d-cite>. Recent work has found that RL mostly sharpens a model, making the model more likely to produce answers it already solves instead of learning new reasoning patterns. This is demonstrated by showing how RL tends to raise pass@1 scores while decreasing pass@k scores <d-cite key="yue2025reasoning"></d-cite>. 

Most of these studies examine the effects of RL and SFT using a training set of fixed difficulty mixtures. However, other work has studied extensively what's the optimal difficulty for RL to train on and how medium difficulty problems improve RL's learning <d-cite key="bae2025online,yadav2026limits,zhou2026learnable,hu2026dereason"></d-cite>. This project looks at the effect of RL and SFT when trained with problems of different difficulties. 

## Methods

We fine-tuned Qwen3-1.7B-Base <d-cite key="yang2025qwen3"></d-cite> using the DeepScaleR dataset <d-cite key="luo2025deepscaler"></d-cite> for our project. Our experiment setup can be summarized by the following figure. 

<style>pre.mermaid { line-height: 1.3; } #bibtex-container { display: none; }</style>
<script>
  /* fit the pipeline diagram's bounds to its contents once mermaid has drawn it */
  (function fit(n) {
    var s = document.querySelector("pre.mermaid svg");
    if (!s || !s.querySelector(".node")) { if (n < 100) setTimeout(function () { fit(n + 1); }, 100); return; }
    var b = s.getBBox(), m = 8;
    s.setAttribute("viewBox", [b.x - m, b.y - m, b.width + 2 * m, b.height + 2 * m].join(" "));
    s.style.maxWidth = b.width + 2 * m + "px";
  })(0);
</script>

<div markdown="1">

```mermaid
%%{init: {"flowchart": {"curve": "linear", "nodeSpacing": 30, "rankSpacing": 35}}}%%
flowchart LR
    A["<b>Score difficulties using<br/>Qwen3-1.7B-Base</b><br/>10 tries<br/>easy 7–10 · medium 3–6<br/>hard 1–2 · never 0"]
    B["<b>Generate SFT data</b><br/>Qwen3-8B solutions"]
    C["<b>SFT</b><br/>easy · medium · hard<br/>same size each"]
    D["<b>Rescore difficulties using<br/>SFT checkpoints</b><br/>SFT-medium / SFT-hard<br/>10 tries"]
    E["<b>RL (GRPO)</b><br/>medium × 1-2 / 3-4 / 5-7<br/>hard × 1-2 / 5-7"]
    A --> B --> C --> D --> E
```

</div>
<div class="caption">Project pipeline. The SFT bins come from the base model's scores; the RL bins come from each SFT model's own scores.</div>

### Scoring with base difficulties
We recorded the Qwen3-1.7B-Base model’s correct attempts out of 10 on 8500 problems in the DeepScaleR dataset. We used temperature=0.6 and top-p=0.95 using Yue et al.’s <d-cite key="yue2025reasoning"></d-cite> evaluation settings, and a max token length of 4096.  We split the data into 1200 training problems, 100 validation problems, and 200 test problems for each difficulty category, with the remaining problems left out. 

### Generate SFT data

Because DeepScaleR’s solutions are incomplete (only 7391 entries with non-empty solutions), we decided to use Qwen3-8B to generate solutions for the problems in the training and validation sets we use to train SFT. We turned Qwen3-8B’s thinking mode off so that it won’t generate solutions that are too long. We use the same max token length of 4096 and Qwen3-8B’s recommended parameter settings for thinking mode off (temperature=0.7, top-p 0.8, top-k=20, minP=0). We keep sampling rollouts from Qwen3-8B until one rollout gets the correct answer, with a maximum of 8 attempts. We filter out all solutions that are either truncated or have a `<think>` token. We then equalized the training and validation sets by sampling 954 training problems and 84 validation problems from the easy and medium problems to be used for our SFT checkpoints.

### SFT
We trained the SFT-easy, SFT-medium and SFT-hard checkpoints with hyperparameters similar to the settings used in Muennighoff et al. <d-cite key="muennighoff2025s1"></d-cite>, detailed in the table below.  We used 3 epochs because we have a small model. The validation loss seems to suggest overfitting at step 180, so we chose step 120 as our SFT's starting checkpoint.
<iframe onload="var f=this,b=f.contentDocument.body;function r(){f.style.height=(b.scrollHeight+24)+'px'}r();new ResizeObserver(r).observe(b)" src="{{ 'assets/html/2026-12-15-tw3196-difficulty-sft-rl/sft_val_loss.html' | relative_url }}" frameborder="0" scrolling="no" height="500px" width="100%"></iframe>
<div class="caption">SFT validation loss by difficulty group.</div>

| Setting       | Value                                                            |
| ------------- | ---------------------------------------------------------------- |
| Model         | Qwen3-1.7B-Base, full fine-tuning                                |
| Training data | 954 problems per run, one Qwen3-8B solution each                 |
| Learning rate | 1e-5, cosine schedule, 5% warmup                                 |
| Weight decay  | 1e-4                                                             |
| Batch size    | 16 (2 per GPU × 8 gradient accumulation)                         |
| Epochs        | 3 (60 steps per epoch, 180 steps); checkpoint at step 120 used   |
| Max length    | 5,120 tokens (prompt + answer)                                   |
| Loss          | on the answer only; answers end with Qwen's end-of-text token    |
| Precision     | float32 weights, bf16 compute                                    |
| Validation    | loss on the easy, medium and hard validation sets every 30 steps |

### Rescore difficulties with SFT checkpoints 

We rescored difficulties on 14000 new problems with the SFT-medium and SFT-hard checkpoints for training RL, with temperature=1.0 and top_p=1.0 to keep it consistent with the RL training settings, and a max token cap of 4096. We did not perform RL based on the SFT-easy checkpoint because we did not have enough compute budget and the SFT-easy checkpoint is performing worse because it's mainly trained on problems the model can already solve with high probability. For each SFT checkpoint's score, we split it into three RL bins based on correct attempts out of 10 (1-2, 3-4, 5-7). We extended the top bin to 5-7 because we wanted to select 1000 problems from each bin and 5-6 don't have enough problems. We also curated a held-out validation set of 500 problems, which takes 50 problems from each score of 1 to 10. 

### RL

We started from the SFT-medium and SFT-hard checkpoints and trained 5 checkpoints on different RL difficulty bins: SFT-medium × 1-2, 3-4, 5-7 and SFT-hard × 1-2, 5-7. We did not get to run SFT-hard x 3-4 due to compute constraints. At each step, we sample 64 problems and 8 rollouts for each problem, with a max token length of 4096. We also experimented with a longer token length of 8192 because some of the SFT checkpoints almost doubled response length from the base model. However, we did not have compute to run the full training and from the steps we ran, the truncation rate for training and validation seems to be close to the max token length of 4096. We ran our checkpoints on the validation set every 20 steps by generating 8 rollouts for each problem in the validation set. 

<iframe onload="var f=this,b=f.contentDocument.body;function r(){f.style.height=(b.scrollHeight+24)+'px'}r();new ResizeObserver(r).observe(b)" src="{{ 'assets/html/2026-12-15-tw3196-difficulty-sft-rl/rl_8k_truncation.html' | relative_url }}" frameborder="0" scrolling="no" height="500px" width="100%"></iframe>
<div class="caption">Share of validation answers cut off at RL step 0 (the SFT model, before any RL) with a 4,096-token cap (light) and an 8,192-token cap (dark), for SFT-medium (solid) and SFT-hard (hatched), by SFT score. Same 500 validation problems, 8 answers each, T 0.6; only the cap differs.</div>

We first ran a pilot on SFT-medium x 1-2 with learning rate 1e-6, following Liu et al.’s <d-cite key="liu2025r1zero"></d-cite> training setup. After 60 steps of training, the validation pass@1 was barely moving, so we increased the learning rate to 3e-6. We trained for 150 steps for every RL checkpoint. The full hyperparameters are in the table below.

| Setting                                  | Value                                                                  |
| ---------------------------------------- | ---------------------------------------------------------------------- |
| Trainer                                  | TRL `GRPOTrainer`, vLLM colocated on one A100                          |
| Starting checkpoints                     | SFT-medium, SFT-hard (checkpoint 120)                                  |
| Loss                                     | Dr. GRPO (rewards not scaled by the group's std)                       |
| KL penalty                               | none (β = 0)                                                           |
| Clip ε                                   | 0.2 / 0.28 (clip-higher)                                               |
| Learning rate                            | 3e-6, constant, no warmup                                              |
| Optimizer                                | AdamW 8-bit, betas (0.9, 0.999), weight decay 0                        |
| Gradient clipping                        | 1.0                                                                    |
| Problems per step × rollouts per problem | 64 × 8 = 512 rollouts, as 2 updates of 256                             |
| Temperature / top-p                      | 1.0 / 1.0                                                              |
| Max token length                         | 4096                                                                   |
| Reward                                   | 1 if correct, else 0; truncated rollouts get 0                         |
| Steps                                    | 150                                                                    |
| Precision                                | float32 weights, bf16 compute                                          |
| Validation                               | every 20 steps, 500 problems × 8 rollouts, temperature 0.6, top-p 0.95 |

## Experimental Results

We evaluated our checkpoints on 800 held-out problems, which are composed of 200 problems for each group scored by the base model for easy (7-10), medium (3-6), hard (1-2), never (0). We sampled 64 answers per problem, using a max token length of 4096 tokens. We first generated our rollouts with temperature=0.6, but the truncation rate was really high, especially in the hard and unsolved group for all checkpoints except the base model, because the model sometimes got stuck in an infinite loop repeating certain sentences. Therefore, we re-generated the rollouts with temperature=1.0. After the adjustment, the truncation rate of the rollouts on the models we trained is reduced by about half.

<iframe onload="var f=this,b=f.contentDocument.body;function r(){f.style.height=(b.scrollHeight+24)+'px'}r();new ResizeObserver(r).observe(b)" src="{{ 'assets/html/2026-12-15-tw3196-difficulty-sft-rl/test_truncation_by_temperature.html' | relative_url }}" frameborder="0" scrolling="no" height="500px" width="100%"></iframe>
<div class="caption">Truncation rates of different checkpoints: the share of the 64 test answers per problem cut off at 4,096 tokens, at T 0.6 (light) and T 1.0 (dark), by base-model group.</div>

The pass@1 and pass@64 accuracy did not have too much of a change due to the change in temperature for the checkpoints we trained, but decreased significantly for the base model. Therefore, in the following evaluations, we used temperature=0.6 rollouts for the base model and temperature=1.0 for all the other checkpoints.

<div class="l-page">
<table style="font-size:0.85em;border-collapse:collapse;margin:0 auto;width:auto">
<tr><th></th><th colspan="2" style="text-align:center;padding:3px 8px">easy (7-10)</th><th colspan="2" style="text-align:center;padding:3px 8px">medium (3-6)</th><th colspan="2" style="text-align:center;padding:3px 8px">hard (1-2)</th><th colspan="2" style="text-align:center;padding:3px 8px">never (0)</th></tr>
<tr><th style="text-align:left">model</th><th style="text-align:center;padding:3px 8px">pass@1</th><th style="text-align:center;padding:3px 8px">pass@64</th><th style="text-align:center;padding:3px 8px">pass@1</th><th style="text-align:center;padding:3px 8px">pass@64</th><th style="text-align:center;padding:3px 8px">pass@1</th><th style="text-align:center;padding:3px 8px">pass@64</th><th style="text-align:center;padding:3px 8px">pass@1</th><th style="text-align:center;padding:3px 8px">pass@64</th></tr>
<tr><td style="text-align:left;padding:3px 8px">Base</td><td style="background:#f8dcd6;color:#1f1f1d;text-align:right;padding:3px 8px">−0.303</td><td style="background:transparent;text-align:right;padding:3px 8px">+0.000</td><td style="background:#f8dcd6;color:#1f1f1d;text-align:right;padding:3px 8px">−0.205</td><td style="background:#f8dcd6;color:#1f1f1d;text-align:right;padding:3px 8px">−0.015</td><td style="background:#f8dcd6;color:#1f1f1d;text-align:right;padding:3px 8px">−0.061</td><td style="background:#f8dcd6;color:#1f1f1d;text-align:right;padding:3px 8px">−0.135</td><td style="background:#f8dcd6;color:#1f1f1d;text-align:right;padding:3px 8px">−0.007</td><td style="background:#f8dcd6;color:#1f1f1d;text-align:right;padding:3px 8px">−0.050</td></tr>
<tr><td style="text-align:left;padding:3px 8px">SFT-medium</td><td style="background:#f8dcd6;color:#1f1f1d;text-align:right;padding:3px 8px">−0.021</td><td style="background:transparent;text-align:right;padding:3px 8px">+0.000</td><td style="background:#f8dcd6;color:#1f1f1d;text-align:right;padding:3px 8px">−0.012</td><td style="background:#d8f0e4;color:#1f1f1d;text-align:right;padding:3px 8px">+0.015</td><td style="background:#f8dcd6;color:#1f1f1d;text-align:right;padding:3px 8px">−0.015</td><td style="background:#d8f0e4;color:#1f1f1d;text-align:right;padding:3px 8px">+0.025</td><td style="background:#f8dcd6;color:#1f1f1d;text-align:right;padding:3px 8px">−0.006</td><td style="background:#d8f0e4;color:#1f1f1d;text-align:right;padding:3px 8px">+0.045</td></tr>
<tr><td style="text-align:left;padding:3px 8px">SFT-hard</td><td style="background:#f8dcd6;color:#1f1f1d;text-align:right;padding:3px 8px">−0.017</td><td style="background:transparent;text-align:right;padding:3px 8px">+0.000</td><td style="background:#f8dcd6;color:#1f1f1d;text-align:right;padding:3px 8px">−0.024</td><td style="background:#d8f0e4;color:#1f1f1d;text-align:right;padding:3px 8px">+0.015</td><td style="background:#f8dcd6;color:#1f1f1d;text-align:right;padding:3px 8px">−0.010</td><td style="background:#d8f0e4;color:#1f1f1d;text-align:right;padding:3px 8px">+0.035</td><td style="background:#f8dcd6;color:#1f1f1d;text-align:right;padding:3px 8px">−0.004</td><td style="background:#f8dcd6;color:#1f1f1d;text-align:right;padding:3px 8px">−0.030</td></tr>
<tr><td style="text-align:left;padding:3px 8px">RL medium 1-2</td><td style="background:#f8dcd6;color:#1f1f1d;text-align:right;padding:3px 8px">−0.009</td><td style="background:#d8f0e4;color:#1f1f1d;text-align:right;padding:3px 8px">+0.005</td><td style="background:#f8dcd6;color:#1f1f1d;text-align:right;padding:3px 8px">−0.010</td><td style="background:#d8f0e4;color:#1f1f1d;text-align:right;padding:3px 8px">+0.015</td><td style="background:#f8dcd6;color:#1f1f1d;text-align:right;padding:3px 8px">−0.028</td><td style="background:#d8f0e4;color:#1f1f1d;text-align:right;padding:3px 8px">+0.005</td><td style="background:#f8dcd6;color:#1f1f1d;text-align:right;padding:3px 8px">−0.007</td><td style="background:#d8f0e4;color:#1f1f1d;text-align:right;padding:3px 8px">+0.005</td></tr>
<tr><td style="text-align:left;padding:3px 8px">RL medium 5-7</td><td style="background:#d8f0e4;color:#1f1f1d;text-align:right;padding:3px 8px">+0.006</td><td style="background:#f8dcd6;color:#1f1f1d;text-align:right;padding:3px 8px">−0.005</td><td style="background:#d8f0e4;color:#1f1f1d;text-align:right;padding:3px 8px">+0.021</td><td style="background:transparent;text-align:right;padding:3px 8px">+0.000</td><td style="background:#d8f0e4;color:#1f1f1d;text-align:right;padding:3px 8px">+0.005</td><td style="background:#d8f0e4;color:#1f1f1d;text-align:right;padding:3px 8px">+0.030</td><td style="background:#d8f0e4;color:#1f1f1d;text-align:right;padding:3px 8px">+0.004</td><td style="background:#d8f0e4;color:#1f1f1d;text-align:right;padding:3px 8px">+0.050</td></tr>
<tr><td style="text-align:left;padding:3px 8px">RL hard 1-2</td><td style="background:#f8dcd6;color:#1f1f1d;text-align:right;padding:3px 8px">−0.024</td><td style="background:transparent;text-align:right;padding:3px 8px">+0.000</td><td style="background:#f8dcd6;color:#1f1f1d;text-align:right;padding:3px 8px">−0.021</td><td style="background:transparent;text-align:right;padding:3px 8px">+0.000</td><td style="background:#f8dcd6;color:#1f1f1d;text-align:right;padding:3px 8px">−0.004</td><td style="background:#d8f0e4;color:#1f1f1d;text-align:right;padding:3px 8px">+0.030</td><td style="background:#f8dcd6;color:#1f1f1d;text-align:right;padding:3px 8px">−0.005</td><td style="background:#f8dcd6;color:#1f1f1d;text-align:right;padding:3px 8px">−0.045</td></tr>
<tr><td style="text-align:left;padding:3px 8px">RL hard 5-7</td><td style="background:#d8f0e4;color:#1f1f1d;text-align:right;padding:3px 8px">+0.004</td><td style="background:transparent;text-align:right;padding:3px 8px">+0.000</td><td style="background:#d8f0e4;color:#1f1f1d;text-align:right;padding:3px 8px">+0.009</td><td style="background:#d8f0e4;color:#1f1f1d;text-align:right;padding:3px 8px">+0.025</td><td style="background:#f8dcd6;color:#1f1f1d;text-align:right;padding:3px 8px">−0.010</td><td style="background:#d8f0e4;color:#1f1f1d;text-align:right;padding:3px 8px">+0.030</td><td style="background:#f8dcd6;color:#1f1f1d;text-align:right;padding:3px 8px">−0.004</td><td style="background:#d8f0e4;color:#1f1f1d;text-align:right;padding:3px 8px">+0.025</td></tr>
</table>
</div>
<div class="caption">Change in pass@1 and pass@64 from T 0.6 to T 1.0 (T 1.0 − T 0.6), by base-model group, 64 answers per problem. Green: higher at T 1.0; red: lower. Only models evaluated at both temperatures.</div>

We ran three different analyses in this section to see how the checkpoints differ: 
* Pass@k evaluation: the classical metric for measuring sharpening in RL models. 
* Output distribution analysis: we look at the actual output distribution from the 64 rollouts generated on the test set. 
* Weights analysis: we computed the principal angle and update masks on the matrices for each checkpoint, following Zhu et al.'s analysis <d-cite key="zhu2025path"></d-cite>. 
### Pass@k Evaluation


<div>
  <iframe onload="var f=this,b=f.contentDocument.body;function r(){f.style.height=(b.scrollHeight+24)+'px'}r();new ResizeObserver(r).observe(b)" src="{{ 'assets/html/2026-12-15-tw3196-difficulty-sft-rl/passk_explorer.html' | relative_url }}" frameborder="0" scrolling="no" height="620px" width="100%"></iframe>
</div>
<div class="caption">pass@k of the base, SFT and RL models. Choose a comparison and how the test problems are grouped (by the base model's score, or by each SFT start's own score); hover for values.</div>

**SFT expands what the model can solve.** The pass@64 gain over the base model is largest on *never* problems (+0.103 on average). On base-model *never* problems, which the base model failed in all 10 scoring tries, pass@64 goes from 0.425 to 0.515, 0.535, 0.535 (SFT-easy, -medium, -hard). So SFT on teacher solutions also solves problems the base model misses with 64 tries. The three SFT models are close to each other. SFT-easy is slightly lower, plausibly because the base model already solves easy problems, so that training set teaches less.

**RL sharpens instead of expanding (base-model groups).**

<div class="l-page">
<table style="font-size:0.85em;border-collapse:collapse;margin:0 auto;width:auto">
<tr><th></th><th colspan="2" style="text-align:center;padding:3px 8px">easy (7-10)</th><th colspan="2" style="text-align:center;padding:3px 8px">medium (3-6)</th><th colspan="2" style="text-align:center;padding:3px 8px">hard (1-2)</th><th colspan="2" style="text-align:center;padding:3px 8px">never (0)</th></tr>
<tr><th style="text-align:left">run</th><th style="text-align:center;padding:3px 8px">pass@1</th><th style="text-align:center;padding:3px 8px">pass@64</th><th style="text-align:center;padding:3px 8px">pass@1</th><th style="text-align:center;padding:3px 8px">pass@64</th><th style="text-align:center;padding:3px 8px">pass@1</th><th style="text-align:center;padding:3px 8px">pass@64</th><th style="text-align:center;padding:3px 8px">pass@1</th><th style="text-align:center;padding:3px 8px">pass@64</th></tr>
<tr><td style="text-align:left;padding:3px 8px">RL medium 1-2</td><td style="background:#d8f0e4;color:#1f1f1d;text-align:right;padding:3px 8px">+0.001</td><td style="background:#f8dcd6;color:#1f1f1d;text-align:right;padding:3px 8px">−0.010</td><td style="background:#f8dcd6;color:#1f1f1d;text-align:right;padding:3px 8px">−0.019</td><td style="background:#f8dcd6;color:#1f1f1d;text-align:right;padding:3px 8px">−0.005</td><td style="background:#f8dcd6;color:#1f1f1d;text-align:right;padding:3px 8px">−0.001</td><td style="background:#f8dcd6;color:#1f1f1d;text-align:right;padding:3px 8px">−0.070</td><td style="background:#f8dcd6;color:#1f1f1d;text-align:right;padding:3px 8px">−0.002</td><td style="background:#f8dcd6;color:#1f1f1d;text-align:right;padding:3px 8px">−0.050</td></tr>
<tr><td style="text-align:left;padding:3px 8px">RL medium 3-4</td><td style="background:#d8f0e4;color:#1f1f1d;text-align:right;padding:3px 8px">+0.017</td><td style="background:transparent;text-align:right;padding:3px 8px">+0.000</td><td style="background:#d8f0e4;color:#1f1f1d;text-align:right;padding:3px 8px">+0.046</td><td style="background:transparent;text-align:right;padding:3px 8px">+0.000</td><td style="background:#d8f0e4;color:#1f1f1d;text-align:right;padding:3px 8px">+0.035</td><td style="background:#f8dcd6;color:#1f1f1d;text-align:right;padding:3px 8px">−0.050</td><td style="background:#d8f0e4;color:#1f1f1d;text-align:right;padding:3px 8px">+0.005</td><td style="background:#f8dcd6;color:#1f1f1d;text-align:right;padding:3px 8px">−0.075</td></tr>
<tr><td style="text-align:left;padding:3px 8px">RL medium 5-7</td><td style="background:#d8f0e4;color:#1f1f1d;text-align:right;padding:3px 8px">+0.049</td><td style="background:#f8dcd6;color:#1f1f1d;text-align:right;padding:3px 8px">−0.005</td><td style="background:#d8f0e4;color:#1f1f1d;text-align:right;padding:3px 8px">+0.078</td><td style="background:#f8dcd6;color:#1f1f1d;text-align:right;padding:3px 8px">−0.005</td><td style="background:#d8f0e4;color:#1f1f1d;text-align:right;padding:3px 8px">+0.018</td><td style="background:#f8dcd6;color:#1f1f1d;text-align:right;padding:3px 8px">−0.090</td><td style="background:#d8f0e4;color:#1f1f1d;text-align:right;padding:3px 8px">+0.003</td><td style="background:#f8dcd6;color:#1f1f1d;text-align:right;padding:3px 8px">−0.030</td></tr>
<tr><td style="text-align:left;padding:3px 8px">RL hard 1-2</td><td style="background:#d8f0e4;color:#1f1f1d;text-align:right;padding:3px 8px">+0.013</td><td style="background:transparent;text-align:right;padding:3px 8px">+0.000</td><td style="background:#f8dcd6;color:#1f1f1d;text-align:right;padding:3px 8px">−0.004</td><td style="background:transparent;text-align:right;padding:3px 8px">+0.000</td><td style="background:#f8dcd6;color:#1f1f1d;text-align:right;padding:3px 8px">−0.017</td><td style="background:#f8dcd6;color:#1f1f1d;text-align:right;padding:3px 8px">−0.040</td><td style="background:#f8dcd6;color:#1f1f1d;text-align:right;padding:3px 8px">−0.012</td><td style="background:#f8dcd6;color:#1f1f1d;text-align:right;padding:3px 8px">−0.100</td></tr>
<tr><td style="text-align:left;padding:3px 8px">RL hard 5-7</td><td style="background:#d8f0e4;color:#1f1f1d;text-align:right;padding:3px 8px">+0.048</td><td style="background:transparent;text-align:right;padding:3px 8px">+0.000</td><td style="background:#d8f0e4;color:#1f1f1d;text-align:right;padding:3px 8px">+0.058</td><td style="background:#f8dcd6;color:#1f1f1d;text-align:right;padding:3px 8px">−0.005</td><td style="background:#d8f0e4;color:#1f1f1d;text-align:right;padding:3px 8px">+0.022</td><td style="background:#f8dcd6;color:#1f1f1d;text-align:right;padding:3px 8px">−0.050</td><td style="background:#d8f0e4;color:#1f1f1d;text-align:right;padding:3px 8px">+0.005</td><td style="background:#f8dcd6;color:#1f1f1d;text-align:right;padding:3px 8px">−0.065</td></tr>
</table>
</div>
<div class="caption">Change from each run's SFT start, by base-model group. Green: higher than the SFT start; red: lower.</div>

At k = 1, RL medium 5-7 gains the most from SFT-medium, and RL hard 5-7 from SFT-hard. At k = 64, 3 of 3 runs end below SFT-medium and 2 of 2 below SFT-hard on both the hard and never groups: RL makes the model more reliable on problems it can already solve, but slightly shrinks the set it can solve with many tries, the sharpening pattern of Yue et al. <d-cite key="yue2025reasoning"></d-cite>.

**Same RL bin, different SFT start (base-model groups).** From SFT-medium vs. from SFT-hard:

* Bin 5-7: easy pass@1 0.884 vs. 0.887, pass@64 0.995 vs. 1.000; medium pass@1 0.526 vs. 0.513, pass@64 0.990 vs. 0.990; hard pass@1 0.205 vs. 0.207, pass@64 0.855 vs. 0.890; never pass@1 0.052 vs. 0.051, pass@64 0.505 vs. 0.470
* Bin 1-2: easy pass@1 0.836 vs. 0.852, pass@64 0.990 vs. 1.000; medium pass@1 0.429 vs. 0.451, pass@64 0.990 vs. 0.995; hard pass@1 0.186 vs. 0.168, pass@64 0.875 vs. 0.900; never pass@1 0.046 vs. 0.034, pass@64 0.485 vs. 0.435

On bin 5-7 the starting point matters little (at most 0.035 apart), likely because SFT-medium and SFT-hard are already very similar. On bin 1-2 the two starts differ by up to 0.050.

We also considered that because SFT checkpoints change the difficulty distribution of the problems, the plotting representation may have a distribution shift and not capture how RL changes compare to the checkpoint it started from. Therefore, we also provided pass@k analysis on the problems after regrouping them based on their starting SFT checkpoints. The following figure also shows how problems change their grouping after rescoring with SFT checkpoints. Regrouping generally makes the sharpening more obvious.  

<iframe onload="var f=this,b=f.contentDocument.body;function r(){f.style.height=(b.scrollHeight+24)+'px'}r();new ResizeObserver(r).observe(b)" src="{{ 'assets/html/2026-12-15-tw3196-difficulty-sft-rl/regroup_shift_b.html' | relative_url }}" frameborder="0" scrolling="no" height="500px" width="100%"></iframe>
<div class="caption">Where each base-model group goes when SFT-medium (left) or SFT-hard (right) re-scores its 200 test problems (10 separate tries at T 1.0), using the same cut-offs as the base groups. Gray: same group as for the base model.</div>

#### Why the 5-7 bin works best

GRPO compares the 8 answers to the same problem. If all 8 are wrong, or all 8 are right, every answer gets zero advantage and the problem gives no gradient. Figure 7 tracks the share of such groups during training.

<div>
  <iframe onload="var f=this,b=f.contentDocument.body;function r(){f.style.height=(b.scrollHeight+24)+'px'}r();new ResizeObserver(r).observe(b)" src="{{ 'assets/html/2026-12-15-tw3196-difficulty-sft-rl/zero_advantage.html' | relative_url }}" frameborder="0" scrolling="no" height="360px" width="100%"></iframe>
</div>
<div class="caption">Figure 7: Share of groups with zero advantage (left), all wrong (middle) and all right (right) during RL, 10-step rolling mean. Hover to see the values; click a run to hide it.</div>

* Bin 1–2 (too hard): about 40% of the groups are all wrong for the whole run. The model struggles and only pushes this share down a little (40% to 37–38%).
* Bin 5–7: at the start, about 95% of the groups are mixed, so almost every problem gives a learning signal, and the model mostly learns to get more answers right. As it improves, the problems become easier for it: by the end about 25% of groups are all right.
* Bin 3–4 sits in between.

So problems that are too hard and problems that become too easy both waste compute, and the bin where the model is right about half the time gives the most useful signal. We did not use dynamic sampling as in DAPO <d-cite key="yu2025dapo"></d-cite>, which drops zero-advantage groups and samples new ones, because that would give the runs different compute budgets. Watching the zero-advantage share and moving the difficulty as the model improves is a natural next step.

#### Control with a random reward

Shao et al. <d-cite key="shao2025spurious"></d-cite> found that RL with verifiable rewards can improve some Qwen models even when the reward is random, and that the effect does not carry over to other model families. If that happened here, our RL gains might not come from the reward at all. So we repeated RL from SFT-medium on bin 5–7 with a reward of 0 or 1 chosen at random (probability 0.5 each), keeping every other setting the same, and compared the two runs on our 500-problem validation set (8 answers per problem, T 0.6).

{% include figure.liquid path="assets/img/2026-12-15-tw3196-difficulty-sft-rl/random_reward.png" class="img-fluid rounded z-depth-1" %}
<div class="caption">Figure 8: RL from SFT-medium on bin 5-7 with the correctness reward (orange) and a random reward (brown, dash-dot). Validation set, T 0.6, 8 answers per problem.</div>

With the correctness reward, pass@1 rises from 0.534 to about 0.57–0.59. With the random reward it falls at every checkpoint, to 0.392 by step 100, and pass@8 drops from 0.90 to 0.76. On the hardest validation problems pass@1 roughly halves (0.139 to 0.071). The random-reward model first writes shorter answers and then much longer ones (1,727 tokens on average at step 100, with 23% cut off), which suggests it is drifting rather than learning.

So in our setting the gains from RL come from the reward signal. This does not contradict Shao et al.: they found the effect mainly in Qwen2.5-Math, which already has strong reasoning habits that a random reward can amplify, while our model is a different base model that starts from SFT. Because of our compute budget, the random-reward run stopped at step about 115 (validated up to step 100), and this comparison is on the validation set, not the test set.

### Output distribution analysis

We plotted the output distribution for all the problems; you can play around with them in the interactive plots and see if you find any patterns we did not!

<div>
  <iframe onload="var f=this,b=f.contentDocument.body;function r(){f.style.height=(b.scrollHeight+24)+'px'}r();new ResizeObserver(r).observe(b)" src="{{ 'assets/html/2026-12-15-tw3196-difficulty-sft-rl/answer_distribution.html' | relative_url }}" frameborder="0" height="820px" width="100%"></iframe>
</div>

#### Output Distribution Change Case Analysis

Following Shen et al. <d-cite key="shen2026understanding"></d-cite>, we classify each output distribution shift into the following categories. 

| Category                       | Definition                                                                                                                       |
| ------------------------------ | -------------------------------------------------------------------------------------------------------------------------------- |
| **Ground-truth amplification** | The right answer is in the top 3 before and after, and its probability rises.                                                    |
| **Tail discovery**             | The right answer was outside the top 3 with probability < 0.05, and enters the top 3.                                            |
| **Top-k correction**           | The right answer was outside the top 3 with probability ≥ 0.05, and enters the top 3.                                            |
| **Ground-truth regression**    | The right answer drops out of the top 3.                                                                                         |
| **Wrong-mode amplification**   | The right answer stays outside the top 3, and the SFT model's most likely wrong answer stays in the top 3 and gains probability. |
| **Other**                      | Everything else, including switches between wrong answers.                                                                       |

We see that RL and SFT actually do Ground truth amplification about the same amount. So both increase the probability on the correct solution. However, SFT does not exhibit this in the pass@k plots because it also adds tail discoveries to the solution set while RL does that much less frequently. However, this may also be due to the fact that there are fewer tails to be discovered after SFT already discovers them. 

<div>
<iframe onload="var f=this,b=f.contentDocument.body;function r(){f.style.height=(b.scrollHeight+24)+'px'}r();new ResizeObserver(r).observe(b)" src="{{ 'assets/html/2026-12-15-tw3196-difficulty-sft-rl/shen_categories.html' | relative_url }}" frameborder="0" scrolling="no" height="500px" width="100%"></iframe>
</div>
<div class="caption">Share of problems in each category, by base-model group (200 problems each). Top: each SFT model vs. the base model. Bottom: each RL run vs. its SFT start (hatched: started from SFT-hard). 64 test answers per problem.</div>

We also looked at the entropy in the answers obtained by the 64 rollouts and how it correlates to the pass@1 score. We first take out 32 rollouts from the base model and SFT checkpoints to compute a baseline entropy. We then computed the entropy using 32 rollouts from the trained models and see how much the entropy changes for each problem. 

<iframe onload="var f=this,b=f.contentDocument.body;function r(){f.style.height=(b.scrollHeight+24)+'px'}r();new ResizeObserver(r).observe(b)" src="{{ 'assets/html/2026-12-15-tw3196-difficulty-sft-rl/sft_entropy_vs_pass1.html' | relative_url }}" frameborder="0" scrolling="no" height="500px" width="100%"></iframe>
<div class="caption">Change in entropy of the final answers vs. change in pass@1, one dot per test problem (800), colored by base-model group. Before: the base model's samples 0-31; after: each SFT model's samples 32-63. "Base resampled" (left) compares the base model's two halves: the no-change baseline. Base at T 0.6, SFT at T 1.0.</div>

<iframe onload="var f=this,b=f.contentDocument.body;function r(){f.style.height=(b.scrollHeight+24)+'px'}r();new ResizeObserver(r).observe(b)" src="{{ 'assets/html/2026-12-15-tw3196-difficulty-sft-rl/rl_entropy_vs_pass1.html' | relative_url }}" frameborder="0" scrolling="no" height="500px" width="100%"></iframe>
<div class="caption">The same for RL: before = the SFT start's samples 0-31, after = the RL run's samples 32-63. "Resampled" panels (left) compare the SFT start's two halves.</div>

We can see that for SFT checkpoints the change is more like a diagonal stretch, which means a lot of problems either have decreased pass@1 accuracy but gain some diversity or lose diversity but gain accuracy (take this with a grain of salt though since they are at different temperatures). However, for the RL checkpoints and especially the ones where sharpening is more apparent (the 5-7 checkpoints), the force seems to be more like pulling downward, which leads to an increased number of problems with lower diversity of answers and also decreased accuracies. 
### Weights Analysis

We also ran spectral analysis on the principal directions of the weights for our SFT and RL checkpoints. We computed the following for each matrix of our checkpoints.

| Measure            | What it does                                                                                                                                                                                                                                                                                                    | Our setting                  |
| ------------------ | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------- |
| Update mask        | Weights that changed by more than a small fraction of their size during training.<br>$$M[i,j] = \mathbf{1}\left( \|\Delta W_{ij}\| > \eta \cdot \max\left(\|W_{0,ij}\|,\ \|W_{+,ij}\|\right) \right)$$<br>where $$W_0$$ is the matrix at the start of training and $$W_+$$ is the matrix at the end of training.  | $$\eta = 10^{-3}$$           |
| Principal mask     | Weights that are large in the rank-$$k$$ approximation of the starting matrix (top $$\alpha$$ by magnitude)                                                                                                                                                                                                     | $$k = 64$$, $$\alpha = 0.3$$ |
| Low-magnitude mask | Weights with the smallest magnitudes in the starting matrix (bottom $$\alpha$$)                                                                                                                                                                                                                                 | $$\alpha = 0.3$$             |

<div class="caption">The weight measures we compute for each matrix; full definitions in Zhu et al. <d-cite key="zhu2025path"></d-cite>.</div>

You can play with the interactive viewer below to see how the masks changes for different matrices in different layers. 

<div>
  <iframe onload="var f=this,b=f.contentDocument.body;function r(){f.style.height=(b.scrollHeight+24)+'px'}r();new ResizeObserver(r).observe(b)" src="{{ 'assets/html/2026-12-15-tw3196-difficulty-sft-rl/mask_viewer.html' | relative_url }}" frameborder="0" scrolling="no" height="980px" width="100%"></iframe>
</div>

We can see that SFT updates are a lot denser than RL weight updates, supporting prior work <d-cite key="mukherjee2025rl"></d-cite>. We can also see that RL updates the weights the same way when trained on different problem difficulties. 

#### Layerwise overlap
To see which kind of weights change, we compute the layerwise overlap by comparing the update mask with the principal mask and low magnitude mask. 

We look at the fraction of updates that overlap with the low magnitude and principal masks, as well as updates that are principal and not low in magnitude. We can see that RL seems to update more weights of lower magnitudes compared to SFT, and SFT is more likely to update weights that are principal and not low magnitude, aligning with the findings in Zhu et al. <d-cite key="zhu2025path"></d-cite>. However, neither of them surpassed the random baselines for updates fallen in principal and not low magnitude. 

|     | Low magnitude mask (random 0.30) | Principal mask (random 0.30) | Principal and not low magnitude (random ≈ 0.23) |
| --- | -------------------------------- | ---------------------------- | ----------------------------------------------- |
| SFT | 0.47                             | 0.27                         | 0.16                                            |
| RL  | 0.55–0.56                        | 0.26                         | 0.13                                            |

<div>
  <iframe onload="var f=this,b=f.contentDocument.body;function r(){f.style.height=(b.scrollHeight+24)+'px'}r();new ResizeObserver(r).observe(b)" src="{{ 'assets/html/2026-12-15-tw3196-difficulty-sft-rl/overlap_layerwise.html' | relative_url }}" frameborder="0" scrolling="no" height="420px" width="100%"></iframe>
</div>
<div class="caption">Layerwise overlap for each of the 196 weight matrices (7 per layer): the share of changed entries that fall inside the low-magnitude mask, the principal mask, and the principal and not low magnitude entries. Choose the SFT-medium or SFT-hard family; hover for the layer, matrix and values.</div>

#### Rotation
We also computed the principal angle to measure how much the training rotates the weights' dominant singular directions.

The **principal angles** compare the top-$$k$$ singular vectors of a matrix before and after training ($$k = 256$$, left and right singular vectors separately). Each angle says how far one direction of that subspace has turned: 0° means the same directions, 90° entirely new ones.

The **spectrum drift** measures how much the singular values change, ignoring the directions: $$\lVert \sigma(W_+) - \sigma(W_0) \rVert / \lVert \sigma(W_0) \rVert$$ over all singular values. It shows how much a matrix stretches or shrinks along its directions, while the principal angles show whether those directions move.


<iframe onload="var f=this,b=f.contentDocument.body;function r(){f.style.height=(b.scrollHeight+24)+'px'}r();new ResizeObserver(r).observe(b)" src="{{ 'assets/html/2026-12-15-tw3196-difficulty-sft-rl/weights_fig4_medium.html' | relative_url }}" frameborder="0" scrolling="no" height="500px" width="100%"></iframe>
<div class="caption">Principal angles and spectrum drift: SFT-medium against the base model, and its RL runs against SFT-medium.</div>

<iframe onload="var f=this,b=f.contentDocument.body;function r(){f.style.height=(b.scrollHeight+24)+'px'}r();new ResizeObserver(r).observe(b)" src="{{ 'assets/html/2026-12-15-tw3196-difficulty-sft-rl/weights_fig4_hard.html' | relative_url }}" frameborder="0" scrolling="no" height="500px" width="100%"></iframe>
<div class="caption">The same for SFT-hard and its RL runs.</div>


We did not observe the finding Zhu et al. <d-cite key="zhu2025path"></d-cite> found about how SFT rotates the top-$$k$$ subspace a lot more than RL, mostly because our SFT model did not go through a lot of training. 

## Takeaways & Future Steps

* For our models, the zero advantage group is the main cause of why RL's different training groups differ. So the difference between checkpoints is more of a difference between the amount of learning each checkpoint does rather than a representation of the actual learned content of the different difficulty groups. If we have more compute in the future, we plan to sample more rollouts per problem to reduce the zero advantage groups or use dynamic sampling as well as train for a lot more steps to compare how the actual content learned differs and the effect of those. 
* SFT training data difficulty barely matters for our training settings, although generally our SFT checkpoints do not update the weights as much as some more well-trained SFT models <d-cite key="zhu2025path"></d-cite>. We plan to address this by increasing the number of problems that are used to train SFT as well as having more diverse sampling from the Qwen3-8B model's teacher's solutions, such that when it encounters a problem in training, the model would randomly sample which teacher solution to learn from.
* SFT also amplifies the correct answer by a lot, but it doesn't have as much sharpening effect because it compensates with the discovery of previously low probability solutions. However, this could benefit from more testing as we only ran SFT on one particular seed and 954 problems. 
* The training data difficulty of RL does not affect which weights are updated during training. 

In the future, we also want to complete our runs with higher token caps and see how adaptive difficulty according to zero advantage groups can affect training.

## Code and Data

* **Code:** [github.com/ywu20/sft_rl_difficulty_sodl_project](https://github.com/ywu20/sft_rl_difficulty_sodl_project)
* **Checkpoints and data:** the repo's main README links to all the data and checkpoints used for our analysis on huggingface.

*Contributions: Yuqing Wu built the difficulty bins, SFT data, SFT and RL training, and the output-distribution and weight analyses. Tingxuan Wu ran the pass@k evaluations, the 8k-token RL reruns and the random-reward control.* 

*AI disclosure: used Claude Code to help write and debug code for the project. We also used it to format the blog post, create visualizations, writing captions, and documenting code.* 