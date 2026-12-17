---
layout: distill
title: "Post Hoc Next-Latent Prediction: Compression, Cost, and the Inert Intruder Dimensions of LoRA"
description: We retrofit next-latent prediction onto a pretrained 1.7B language model through a LoRA adapter. It halves the error of predicting the next hidden state and lets the same small drafter accept 31% more tokens per speculative-decoding pass, at a cost of 9.7% perplexity and about two points of HellaSwag. NextLat creates LoRA intruder dimensions that next-token fine-tuning does not, but they carry neither the cost nor the gain, and most are reshuffles of the pretrained model's own nearly tied singular directions.
date: 2026-12-15
future: true
htmlwidgets: true
tags: deep-learning lora belief-states speculative-decoding
categories: final-project

mermaid:
  enabled: true
  zoomable: true

authors:
  - name: Akash Guna Royar Thangavelu
    affiliations:
      name: NYU CSCI-GA.3033-134 (ar9799)

bibliography: 2026-12-15-ar9799-posthoc-nextlat.bib

toc:
  - name: Abstract
  - name: Introduction
  - name: Background
    subsections:
      - name: Next-latent prediction
      - name: Intruder dimensions
      - name: Self-speculative decoding
  - name: Experimental setup
  - name: Post hoc NextLat compresses the representation
    subsections:
      - name: The gain needs the model to change
      - name: What the cost looks like
  - name: The cost does not live in the intruder dimensions
    subsections:
      - name: NextLat creates intruder dimensions
      - name: Removing them changes neither cost nor compression
      - name: Most intruders are reshuffled W0 directions
  - name: Controlling the trade-off
    subsections:
      - name: Uniform scaling is the best knob we found
      - name: A lower layer is not a cheaper place for the loss
  - name: What the cost and the compression buy
    subsections:
      - name: Zero-shot benchmarks
      - name: Drafting with the compressed states
  - name: Discussion
  - name: Limitations and future work
  - name: Conclusion
  - name: AI Use

_styles: >
  .summary-box {
    border-left: 4px solid #257de0; background: rgba(37, 125, 224, 0.06);
    padding: 0.8em 1.1em; margin: 1.2em 0; border-radius: 4px;
  }
  .summary-box p:last-child, .summary-box ol:last-child { margin-bottom: 0; }
  .fig-note { font-size: 0.85em; opacity: 0.8; }
  iframe.interactive { border: 0; display: block; }
---

**Code:** [github.com/Akash-guna/NextLORA](https://github.com/Akash-guna/NextLORA)

## Abstract

Next-latent prediction (NextLat) trains a language model's hidden states to be predictable by a small latent dynamics model, so that each state behaves like a compact belief state about the sequence so far. It has so far been applied only from the start of pretraining. We ask two questions. First, can it be retrofitted onto an already-pretrained model cheaply, through a LoRA adapter? Second, where does its perplexity cost live in the weights? On a 1.7B Llama model, post hoc NextLat roughly halves the error of predicting the next hidden state, for +9.7% perplexity. The result replicates across seeds, and about three quarters of the gain requires the model itself to change. Our hypothesis was that the cost lives in LoRA's *intruder dimensions*. NextLat does create intruders that next-token fine-tuning does not. Yet removing the adapter's contribution along them changes the cost by at most 0.004 nats and keeps at least 97% of the compression, and removing them recovers almost none of the benchmark losses. A subspace analysis explains why: most intruders are reshuffles of nearly tied singular directions of the pretrained matrix, which the standard cosine criterion flags even though they add almost nothing new. The only effective control we found is the adapter's global strength; learning a separate strength per matrix gains at most 6% over it. At half strength the model keeps 61% of the compression for +2.2% perplexity and under one point of HellaSwag, and a small drafter still accepts 18% more tokens per speculative-decoding pass.

## Introduction

A *belief state* summarizes the past well enough to predict the future. Language models are trained only to predict the next token, so nothing forces their hidden states to be such summaries. Next-latent prediction (NextLat) <d-cite key="teoh2026nextlat"></d-cite> adds that pressure directly. A small *latent dynamics model* learns to predict the next hidden state from the current one and the next token, and its losses flow back into the transformer, so the representation itself becomes easier to roll forward. Trained this way from scratch, transformers learn compact world models, and the model can draft its own continuation: rolling the dynamics model forward proposes several tokens at once for self-speculative decoding.

<div class="l-page">
  <iframe class="interactive" src="{{ '/assets/html/2026-12-15-ar9799-posthoc-nextlat/speculative-decoding.html' | relative_url }}" frameborder="0" scrolling="no" width="100%" height="480px" style="aspect-ratio: 1000 / 456; height: auto;" title="Animation: self-speculative decoding with the latent dynamics model as the drafter, before and after post hoc NextLat"></iframe>
  <div class="caption">Self-speculative decoding before and after post hoc NextLat. The drafter is the latent dynamics model: rolled forward in latent space, it proposes five words after the model's own next token, and one forward pass of the model checks them all; the first wrong draft is replaced by the model's own word. Left: the pretrained model, with a dynamics model trained on its frozen hidden states. Right: the same kind of dynamics model after NextLat reshapes the states. The relaxing mesh is a cartoon of the dynamics becoming easier to roll forward, and the sentence is an example. The number of drafts accepted per pass follows our measured averages, and both models produce the same text. Click to pause, or drag the timeline to step through the passes.</div>
</div>

Most models we would want to improve are already pretrained, and pretraining again is out of reach. This raises our first question: **can belief-state compression be retrofitted after pretraining, cheaply, through a low-rank adapter?** If it can, capabilities that depend on predictable states become available for existing models without retraining.

NextLat has a price: even from scratch it costs some next-token quality <d-cite key="teoh2026nextlat"></d-cite>. Our second question is **where that price lives in the weights**. LoRA <d-cite key="hu2022lora"></d-cite> fine-tuning is known to create *intruder dimensions*: high-ranking singular vectors of the fine-tuned matrix that are nearly orthogonal to every singular vector of the pretrained one, and that are associated with forgetting <d-cite key="shuttleworth2025lora"></d-cite>. We hypothesized that NextLat's cost sits in its intruders. If so, removing them would keep the compression and drop the cost.

<div class="summary-box" markdown="1">
**Findings.** On `HuggingFaceFW/ablation-model-fineweb-edu` (1.71B parameters):

1. **Post hoc NextLat works.** A rank-32 adapter roughly halves the error of predicting the next hidden state (0.553 → 0.296) for +9.7% perplexity. Two seeds agree to within 0.0002. Given the same training budget without the adapter, the dynamics model gets only 24% of the improvement.
2. **The cost is not in the intruder dimensions.** NextLat creates intruders that next-token fine-tuning does not, but removing the adapter's part along them moves the cost by at most 0.004 nats, and removing them recovers almost none of the benchmark losses. Most are reshuffles of the pretrained matrix's own nearly tied directions; two directions look genuinely new.
3. **One knob, one curve.** Scaling the whole adapter, $$W_0 + \alpha\,\Delta W$$, trades cost (falling about as $$\alpha^2$$) against compression (falling about as $$\alpha$$). Keeping intruders, re-fitting the dynamics model, a smaller loss weight, learned per-matrix strengths and moving the loss to lower layers all land on or near the same trade-off.
4. **What it buys and costs downstream.** At full strength: −2.35 points on HellaSwag, −1.5 on ARC-Easy, no significant change on PIQA, and +31% tokens per speculative-decoding pass. EAGLE's stronger draft head also gains on the NextLat model (+16% tokens per pass over EAGLE on W0). At $$\alpha = 0.5$$: −0.88 on HellaSwag and +18% tokens per pass.
</div>

<p class="fig-note">The figures are interactive: hover for values, click a legend entry to hide a series, and they follow the page's light or dark theme. The key numbers behind each figure are also given in the text or in a table.</p>

## Background

### Next-latent prediction

Let $$h_t$$ be the hidden state at position $$t$$ (the final layer's output, the pre-logit activations), and $$e(x_{t+1})$$ the embedding of the next token. NextLat's *latent dynamics model* $$p_\psi$$ is a small residual MLP,

$$
\hat h_{t+1} = p_\psi\big(h_t, e(x_{t+1})\big) = h_t + \mathrm{MLP}\big(\mathrm{norm}([e(x_{t+1});\, h_t])\big),
$$

and training adds two terms to the next-token loss:

$$
\begin{aligned}
\mathcal{L}_{\text{NextLat}} = \mathcal{L}_{\text{next-token}}
&+ \lambda_{\text{next-}h}\, \underbrace{\mathrm{SmoothL1}\big(\mathrm{sg}[h_{t+1}], \hat h_{t+1}\big)}_{\mathcal{L}_{\text{next-}h}} \\
&+ \lambda_{\text{KL}}\, \underbrace{\mathrm{KL}\big(p_\theta(\cdot \mid \mathrm{sg}[h_{t+1}]) \,\|\, p_\theta(\cdot \mid \hat h_{t+1})\big)}_{\mathcal{L}_{\text{KL}}},
\end{aligned}
$$

where $$p_\theta(\cdot \mid h)$$ is the output head's next-token distribution and $$\mathrm{sg}$$ stops gradients. The gradients of both NextLat terms also flow through $$h_t$$ into the transformer. That gradient path is what reshapes the representation, rather than only training the dynamics model. NextLat shows that a model satisfying both next-token consistency and transition consistency has hidden states that are belief states, sufficient statistics of the history. We use NextLat's FineWeb-Edu settings: $$\lambda_{\text{next-}h} = \lambda_{\text{KL}} = 1$$ and prediction horizon $$d = 1$$.

### Intruder dimensions

Let $$W_t = W_0 + \Delta W$$ be a fine-tuned matrix with singular vectors $$u_j$$ (left) and $$v_j$$ (right). Following Shuttleworth et al. <d-cite key="shuttleworth2025lora"></d-cite>, the $$j$$-th of the top $$k = 10$$ singular directions is an **intruder at threshold $$\varepsilon$$** if its best match among the pretrained singular vectors is poor:

$$
\min\Big(\max_i \lvert\langle u_j, u^{(0)}_i\rangle\rvert,\; \max_i \lvert\langle v_j, v^{(0)}_i\rangle\rvert\Big) < \varepsilon.
$$

Shuttleworth et al. found that LoRA creates such directions while full fine-tuning largely does not, and associated them with forgetting of the pretraining distribution. They intervened on intruders by rescaling their singular values in the merged matrix, $$W \leftarrow W_t + (\lambda - 1)\,\sigma_j u_j v_j^\top$$, and we reuse that intervention.

### Self-speculative decoding

In speculative decoding <d-cite key="leviathan2023speculative,chen2023speculative"></d-cite>, a cheap drafter proposes $$\gamma$$ tokens and the target model verifies them all in one forward pass. With greedy decoding the output is identical to the target's own. With NextLat, a single model acts as both drafter and verifier: position 1 is the model's own next token, and positions 2 to $$\gamma$$ come from rolling the dynamics model forward in latent space and reading tokens through the output head. EAGLE <d-cite key="li2024eagle"></d-cite> trains a similar draft head post hoc on a frozen model, so our frozen arm, which trains NextLat's dynamics model on the unchanged model, is an EAGLE-style baseline. We also train EAGLE's own draft head, on W0 and on the NextLat model, as a strong-drafter comparison.

## Experimental setup

**Model and data.** `HuggingFaceFW/ablation-model-fineweb-edu`: a Llama-architecture model with 1.71B parameters, 24 layers, hidden size 2048 and tied embeddings, trained on 350B FineWeb-Edu tokens <d-cite key="penedo2024fineweb"></d-cite>. We split FineWeb-Edu by document into a validation set (20M tokens), Part A (200M) and Part B (300M). Documents are packed into 1,024-token rows with document-level attention masks, as in NextLat.

**A common starting point, W0.** Fine-tuning on new data changes a model even with the next-token loss alone (adapting to the data, the packing and the sequence length). To separate those changes from NextLat's, every arm starts from W0: one pass of full fine-tuning on Part A with the next-token loss (learning rate 1e-5, the only rate in our sweep that improved validation loss). Validation perplexity went from 9.99 to 9.92, and W0 has no intruders relative to the original model at any threshold up to 0.9. Part B behaves like held-out data for W0, so the arms train on it.

```mermaid
flowchart LR
  P["Pretrained 1.7B<br/>ablation-model-fineweb-edu"] -->|"full fine-tune on Part A<br/>200M tokens, next-token loss"| W0["W0"]
  W0 -->|"LoRA r=32, next-token loss<br/>a shadow dynamics model only measures"| C["control"]
  W0 -->|"model frozen,<br/>train only the dynamics model"| F["frozen arm<br/>(EAGLE-style baseline)"]
  W0 -->|"LoRA r=32 + dynamics model,<br/>next-token + NextLat loss"| N["NextLat"]
  F -. "warm start" .-> N
```
<div class="caption">Figure 1. Experimental design. All three arms start from W0 and see the same 300M Part B tokens in the same order (learning rate 2e-4, warmup-stable-decay schedule, 2,288 steps of 131k tokens). NextLat's dynamics model is warm-started from the frozen arm, because a random one damages the model before it has learned anything.</div>

**Arms.** The *control* trains a LoRA adapter (rank 32, scale 64, all seven linear projections) on the next-token loss only. A *shadow* dynamics model trains on its detached hidden states, so it measures how predictable the states are without affecting the model. The *frozen* arm keeps W0 fixed and trains only the dynamics model. The *NextLat* arm trains the same adapter together with the dynamics model on the full NextLat loss. The control and NextLat arms were repeated with a second seed, which changes both the adapter initialization and the data order.

**Measures.** *Cost* is the next-token loss above W0, in nats per token; the perplexity increase is $$e^{\text{cost}} - 1$$. *Compression* is measured by the dynamics model's **next-state error**, its smooth-L1 error at predicting $$h_{t+1}$$ (NextLat's $$\mathcal{L}_{\text{next-}h}$$), and its **next-state KL**, which compares the next-token distribution read from $$\hat h_{t+1}$$ with the model's own (NextLat's $$\mathcal{L}_{\text{KL}}$$). Lower is more compressed for both. *Compression kept* by an edited model is the share of the W0 → NextLat drop in next-state error that remains, measured with the same dynamics model. We also track $$\mathrm{KL}(W_0 \,\|\, \text{model})$$ on validation, and NextLat's *effective latent rank* of the hidden states (lower is more compact).

**Checks.** Before trusting results we verified three things. Packed documents produce the same hidden states as documents run alone (maximum difference 1.1e-5). Our NextLat port matches the reference implementation's losses and gradients within 1e-5. The control's adapter gradients equal plain LoRA's within 1e-6.

## Post hoc NextLat compresses the representation

| Arm (2,288 steps) | Val loss | Cost (nats) | Perplexity | Next-state error | Next-state KL | KL from W0 | Effective latent rank | Entropy change |
|---|---|---|---|---|---|---|---|---|
| control | 2.2947 | 0 | — | 0.553 | 1.27 | 0.006 | 1,646 | ≈ 0 |
| **NextLat** | 2.3871 | **+0.092** | **+9.7%** | **0.296** | **0.58** | 0.089 | 1,499 (−9%) | +0.20 |

<div class="caption">Table 1. Validation metrics at the end of training (seed 1234). A second seed gives the same values to within 0.0002: next-token loss 2.3871 in both, next-state KL 0.5791 vs 0.5792, next-state error 0.2957 vs 0.2955. The two control seeds match to within 0.0004.</div>

Adding the NextLat loss through a rank-32 adapter cuts the next-state error by 46% and the next-state KL by 54%, for +9.7% perplexity (Table 1). The run is stable: the two seeds differ slightly more mid-training (next-token loss 2.3921 vs 2.3903 at step 1,832) and then converge (Figure 2B). Two seeds are not enough for proper error bars, but the variation between them is far smaller than any effect reported here.

<div class="l-page">
  <iframe class="interactive" src="{{ '/assets/html/2026-12-15-ar9799-posthoc-nextlat/training.html' | relative_url }}" frameborder="0" scrolling="no" height="430px" width="100%" title="Training dynamics"></iframe>
  <div class="caption">Figure 2. (A) Next-state KL against the dynamics model's total training steps. Trained alone on the frozen model (aqua), it improves slowly; continuing for another 2,288 steps (the bump is the restarted learning-rate warmup) reaches 1.10. Starting from the same dynamics model, NextLat (orange) reaches 0.58. (B) Next-token loss over training for both arms and both seeds (solid: seed 1234, dashed: seed 2).</div>
</div>

### The gain needs the model to change

NextLat's dynamics model receives more training than the frozen baseline's: 2,288 steps on the frozen model as its warm start, then 2,288 joint steps. To match budgets, we continued training the frozen arm's dynamics model for another 2,288 steps, with the same data, schedule and step count as the NextLat run, and only the adapter switched off.

| From the same dynamics model (next-state KL 1.27, error 0.553) | Next-state KL after 2,288 more steps | Next-state error | Share of NextLat's KL drop |
|---|---|---|---|
| dynamics model alone, model frozen | 1.10 (−13%) | 0.520 | 24% |
| **NextLat (adapter trains)** | **0.58 (−54%)** | **0.296** | **100%** |

<div class="caption">Table 2. Matched training budget for the dynamics model.</div>

More training alone removes 0.17 nats of next-state KL, while NextLat removes 0.69. **About three quarters of the improvement requires the hidden states to change**, so post hoc NextLat compresses the representation; it does not merely train a better drafter.

### What the cost looks like

The cost is a **flattening** of the model. Predictive entropy rises by 0.20 nats and the effective latent rank falls by 9% (Table 1). The cost also grows along the document (Figure 3). At full strength it is about 0.05 nats in the first few tokens and 0.11 nats beyond position 512, consistent with NextLat compressing information the model would otherwise carry forward as context accumulates.

<div class="l-page">
  <iframe class="interactive" src="{{ '/assets/html/2026-12-15-ar9799-posthoc-nextlat/position.html' | relative_url }}" frameborder="0" scrolling="no" height="380px" width="100%" title="Cost by position"></iframe>
  <div class="caption">Figure 3. Next-token cost relative to W0 by position in the document, for the NextLat adapter scaled to strength α (256 validation rows). The cost grows with position at every strength.</div>
</div>

Three properties narrow down what the cost is:

- **It matches the drift from W0, as it should.** In both full runs, and for every weight edit we made to them (intruder removal, adapter scaling), the cost equals $$\mathrm{KL}(W_0 \,\|\, \text{model})$$ to within 0.006 nats. This is a consistency check, not a mechanism. The cost is a difference in cross-entropy, which equals that KL plus a cross term that is small whenever W0 already fits the data. What the match does tell us is that NextLat's changes to the output distribution buy no next-token benefit.
- **It is not miscalibration.** Fitting a temperature on held-out data recovers only 0.7–2.8% of the cost. The shape of the predictive distribution changes, not just its sharpness.
- **It is not a consequence of LoRA's low rank.** Full fine-tuning with the NextLat loss costs about the same in a pilot (+0.135 vs +0.145 nats).

Finally, **post hoc training needs a pretrained dynamics model.** A randomly initialized one pushes the pretrained model hard before it has learned anything: +0.42 nats within 20 steps, and +0.20 by step 229 (Figure 4B). Warm-starting it from the frozen arm avoids most of this damage: at step 1,832, the cold run's validation cost against the control was +0.122, and the warm run's +0.097. Ramping in the gradient or lowering the adapter's learning rate changed only how fast the runs got there.

## The cost does not live in the intruder dimensions

### NextLat creates intruder dimensions

NextLat's adapter creates intruders steadily as training proceeds, while the next-token control creates none below $$\varepsilon = 0.7$$ (Figure 4A). The intruders sit in the last layers (17–23), mostly in the attention query and output projections, and come with concentrated updates: the update's stable rank is 2–6 in those matrices, against 15–19 in the control. The warm-started run ends with 22 intruder directions at $$\varepsilon = 0.7$$ and 67 at $$\varepsilon = 0.8$$.

<div class="l-page">
  <iframe class="interactive" src="{{ '/assets/html/2026-12-15-ar9799-posthoc-nextlat/emergence.html' | relative_url }}" frameborder="0" scrolling="no" height="400px" width="100%" title="Intruder emergence"></iframe>
  <div class="caption">Figure 4. Intruder dimensions over training in the cold-started NextLat run (top-10 directions of every layer matrix whose best match with W0 is below ε), and the cost on the same checkpoints. Squares: the next-token control at step 1,832. Intruders keep accumulating while the cost falls.</div>
</div>

This is the pattern the hypothesis predicted: directions specific to NextLat, in the layers nearest the output, concentrated in a few singular values. The next question is whether they carry the cost.

### Removing them changes neither cost nor compression

There are two ways to remove an intruder direction $$(u_j, \sigma_j, v_j)$$ of $$W_t = W_0 + \Delta W$$:

- **Whole direction:** subtract $$\sigma_j u_j v_j^\top$$ from the merged matrix, as in Shuttleworth et al. This also deletes the *pretrained model's* share of that direction.
- **Adapter's part only:** subtract $$U U^\top \Delta W\, V V^\top$$, where $$U$$ and $$V$$ hold the selected singular vectors. W0 stays intact. LoRA stores $$\Delta W$$ separately, so this cleaner option is available.

| Cost vs W0 (nats) | Warm, whole direction | Warm, adapter's part | Cold (1,832), whole direction | Cold (1,832), adapter's part |
|---|---|---|---|---|
| as trained | +0.0948 | +0.0948 | +0.1257 | +0.1257 |
| remove ε 0.7 intruders | +0.0994 (22) | +0.0938 | +0.1684 (28) | +0.1239 |
| remove ε 0.8 intruders | +0.1495 (67) | +0.0930 | +0.2246 (76) | +0.1219 |
| *for comparison: halve the update* | +0.0214 | +0.0214 | +0.0304 | +0.0304 |

<div class="caption">Table 3. Next-token cost after removing every intruder below ε (number removed in parentheses), on 256 validation rows.</div>

Removing NextLat's own contribution along the intruders **does not reduce the cost**: it changes by at most 0.004 nats in either run (Table 3). It also **does not remove the compression**: at least 97% of it survives every adapter-only removal, and the intruders alone, kept at full strength while the rest of the update is removed, retain only 1.2% of it. Whole-direction removal raises the cost, but because it deletes W0's share of each direction, not NextLat's. A matched control makes this concrete (Figure 5A). Deleting the same number of random non-intruder directions from the same matrices costs as much as the intruders at $$\varepsilon = 0.7$$, and far more at $$\varepsilon = 0.8$$ (+0.56 nats for 61 random directions, against +0.05 for 67 intruders). The intruders are, if anything, *less* important than typical top directions. A pilot trained with a lower adapter learning rate (5e-5) reaches the same cost with almost no intruders at all.

Perplexity might miss forgetting that shows up on downstream tasks, so we also ran the zero-shot benchmarks of the [benchmark section](#zero-shot-benchmarks) after each removal (Table 4). The result is the same.

| Change vs NextLat (accuracy points) | HellaSwag | ARC-Easy | PIQA |
|---|---|---|---|
| *W0, i.e. the whole gap to recover* | *+2.35 ± 0.20* | *+1.52 ± 0.55* | *+0.71 ± 0.55* |
| remove ε 0.7 intruders, whole direction (22) | +0.12 ± 0.12 | +0.25 ± 0.30 | +0.16 ± 0.25 |
| remove 22 random directions | +0.49 ± 0.13 | +0.67 ± 0.35 | +0.27 ± 0.27 |
| remove ε 0.8 intruders, whole direction (67) | +0.29 ± 0.17 | +0.67 ± 0.45 | +0.44 ± 0.39 |
| remove 61 random directions | −3.07 ± 0.28 | −8.54 ± 0.80 | −2.99 ± 0.69 |
| remove ε 0.8 intruders, adapter's part (67) | −0.04 ± 0.06 | +0.13 ± 0.14 | +0.16 ± 0.21 |

<div class="caption">Table 4. Zero-shot accuracy after intruder removal, relative to the full-strength NextLat model (seed 1234), ± one paired standard error. Random directions are drawn from the same matrices, as in Figure 5.</div>

- **Removing the intruders recovers almost none of the benchmark loss.** Even deleting all 67 whole directions at $$\varepsilon = 0.8$$ wins back 0.29 of the 2.35 HellaSwag points lost, and deleting only the adapter's part wins back nothing.
- **The intruders are inert; typical top directions are not.** Deleting 67 intruders leaves every benchmark within half a point, while deleting 61 random top directions costs 3 to 9 points.
- At $$\varepsilon = 0.7$$, deleting 22 random directions recovers slightly more HellaSwag than deleting the 22 intruders (+0.49 against +0.12). Both are small next to the 2.35-point gap.

<div class="l-page">
  <iframe class="interactive" src="{{ '/assets/html/2026-12-15-ar9799-posthoc-nextlat/removal.html' | relative_url }}" frameborder="0" scrolling="no" height="400px" width="100%" title="Intruder removal"></iframe>
  <div class="caption">Figure 5. Cost after removing every intruder below ε from the warm NextLat model (orange), or as many random non-intruder top-10 directions from the same matrices (gray). (A) Deleting the whole singular direction of the merged matrix. (B) Deleting only the adapter's part along it, which leaves the cost where it was.</div>
</div>

### Most intruders are reshuffled W0 directions

Why would directions that look new to the cosine criterion do nothing? The criterion flags a singular vector whenever no *single* pretrained direction matches it well. A vector that blends two or three pretrained directions with nearly equal singular values is flagged too, even though it adds nothing new. To tell these cases apart, we measured, for every flagged vector, its **overlap**: the share of the vector inside the span of W0's top-$$m$$ singular directions. 1 means entirely inside; a random direction scores 0.005 for $$m = 10$$ and 0.024 for $$m = 50$$. We also recorded how many W0 directions it mixes (**spread**), the gap between neighbouring W0 singular values where it sits, and how much of its singular value comes from the adapter rather than from W0.

<div class="l-page">
  <iframe class="interactive" src="{{ '/assets/html/2026-12-15-ar9799-posthoc-nextlat/anatomy.html' | relative_url }}" frameborder="0" scrolling="no" height="470px" width="100%" title="Intruder anatomy"></iframe>
  <div class="caption">Figure 6. Every top-10 singular vector with best |cos| below 0.8 against a single W0 direction (x), plotted against its share inside W0's top-50 singular subspace (y). Hover for the matrix, the spread and the update's share. Nearly all intruders lie almost entirely inside W0's top subspace, far above a random direction (0.024). Two stand out, and they appear in both NextLat runs.</div>
</div>

| Model | Intruders, ε = 0.7 | ε = 0.8 | Overlap, top 10 / top 50 | Spread | W0 gap (all other top-10 vectors: 0.015) | Update's share |
|---|---|---|---|---|---|---|
| control | 0 | 2 | 0.998 / 0.999 | 2.0 | 0.000 | 0.1% |
| NextLat, warm | 22 | 67 | 0.84 / 0.96 | 4.2 | 0.007 | 4.9% |
| NextLat, cold (1,832) | 28 | 76 | 0.86 / 0.95 | 3.4 | 0.009 | 5.6% |

<div class="caption">Table 5. Medians over the flagged vectors: ε = 0.7 for NextLat, and ε = 0.8 for the control, which has none at 0.7.</div>

- **Most NextLat intruders are reshuffles.** A typical one is 45% of W0's 10th singular direction, 20% of the 9th and 11% of the 11th. They form where W0's singular values are nearly tied (median gap 0.007, against 0.015 elsewhere), and W0 supplies about 95% of their strength. This is why removing the adapter's part along them changes so little.
- **The control's few intruders at $$\varepsilon = 0.8$$ are pure rotations between two directions** (overlap 0.998, spread 2, gap about 0).
- **Two directions stand out, and both appear in both runs.** One is in layer 19's attention output projection (best cosine 0.26). It mixes about 40–50 W0 directions, and the adapter supplies 22–27% of its strength. The other is in layer 23's value projection (best cosine 0.42–0.54). Even these keep 60–70% of their mass inside W0's top 50 directions.

So the cosine criterion, applied to a low-rank update, mostly detects **rotations inside near-degenerate subspaces of the pretrained matrix**. These rotations are a real signature of NextLat, since next-token fine-tuning does not produce them, but they are not where its cost or its benefit lives. Both live in the bulk of the update, in directions aligned with W0.

## Controlling the trade-off

### Uniform scaling is the best knob we found

If the cost is not in particular directions, the simplest control is the adapter's overall strength, $$W(\alpha) = W_0 + \alpha\,\Delta W$$ for $$\alpha \in [0, 1]$$, applied to every layer matrix without retraining.

| α | Perplexity increase | Share of full cost | Compression kept | HellaSwag accuracy lost |
|---|---|---|---|---|
| 1.0 | +9.9% | 100% | 100% | 2.35 points |
| 0.75 | +5.3% | 54.1% | 83.7% | 1.37 |
| **0.5** | **+2.2%** | **22.6%** | **61.1%** | **0.88** |
| 0.25 | +0.45% | 4.7% | 32.0% | 0.32 |
| 0 | 0 | 0 | 0 | 0 |

<div class="caption">Table 6. Adapter scaling, scored on 256 validation rows with the run's own dynamics model. (On the full validation set the full-strength perplexity increase is +9.7%.)</div>

<div class="l-page">
  <iframe class="interactive" src="{{ '/assets/html/2026-12-15-ar9799-posthoc-nextlat/tradeoff.html' | relative_url }}" frameborder="0" scrolling="no" height="430px" width="100%" title="Scaling trade-off"></iframe>
  <div class="caption">Figure 7. (A) Each quantity as a share of its full-strength value. Thin lines show α and α² for reference. (B) Compression kept against perplexity increase. Keeping the intruders at full strength while scaling the rest (diamonds) and re-fitting the dynamics model to each scaled model (dotted) land on the uniform curve.</div>
</div>

The cost falls roughly as $$\alpha^2$$ and the compression roughly as $$\alpha$$ (Figure 7A). The reason is generic. The cost tracks $$\mathrm{KL}(W_0 \,\|\, \text{model})$$, and around W0 any smooth divergence grows quadratically with the size of the weight change, while the reduction in next-state error is first order. **Halving the adapter keeps 61% of the compression for 23% of the cost (+2.2% perplexity).**

Every alternative we tried lands on or below this curve:

- **Keeping intruders at full strength** while scaling the rest, $$W_0 + \Delta W_I + \alpha(\Delta W - \Delta W_I)$$, gives the same curve (Figure 7B).
- **Re-fitting the dynamics model** to each scaled model (300 steps, model frozen) also gives the same curve: 58.8% of the compression kept at $$\alpha = 0.5$$, against 61.1% without re-fitting.
- **A smaller loss weight** ($$\lambda = 0.1$$, pilot length) ties with scaling at low cost and does worse when its adapter is amplified beyond full strength.
- **Learned per-matrix strengths.** We learned a separate $$\alpha$$ for each of the 168 adapted matrices, minimizing the next-state losses plus $$\mu \cdot \mathrm{KL}(W_0 \,\|\, \text{model})$$ for four values of $$\mu$$ (300 steps each). At the same perplexity cost, the learned strengths remove only 1–6% more next-state KL than uniform scaling (0.005–0.013 nats), and no more next-state error. Re-fitting the dynamics model shrinks the gain to 0.003–0.009 nats. Uniform scaling is nearly optimal among per-matrix strengths.
- **Readout protection**, which blocks the dynamics model's gradient along the 1,024 directions the output head reads most strongly, lands on the scaling curve (pilot).

For context, in NextLat's own FineWeb-Edu experiments (1.3B-parameter models trained from scratch on 100B tokens), NextLat with $$d = 1$$ reaches a perplexity of 10.83 against 10.52 for next-token training, about +2.9% <d-cite key="teoh2026nextlat"></d-cite>. That comes from pretraining a different model on different data, so it is not a like-for-like comparison with our +2.2% at $$\alpha = 0.5$$, which also keeps only 61% of our own compression.

### A lower layer is not a cheaper place for the loss

NextLat puts its loss on the final hidden state. We asked whether an intermediate layer $$L$$ would be cheaper. There, the dynamics model predicts layer $$L$$'s next state, and the prediction passes through the real layers above it (weights fixed for this loss) and the output head, where the KL is taken. Because the KL is measured at the output in every case, next-state KL has the same units at every depth. Each run first fits its own dynamics model to W0, and all runs are pilot length (229 steps).

| NextLat loss at layer | Next-state KL on W0 | after NextLat | KL removed | Cost (nats) | Cost per nat removed |
|---|---|---|---|---|---|
| 24 (NextLat's choice) | 2.31 | 1.12 (−51%) | 1.19 | +0.139 | 0.12 |
| 18 | 0.98 | 0.53 (−46%) | 0.45 | +0.063 | 0.14 |
| 12 | 0.56 | 0.29 (−50%) | 0.27 | +0.030 | 0.11 |
| 6 | 0.30 | 0.15 (−50%) | 0.15 | +0.016 | 0.10 |
| 6, 12, 18 and 24 together (mean) | 1.04 | 0.61 (−41%) | 0.43 | +0.051 | 0.12 |

<div class="caption">Table 7. NextLat at different depths (pilots, 229 steps; the layer-6 run stopped at step 220, and its last evaluation is at step 184). With several layers, each has its own dynamics model and the losses are averaged, so their total weight is still λ.</div>

<div class="l-page">
  <iframe class="interactive" src="{{ '/assets/html/2026-12-15-ar9799-posthoc-nextlat/layers.html' | relative_url }}" frameborder="0" scrolling="no" height="400px" width="100%" title="Layer placement"></iframe>
  <div class="caption">Figure 8. Next-token cost against the next-state KL that NextLat removes, for the loss placed at different depths. Every placement pays 0.10–0.14 nats of next-token loss per nat removed.</div>
</div>

At every depth NextLat removes about half of the next-state KL and pays 0.10–0.14 nats of next-token loss per nat removed (Figure 8). **A lower layer is not a cheaper place for the loss, only a smaller one.** Lower layers start out far more predictable: a prediction made there still passes through many real layers that see the true past through attention, and they correct most of the dynamics model's error. Sharing the loss across four layers spreads the same budget. The lower layers lose almost nothing, layer 24 loses the most, and the exchange rate stays at 0.12. For speculative decoding, lower layers are also expensive drafters, because each drafted token must run all the layers above.

## What the cost and the compression buy

### Zero-shot benchmarks

Perplexity alone does not say what the cost means for usefulness. We ran zero-shot evaluations with the lm-evaluation-harness <d-cite key="gao2024lmeval"></d-cite> on HellaSwag <d-cite key="zellers2019hellaswag"></d-cite>, ARC-Easy <d-cite key="clark2018arc"></d-cite> and PIQA <d-cite key="bisk2020piqa"></d-cite>. Every context starts with the EOS token, as every training document does. Each model is compared with W0 item by item, which gives paired standard errors much smaller than either accuracy's own.

| Model | HellaSwag acc | acc_norm | ARC-Easy acc | acc_norm | PIQA acc | acc_norm |
|---|---|---|---|---|---|---|
| W0 (absolute accuracy, %) | 46.76 | 61.15 | 73.36 | 68.22 | 73.72 | 73.88 |
| control | −0.01 ± 0.10 | −0.04 ± 0.13 | −0.21 ± 0.32 | −0.29 ± 0.32 | +0.38 ± 0.32 | −0.22 ± 0.26 |
| NextLat, α = 0.25 | −0.32 ± 0.09 | −0.36 ± 0.13 | +0.38 ± 0.28 | −0.29 ± 0.29 | +0.22 ± 0.31 | +0.33 ± 0.23 |
| **NextLat, α = 0.5** | **−0.88 ± 0.14** | **−0.78 ± 0.17** | **+0.08 ± 0.38** | **−0.17 ± 0.38** | **+0.16 ± 0.39** | **+0.00 ± 0.34** |
| NextLat, α = 0.75 | −1.37 ± 0.17 | −1.41 ± 0.21 | −0.72 ± 0.49 | −0.55 ± 0.45 | −0.44 ± 0.48 | +0.65 ± 0.43 |
| NextLat, α = 1 | −2.35 ± 0.20 | −2.38 ± 0.24 | −1.52 ± 0.55 | −1.30 ± 0.53 | −0.71 ± 0.55 | +0.27 ± 0.48 |

<div class="caption">Table 8. Change in accuracy points relative to W0, ± one paired standard error, for the seed-1234 models. HellaSwag has 10,042 items, ARC-Easy 2,376 and PIQA 1,838.</div>

<div class="l-page">
  <iframe class="interactive" src="{{ '/assets/html/2026-12-15-ar9799-posthoc-nextlat/benchmarks.html' | relative_url }}" frameborder="0" scrolling="no" height="400px" width="100%" title="Benchmarks"></iframe>
  <div class="caption">Figure 9. Accuracy change against W0 by adapter strength (± one paired standard error). The band shows the next-token control ± one standard error. The buttons switch to length-normalized accuracy.</div>
</div>

- **The control matches W0 on all three tasks**, so the losses come from NextLat, not from fine-tuning in general.
- **HellaSwag drops 2.35 points at full strength**, about 12 standard errors: 327 items go from right to wrong and 91 from wrong to right. ARC-Easy drops 1.5 points (about 3 standard errors), and PIQA shows no significant change.
- **Benchmark losses shrink with α more slowly than perplexity does.** At $$\alpha = 0.5$$ the model keeps 37% of the HellaSwag drop but only 23% of the perplexity cost (Figure 7A). HellaSwag loses about 24 points per nat of KL from W0 at $$\alpha = 1$$, and about 50 at $$\alpha = 0.25$$. KL from W0 therefore does not predict the benchmark losses on its own.

HellaSwag shows the largest drop. It scores the plausibility of everyday continuations, the task closest to the next-token prediction that NextLat flattens. We have not tested this explanation directly.

### Drafting with the compressed states

To test whether the compression is useful, we use the dynamics model as the drafter, following NextLat's procedure: greedy decoding, $$\gamma = 6$$, 64 validation prompts of 512 tokens and 256 new tokens. As in NextLat, acceptance excludes position 1, the model's own token. The speculative output matched plain greedy generation exactly for every model.

| Model | Perplexity cost | Accepted tokens per drafting step | Tokens per verification pass |
|---|---|---|---|
| frozen W0 + its dynamics model | 0 | 1.16 | 3.15 |
| frozen W0 + dynamics model, matched budget | 0 | 1.24 (+7%) | 3.24 (+3%) |
| EAGLE head on W0 | 0 | 1.63 (+41%) | 3.62 (+15%) |
| control + shadow dynamics model | ≈ 0 | 1.14 | 3.13 |
| NextLat, α = 0.25 | +0.45% | 1.42 (+22%) | 3.41 (+8%) |
| **NextLat, α = 0.5** | **+2.2%** | **1.74 (+50%)** | **3.73 (+18%)** |
| NextLat, α = 1 | +9.7% | 2.16 (+86%) | 4.14 (+31%) |
| EAGLE head on NextLat, α = 1 | +9.7% | 2.23 (+92%) | 4.21 (+34%) |

<div class="caption">Table 9. Self-speculative decoding; percentages are relative to the first row. Rows with α < 1 reuse the full-strength dynamics model, so they are likely underestimates. The EAGLE rows replace the dynamics model with EAGLE's draft head, trained with the same budget (2,288 steps, 300M tokens).</div>

<div class="l-page">
  <iframe class="interactive" src="{{ '/assets/html/2026-12-15-ar9799-posthoc-nextlat/speculative.html' | relative_url }}" frameborder="0" scrolling="no" height="480px" width="100%" title="Speculative decoding"></iframe>
  <div class="caption">Figure 10. (A) Share of drafts accepted at each position. The frozen and control baselines overlap; the dotted line is the frozen model's dynamics model trained for the same budget as NextLat's. Dashed lines and cross-hatched bars use EAGLE's draft head in place of the dynamics model; color marks the target model. (B) Tokens per verification pass.</div>
</div>

Reshaping the model makes the same small drafter much better at rolling forward: at draft position 4, acceptance is about three times higher than on the frozen model (0.38 vs 0.12). The control matches the frozen baseline, as expected, since its hidden states were not trained to be predictable. Adapter scaling turns the trade-off into a usable dial: +18% tokens per pass at +2.2% perplexity. Training the frozen model's dynamics model for as long as NextLat's, the matched budget of Table 2, raises acceptance only from 1.16 to 1.24 tokens per drafting step. Extra training explains about 8% of the drafting gain, against 24% of the gain in next-state error.

**A strong drafter.** NextLat's dynamics model is a small per-position MLP. EAGLE <d-cite key="li2024eagle"></d-cite> solves the same problem with a stronger head: it maps the hidden state and the next token's embedding through one transformer decoder layer, so it also attends over the earlier states. We built it from the official implementation and trained it with EAGLE's loss weights and the same budget as the dynamics models, once on W0 and once on the NextLat model (Table 9, dashed lines in Figure 10).

- **EAGLE is the better drafter on the unchanged model**: 1.63 accepted tokens per drafting step against 1.16 for the dynamics model, at no perplexity cost.
- **NextLat's states still help the strong drafter.** On the NextLat model EAGLE accepts 2.23 tokens per step, 36% more than on W0, and 16% more tokens per verification pass.
- **Once the states are predictable, the drafter matters little.** On the NextLat model the small dynamics model nearly matches EAGLE (4.14 against 4.21 tokens per pass); EAGLE's attention helps mostly at the later draft positions. The small dynamics model on the NextLat model also beats EAGLE on W0 (4.14 against 3.62).
- **Counting tokens per pass alone, a strong drafter is the cheaper route.** EAGLE on the unchanged model reaches 3.62 tokens per pass for free; NextLat with the small drafter needs $$\alpha = 0.5$$ and +2.2% perplexity to reach 3.73. The two are complementary: the combination accepts the most tokens per pass.

**Measured speed.** Tokens per pass ignores the cost of drafting itself, so we also timed each pair on the same GPU (Table 10).

| Target model + drafter | Tokens per verification pass | Time (s) | Tokens per second |
|---|---|---|---|
| W0 + dynamics model (MLP) | 3.15 | 358 | 45.7 |
| W0 + dynamics model (MLP), matched budget | 3.24 | 342 | 47.9 (+5%) |
| W0 + EAGLE head | 3.62 | 336 | 48.7 (+7%) |
| **NextLat, α = 1 + dynamics model (MLP)** | **4.14** | **272** | **60.2 (+32%)** |
| NextLat, α = 1 + EAGLE head | 4.21 | 288 | 56.8 (+24%) |

<div class="caption">Table 10. Measured generation speed for 64 prompts of 256 new tokens, run one at a time on one A100 (40 GB) in a single job; percentages are relative to the first row. There is no KV cache for the target or for EAGLE's head. The time includes a plain greedy check of two prompts, which is the same work in every row.</div>

- **On the NextLat model, the MLP is faster than EAGLE**: 60.2 against 56.8 tokens per second. EAGLE accepts slightly more tokens per pass, but its attention layer makes each pass take about 8% longer.
- **On W0, EAGLE's lead shrinks**: 15% more tokens per pass become 7% more tokens per second. Over the matched-budget MLP the lead is 2%, within the variation between jobs.
- **The fastest pair is the NextLat model with the MLP**, 23% faster than EAGLE on W0, but at +9.7% perplexity, where EAGLE on W0 costs none.

## Discussion

**One trade-off, many knobs.** Every intervention we tried moved the model along a single trade-off between compression and perplexity, and none moved it off: adapter strength, keeping the intruders, a smaller loss weight, readout protection, learned per-matrix strengths, the layer the loss is placed at, full fine-tuning instead of LoRA. The trade-off behaves like generic second-order geometry around the pretrained model. Making the states predictable requires moving the representation, the gain from moving is first order in the size of the move, and the cost, a divergence from W0, is second order. This explains why small strengths are cheap, and why redistributing the same change across directions or layers does not help.

**Intruder dimensions as a symptom.** Intruders appear with NextLat, grow with training and sit in the layers nearest the output, which is everything one would expect if they carried the cost. They carry neither the cost nor the gain. Our subspace analysis suggests why. With a low-rank update, the cosine criterion mostly detects rotations among nearly tied pretrained singular directions, and such rotations are cheap to create and largely inconsequential. In our setting this qualifies the link between intruder dimensions and forgetting: removing them recovers neither the perplexity cost nor the benchmark losses. Their *presence* marks that an objective is reorganizing the pretrained matrices, but the forgetting we measure lives in the bulk of the update. A subspace-overlap test is a simple addition to the cosine criterion that separates genuinely new directions from reshuffles.

**What post hoc NextLat is for.** Belief-state compression can be added to a pretrained model with a small adapter, and its strength can be dialed after training without retraining. At half strength the next-token cost is small (+2.2% perplexity, under one point on HellaSwag), and the compression is real enough to show up in drafting, including for EAGLE's stronger draft head. As a pure speed-up, though, training a strong drafter on the unchanged model is cheaper; NextLat's predictable states add to it rather than replace it.

## Limitations and future work

- **Scope.** One model (1.7B), one domain (FineWeb-Edu). The main runs have two seeds; pilots and analyses have one.
- **Drafting.** One seed of each EAGLE head, trained on our data and budget rather than with EAGLE's own recipe, and drafting a single chain rather than EAGLE-2's tree. EAGLE's speeds in Table 10 come from one run; the MLP rows, which we timed in two or three jobs, vary by up to 3%. Without a KV cache these are not deployment speeds: caching would make both the target and EAGLE's head cheaper, so the gaps between drafters could change. Also, decoding is lossless only relative to each target model.
- **Benchmarks.** Three zero-shot multiple-choice tasks on the seed-1234 model. We have not measured generation quality.
- **No like-for-like comparison with NextLat trained from scratch** on the same model and data.

## Conclusion

Next-latent prediction can be retrofitted onto a pretrained language model through a LoRA adapter. It roughly halves the error of predicting the next hidden state, the gain comes mostly from reshaping the representation rather than from training a better drafter, and the predictable states make a small self-speculative drafter substantially better. The price, a flatter predictive distribution that grows along the document, does not live in the LoRA intruder dimensions that NextLat creates. Those are mostly rotations inside nearly degenerate subspaces of the pretrained weights. Instead the price is spread through the bulk of the update, and the only effective way we found to control it is to scale the whole adapter, which trades compression for cost along a single smooth curve.

## AI Use
AI was heavily used for experimentation, the ideas though simple came from me, AI was used for reading papers , finding related works, and suggestions for different methods to progress blockers, the resulting ideas was never just from AI but hheavily improvised by me. The core-code for Next-LORA was hand written based off NextLat Repo with AI-Guidance.
