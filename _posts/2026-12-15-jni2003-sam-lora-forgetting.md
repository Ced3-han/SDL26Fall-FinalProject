---
layout: distill
title: "Does Sharpness-Aware Pretraining Reduce LoRA Forgetting, and Do Intruder Dimensions Explain How?"
description: "Watts et al. showed that language models pretrained with sharpness aware minimization (SAM) forget less of their pretraining data after full finetuning. I test if this also holds for LoRA, and if it is related to the intruder dimensions Shuttleworth et al. showed that LoRA creates. After LoRA Rank 64 finetuning on Python code, Watts et al.'s 60M SAM pretrained model checkpoint learns slightly more code than its AdamW pretrained pair, while its loss on held out web text rises 0.14 nats less. This advantage grows with how much the AdamW model forgets, at both 60M and 150M model checkpoints. Intruder dimensions do not explain it. At equal forgetting, the SAM model has slightly more intruders. The pretraining loss is flatter along these intruders on the SAM model, but because the SAM model's loss landscape is already flatter in general. Removing these intruders barely changes forgetting. Instead, the whole finetuning update on the SAM model lies along flatter directions. "
date: 2026-12-15
future: true
htmlwidgets: true
tags: lora sam forgetting intruder-dimensions curvature
categories: final-project

mermaid:
  enabled: true
  zoomable: true

authors:
  - name: Joel Indurkar
    affiliations:
      name: NYU CSCI-GA.3033-134 (jni2003)

bibliography: 2026-12-15-jni2003-sam-lora-forgetting.bib

toc:
  - name: Motivation
  - name: Introduction
    subsections:
      - name: SAM pretraining and forgetting
      - name: LoRA intruder dimensions
      - name: Forgetting and curvature
      - name: Hypothesis
  - name: Experimental Setup
    subsections:
      - name: Models
      - name: Data
      - name: Finetuning
      - name: Comparing at equal learning
      - name: Intruders and curvature
  - name: Negative Forgetting
    subsections:
      - name: What negative forgetting means
      - name: Training the checkpoints longer removes the leftover loss
  - name: SAM pretraining reduces forgetting after LoRA
    subsections:
      - name: At Rank 64 the SAM model forgets less while learning more
      - name: The advantage grows with how much the AdamW model forgets
      - name: The advantage is not from recovering leftover loss
  - name: Intruder counts do not explain why the SAM model forgets less
    subsections:
      - name: At the same learning rate, the SAM model forms half as many intruders
      - name: The count difference fades with longer finetuning and at 150M
      - name: At equal forgetting, the SAM model has slightly more intruders
  - name: Intruders on the SAM model are flatter only because the whole SAM model is flatter
    subsections:
      - name: The SAM model is flatter overall
      - name: Intruders are flatter by the same factor as random directions
  - name: Forgetting comes from the whole update not the intruders
    subsections:
      - name: Removing intruders barely changes forgetting
      - name: The whole update lies along flatter directions
  - name: Discussion of Future Work and Implications
    subsections:
      - name: Follow Up Hypothesis
      - name: Other Future Work
      - name: Predicting Forgetting Across Methods
      - name: Limitations
  - name: Appendix
    subsections:
      - name: A. Theory
      - name: B. Source of leftover loss
      - name: C. 150M models
      - name: D. MusicPile
      - name: E. Longer finetuning
      - name: F. LoRA Ranks 8 to 128
      - name: G. Highest stable learning rates
      - name: H. Full intruder counts
      - name: I. Curvature details
      - name: J. LoRA vs full finetuning
      - name: K. Output KL
      - name: L. Loss surface
      - name: M. Pipeline
  - name: AI Usage
---

{% include figure.liquid path="assets/img/2026-12-15-jni2003-sam-lora-forgetting/lossLandscapeUpdate.gif" class="img-fluid" caption="After the same LoRA finetuning on Python code, the SAM pretrained model forgets less of its pretraining data than the AdamW pretrained model beacuse its whole update moves along flatter directions of the pretraining loss. Each dot travels from a pretrained model to its finetuned model. The height is the rise in loss on held out web text." %}

All code, result files and the scripts that generate every figure and table are at [github.com/jni2003/lora-sam-forgetting](https://github.com/jni2003/lora-sam-forgetting).

## Motivation

Watts et al. <d-cite key="watts2026sharpness"></d-cite> showed that models pretrained with Sharpness Aware Minimization (SAM) forget less after full finetuning compared to models pretrained with AdamW.

Recently, LoRA (Low-Rank Adaptation) <d-cite key="hu2022lora"></d-cite> has become a popular way to finetune LLMs rather than full finetuning. Deeper investigation into LoRA by Shuttleworth et al. <d-cite key="shuttleworth2025lora"></d-cite> found that LoRA creates *intruder dimensions* (new high-ranking singular vectors in the weight matrices completely different from the pretrained model). Furthermore, they noted that LoRA models with intruders forget more of their pretraining data.

Putting these ideas together, I wondered if models trained with Watts et al.'s Sharpness-Aware Pretraining can reduce Shuttleworth et al.'s reported LoRA forgetting. How does SAM pretraining affect intruder dimensions (how many form, how strong, how flat the pretraining loss is along them), and how does that manifest in terms of forgetting. 

## Introduction

### SAM pretraining and forgetting

Sharpness-aware minimization (SAM) <d-cite key="foret2021sam"></d-cite> trains on the worst loss within a small distance $$\rho$$ of the current weights, instead of the loss at the weights themselves. This favors flat regions, where the pretraining loss changes slowly as the weights move. Watts et al. <d-cite key="watts2026sharpness"></d-cite> pretrain model pairs trained identically except for the optimizer (SAM or AdamW), then fully finetune both on new tasks. SAM pretrained models forget less of their pretraining data. 

Motivated by Shuttleworth et al.'s finding on intruders and forgetting, I extend Watts et al.'s full finetuning result to an adapter (which they leave as an open question), specifically LoRA. 

### LoRA intruder dimensions

LoRA <d-cite key="hu2022lora"></d-cite> freezes each pretrained weight matrix $$W_0$$ and trains only a low-rank update $$BA$$ of rank $$r$$, so the finetuned matrix is $$W_0 + BA$$.

Shuttleworth et al.'s Algorithm 1 <d-cite key="shuttleworth2025lora"></d-cite>:

- for each weight matrix: take top 10 singular vectors of the finetuned matrix and compare against each singular vector of the base matrix using cosine similarity.
- intruder if a finetuned vector's highest similarity is below a threshold $$\varepsilon$$
- check all 56 attention and MLP matrices (560 vectors/model) with $$\varepsilon$$ = 0.6.
- LoRA's update is added to the original weights first so intruders are counted in the same full weight matrices as full finetuning.

### Forgetting and curvature

Equation 3 from Watts et al. <d-cite key="watts2026sharpness"></d-cite>:

$$
\underbrace{\mathcal{L}_{PT}(\theta_{FT}) - \mathcal{L}_{PT}(\theta_{PT})}_{\text{LHS: forgetting}}
\;\approx\;
\underbrace{\tfrac{1}{2}\,\Delta_{FT}^\top H\, \Delta_{FT}}_{\text{RHS: curvature term}}
$$

- $$\theta_{PT}$$: base model
- $$\theta_{FT}$$: finetuned model
- $$\Delta_{FT} = \theta_{FT} - \theta_{PT}$$: the finetuning update
- $$H$$: Hessian (curvature) of the pretraining loss
- $$\mathcal{L}_{PT}$$: loss on the DCLM evaluation set.
- **LHS:**
  - measured in nats/token (like loss)
  - Higher → more forgetting.
  - standard error ≈ 0.003 (std dev of per-row losses divided by $$\sqrt{19500}$$ rows)
- **RHS:**
  - approximates forgetting as (distance moved)² × (curvature along update)
  - computed with Hessian-vector products along each intruder and along the whole update

Less forgetting can come from if the update is smaller, or the pretraining loss is flatter along it.

### Hypothesis

Shuttleworth et al. see a link in intruders and forgetting, and Watts et al. link forgetting to curvature. Building off the two, my hypothesis is that LoRA forgets through its intruders, and an intruder causes less forgetting where the pretraining loss is flat along it. SAM pretraining could then help by creating fewer or weaker intruders, or by leaving the same intruders in flatter directions.

In this blog post I explore:

1. Does SAM pretraining reduce forgetting after LoRA?
   - Does Watts et al.'s result hold for LoRA on the same SAM/AdamW checkpoints and data?
     - Compare at matched finetuning loss, with full finetuning across the same learning rates as reference
2. Does SAM pretraining change intruder dimensions?
  - Do LoRA updates on SAM pretrained weight matrices create fewer or weaker intruder dimensions?
3. Are SAM's intruders in flatter directions?
  - For SAM and AdamW, compare curvature of the pretraining loss along each intruder direction and compare with random directions.
4. What mechanisms impact forgetting?
  - less or weaker intruders, the same intruders in flatter directions, both? Neither?

## Experimental Setup

### Models

Watts et al. <d-cite key="watts2026sharpness"></d-cite> released 60M SAM and AdamW models. The models are identical aside from the pretraining optimizer. SAM is trained with $$\rho$$ of 0.05. Both were pretrained on 192B tokens of DCLM web text.

60M refers to labels given by Watts et al. The model sizes are 136.3M parameters, with 33.6M of them outside the embeddings. Overall width is 512 with 8 layers. Main experiments use the 60M pair because it showed Watts et al.'s largest SAM effect, leaving the most room to study it.

Original checkpoints are in OLMo training format. A converter to a Hugging Face Llama model (same architecture). This conversion was verified for both models by evaluating their pretraining loss against the original OLMo code.

Additionally, 150M SAM/AdamW checkpoints were downloaded and finetuned for follow up experiments. This model has 12 layers instead of 8 (84 attention and MLP matrices instead of 56).

### Data

The main experiments use two Hugging Face datasets, following Watts et al.'s setup except where indicated. Longer finetuning runs (40M and 100M new StarCoder tokens) are in [Appendix E](#e-longer-finetuning), and another finetuning dataset, MusicPile, is in [Appendix D](#d-musicpile).

1. Finetuning Data (StarCoder <d-cite key="li2023starcoder"></d-cite>)
   - Python code is the new "teaching" for finetuning.
   - 10M tokens for the main runs. Model sees each token once.
   - Finetuning loss is computed on 1 million StarCoder tokens it never trained on (no code appears in both training and validation).
2. Forgetting Data (DataComp for Language Models aka DCLM <d-cite key="li2024datacomp"></d-cite>)
   - General web text both models are pretrained on. If loss goes up after finetuning → the model forgot
   - Built 20M token evaluation file from 100 random DCLM files.
     - Watts et al. 20M-token evaluation is not public
     - drew from random files to avoid depending on any one file.
     - pretraining used about 5% of DCLM, so most documents in this set are unseen by the model being evaluated

Both datasets are tokenized with OLMo's `dolma2`, the tokenizer Watts et al. pretrained the models with. Packs data into 1024-token rows (models' context length).

### Finetuning

Finetuning settings follow Watts et al. Each run is a pass over the 10M StarCoder tokens with 64 rows of 1024 tokens/step (~152 steps). Both base models are finetuned the same way with AdamW ($$\beta_1 = 0.9, \beta_2 = 0.95$$, no weight decay, gradients clipped at norm 1.0). Recall one model is pretrained with SAM and one is pretrained with AdamW. Any difference after finetuning comes from this starting point. The learning rate warms up linearly for first 10% of steps then follows cosine decay to 10% of its peak (e.g. learning rate $$5 \times 10^{-4}$$ refers to its peak).

LoRA is the new comparison and is done to every attention and MLP matrix with $$\alpha = 2 \times \text{rank}$$ following Shuttleworth et al. <d-cite key="shuttleworth2025lora"></d-cite>. Ranks 8 and 64 are tested. Other ranks in [Appendix F](#f-lora-ranks-8-to-128).

For each method, a learning rate sweep is done since higher rates learn more but also forget more <d-cite key="biderman2024lora,watts2026sharpness"></d-cite> (to compare at equal finetuning loss). The main 10M-token sweeps are below. Longer runs in [Appendix E](#e-longer-finetuning). Highest learning rate each model trains stably at is in [Appendix G](#g-highest-stable-learning-rates).

- Full Finetuning: $$1 \times 10^{-4} \rightarrow 8 \times 10^{-4}$$
- LoRA Rank 8: $$5 \times 10^{-4} \rightarrow 1 \times 10^{-2}$$
- LoRA Rank 64: $$1 \times 10^{-3} \rightarrow 5 \times 10^{-3}$$

### Comparing at equal learning

- **Forgetting:** model's loss on the 20M token DCLM evaluation set after finetuning minus base model's loss on the same set.
  - measured in nats/token (like loss)
  - Higher → more forgetting.
  - standard error ≈ 0.003 (std dev of per-row losses divided by $$\sqrt{19500}$$ rows)
- **finetuning loss:** model's loss on the 1M held-out StarCoder tokens after finetuning.
  - cross entropy loss in nats/token
  - Lower → learned task better
  - A model that learns less moves its weights less, so it also forgets less <d-cite key="biderman2024lora"></d-cite>
    - Comparing at equal finetuning loss keeps that from looking like a benefit of SAM pretraining. 

To do this practically, SAM and an AdamW runs are compared when they use the same learning rate and end within 0.025 of each other in finetuning loss. The SAM advantage is the AdamW pretrained model's forgetting minus the SAM pretrained model's forgetting. A positive advantage means the SAM pretrained model forgets less.

### Intruders and curvature

The intruder count is how many of the 560 checked singular vectors (840 at 150M) are intruders under Shuttleworth et al.'s Algorithm 1 at $$\varepsilon = 0.6$$.

Curvature along a direction measures how fast held out DCLM loss rises when the weights move in that direction (computed with Hessian-vector products <d-cite key="pearlmutter1994fast"></d-cite> on 8 rows of held out DCLM where a lower value means flatter). Watts et al.'s Eq. 3 then estimates the forgetting an update causes from its size and the curvature along it. The share of the estimate coming from the update's pieces along the intruders shows how much the intruders contribute to forgetting.

To decide if intruders are unusually flat compared to the rest of the model, each intruder's curvature is compared with random directions in the same weight matrices. Model flatness is measured by the sharpest direction (top Hessian eigenvalue using Lanczos algorithm) and the average curvature (Hessian trace, via Hutchinson's estimator) <d-cite key="yao2020pyhessian"></d-cite>.

## Negative Forgetting

### What negative forgetting means

At low learning rates, finetuning on code lowers held-out DCLM loss, so forgetting comes out negative.

My converted models give the same outputs as the original OLMo code. Identical loss on a real checkpoint, and logits within 1e-4 on a random model ([`tests/test_convert.py`](https://github.com/jni2003/lora-sam-forgetting/blob/main/tests/test_convert.py)), so it's not a conversion bug. The released checkpoints can still lower their DCLM loss by about 0.3 nats, and finetuning on code picks up part of that improvement.

This doesn't favor either pretrained model since the drop is about the same size for both, but it does make some comparisons ambiguous when both models' forgetting is negative. A lower number could mean learning code raised DCLM loss less, or just that more of the 0.3-nat improvement was picked up.

### Training the checkpoints longer removes the leftover loss

To then check for a learning rate cooldown, each pretrained model was trained further on DCLM at constant learning rates 3e-5 and 3e-6. Each weight group of those runs then copied back into the pretrained model on its own:

{% include figure.liquid path="assets/img/2026-12-15-jni2003-sam-lora-forgetting/offsetLocation.png" class="img-fluid rounded z-depth-1" caption="Change in DCLM loss by weight group" %}

> Generated by [`scripts/plotOffsetLocation.py`](https://github.com/jni2003/lora-sam-forgetting/blob/main/scripts/plotOffsetLocation.py) from [`results/localizeRepair.json`](https://github.com/jni2003/lora-sam-forgetting/blob/main/results/localizeRepair.json).

Each bar is the change in held out DCLM loss when a weight group from the DCLM trained model is copied into the pretrained model, with everything else left as it was. "All" copies each weight. Below zero means lower DCLM loss. Left panel: training at learning rate 3e-5. Right panel: training at learning rate 3e-6. The attention/MLP label shows how much those weights changed.

- Both rates lower DCLM loss by about 0.3 nats. 3e-5 is the checkpoints' final pretraining rate, so it adds no further decay, which means this isn't a cooldown.
- For LR 3e-6, the drop comes from a tiny change (about 0.3%) in the attention and MLP weights.
- The drop is about the same for both pretrained models

Later sections also refer to repaired base models. These are just each pretrained model trained further on DCLM until its held out DCLM loss stopped falling, which removes the leftover loss. Key results were rerun on them and still hold.

## SAM pretraining reduces forgetting after LoRA

### At Rank 64 the SAM model forgets less while learning more

{% include figure.liquid path="assets/img/2026-12-15-jni2003-sam-lora-forgetting/forgettingPanels60m.png" class="img-fluid rounded z-depth-1" caption="Forgetting vs finetuning loss" %}

> Generated by [`scripts/plot_forgetting.py`](https://github.com/jni2003/lora-sam-forgetting/blob/main/scripts/plot_forgetting.py) with `--panels`, from the run files in [`results/`](https://github.com/jni2003/lora-sam-forgetting/tree/main/results).

Each point is one run, labeled with its learning rate. Repeated seeds are averaged. Higher = more forgetting (increase in held-out DCLM loss). Further left = more learned (lower StarCoder loss). At the same finetuning loss, the lower curve forgets less for the same amount learned, so its smaller forgetting can't come from learning less.

- **LoRA rank 64:** at learning rate 2e-3, the SAM pretrained model forgets 0.14 nats less than the AdamW pretrained model while learning slightly more. At 1e-3 the gap is 0.07, but both models' forgetting is negative there. So part of that gap may come from the leftover DCLM loss (see [Negative Forgetting](#negative-forgetting)), not from learning code costing less.
- **Full finetuning:** the SAM pretrained model forgets less than the AdamW pretrained model at every learning rate (1e-4 to 8e-4) with the gap widening with the learning rate, reproducing Watts et al. <d-cite key="watts2026sharpness"></d-cite>
  - below 1e-4, both forget a negative amount and about equally.
- **LoRA rank 8:** the SAM pretrained model forgets only slightly less (0.01–0.03, reproduced on a second seed) than the AdamW pretrained model; Rank 8 learns less and forgets less than Rank 64 or full finetuning matching Biderman et al.'s "LoRA Learns Less and Forgets Less" <d-cite key="biderman2024lora"></d-cite>. With this little forgetting, the SAM advantage is small too.

A seed changes the order of the data. For LoRA, it also changes the adapter's starting values.

To see if the recorded gaps were just seed noise, I first reran a 2nd seed at a few learning rates for full finetuning and LoRA Rank 64. Every gap in forgetting between the SAM and AdamW bases reproduced. To measure the seed-to-seed spread properly, I eventually ran two more seeds at one learning rate each.

| setting | SAM-pretrained forgetting | AdamW-pretrained forgetting | gap (AdamW − SAM) | gap / larger seed SD | StarCoder loss SAM / AdamW |
|---|---|---|---|---|---|
| full finetuning, lr 3e-4 | +0.093 ± 0.003 | +0.265 ± 0.009 | +0.172 | 19× | 1.997 / 2.018 |
| LoRA rank 64, lr 2e-3 | +0.042 ± 0.007 | +0.177 ± 0.010 | +0.135 | 14× | 2.265 / 2.293 |

> Generated by [`scripts/makeSeedTable.py`](https://github.com/jni2003/lora-sam-forgetting/blob/main/scripts/makeSeedTable.py) from the run files in [`results/`](https://github.com/jni2003/lora-sam-forgetting/tree/main/results), saved as [`results/seedTable.md`](https://github.com/jni2003/lora-sam-forgetting/blob/main/results/seedTable.md). A table here instead of figure because there are only two settings, and the point is comparing exact numbers for each gap against the seed-to-seed spread.

Mean ± std dev over 4 seeds. The gaps are 14-19 times the seed-to-seed spread. The SAM pretrained model also reaches slightly lower finetuning loss in both settings, so it's not forgetting less by learning less.

The same comparison on the 150M pair is in [Appendix C](#c-150m-models), and on a second finetuning dataset, MusicPile, in [Appendix D](#d-musicpile).

### The advantage grows with how much the AdamW model forgets

At 10M tokens, LoRA Rank 64 showed a clear SAM pretraining advantage while Rank 8 only showed a small one. This could mean that rank itself matters, or that Rank 8 forgets too little for the advantage to show. To tell these apart, I finetuned with more LoRA Ranks (8, 16, 32, and 128) with longer LoRA runs (40M and 100M new tokens), where runs forget more. These runs were added after seeing the earlier results ([Appendix E](#e-longer-finetuning) and [Appendix F](#f-lora-ranks-8-to-128)).

{% include figure.liquid path="assets/img/2026-12-15-jni2003-sam-lora-forgetting/gapVsForgetting.png" class="img-fluid rounded z-depth-1" caption="SAM advantage vs AdamW forgetting" %}

> Generated by [`scripts/plotGapVsForgetting.py`](https://github.com/jni2003/lora-sam-forgetting/blob/main/scripts/plotGapVsForgetting.py) from the `fingerprintSamVsAdamw.json` files in [`results/`](https://github.com/jni2003/lora-sam-forgetting/tree/main/results), [`results/150m/`](https://github.com/jni2003/lora-sam-forgetting/tree/main/results/150m) and [`results/long/`](https://github.com/jni2003/lora-sam-forgetting/tree/main/results/long).

Each point is a pair of runs, one per base, at the same learning rate and ending within 0.025 of each other in finetuning loss. The x-axis shows how much the AdamW base forgets. The y-axis shows how much less the SAM base forgets. Color is model size. Shape is finetuning length or rank group. Filled means full finetuning. Open means LoRA.

- **LoRA Rank 64 with longer finetuning:** the SAM base forgets less wherever both bases forget a positive amount.
  - 60M bases:
    - 0.08 - 0.30 nats less with 40M tokens (2 seeds)
    - 0.07 - 0.13 nats less with 100M tokens
  - 150M bases with 40M tokens:
    - ~0.06 - 0.10 nats less, while also learning slightly more (2 seeds)
- **Rank 8 with 40M tokens:** once it forgets a positive amount, the SAM base forgets about 0.06 nats less at the same same finetuning loss. That's small because Rank 8 stops learning more above learning rate 3e-3, so it never forgets much.
  - whether rank matters at the same amount of forgetting couldn't be tested directly: Rank 8 and Rank 128 never forget similar amounts.

Across model sizes, finetuning lengths, LoRA ranks and full finetuning, the SAM advantage is larger in pairs where the AdamW pretrained model forgets more.

Length matters only through how much forgetting it causes. A run where the AdamW base forgets a little shows a small SAM advantage, and a run where it forgets a lot shows a large one, whether it trained on 10M, 40M or 100M tokens.

### The advantage is not from recovering leftover loss

[Negative Forgetting](#negative-forgetting) showed the checkpoints have ~ 0.3 nats of held out DCLM loss left to lose, and that finetuning recovers part of it. This means that measured forgetting has two parts: recovering some of the 0.3 nats lowers DCLM loss, and learning code raises it. If the SAM pretrained model only recovered more, it would look like it forgets less while learning code raises its loss just as much.

Held out DCLM is 100 files. Each part changes the loss across those files in its own pattern. The recovery pattern is measured from the DCLM-only training. The pattern of the rise from learning code is measured from high learning rate full finetuning.

| model size | method | learning rate | SAM advantage (AdamW − SAM forgetting) | part from recovering more of the 0.3 nats | part from a smaller rise caused by learning code | reading |
|---|---|---|---|---|---|---|
| 60M | LoRA Rank 64 | 1e-3 | +0.068 | -0.011 [-0.026, +0.003] | +0.078 [+0.064, +0.094] | smaller rise from learning code |
| 60M | Full Finetuning | 2e-4 | +0.085 | -0.011 [-0.036, +0.011] | +0.095 [+0.073, +0.120] | smaller rise from learning code |
| 60M | Full Finetuning | 3e-4 | +0.172 | +0.009 [-0.028, +0.042] | +0.163 [+0.130, +0.200] | smaller rise from learning code |
| 150M | LoRA Rank 64 | 2e-3 | +0.054 | -0.013 [-0.022, -0.001] | +0.068 [+0.055, +0.077] | smaller rise from learning code |
| 150M | Full Finetuning | 2e-4 | +0.066 | -0.008 [-0.017, +0.006] | +0.073 [+0.060, +0.083] | smaller rise from learning code |
| 150M | Full Finetuning | 3e-4 | +0.117 | -0.001 [-0.010, +0.011] | +0.118 [+0.106, +0.127] | smaller rise from learning code |

> Generated by [`scripts/makeFingerprintTable.py`](https://github.com/jni2003/lora-sam-forgetting/blob/main/scripts/makeFingerprintTable.py) from [`results/fingerprintSamVsAdamw.json`](https://github.com/jni2003/lora-sam-forgetting/blob/main/results/fingerprintSamVsAdamw.json) and [`results/150m/fingerprintSamVsAdamw.json`](https://github.com/jni2003/lora-sam-forgetting/blob/main/results/150m/fingerprintSamVsAdamw.json). A table rather than a figure because each row splits one number into two parts with 95% intervals, and the reader needs to see which part's interval excludes zero.

Each row is a pair of runs at the same learning rate that reach roughly the same StarCoder loss, with a SAM advantage of atleast 0.05 nats. Brackets are 95% intervals over the 100 files. Negative recovery part means the AdamW pretrained model recovered more.

- **The SAM pretrained model forgets less because learning code raises its DCLM loss less at both sizes**
- **The AdamW base recovers as much of the leftover 0.3 nats as the SAM one, or slightly more**
  - correcting for it makes the SAM advantage slightly larger

## Intruder counts do not explain why the SAM model forgets less

### At the same learning rate, the SAM model forms half as many intruders

I find that SAM pretraining reduces forgetting after LoRA, so how? The first possibility is that LoRA forms fewer intruders on the SAM pretrained model. I counted them with Shuttleworth et al.'s Algorithm 1 (see [LoRA intruder dimensions](#lora-intruder-dimensions)).

{% include figure.liquid path="assets/img/2026-12-15-jni2003-sam-lora-forgetting/intrudersVsForgetting.png" class="img-fluid rounded z-depth-1" caption="Forgetting vs intruder count" %}

> Generated by [`scripts/plotIntruders.py`](https://github.com/jni2003/lora-sam-forgetting/blob/main/scripts/plotIntruders.py) with `--eps 0.6`, from [`results/intruders.json`](https://github.com/jni2003/lora-sam-forgetting/blob/main/results/intruders.json) and the run files in [`results/`](https://github.com/jni2003/lora-sam-forgetting/tree/main/results).

Each point is one run (repeated seeds averaged). The x-axis is the number of intruders, the y-axis is forgetting. Lines connect runs of the same base and method in order of learning rate. The LoRA Rank 64 comparison uses learning rate 2e-3. It is the only rate where both models forget a positive amount and train stably. At 1e-3, both forget a negative amount and at 3e-3 the AdamW pretrained model diverges. Diverged runs are left out of the figure and of the table in the next subsection (Diverged run = final StarCoder loss is above its pretrained model's starting loss).

- **At 10M tokens, LoRA Rank 64 forms about half as many intruders on the SAM pretrained model as on the AdamW pretrained model:**
  - 33 vs 70 at learning rate 2e-3 (averaged over 4 seeds)
- **At LoRA Rank 8 the difference in intruders is smaller:**
  - 0.74 times as many at 2e-3
  - about equal at 5e-3
- Within each finetuning method, runs with more intruders forget more, but intruder count nor strength predicts forgetting across methods.
- Full finetuning forms far fewer intruders than LoRA for the same amount learned, as Shuttleworth et al. found.

### The count difference fades with longer finetuning and at 150M

At 10M tokens, LoRA Rank 64 formed roughly half the intruders on the SAM pretrained vs the AdamW pretrained model. To see if that held where runs forget more, I counted intruders on the longer LoRA Rank 64 runs (40M and 100M fresh tokens) and on the 150M models.

| model | finetuning tokens | learning rate | seeds | intruders SAM / AdamW | SAM ÷ AdamW intruders | forgetting SAM / AdamW | AdamW − SAM forgetting |
|---|---|---|---|---|---|---|---|
| 60M | 10M | 1e-3 | 2 | 4.5 / 12.0 | 0.38 | -0.079 / -0.011 | +0.068 |
| 60M | 10M | 2e-3 | 4 | 33.2 / 70.2 | 0.47 | +0.042 / +0.177 | +0.135 |
| 60M | 40M | 5e-4 | 1 | 10.0 / 31.0 | 0.32 | -0.016 / +0.048 | +0.064 |
| 60M | 40M | 1e-3 | 2 | 77.0 / 98.5 | 0.78 | +0.129 / +0.211 | +0.082 |
| 60M | 40M | 2e-3 | 2 | 168.0 / 180.5 | 0.93 | +0.329 / +0.430 | +0.101 |
| 60M | 100M | 5e-4 | 1 | 83.0 / 105.0 | 0.79 | +0.138 / +0.207 | +0.069 |
| 60M | 100M | 1e-3 | 1 | 174.0 / 189.0 | 0.92 | +0.326 / +0.395 | +0.068 |
| 150M | 10M | 5e-4 | 1 | 0.0 / 0.0 | no AdamW intruders | -0.224 / -0.198 | +0.026 |
| 150M | 10M | 2e-3 | 2 | 76.5 / 84.5 | 0.91 | -0.095 / -0.040 | +0.054 |
| 150M | 40M | 1e-3 | 1 | 112.0 / 108.0 | 1.04 | -0.044 / +0.001 | +0.046 |
| 150M | 40M | 1.5e-3 | 1 | 219.0 / 233.0 | 0.94 | +0.055 / +0.121 | +0.066 |
| 150M | 40M | 2e-3 | 1 | 314.0 / 351.0 | 0.89 | +0.150 / +0.255 | +0.105 |

> Generated by [`scripts/makeIntruderCountTable.py`](https://github.com/jni2003/lora-sam-forgetting/blob/main/scripts/makeIntruderCountTable.py) from the intruder and run files in [`results/`](https://github.com/jni2003/lora-sam-forgetting/tree/main/results), saved as [`results/intruderCountTable.md`](https://github.com/jni2003/lora-sam-forgetting/blob/main/results/intruderCountTable.md). Table instead of figure because each row pairs an intruder ratio with a forgetting difference, and the point is reading the two side by side across sizes, lengths and learning rates (plot would need a separate panel for each).

Each row is a learning rate where both pretrained models were finetuned with LoRA Rank 64. Counts are averaged over seeds. The last column is how much more the AdamW pretrained model forgets than the SAM pretrained model.

- **60M Bases for 10M tokens:** SAM base forms about 0.4 - 0.5 times as many intruders as the AdamW pretrained model.
- **60M Bases for 40M and 100M tokens:** both models form many more intruders. The SAM base forms 0.8 - 0.9 times as many as the AdamW base. One exception is the lowest learning rate on 40M tokens.
- **150M Bases:** the SAM pretrained model forms 0.9 - 1.0 times as many intruders as the AdamW pretrained model at each length tested.
- Where both models forget a positive amount and form nearly the same number of intruders, the SAM pretrained model still forgets 0.07 - 0.10 nats less than the AdamW pretrained model. The gap in forgetting doesn't follow the gap in intruder counts.

### At equal forgetting, the SAM model has slightly more intruders

At the same learning rate, the SAM base has less intruders and forgetting, so fewer intruders could still be the reason. To look into it further, I compared runs that forget the same amount instead of at the same learning rate. With 40M tokens on the original checkpoints, the SAM pretrained model then has slightly more intruders than the AdamW pretrained model (1.09 times as many at Rank 8, 1.16–1.22 at Rank 16, 1.19–1.22 at Rank 32 and 1.30 at Rank 128). Each intruder costs the SAM pretrained model less forgetting.

> Ratios computed from the intruder counts in [`results/long/intrudersRank40m.json`](https://github.com/jni2003/lora-sam-forgetting/blob/main/results/long/intrudersRank40m.json).

On the repaired base models, intruder counts are within ~ 10% of those on the original checkpoints. The SAM pretrained model forms 0.73 times more intruders as the AdamW pretrained model at learning rate 1e-3, and 0.96 times as many at 2e-3 for LoRA Rank 64 at 40M tokens (at 10M tokens most ranks barely forget, so there is little forgetting to match).

## Intruders on the SAM model are flatter only because the whole SAM model is flatter

Less intruders don't explain why the SAM pretrained model forgets less. The other possibility in the hypothesis is that intruders sit in flatter directions of the pretraining loss. To tell whether the intruders are unusually flat, I first measure how flat each pretrained model is as a whole.

### The SAM model is flatter overall

{% include figure.liquid path="assets/img/2026-12-15-jni2003-sam-lora-forgetting/curvatureComparison.png" class="img-fluid rounded z-depth-1" caption="Curvature: SAM vs AdamW" %}

> Generated by [`scripts/plotCurvature.py`](https://github.com/jni2003/lora-sam-forgetting/blob/main/scripts/plotCurvature.py) from [`results/flatness.json`](https://github.com/jni2003/lora-sam-forgetting/blob/main/results/flatness.json) (panel a), [`results/curvature.json`](https://github.com/jni2003/lora-sam-forgetting/blob/main/results/curvature.json) (panel b) and [`results/curvatureUpdate.json`](https://github.com/jni2003/lora-sam-forgetting/blob/main/results/curvatureUpdate.json) (panel c).

Curvature axes are logarithmic. Panel a is the flatness of each pretrained model as a whole. This includes the sharpest direction (top Hessian eigenvalue) and its average curvature. Panel b is curvature along each intruder next to random directions in the same matrices. The bar is the median, the line spans the middle 50% of directions. The light dots are single directions. Runs are full finetuning at 8e-4 and LoRA Rank 64 at 2e-3 on 10M tokens. 2e-3 is the comparison rate from the previous experiment, and 8e-4 is the only full finetuning rate where the SAM pretrained model forms more than a few intruders. Panel c covered in [The whole update lies along flatter directions](#the-whole-update-lies-along-flatter-directions).

- **The SAM pretrained model is flatter everywhere:**
  - its sharpest direction is 15.6 times flatter than the AdamW base's sharpest direction
  - its average curvature is 4.5 times lower than the AdamW base's average curvature
  - its random directions are 2.4 times flatter (median used because a few sharp directions would dominate the average)

### Intruders are flatter by the same factor as random directions

- **LoRA's intruders are about 3 times flatter on the SAM pretrained model:**
  - median curvature 0.0017 vs 0.0050 at Rank 64
  - full finetuning's are about 2 times flatter
- **Intruders are flatter only because the SAM pretrained model is:**
  - compared with random directions in the same weight matrices of their own model, the intruders are about equally sharp on both for LoRA Rank 64:
    - 3.1 times sharper on SAM base
    - 3.9 times sharper on AdamW base
  - random directions in the SAM base are 2.4 times flatter than in the AdamW base (median) and intruders are ~ 3 times flatter (very close factors).
- measured but not shown:
  - LoRA Rank 8 at 5e-3: same pattern as Rank 64 (SAM's intruders 2.6 times flatter)

## Forgetting comes from the whole update not the intruders

### Removing intruders barely changes forgetting

The last few experiments measured intruders. Following Shuttleworth et al.'s technique, I also decided to experiment with removing intruders. The technique is to remove each intruder's piece of the update so the matrix goes back to its pretrained weights along that direction, then measure forgetting and StarCoder loss again. If intruders caused much of the forgetting, removing them should lower those values a lot.

| base | finetuning | intruders | forgetting: with → without | StarCoder loss: with → without | learning lost | lower-lr LoRA r8, same loss |
|---|---|---|---|---|---|---|
| AdamW | full FT, 8e-4 | 90 | +1.489 → +1.484 | 2.195 → 2.215 | 1.7% | – |
| SAM | full FT, 8e-4 | 16 | +0.902 → +0.900 | 2.053 → 2.053 | 0.0% | – |
| AdamW | LoRA r64, 2e-3 | 74 | +0.175 → +0.173 | 2.288 → 2.291 | 0.2% | – |
| SAM | LoRA r64, 2e-3 | 33 | +0.039 → +0.037 | 2.263 → 2.263 | 0.1% | – |
| AdamW | LoRA r8, 5e-3 | 163 | +0.016 → -0.040 | 2.392 → 2.484 | 9.1% | -0.166 |
| SAM | LoRA r8, 5e-3 | 181 | -0.016 → -0.059 | 2.376 → 2.498 | 12.9% | -0.175 |

> Generated by [`scripts/makeIntruderRemovalTable.py`](https://github.com/jni2003/lora-sam-forgetting/blob/main/scripts/makeIntruderRemovalTable.py) from [`results/shrinkIntruders.json`](https://github.com/jni2003/lora-sam-forgetting/blob/main/results/shrinkIntruders.json), saved as [`results/intruderRemovalTable.md`](https://github.com/jni2003/lora-sam-forgetting/blob/main/results/intruderRemovalTable.md). A table rather than a figure because removal changes forgetting by a few thousandths of a nat, too small to see on a plot next to forgetting values up to 1.5 nats; the exact before and after numbers are the result.

All runs are on the 60M pair on 10M tokens, with one run per finetuning method. Full finetuning at 8e-4 is the only rate where the SAM pretrained model forms more than a few intruders. LoRA Rank 64 at 2e-3 is the only Rank 64 rate where both models forget a positive amount and train stably. LoRA Rank 8 at 5e-3 has the most intruders of any setting. Learning lost = share of the StarCoder improvement that removal undos. The last column is the forgetting of a Rank 8 run trained at a lower learning rate that ends at the same StarCoder loss as the model after removal.

- **Full finetuning and LoRA Rank 64:**
  - removing each intruder changes forgetting by at most 0.005 nats on both bases
- **LoRA Rank 8:**
  - removal lowers forgetting by undoing learning
    - removal undoes 9% - 13% of the learning
    - just training Rank 8 at a lower learning rate to the same StarCoder loss forgets much less (-0.17 vs -0.04 - -0.06)
- **When the bases are pretrained for longer, removal still barely changes forgetting and closes none of the gap between the two models:**
  - LoRA Rank 64 at 1e-3 and 2e-3, for 40M tokens:
    - removing each intruder lowers forgetting by 1.6% - 4.0% on both models
    - undoes similar share of the learning (0.8% - 3.7%), so intruders carry a bit of both
    - SAM pretrained model still forgets 0.11 - 0.14 nats less after removal
- **Intruders carry only a small share of the curvature estimate, roughly the same on both bases:**
  - For LoRA Rank 64 + 40M tokens, on 2 seeds at learning rates where both models have positive forgetting and learn roughly the same:
    - 60M Base + Learning Rates 5e-4, 1e-3, and 2e-3: 0.1% - 8% on both models
    - 150M Base + Learning Rates 1.5e-3 and 2e-3: 7% - 15% on both models except for one run.
      - for the 1st seed at 2e-3, the AdamW base's share was 22.5%, half of it from 5 sharp directions.
        - 2nd seed didn't replicate this
  - intruder shares at 10M tokens (under 1.5% on both models): remeasured at 40M tokens, where both models forget a positive amount
- **On the repaired base models, intruders carry 2% - 13% of measured forgetting, about equally on both models:**
  - On the original checkpoints, the updates also moved downhill on DCLM so the curvature estimate didn't match measured forgetting. The 0.1% - 15% shares above are the intruders' part of that estimate, not of the forgetting actually measured.
    - when the original checkpoints were pretrained longer, the estimate does roughly match forgetting:
      - LoRA Rank 64 + 40M tokens, at learning rates 1e-3 and 2e-3:
        - AdamW pretrained 3.0% and 12.6%
        - SAM pretrained 2.2% and 10.7%

### The whole update lies along flatter directions

Intruders don't explain the difference, so I measured curvature along the whole update. This is the quantity in Watts et al.'s Eq. 3. Panel c of the curvature figure in [The SAM model is flatter overall](#the-sam-model-is-flatter-overall) shows it.

Each point in the panel is a stable StarCoder finetuning run at 10M tokens. The x-axis is how far finetuning moved the weights (size of update). Y-axis is the curvature along the update. The forgetting estimate grows with both, so points lower and further left have less estimated forgetting.

- **The SAM pretrained model's update is larger, but along flatter directions:**
  - full finetuning:
    - SAM base's update is ~ 10% - 25% larger than AdamW's
    - the curvature along the SAM base's update is 2 - 6 times lower than AdamW's
    - replicates Watts et al.'s section 4.2 <d-cite key="watts2026sharpness"></d-cite>
  - LoRA Rank 64:
    - SAM base's update is about 2.3 times flatter at 10M tokens.
    - new relative to Watts et al. (they only tested full finetuning)
  - holds where both models forget a positive amount (LoRA Rank 64 for 40M tokens):
    - 60M bases: updates about 20% larger and 2.2 - 2.5 times flatter on the SAM pretrained model (2 seeds)
    - 150M bases: 1.6 - 1.8 times flatter (2 seeds)
- **The SAM pretrained model's update is flatter by about the same factor as the whole model:**
  - 60M:
    - random directions 2.4 times flatter
    - update 2.2 - 2.5 times flatter
  - 150M:
    - random directions 1.7 times flatter
    - update 1.6 - 1.8 times flatter
  - SAM pretraining doesn't steer the update into especially flat directions. Instead, the update inherits the SAM pretrained model's general flatness like the intruders do.
- **When the base models are pretrained longer, the result holds and the estimate roughly matches measured forgetting:**
  - the update is still 2.2 times flatter on the SAM pretrained model
  - for the largest update, the estimate overshoots since the loss rises slower than the estimate assumes along large updates.

## Discussion of Future Work and Implications

SAM pretraining does reduce forgetting after LoRA, but not through less or weaker intruders and not through the same intruders sitting in flatter directions. Intruders on the SAM pretrained model are only as flat as the rest of the model, and removing them barely changes forgetting on either pretrained model. LoRA on a flatter pretrained model forgets less, but not because it interacts with intruders any differently.

In practice, SAM pretraining costs about twice the gradient computations, paid once. The forgetting benefit is small but applies to every LoRA finetune, so at this scale it is worth more for a model that gets finetuned many times than for a few runs.

### Follow Up Hypothesis

My follow up hypothesis is that forgetting depends on how sharp the pretraining loss is along the whole finetuning update, not along the intruders. A SAM pretrained model is flatter in every direction, so any update LoRA makes on it is flatter too, and it forgets less. The results fit this: on the SAM pretrained model, the update is flatter by about the same factor as a random direction (2.2–2.5 times vs 2.4 times at 60M, 1.6–1.8 times vs 1.7 times at 150M).

With more time, I would test this during LoRA finetuning itself. Like how the original SAM paper <d-cite key="foret2021sam"></d-cite>, which trains for both low loss and a flat region, each LoRA step could potentially optimize for the new task while staying in a region where the pretraining loss is low and flat. Like SAM's pertubations, a way to do this might be to nudge the low-rank matrices slightly, measure how much the pretraining loss rises, and train to keep that rise small. Existing SAM-style LoRA methods such as Bi-LoRA (Liu et al., "Bi-LoRA: Efficient Sharpness-Aware Minimization for Fine-Tuning Large-Scale Models") look for flatness in the finetuning loss instead.

### Other Future Work

Smaller follow ups would tighten the current results. MusicPile never reached a length where both pretrained models forget a positive amount at the same finetuning loss, so testing whether the result holds beyond code needs longer runs.

Finetuning length and learning rate changed together in the longer runs, so each length needs its own learning rate sweep to separate the two. The cause of the leftover 0.3 nats on the released checkpoints is still unclear. Watts et al.'s saved optimizer state, which I didn't download, might help explain it. Finally, all results are on 60M and 150M models, and larger models would show whether the SAM advantage and the inherited flatness hold at scale.

### Predicting Forgetting Across Methods

LoRA forgets more than full finetuning at the same StarCoder loss on both bases ([Appendix J](#j-lora-vs-full-finetuning)). An ideal predictor of forgetting would predict across finetuning methods, not only within one learning rate sweep. Two candidates failed here. Within each method, runs with more intruders forget more, but intruder count doesn't predict forgetting across methods. Shenfeld et al.'s output KL on the new task <d-cite key="shenfeld2026rlrazor"></d-cite> doesn't either ([Appendix K](#k-output-kl)).

The remaining candidate is Watts et al.'s curvature estimate along the whole update, which includes both how far the update moves and how sharp the pretraining loss is along it. On the repaired base models it roughly matches measured forgetting for LoRA Rank 64, but I haven't tested whether it puts every method on one curve.

### Limitations

Small-scale study. All results were on relatively smaller models (60M and 150M), and most finetuning is on one dataset (StarCoder). MusicPile wasn't able to reach a range where a pair of pretrained models could be compared fairly. MusicPile losses also don't match Watts et al.'s, which is hard to address since their held out split isn't public. 

The leftover 0.3 nats of DCLM loss on the released checkpoints makes comparisons at low learning rates ambiguous wherever both models forget a negative amount. The repaired base models remove it, but only key results were rerun on them. 

Only two settings have 4 seeds; most others have 1 - 2. 

## Appendix

### A. Theory

#### Forgetting as a second-order expansion, and why it can be negative

Comparing forgetting is only fair at equal finetuning loss since learning less means the weights move less from the base model. By Watts et al.'s Eq. 3, forgetting grows with the size of that move. A method that learns less should forget less, regardless of pretraining method <d-cite key="biderman2024lora"></d-cite>.

#### Splitting the estimate into intruder and remaining parts

Watts et al.'s Eq. 3 measures curvature along the whole finetuning update. I also apply it to each intruder, treating the intruder's piece of the update as a small update of its own.

### B. Source of leftover loss

Some runs show negative forgetting (DCLM loss ends up lower than the base model's even though they were only finetuned on code). To make sure the training pipeline implementation wasn't incorrect, I ran the same finetuning recipe as Watts on DCLM instead of StarCoder.

| | SAM | AdamW |
|---|---|---|
| Base DCLM loss | 3.693 | 3.714 |
| After control finetuning | 3.569 | 3.641 |
| Change | −0.124 | −0.073 |

> Computed from [`results/base_eval_sam.json`](https://github.com/jni2003/lora-sam-forgetting/blob/main/results/base_eval_sam.json), [`results/base_eval_adamw.json`](https://github.com/jni2003/lora-sam-forgetting/blob/main/results/base_eval_adamw.json), [`results/sam_cooldown_dclm_lr5e-4.json`](https://github.com/jni2003/lora-sam-forgetting/blob/main/results/sam_cooldown_dclm_lr5e-4.json) and [`results/adamw_cooldown_dclm_lr5e-4.json`](https://github.com/jni2003/lora-sam-forgetting/blob/main/results/adamw_cooldown_dclm_lr5e-4.json). Table instead of a figure because it is four numbers, and the point is the sign and size of each change.

DCLM control: same finetuning recipe as StarCoder runs (full finetuning, learning rate of $$5 \times 10^{-4}$$), but trained on separate DCLM text instead of StarCoder. Loss in nats/token. This control was run for the midterm check-in. [Negative Forgetting](#negative-forgetting) later traced the drop to leftover DCLM loss in the released checkpoints.

#### Is the leftover loss the checkpoints relaxing from weight decay?

Further training on DCLM lowers the released checkpoints' loss by about 0.3 nats, and StarCoder finetuning picks up part of that. One possible reason is that pretraining with weight decay keeps pulling weights towards zero, as in Loshchilov and Hutter's "Decoupled Weight Decay Regularization" <d-cite key="loshchilov2019decoupled"></d-cite>. Under AdamW, that pull and the gradient settle into a balance (Kosson et al.'s "Rotational Equilibrium" <d-cite key="kosson2024rotational"></d-cite>), so the checkpoints might sit slightly off their lowest DCLM loss, and further training would let the weights grow back. If so, the DCLM gradient at each checkpoint should point against the weights' signs, and further DCLM training should grow weights along their own sign.

- **Not weight decay, on both models and at both sizes**
  - the DCLM gradient opposes a weight's sign for 50% of weights, chance level, in every attention and MLP matrix type
  - further DCLM training grows weights along their own sign for 50% of weights, also chance
  - the test was sensitive enough to find a pattern: the gradient's direction mostly agreed between two halves of the data
  - the cause of the 0.3-nat drop remains open; weight decay is ruled out as the main cause

> Results in [`results/weightDecaySigns.json`](https://github.com/jni2003/lora-sam-forgetting/blob/main/results/weightDecaySigns.json) and [`results/150m/weightDecaySigns.json`](https://github.com/jni2003/lora-sam-forgetting/blob/main/results/150m/weightDecaySigns.json).

### C. 150M models

The 150M base models were finetuned on StarCoder with full finetuning and LoRA Rank 64. Rank 8 didn't show a clear SAM advantage at 60M, so other experiments were prioritized. 

{% include figure.liquid path="assets/img/2026-12-15-jni2003-sam-lora-forgetting/forgettingPanels150m.png" class="img-fluid rounded z-depth-1" caption="150M: forgetting vs finetuning loss" %}

> Generated by [`scripts/plot_forgetting.py`](https://github.com/jni2003/lora-sam-forgetting/blob/main/scripts/plot_forgetting.py) with `--panels --results-dir results/150m`, from the run files in [`results/150m/`](https://github.com/jni2003/lora-sam-forgetting/tree/main/results/150m).

Left is full finetuning. Right is LoRA Rank 64. Each point is one run, labeled with its learning rate (repeated seeds averaged). Higher = more forgetting. Further left = lower StarCoder loss so more learned. Dotted line marks zero forgetting. 

- **150M full finetuning:** from learning rate 2e-4 up, the SAM base model forgets less than the AdamW base. This gap widens with the learning rate, as at 60M.
  - below 2e-4, both forget a negative amount and roughly equally.
- **150M LoRA Rank 64:** the SAM base model forgets slightly less, but both models' forgetting is negative at each learning rate where both were trained. 
  - AdamW base diverged at 3e-3 where the SAM pretrained base trained normally

At 10M tokens, both 150M models mostly forget a negative amount. At 40M and 100M tokens, where both forget a positive amount, the SAM pretrained model forgets less (see [The advantage grows with how much the AdamW model forgets](#the-advantage-grows-with-how-much-the-adamw-model-forgets) and [Appendix E](#e-longer-finetuning)).

### D. MusicPile

At this point, all the finetuning was done on code. To see if the SAM pretraining advantage in forgetting was specific to StarCoder, I additionally finetuned on MusicPile (a music dataset where Watts et. al found a large SAM pretraining benefit with full finetuning <d-cite key="yuan2024chatmusician"></d-cite>). Like StarCoder, this used full finetuning and LoRA Rank 64 across a range of learning rates. Rank 8 was left out for the same reason as at the 150M checkpoints.

MusicPile comes as a single set of documents, with no separate held out part for measuring finetuning loss. Watts et al. don't mention how they split it, so the training documents were taken from one file of the dataset and the held out documents from another to keep validation independent from training. The formatting matches Watts et al.'s code. 

MusicPile mixes 19 sources, and only about a quarter of its documents are music notation. The rest is general text that is close to the pretraining data. My finetuning losses (~2.95) doesn't match Watts et al.'s (~1.6). This may be due to which held out documents, which makes the losses hard to compare to theirs. Without seeing how they assembled their MusicPile training and validation data, it's difficult to investigate this much further. 

{% include figure.liquid path="assets/img/2026-12-15-jni2003-sam-lora-forgetting/forgettingMusicPile.png" class="img-fluid rounded z-depth-1" caption="MusicPile: forgetting vs finetuning loss" %}

> Generated by [`scripts/plot_forgetting.py`](https://github.com/jni2003/lora-sam-forgetting/blob/main/scripts/plot_forgetting.py) with `--panels --results-dir results/150m`, from the run files in [`results/150m/`](https://github.com/jni2003/lora-sam-forgetting/tree/main/results/150m).

Left is full finetuning. Right is LoRA Rank 64. Each point is one run, labeled with its learning rate. Higher = more forgetting. Further left = lower MusicPile loss so more learned. Dotted line marks zero forgetting. LoRA panel spans only about 0.015 in loss because LoRA Rank 64 barely changes its MusicPile loss across learning rates. 

- **MusicPile full finetuning:** the SAM pretrained model forgets less at each learning rate from 2e-4 - 8e-4.
  - wherever the two base models learn about the same amount, at least one of them forgets a negative amount.
- **MusicPile LoRA Rank 64:** both forget a negative amount and roughly equally.

Negative forgetting means DCLM loss went down, which [Negative Forgetting](#negative-forgetting) attributes to the checkpoints still having room to improve on DCLM. A lower forgetting number there doesn't show that learning code or music hurt the model less. The SAM and AdamW base models can only be compared fairly where both forget a positive amount. In the 150M LoRA and MusicPile runs, that's rare at 10M tokens of finetuning. MusicPile with 40M new tokens still never reaches a point where both models forget a positive amount at the same finetuning loss (see [Appendix E](#e-longer-finetuning)).


### E. Longer finetuning

So far, the runs used 10M tokens following Watts et al. Watts et al. only did shorter runs, so I wanted to see if the findings held at longer training lengths. Kalajdzievski's "Scaling Laws for Forgetting When Fine-Tuning Large Language Models" <d-cite key="kalajdzievski2024scaling"></d-cite> finds that forgetting grows as a power law in the number of finetuning steps, so longer finetuning is where a SAM pretraining advantage might grow. One way to achieve this is by repeating the same tokens for 4 passes following Muennighoff et al.'s "Scaling Data-Constrained Language Models" <d-cite key="muennighoff2023scaling"></d-cite>, which found that up to about 4 passes of repeated data trains nearly as well as new data. That finding is for pretraining, though, and it didn't carry over here. The model starts memorizing some of the training documents, learning less on held out code and forgetting more. To see the full effects, I also train longer on 40M and 100M new tokens with full finetuning on the 60M base models. 

{% include figure.liquid path="assets/img/2026-12-15-jni2003-sam-lora-forgetting/forgettingByLength.png" class="img-fluid rounded z-depth-1" caption="Forgetting by finetuning length" %}
Left is full finetuning on 10M, 40M, and 100M new tokens. Right is 40M new tokens vs the same 10M tokens repeated 4 times. Each point is one run. Higher = more forgetting. Further left = lower StarCoder loss so more learned.

> Generated by [`scripts/plotForgettingByLength.py`](https://github.com/jni2003/lora-sam-forgetting/blob/main/scripts/plotForgettingByLength.py) from the run files in [`results/`](https://github.com/jni2003/lora-sam-forgetting/tree/main/results) (10M tokens) and [`results/long/`](https://github.com/jni2003/lora-sam-forgetting/tree/main/results/long) (40M, 100M and repeated 10M).

- The SAM pretraining advantage doesn't grow steadily with length. Where both models forget a positive amount, the largest gap is...
  - ~ 0.09 nats at 10M tokens
  - ~ 0.15 nats at 40M tokens
  - ~ 0.16 nats at 100M tokens
- Training on more tokens at a lower learning rate reaches the same StarCoder loss while forgetting much less. This holds for both bases. At a StarCoder loss of 1.78...
  - runs on 40M tokens forget 0.2 - 0.4 nats, and the SAM base forgets 0.14 less
  - runs on 100M tokens forget about nothing, and the gap dissappears with it
- The gap at 40M tokens doesn't depend on which tokens were drawn. A separate set of 40M tokens gives about the same gap.
- On the 150M checkpoints, longer finetuning reaches positive forgetting. There, the SAM base forgets less by...
  - ~ 0.12 - 0.15 nats with 40M tokens
  - ~0.13 - 0.19 nats at 100M tokens
- Possible exception:
  - at the same AdamW forgetting, longer runs show a slightly smaller SAM advantage
    - tested with new runs (60M at 140M tokens, 150M at 100M tokens)
    - all new comparisons were smaller as predicted, but only by a tiny margin
    - longer runs also used lower learning rates, so length and learning rate can't be separated

As in [The advantage grows with how much the AdamW model forgets](#the-advantage-grows-with-how-much-the-adamw-model-forgets), length matters only through how much forgetting it causes. A run where the AdamW base forgets a little shows a small SAM advantage, and a run where it forgets a lot shows a large one, whether it trained on 10M, 40M or 100M tokens.

### F. LoRA Ranks 8 to 128

- **Other ranks:** each rank's advantage is about what its amount of forgetting predicts.
  - with 10M tokens, Rank 16, 32, and 128 sit where Rank 64 and full finetuning runs with the same AdamW forgetting sit
  - with 40M tokens, Rank 128 stays within about 0.03 nats of Rank 64 at the same AdamW forgetting
- **Repaired base models at 40M tokens:** SAM pretrained model forgets less at every rank tested (4, 8 and 16).

The Rank 8 result with 40M tokens is in [The advantage grows with how much the AdamW model forgets](#the-advantage-grows-with-how-much-the-adamw-model-forgets).

### G. Highest stable learning rates

In the 10M-token sweeps, the AdamW base diverged at some learning rates where the SAM base trained normally (LoRA Rank 64 at 3e-3, on both model sizes). Work on the "edge of stability" (Cohen et al., "Gradient Descent on Neural Networks Typically Occurs at the Edge of Stability" <d-cite key="cohen2021gradient"></d-cite>, and its follow up for adaptive optimizers like Adam <d-cite key="cohen2022adaptive"></d-cite>) ties the largest learning rate that trains stably to how sharp the loss is, and the AdamW base is much sharper. I searched for each base's highest stable learning rate. A run counts as diverged if its final StarCoder loss ends up above the base model's own, meaning finetuning it made it worse at code.

| model | LoRA rank | SAM-pretrained: highest stable / first diverged rate | AdamW-pretrained: highest stable / first diverged rate | SAM / AdamW highest stable rate |
|---|---|---|---|---|
| 60M | 8 | 8.5e-3 / 1e-2 | 7e-3 / 8.5e-3 | 1.21× |
| 60M | 16 | 5e-3 / none diverged | 5e-3 / none diverged | limit not found |
| 60M | 32 | 3e-3 / none diverged | 3e-3 / none diverged | limit not found |
| 60M | 64 | 3e-3 / 4e-3 | 2.5e-3 / 3e-3 | 1.20× |
| 60M | 128 | 2e-3 / 3e-3 | 1.5e-3 / 2e-3 | 1.33× |
| 150M | 64 | 3e-3 / 4e-3 | 2e-3 / 2.5e-3 | 1.50× |
| 150M | 128 | 2e-3 / 3e-3 | 1.5e-3 / 2e-3 | 1.33× |

> Generated by [`scripts/makeStabilityTable.py`](https://github.com/jni2003/lora-sam-forgetting/blob/main/scripts/makeStabilityTable.py) from the run files in [`results/`](https://github.com/jni2003/lora-sam-forgetting/tree/main/results), saved as [`results/stabilityTable.md`](https://github.com/jni2003/lora-sam-forgetting/blob/main/results/stabilityTable.md). Table rather instead of figure because each entry is a pair of tested rates bracketing a limit. Two rows have no limit found so a plot would hide which rates were actually run.

- The SAM base trains stably at higher LoRA learning rates at each rank tested on both model sizes:
  - 60M bases:
    - 1.2 times higher at Rank 8
    - 1.2 times higher at Rank 64
    - 1.3 times higher at Rank 128
  - 150M bases:
    - 1.5 times higher at Rank 64
    - 1.3 times higher at Rank 128
- Ranks 16 and 32 only tested up to rates where neither base diverged. 
- Just below its limit, the AdamW base learns less and forgets far more than the SAM base at the same learning rate. At 60M, Rank 64, 2.5e-3, the AdamW base forgets about 0.46 nats and the SAM base about 0.09.
- The AdamW base's top curvature is about 16 times the SAM base's, but its stable learning rates are only 1.2-1.5 times lower. The link is qualitative. Adam's per-weight step sizes and LoRA's restricted updates both break the simple relation between sharpness and the largest stable learning rate. 


### H. Full intruder counts

Intruder counts for every 60M run at 10M tokens, at three thresholds. Every result in the main text uses $$\varepsilon = 0.6$$. A lower threshold counts only the most unusual directions as intruders, and a higher one counts more.

| run | ε = 0.5 | ε = 0.6 | ε = 0.7 |
|---|---|---|---|
| adamw_constant_dclm_lr3e-5 | 0 | 0 | 0 |
| adamw_constant_dclm_lr3e-6 | 0 | 0 | 0 |
| adamw_cooldown_dclm_lr5e-4 | 1 | 3 | 17 |
| adamw_full_lr1e-4 | 0 | 0 | 0 |
| adamw_full_lr1e-5 | 0 | 0 | 0 |
| adamw_full_lr2e-4 | 0 | 0 | 3 |
| adamw_full_lr2e-4_seed1 | 0 | 0 | 3 |
| adamw_full_lr2e-5 | 0 | 0 | 0 |
| adamw_full_lr3e-4 | 0 | 5 | 10 |
| adamw_full_lr3e-4_seed1 | 0 | 1 | 13 |
| adamw_full_lr3e-4_seed2 | 0 | 3 | 16 |
| adamw_full_lr3e-4_seed3 | 1 | 1 | 7 |
| adamw_full_lr5e-4 | 2 | 15 | 54 |
| adamw_full_lr5e-5 | 0 | 0 | 0 |
| adamw_full_lr8e-4 | 49 | 90 | 159 |
| adamw_full_lr8e-4_seed1 | 53 | 121 | 185 |
| adamw_lora64_lr1e-3 | 4 | 14 | 32 |
| adamw_lora64_lr1e-3_seed1 | 0 | 10 | 32 |
| adamw_lora64_lr2e-3 | 34 | 74 | 112 |
| adamw_lora64_lr2e-3_seed1 | 35 | 73 | 109 |
| adamw_lora64_lr2e-3_seed2 | 31 | 67 | 107 |
| adamw_lora64_lr2e-3_seed3 | 42 | 67 | 107 |
| adamw_lora64_lr3e-3 | 267 | 304 | 358 |
| adamw_lora64_lr5e-3 | 326 | 361 | 396 |
| adamw_lora8_lr1e-2 | 241 | 270 | 321 |
| adamw_lora8_lr1e-3 | 0 | 9 | 25 |
| adamw_lora8_lr2e-3 | 22 | 61 | 101 |
| adamw_lora8_lr2e-3_seed1 | 33 | 67 | 95 |
| adamw_lora8_lr5e-3 | 117 | 163 | 221 |
| adamw_lora8_lr5e-3_seed1 | 114 | 179 | 215 |
| adamw_lora8_lr5e-4 | 0 | 0 | 4 |
| sam_constant_dclm_lr3e-5 | 0 | 0 | 0 |
| sam_constant_dclm_lr3e-6 | 0 | 0 | 0 |
| sam_cooldown_dclm_lr5e-4 | 0 | 0 | 7 |
| sam_full_lr1e-4 | 0 | 0 | 0 |
| sam_full_lr1e-5 | 0 | 0 | 0 |
| sam_full_lr2e-4 | 0 | 0 | 0 |
| sam_full_lr2e-4_seed1 | 0 | 0 | 0 |
| sam_full_lr2e-5 | 0 | 0 | 0 |
| sam_full_lr3e-4 | 0 | 0 | 1 |
| sam_full_lr3e-4_seed1 | 0 | 0 | 3 |
| sam_full_lr3e-4_seed2 | 0 | 0 | 1 |
| sam_full_lr3e-4_seed3 | 0 | 1 | 2 |
| sam_full_lr5e-4 | 0 | 3 | 14 |
| sam_full_lr5e-5 | 0 | 0 | 0 |
| sam_full_lr8e-4 | 1 | 16 | 57 |
| sam_full_lr8e-4_seed1 | 4 | 21 | 67 |
| sam_lora64_lr1e-3 | 0 | 2 | 23 |
| sam_lora64_lr1e-3_seed1 | 1 | 7 | 16 |
| sam_lora64_lr2e-3 | 16 | 33 | 64 |
| sam_lora64_lr2e-3_seed1 | 8 | 40 | 74 |
| sam_lora64_lr2e-3_seed2 | 9 | 32 | 70 |
| sam_lora64_lr2e-3_seed3 | 9 | 28 | 65 |
| sam_lora64_lr3e-3 | 66 | 105 | 147 |
| sam_lora64_lr5e-3 | 327 | 376 | 421 |
| sam_lora8_lr1e-2 | 258 | 287 | 341 |
| sam_lora8_lr1e-3 | 1 | 2 | 8 |
| sam_lora8_lr2e-3 | 22 | 41 | 87 |
| sam_lora8_lr2e-3_seed1 | 23 | 54 | 87 |
| sam_lora8_lr5e-3 | 132 | 181 | 233 |
| sam_lora8_lr5e-3_seed1 | 131 | 183 | 240 |
| sam_lora8_lr5e-4 | 0 | 0 | 2 |

> Counted from the saved similarities in [`results/intruders.json`](https://github.com/jni2003/lora-sam-forgetting/blob/main/results/intruders.json) (560 checked directions per run). Table instead of figure because it is a lookup reference for every run. Run names give the pretrained model, finetuning method, learning rate and seed. Runs named `constant_dclm` and `cooldown_dclm` are the DCLM-only controls.

### I. Curvature details

Curvature along a direction uses Hessian-vector products <d-cite key="pearlmutter1994fast"></d-cite>, which give $$Hv$$ without building the Hessian. Each estimate averages 8 rows of held out DCLM (1024 tokens each), one row at a time to fit in GPU memory. Whole-model flatness uses Lanczos for the top eigenvalue and Hutchinson's estimator for the trace, as in PyHessian <d-cite key="yao2020pyhessian"></d-cite>.

Each method was checked on tiny models where the exact Hessian can be computed:

- the Hessian-vector product matches the exact Hessian, including for a direction inside a single weight matrix ([`tests/test_curvature.py`](https://github.com/jni2003/lora-sam-forgetting/blob/main/tests/test_curvature.py))
- on a quadratic loss the change in loss equals ½ΔᵀHΔ exactly, and a finite-difference check agrees
- averaging a row at a time gives same curvature as full batch
- Lanczos finds exact top eigenvalue of a tiny MLP, and Hutchinson's estimate matches its trace ([`tests/test_flatness.py`](https://github.com/jni2003/lora-sam-forgetting/blob/main/tests/test_flatness.py))

### J. LoRA vs full finetuning

At the same StarCoder loss, LoRA forgets more than full finetuning on both pretrained models. 
- **LoRA's extra forgetting is a real rise in DCLM loss from learning code, not a smaller share of the leftover DCLM loss ([Negative Forgetting](#negative-forgetting))**
  - after correcting for that improvement, LoRA still forgets 0.08 - 0.36 nats more.
- **Most of full finetuning's code learning is in the attention and MLP weights**
  - The embeddings and output layer, which LoRA leaves frozen, carry only 16% - 24% of the code learning
- **Training the output layer alongside LoRA adds learning but doesn't remove LoRA's extra forgetting**

{% include figure.liquid path="assets/img/2026-12-15-jni2003-sam-lora-forgetting/outputLayer.png" class="img-fluid rounded z-depth-1" caption="LoRA with a trained output layer" %}

> Generated by [`scripts/plotOutputLayer.py`](https://github.com/jni2003/lora-sam-forgetting/blob/main/scripts/plotOutputLayer.py), numbers in [`results/outputLayerAnalysis.json`](https://github.com/jni2003/lora-sam-forgetting/blob/main/results/outputLayerAnalysis.json).

One panel for each base. X axis is StarCoder loss. Further left = more learned. Y axis is forgetting. Each arrow joins same-rate LoRA Rank 64 runs with/without output layer trained. The line is full finetuning. 

- arrows still point left, not up
  - more learning, almost no extra forgetting
- LoRA still forgets more than full finetuning at the same StarCoder loss
  - extra forgetting comes from the LoRA update itself

### K. Output KL

Shenfeld et al.'s "RL's Razor" <d-cite key="shenfeld2026rlrazor"></d-cite> predicts forgetting from how far finetuning moves the model's predictions on the new task. This is defined as the KL divergence between pretrained and finetuned models' next token distributions. In my context, that distribution is from StarCoder. Their equation has the same form as Watts et al.'s Eq. 3, but it uses how much the outputs on the new task change instead of the curvature of the pretraining loss. Intruders failed to predict forgetting across methods, so I tested KL on all stable 10M token runs.

{% include figure.liquid path="assets/img/2026-12-15-jni2003-sam-lora-forgetting/outputKl.png" class="img-fluid rounded z-depth-1" caption="Forgetting vs output KL" %}

> Generated by [`scripts/plotOutputKl.py`](https://github.com/jni2003/lora-sam-forgetting/blob/main/scripts/plotOutputKl.py) from [`results/outputKlAnalysis.json`](https://github.com/jni2003/lora-sam-forgetting/blob/main/results/outputKlAnalysis.json).

Each point is a run (repeated seeds averaged). X axis is output KL on StarCoder. Y axis is forgetting. Crosses are pretrained models trained further on DCLM instead of on code. Gray band is their KL range. Its upper end comes from the 2 DCLM only runs at a higher learning rate (5e-4) which keeps learning DCLM. 

- **KL couldn't be tested cleanly on these checkpoints**
  - KL measures how much predictions changed, not why
  - training on DCLM alone, with no code, changes StarCoder predictions about as much as each LoRA run and low learning rate full finetuning do (the leftover DCLM loss in [Negative Forgetting](#negative-forgetting))
    - a run's KL may come from the DCLM improvement rather than from learning code
- **Exploratory: KL doesn't predict forgetting across methods either for these checkpoints**
  - at the same KL, LoRA forgets up to 0.33 nats more than full finetuning
- **On base models trained further on DCLM until its loss stopped falling, KL still doesn't predict forgetting across methods**

{% include figure.liquid path="assets/img/2026-12-15-jni2003-sam-lora-forgetting/outputKlRepaired.png" class="img-fluid rounded z-depth-1" caption="Forgetting vs output KL, repaired models" %}

> Generated by [`scripts/plotOutputKl.py`](https://github.com/jni2003/lora-sam-forgetting/blob/main/scripts/plotOutputKl.py) from [`results/repaired/outputKlAnalysis40m.json`](https://github.com/jni2003/lora-sam-forgetting/blob/main/results/repaired/outputKlAnalysis40m.json).

Same axes as above. Repaired models have no leftover DCLM loss, so there are no DCLM only runs.

- each method sits in its own KL band
- for LoRA Ranks 4 - 16, forgetting keeps rising within a band while KL barely moves.
- LoRA Rank 64 at 2e-3 has a lower KL than full finetuning at 5e-5 but forgets 3 to 4 times more
- at the same StarCoder loss, the SAM base's KL is as large as the AdamW base's or larger, but it forgets less


### L. Loss surface

{% include figure.liquid path="assets/img/2026-12-15-jni2003-sam-lora-forgetting/lossLandscape.png" class="img-fluid rounded z-depth-1" caption="Loss landscape around each pretrained model" %}

> Generated by [`scripts/plotLossLandscape.py`](https://github.com/jni2003/lora-sam-forgetting/blob/main/scripts/plotLossLandscape.py) from [`results/lossLandscape.json`](https://github.com/jni2003/lora-sam-forgetting/blob/main/results/lossLandscape.json).

Each row is a LoRA run on the 60M models at 10M tokens. Rank 8 at 5e-3 (the most intruders of any setting) and Rank 64 at 2e-3 (only Rank 64 rate where both models forget a positive amount and train stably). Left panel is loss along run's intruders (solid) and a random direction of the same size (dashed). Right panel is loss along the whole finetuning update. The dot is the finetuned model. The SAM pretrained model's update moves further, but its loss ends lower because its valley is wider.

- **Along the whole update, the SAM pretrained model's loss climbs more slowly**
  - both models first dip by about the same amount (DCLM improvement from the first experiment)
  - the SAM base's update goes further and still ends lower
- **Along the intruders, the loss rises more slowly on the SAM base at both ranks**

2D version in the plane of the intruders and a random direction:

{% include figure.liquid path="assets/img/2026-12-15-jni2003-sam-lora-forgetting/lossSurfaceContour.png" class="img-fluid rounded z-depth-1" caption="Loss surface in the plane of the intruders and a random direction" %}

> Generated by [`scripts/plotLossSurface.py`](https://github.com/jni2003/lora-sam-forgetting/blob/main/scripts/plotLossSurface.py) from [`results/lossSurface/`](https://github.com/jni2003/lora-sam-forgetting/tree/main/results/lossSurface).

Same runs. X axis moves along the intruders. Y axis along a random direction. Darker = higher loss. Dot is the finetuned model's intruder part. 

### M. Pipeline

```mermaid
flowchart LR
    A["Watts et al. checkpoints<br/>SAM and AdamW, 60M and 150M"] --> B["Convert to<br/>Hugging Face Llama"]
    B --> C["Finetune on StarCoder<br/>full or LoRA, learning rate sweep"]
    C --> D["Measure<br/>forgetting, intruders, curvature"]
    D --> E["Result files and<br/>generated figures/tables"]
```
> AI Generated Mermaid Diagram

## AI Usage

I decided to heavily use AI since I was new to running such experiments. I used AI to build the pipeline, generate the lines for runs I specified, analyze and plot results, and lookup relevant research along the way. Also used it to suggest wording and proofread my writeups along the way.

Due to my lack of experience in such development, to mitigate "AI Slop" and technical debt, I adopted rules/conventions from two sources.

Wilson et al.'s "Best Practices for Scientific Computing" (PLoS Biology, 2014) suggests meaningful names, comments that explain why, no repeated code, assertions, and turning bugs into tests. Bridgeford et al.'s "Ten Simple Rules for AI-Assisted Coding in Science" (arXiv preprint, 2025) suggests verification tests before trusting numbers, a project instruction file for the AI, small focused requests, and reading every change the AI made. Existing scripts weren't changed unless needed, so earlier results stay reproducible.

AI-generated files:

- `.github/workflows/tests.yml`
- `.gitignore`
- `pytest.ini`
- `requirements.txt`
- `scripts/analyzeCurvature.py`
- `scripts/analyzeOutputKl.py`
- `scripts/countIntruders.py`
- `scripts/curvatureAlongIntruders.py`
- `scripts/curvatureAlongUpdate.py`
- `scripts/evaluate.py`
- `scripts/fingerprintSamVsAdamw.py`
- `scripts/inspect_checkpoint.py`
- `scripts/localizeRepair.py`
- `scripts/lossLandscape.py`
- `scripts/lossSurface.py`
- `scripts/makeEstimateVsMeasuredTable.py`
- `scripts/makeFindingsTable.py`
- `scripts/makeFingerprintTable.py`
- `scripts/makeIntruderCountTable.py`
- `scripts/makeIntruderRemovalTable.py`
- `scripts/makeMusicPile.py`
- `scripts/makeSeedTable.py`
- `scripts/makeStabilityTable.py`
- `scripts/make_dclm_heldout.py`
- `scripts/make_starcoder.py`
- `scripts/matchedLoss.py`
- `scripts/matchedLossByRank.py`
- `scripts/matchedLossMusicPile.py`
- `scripts/measureFlatness.py`
- `scripts/offsetVsForgetting.py`
- `scripts/outputKl.py`
- `scripts/plotCurvature.py`
- `scripts/plotForgettingByLength.py`
- `scripts/plotForgettingMusicPile.py`
- `scripts/plotGapVsForgetting.py`
- `scripts/plotIntruders.py`
- `scripts/plotLossLandscape.py`
- `scripts/plotLossSurface.py`
- `scripts/plotOffsetLocation.py`
- `scripts/plotOutputKl.py`
- `scripts/plotOutputLayer.py`
- `scripts/plotQuadraticCheck.py`
- `scripts/plot_forgetting.py`
- `scripts/position_loss.py`
- `scripts/repairBase.py`
- `scripts/repeatTrainData.py`
- `scripts/shrinkIntruders.py`
- `scripts/slurm/annealingControl.sbatch`
- `scripts/slurm/curvature.sbatch`
- `scripts/slurm/eval_base.sbatch`
- `scripts/slurm/finetune.sbatch`
- `scripts/slurm/finetuneLong.sbatch`
- `scripts/slurm/finetuneMany.sbatch`
- `scripts/slurm/finetuneMusicPile.sbatch`
- `scripts/slurm/flatness.sbatch`
- `scripts/slurm/outputKl.sbatch`
- `scripts/slurm/prepare.sbatch`
- `scripts/slurm/prepareMusicPile.sbatch`
- `scripts/slurm/repairBases.sbatch`
- `scripts/slurm/run_in_env.sh`
- `scripts/train.py`
- `scripts/weightDecaySigns.py`
- `src/convert.py`
- `src/curvature.py`
- `src/data.py`
- `src/evaluate.py`
- `src/exportOlmo.py`
- `src/flatness.py`
- `src/frontier.py`
- `src/intruders.py`
- `src/lossDirections.py`
- `src/musicPileRuns.py`
- `src/offsetFingerprint.py`
- `src/outputKl.py`
- `src/outputKlAnalysis.py`
- `src/pairedFingerprint.py`
- `src/sam.py`
- `src/train.py`
- `src/weightSigns.py`
- `tests/test_convert.py`
- `tests/test_curvature.py`
- `tests/test_data.py`
- `tests/test_evaluate.py`
- `tests/test_exportOlmo.py`
- `tests/test_flatness.py`
- `tests/test_frontier.py`
- `tests/test_intruders.py`
- `tests/test_makeFindingsTable.py`
- `tests/test_makeMusicPile.py`
- `tests/test_matchedLossByRank.py`
- `tests/test_modelSizeSwitch.py`
- `tests/test_musicPileRuns.py`
- `tests/test_offsetFingerprint.py`
- `tests/test_outputKl.py`
- `tests/test_outputKlAnalysis.py`
- `tests/test_pairedFingerprint.py`
- `tests/test_plotForgettingByLength.py`
- `tests/test_plotGapVsForgetting.py`
- `tests/test_readmeTables.py`
- `tests/test_repairBase.py`
- `tests/test_sam.py`
- `tests/test_train.py`
- `tests/test_weightSigns.py`
- `writeup/finalReport/assets/bibliography/2026-12-15-jni2003-sam-lora-forgetting.bib`
