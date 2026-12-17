---
layout: distill
title: "What Do Attention Sinks Do for Training?"
description: Attention sinks and massive activations show up together in almost every trained Transformer, and papers disagree on whether training needs them. I train four language models that differ only in the attention formula so that the two can be told apart. Training needs neither, but a model does need a way for a head to abstain, and that function moves when the sink is removed.
date: 2026-12-15
future: true
htmlwidgets: true
tags: attention-sink massive-activations training-stability
categories: final-project

authors:
  - name: Qisheng Zhou
    affiliations:
      name: NYU CSCI-GA.3033-134 (ql2698)

bibliography: 2026-12-15-ql2698-attention-sink.bib

toc:
  - name: Two artifacts, opposite stories
  - name: Four models that differ in one formula
  - name: Does training need them?
    subsections:
      - name: Nothing diverges
      - name: Softmax stalls before it diverges
      - name: Under enough stress every model loses its sink
      - name: After 5B tokens only the gate keeps its lead
      - name: A new domain is learned equally fast
  - name: The one divergence was a precision bug
  - name: The sink's job moves into the gate
  - name: What removing the sink does not buy
  - name: Two things that do follow the sink token
  - name: At 300M parameters
  - name: Discussion
  - name: Limitations
  - name: Code and AI use
---

## Two artifacts, opposite stories

Take almost any trained Transformer language model, look at its attention maps, and you will find many heads staring at the first token. That token carries no information. This is the attention sink <d-cite key="xiao2024streaming"></d-cite>. The same token also grows a handful of hidden-state entries that are hundreds or thousands of times larger than everything around them, the massive activations <d-cite key="sun2024massive"></d-cite>.

The two show up together, and several papers assign them a function. One says the massive activations regulate gradients and training needs them <d-cite key="chen2026gradientsinks"></d-cite>. Another says outlier-driven rescaling is essential for stable training <d-cite key="qiu2026residualsinks"></d-cite>. Meanwhile gated attention, which removes both, reports that training gets *more* stable and tolerates larger learning rates <d-cite key="qiu2025gated"></d-cite>. Other work ties the sink to streaming KV caches <d-cite key="xiao2024streaming"></d-cite>, to quantization error <d-cite key="bondarenko2023quantizable"></d-cite>, and to reduced plasticity <d-cite key="hernandez2026plasticity"></d-cite>.

These can't all be true, and it is hard to tell which is, because every architecture that removes the sink removes the massive activations too. Whatever changes, you can't say which of the two caused it.

This project pulls them apart, with four language models that differ only in the attention formula. I ask three questions.

1. **Does training need the sink, or the massive activations?**
2. **If the sink is removed, where does its job go?**
3. **Do the benefits credited to removing the sink come from removing it?**

**The short answers**, each backed by a section below:

- **Training needs neither.** Tuned, the four models end within 0.023 nats of each other after 5B tokens. Under a high learning rate or no warmup, wherever they still differ in the two artifacts, their losses stay within 0.15 nats and none diverges. They also learn a new domain equally fast.
- **The one divergence I saw was a precision bug.** Softpick diverged at one learning rate. Plain softmax diverges in the same cell when it runs through the same hand-written code path, and computing the attention scores in fp32 removes it for both.
- **The sink's job moves.** A sink is how a softmax head abstains. Averaging out that per-query choice costs softmax 0.27 nats. The same operation on the gate of gated attention costs 2.68. A gate that cannot depend on the query takes over nothing, and that model keeps its sink.
- **The benefits belong to the gate.** Gated attention degrades less when the learning rate is far too high, and it extrapolates better to long contexts. Softpick has no sink either and gets neither benefit. At a fixed cache budget the sink-free models are no cheaper.
- **The sink token does matter after training.** Quantized to int8, softmax loses more than 4 nats, and under 0.2 once the sink tokens are exempted (one seed per model).

So the sink is one way to implement abstention. Training does not depend on which way a model has, and what gated attention gains, it gains from its gate.

## Four models that differ in one formula

I train four language models that differ only in how an attention head turns queries, keys and values into its output. With scores $$s_{tj} = q_t^\top k_j / \sqrt{d}$$ over the causal context:

$$
\begin{aligned}
\text{Softmax:}\quad & o_t = \sum_j \mathrm{softmax}_j(s_{tj})\, v_j \\
\text{V-scale:}\quad & o_t = \sum_j \mathrm{softmax}_j(s_{tj})\, \frac{\lVert v_j \rVert^2}{\lVert v_j \rVert^2 + C}\, v_j \\
\text{Gated:}\quad & o_t = \sigma(W_g x_t) \odot \sum_j \mathrm{softmax}_j(s_{tj})\, v_j \\
\text{Softpick:}\quad & o_t = \sum_j \frac{\mathrm{ReLU}(e^{s_{tj}} - 1)}{\sum_{j'} \lvert e^{s_{tj'}} - 1 \rvert + \epsilon}\, v_j
\end{aligned}
$$

Everything else is shared: a Llama-style pre-norm decoder with 85M non-embedding parameters (12 layers, width 768, heads of dimension 64) <d-cite key="touvron2023llama"></d-cite>, FineWeb-Edu <d-cite key="penedo2024fineweb"></d-cite> with a dedicated BOS token at the start of every sequence, AdamW with gradient clipping, and for each seed the same initialization and data order. The main runs train for 5B tokens with three seeds per model.

V-scale <d-cite key="chen2026gradientsinks"></d-cite> is what makes the comparison possible. It leaves the attention pattern alone, so the sink stays, but it damps the gradient that flows through the sink token's small value vector, and that gradient is what grows the massive activations. Gated attention <d-cite key="qiu2025gated"></d-cite> multiplies each head's output by a learned sigmoid gate; softpick <d-cite key="zuhri2025softpick"></d-cite> rectifies the softmax so that a row of attention can sum to less than one, or to zero. Both remove the sink and the massive activations.

{% include figure.liquid path="assets/img/2026-12-15-ql2698-attention-sink/heads.png" class="img-fluid rounded z-depth-1" caption="Figure 1. Mean attention on the first token for each of the 144 heads, one trained model per mechanism. Heads are sorted within a layer. A head counts as having a sink above 0.3." %}

| | heads with a sink | largest mid-layer activation | relative to the median | gradient-sink ratio | val. loss (5B tokens) |
|---|---|---|---|---|---|
| Softmax | 71% | 1574 | 2067× | 31.9 | 2.958 |
| V-scale | 73% | 298 | 480× | 6.2 | 2.976 |
| Gated attention | 15% | 109 | 359× | 4.0 | 2.957 |
| Softpick | 6% | 457 | 922× | 6.3 | 2.953 |

<div class="caption">
  Three-seed means after 5B tokens, each model at its own best learning rate.
</div>

Each model lands where it should (Figure 2). V-scale keeps the sink (73% of heads against 71%) and cuts the largest activation five-fold. The fourth column is the usual test for a massive activation: the largest entry of a layer divided by that layer's median entry, with 1000 as the threshold <d-cite key="sun2024massive"></d-cite>. Softmax is at about 2000. The other three are below 1000, softpick the closest. The gradient-sink ratio, Chen et al.'s measure of how much gradient piles up on the first token, falls from 32 to 6, which is the direction and rough size they report.

{% include figure.liquid path="assets/img/2026-12-15-ql2698-attention-sink/design_map.png" class="img-fluid rounded z-depth-1" caption="Figure 2. Where the four models sit, three-seed means. From softmax, V-scale removes the massive activations and keeps the sink. Gated attention and softpick remove both." %}

So I get one model with a sink and no massive activations. A difference between softmax and V-scale points at the massive activations. A difference between V-scale and the two sink-free models points at the sink. The fourth combination, massive activations without a sink, does not exist: the massive activations are the model's response to the sink, so removing the sink removes them too.

That turns the stories from the introduction into predictions these four models can check:

| if | then, in these four models |
|---|---|
| training needs the massive activations <d-cite key="chen2026gradientsinks,qiu2026residualsinks"></d-cite> | V-scale, gated attention and softpick are all less stable than softmax |
| gated attention is more stable <d-cite key="qiu2025gated"></d-cite> because the sink is gone | softpick shares the gain and V-scale does not |
| the sink lowers plasticity <d-cite key="hernandez2026plasticity"></d-cite> | the two sink-free models learn a new domain faster |
| the sink is how a head abstains <d-cite key="gu2025sink"></d-cite> | removing it moves abstention somewhere else |

All decision rules below were written down before the corresponding runs. Two models count as different when the gap between them is more than twice the pooled seed standard deviation and a Welch test gives p < 0.05. They count as the same when the gap is under one standard deviation. Anything in between is unclear.

## Does training need them?

### Nothing diverges

Every claim in the introduction is a claim about stability. At ordinary settings all four models train fine, so the claims only make different predictions when training is pushed to where it starts to break. I pushed the peak learning rate from 1e-3 up to 8e-3, with a 200-step warmup and with no warmup at all: four mechanisms, four learning rates, two warmup settings and three seeds, 96 runs of 1B tokens each. A run counts as diverged if its loss becomes non-finite, or climbs a full nat above its own running minimum and stays there.

Softmax, V-scale and gated attention never diverge in any of their 24 runs each. If massive activations were what keeps training stable, V-scale should be the first to fail, and it is not. At the learning rates where V-scale still suppresses them, its loss is within 0.07 nats of softmax with warmup and 0.08 to 0.11 nats lower without. Softpick diverged in one cell, and that turned out to be a bug in how custom attention is usually written, not a property of softpick. It gets its own section below.

With each model at its own best learning rate and a normal warmup, the four end within 0.023 nats of each other after 5B tokens (last column of the table above).

### Softmax stalls before it diverges

At the midterm, the feedback on this result was that with nothing diverging, the stability evidence could not separate the competing claims, and that I should push softmax until it fails and compare the mechanisms there, in the spirit of Wortsman et al. <d-cite key="wortsman2024proxies"></d-cite>.

I tried. Wortsman et al. study two stabilizers, QK-norm and z-loss, and show what breaks at high learning rates without them. My recipe has neither, so there was nothing to remove. That left two levers: a higher learning rate, and turning off gradient clipping, which was active on 58 to 82% of softmax's steps at 8e-3. Twelve scouting runs took softmax to 32e-3, with and without clipping, with and without warmup. It never diverges. No run produces a non-finite loss, and no run climbs a nat above its own running minimum. What happens instead is that the model stops learning: from 16e-3 up, the loss settles between 5.6 and 6.1, against 3.2 when tuned.

So under AdamW with this recipe, a learning rate that is too large stalls the loss instead of blowing it up, and counting divergences tells me nothing. I compared the four mechanisms on final loss instead, at the two learning rates where softmax stalls, 16e-3 and 32e-3. I picked this metric after the scouting runs and before running the other three models there.

{% include figure.liquid path="assets/img/2026-12-15-ql2698-attention-sink/lr_extended.png" class="img-fluid rounded z-depth-1" caption="Figure 3. Validation loss after 1B tokens against peak learning rate, three-seed means. The shaded region is the two new learning rates, where softmax stops learning. Softpick is run with fp32 attention scores wherever those runs exist." %}

| peak LR, warmup | softmax | V-scale | gated | softpick |
|---|---|---|---|---|
| 16e-3, 200 steps | 5.95 | 5.89 (same) | 5.18 (**−0.77**) | 5.94 (same) |
| 32e-3, 200 steps | 6.16 | 6.25 (unclear) | 5.37 (**−0.79**) | 6.17 (same) |
| 16e-3, none | 5.81 | 5.92 (unclear) | 5.35 (**−0.46**) | 5.89 (unclear) |
| 32e-3, none | 6.10 | 6.06 (same) | 5.54 (**−0.56**) | 6.06 (same) |

<div class="caption">
  Validation loss after 1B tokens, three-seed means. In brackets, the verdict against softmax under the decision rule, with the gap where the two count as different.
</div>

None of the 48 runs diverges, and none trains well: every final loss is above 4.2. But gated attention is 0.46 to 0.79 nats below softmax in all four cells, and the other two cannot be told apart from softmax. Their learning-rate sensitivity says the same thing. Here it is the average loss over the six learning rates minus the loss at the best one, so lower means a model suffers less from a badly chosen learning rate. With warmup it is 1.22 for softmax, 1.18 for V-scale, 1.20 for softpick and 0.94 for gated attention.

### Under enough stress every model loses its sink

The design assumes that the four models differ in their artifacts, and the table at the top shows that they do when tuned. Before reading the stress results as evidence about the sink, the same check has to pass under stress. Here it is at the end of the 1B runs with warmup:

| peak LR | | softmax | V-scale | gated | softpick |
|---|---|---|---|---|---|
| 1e-3 | heads with a sink | 58% | 57% | 10% | 0% |
| | largest activation | 265 | 59 | 46 | 45 |
| 2e-3 | heads with a sink | 56% | 48% | 8% | 1% |
| | largest activation | 909 | 349 | 214 | 317 |
| 8e-3 | heads with a sink | 3% | 7% | 13% | 9% |
| | largest activation | 59,000 | 85,000 | 18,000 | 37,000 |
| 16e-3 | heads with a sink | 4% | 9% | 4% | 6% |
| | largest activation | 146,000 | 185,000 | 67,000 | 129,000 |

The table has four of the twelve cells. The explorer below has all of them, with every seed.

<div class="l-page">
  <iframe src="{{ '/assets/html/2026-12-15-ql2698-attention-sink/stress_explorer.html' | relative_url }}" frameborder='0' scrolling='no' height="530px" width="100%"></iframe>
</div>
<div class="caption">
  Interactive figure. Share of heads with a sink, largest mid-layer activation and validation loss at the end of every stress run. Switch the measure and the warmup setting with the buttons; hover a learning rate for the numbers.
</div>

At 1e-3 and 2e-3 the models sit where the design puts them. At 4e-3 with warmup, and at 1e-3 and 2e-3 without, the differences are smaller and mostly point the same way. From 8e-3 with warmup, and from 4e-3 without, they are gone: every model averages under 15% sink heads and carries activations in the tens or hundreds of thousands, V-scale included. None of the stalled models forms a sink, whatever its attention formula.

So the stress grid splits in two.

**Where the models still differ in their artifacts, they train alike.** With warmup up to 4e-3 the four losses are within 0.09 nats of each other. Without warmup at 1e-3 and 2e-3 softmax is the highest of the four, by 0.13 and 0.14 nats. Together with the tuned 5B runs, this is the evidence that training needs neither artifact.

**Where softmax stalls, the models no longer differ in their artifacts.** Those cells say nothing about the sink or the massive activations. What they isolate is the gate: with everything else equal, gated attention is the only model that degrades more gracefully.

A follow-up points the same way without settling it. I put two weaker gates into four of the stress cells. A constant gate is one learned value per head and dimension, the same for every token. A scalar gate is a single number per head, computed from the current token. The constant gate stays with softmax: 0.04 to 0.28 nats lower, never clearly different. The scalar gate is 0.26 to 0.51 nats below softmax in all four cells and passes the decision rule in two of them. The full gate is lower still in three. The rule I had written down asked for three cells out of four, so by that rule both comparisons are undetermined. The ordering is softmax and constant gate, then scalar gate, then full gate. It suggests that what helps is a gate that reads the current token.

### After 5B tokens only the gate keeps its lead

Without warmup, at moderate learning rates, both sink-free models did beat softmax after 1B tokens. At 4e-3 gated attention ended 0.39 nats lower and softpick 0.57. At the midterm I read this as "removing the sink makes training more forgiving", and the feedback asked whether the gap holds up in a longer run.

It does for one of them. I trained all four models for 5B tokens at 4e-3 with no warmup, three seeds each.

{% include figure.liquid path="assets/img/2026-12-15-ql2698-attention-sink/long_nowarmup.png" class="img-fluid rounded z-depth-1" caption="Figure 4. Validation loss over 5B tokens with no warmup at learning rate 4e-3. Thin lines are seeds, thick lines their mean. The dotted line is where softmax ends at the same learning rate with a warmup." %}

| | final val. loss | against softmax | counts as |
|---|---|---|---|
| Softmax | 4.62 ± 0.15 | | |
| V-scale | 4.72 ± 0.26 | +0.10 | same |
| Gated attention | 4.00 ± 0.07 | −0.63 | different |
| Softpick | 4.57 ± 0.11 | −0.06 | same |

Gated attention keeps its lead. Softpick's lead over softmax is 0.2 nats through the first 40% of training and has closed to 0.06 by the end. My midterm reading was too generous. Softpick has no sink either, and its lead is gone, so the forgiveness comes from the gate. The sink plays no part in this run anyway: at the end every model has 4 to 8% sink heads and a largest activation between 15,000 and 27,000.

The run also shows something I did not expect. Dropping the warmup at this learning rate is not a transient cost. After 5B tokens softmax sits at 4.62, while the same learning rate with a warmup reaches 2.97.

### A new domain is learned equally fast

One paper speculates that the sink's low-entropy attention reduces plasticity <d-cite key="hernandez2026plasticity"></d-cite>. I tested this with their probe: branch from the 90% checkpoint, reset the optimizer, and train on 1B tokens of held-out Python code. The area under the code-loss curve is 1.056 for softmax, 1.054 for V-scale, 1.053 for gated attention and 1.047 for softpick. All pairs count as the same. Removing the sink does not change how fast a model absorbs a new domain.

## The one divergence was a precision bug

In the first stress grid, softpick diverged in all three seeds at 8e-3 with warmup. The obvious reading is that softpick is the fragile mechanism. But softpick is also the only one of the four that cannot use PyTorch's fused attention kernel <d-cite key="dao2022flashattention"></d-cite>. Softmax, V-scale and gated attention all go through `scaled_dot_product_attention`. Softpick has a different normalization, so it runs through an explicit implementation: compute the scores, apply the function, multiply by the values.

So I took plain softmax and forced it through the same explicit code path. It diverges too, in the same cell, in all three seeds, and in no other cell.

{% include figure.liquid path="assets/img/2026-12-15-ql2698-attention-sink/code_path.png" class="img-fluid rounded z-depth-1" caption="Figure 5. Training loss at learning rate 8e-3 with warmup. Fused softmax recovers from the overshoot at the peak learning rate; explicit softmax and softpick climb almost four times as far and never make up the gap." %}

The cause is precision. The explicit path goes through a loop that the fused kernel does not:

1. A large learning rate makes attention very sharp, and the attention scores become large numbers.
2. Training runs in bf16 mixed precision, which keeps only two to three significant digits. The explicit path holds the scores in bf16, so they are rounded, and the rounding error grows with the score: around a score of 40, neighbouring bf16 values are 0.25 apart.
3. Wrong scores give wrong gradients.
4. Wrong gradients move the parameters in the wrong direction, the model gets worse, and the loop repeats.

The fused kernel keeps the scores at higher precision internally, so it only has to cope with steps that are too large. One detail makes the trap easy to fall into. Casting the queries and keys to fp32 in the code is not enough: matrix multiplication is on autocast's low-precision list, so the scores come out in bf16 anyway.

{% include figure.liquid path="assets/img/2026-12-15-ql2698-attention-sink/bf16.png" class="img-fluid rounded z-depth-1" caption="Figure 6. (a) Diverged runs out of three in the cell where softpick diverged. Computing the scores in fp32 removes the divergence for both softmax and softpick. (b) Relative error of the query gradient against an fp64 reference as the scores grow, on synthetic inputs." %}

The repair is to compute the scores and probabilities with autocast disabled. With it, neither softmax nor softpick diverges in any of the three seeds. To use the explicit path as a baseline, though, it has to match the fused kernel everywhere, not just in the one cell that broke. I ran explicit fp32 softmax across the whole stress grid, 8 cells with three seeds each, and compared it with fused softmax:

| explicit − fused (nats) | 1e-3 | 2e-3 | 4e-3 | 8e-3 |
|---|---|---|---|---|
| warmup 200 steps | +0.003 | +0.000 | +0.005 | −0.027 |
| no warmup | +0.001 | +0.007 | −0.025 | −0.040 |

Every gap is smaller than the seed standard deviation, and none of the 24 explicit runs diverges. With that confound gone, softpick is no longer the least stable of the four: none of its repaired runs diverges.

The practical point is that when a new attention variant is compared with a fused softmax baseline, the comparison is between two implementations as well as two formulas, and a stability gap can come from either. Most custom attention variants are written explicitly.

## The sink's job moves into the gate

If training does not need the sink, why does every softmax model grow one? A softmax head has no mute button. It must spend all of its attention somewhere, even when nothing in the context is relevant to the position it is attending from, the query. Parking the unwanted mass on a token whose value vector is near zero lets the head output almost nothing. The sink is how a softmax head abstains <d-cite key="gu2025sink,fesser2026unifying,wang2026abstention"></d-cite>. Gated attention and softpick give a head other ways to abstain: a closed gate, or a row of zeros. That makes a prediction. Removing the sink should not remove the model's dependence on abstention, only move it.

To test it I need to measure how much a model relies on abstention, separately from how much it relies on the overall scale of its attention output. Deleting the mechanism outright mixes the two: opening every gate inflates the output of every head and costs 7.7 nats, mostly through the change of scale. Instead I remove only the per-query variation and keep each head's average. Suppose a softmax head puts 90% of its attention on BOS for some queries and 10% for others, 50% on average. After the operation it puts 50% there for every query, and the rest of each row is rescaled to fit. For gated attention the same is done to the gate: each gate is replaced by its mean over positions. This erases one thing: the head's ability to decide, query by query, how much to abstain.

Averaging out the sink costs softmax 0.27 nats and V-scale 0.33 (Figure 7). The same operation on the gate of gated attention costs 2.68 nats, nine to eleven times the softmax cost in every seed. So abstention is still there. It sits in the gate now, and the model leans on it more than softmax leans on its sink.

{% include figure.liquid path="assets/img/2026-12-15-ql2698-attention-sink/abstention_cost.png" class="img-fluid rounded z-depth-1" caption="Figure 7. Loss increase when each query's abstention is replaced by its head's average. What is averaged is the attention on the first token for softmax and V-scale, the gate for the three gated models, and the row mass for softpick. Bars are three-seed means, dots are seeds. The softpick bar is hatched because its ablation is incomplete (see the text)." %}

Three controls say that what moved is abstention and not something else the gate does.

- **A gate with one number per head is enough.** The gate above has 64 dimensions per head, while BOS mass is one number per head and query, so the comparison is uneven. A model whose gate is a single scalar per head still loses its sink (17% of heads). It pays 1.26 nats when that scalar is averaged out, 3.5 to 6.1 times the softmax cost across seeds. About half of the original factor of ten came from per-dimension selection, and half is abstention proper.
- **The gate closes for the queries that would have sunk.** In the upper layers, queries that still put more than half their attention on BOS get a gate of 0.25, against 0.34 for the rest.
- **A gate that cannot vary per query takes over nothing.** With an input-independent gate, a learned constant per head, the model keeps a sink in 59% of its heads and keeps its massive activations. The sink disappears exactly when another mechanism can abstain per query.

Softpick abstains in its own way: 12.7% of its queries, and up to 60% in the second layer, have an attention row that is exactly zero. My ablation for softpick gives 0.89 nats. But it leaves the all-zero rows untouched and slightly shrinks the output scale, so I treat that number as provisional and rest the claim on the two gated models.

## What removing the sink does not buy

**KV-cache eviction.** The standard recipe for a streaming cache keeps the first token plus a recent window <d-cite key="xiao2024streaming"></d-cite>. For softmax, dropping BOS from a 64-token cache costs 1.02 nats more than keeping it. Sink-free models stop caring: the gain from keeping BOS is 0.40 for gated attention and slightly negative for softpick. But what a cache designer cares about is the loss at a fixed budget, and there the sink-free models are no better. With BOS and 64 recent tokens, softmax loses 0.20 nats, V-scale 0.21, gated attention 0.22 and softpick 0.56. Removing the sink frees the cache from one special token. Forgetting the rest of the context costs as much as before.

**Length extrapolation.** Trained on 1k tokens and tested on 2k, gated attention degrades much less than softmax (a relative loss increase of 0.62 against 0.92), reproducing Qiu et al. <d-cite key="qiu2025gated"></d-cite>. But softpick (0.97) and V-scale (0.96) extrapolate exactly as badly as softmax. The gain belongs to the gate. The scalar gate reaches 0.63, so a per-query scalar is enough; the input-independent gate sits at 0.88, close to softmax.

{% include figure.liquid path="assets/img/2026-12-15-ql2698-attention-sink/practical.png" class="img-fluid rounded z-depth-1" caption="Figure 8. Left: loss increase over the full cache when each query sees only the last 64 tokens, with the first token kept or dropped. Right: relative loss increase on positions beyond the 1k training length, tested at 2k. Three-seed means." %}

This is the same pattern as in training. Wherever gated attention does better than softmax, softpick does not, so the benefit cannot be credited to the absence of a sink.

## Two things that do follow the sink token

**Quantization.** The midterm feedback asked for the int8 test from my proposal <d-cite key="bondarenko2023quantizable"></d-cite>. I quantized the final 85M models to 8-bit weights and activations after training, one seed per model. The answer depends on how the activation range is set, and the two ways fail for different reasons.

| loss increase (nats) | softmax | V-scale | gated | softpick |
|---|---|---|---|---|
| min-max range | 5.28 | 1.79 | 1.98 | 0.72 |
| 99.999th-percentile range | 4.31 | 5.24 | 0.10 | 0.11 |
| percentile range, first token kept in fp32 | 0.19 | 0.15 | 0.09 | 0.08 |

A percentile range clips the outliers on the first token. That costs softmax and V-scale 4 to 5 nats and the sink-free models nothing, so this cost follows the sink: models with a sink cannot afford to have that token clipped. A min-max range keeps the outliers and stretches the range for everything else. That hurts softmax far more than the other three, so that cost follows massive activations. Softmax also carries them on every document-boundary token, each of which behaves like a smaller copy of the first token. In both cases the damage sits entirely on sink tokens. Exempting them brings all four models to within 0.2 nats of full precision.

**Rank collapse.** In softmax the effective rank of the residual stream drops from 120 to 7 at the second layer <d-cite key="queipo2026valleys"></d-cite>. Recomputed without the BOS position it is 74, so the collapse is almost entirely that one token. V-scale, which has the sink but not the massive activations, shows no collapse. This is from a single seed per model.

So the massive activations do have consequences, once training is over.

## At 300M parameters

I repeated the main training at 300M non-embedding parameters (24 layers, width 1024), three seeds per mechanism. All twelve runs train without divergence and end within 0.037 nats of each other. V-scale again keeps the sink (70% of heads, softmax 64%) while cutting the largest activation about six-fold. Abstention moves in every seed: averaging out the gate costs 2.7 to 4.5 nats. At a fixed cache budget the sink-free models are again no cheaper.

Length extrapolation is where scale changes the picture. Softmax extrapolates far better than at 85M (0.41 at 2k), while V-scale (0.77) and softpick (0.93) barely improve, and their seeds do not overlap with softmax's. V-scale differs from softmax only in the massive activations, so at this width they start to help length generalization. Gated attention is still the best (0.30), within softmax's seed spread.

## Discussion

**Which of the stories survive.** Most of what the papers in the introduction observe holds up here. I read the causes differently. V-scale does what Chen et al. describe: the gradient piled on the first token falls five-fold and the massive activations shrink <d-cite key="chen2026gradientsinks"></d-cite>. Training is no less stable for it. Qiu et al. find that removing the normalization, or clipping the outliers while keeping it, degrades training <d-cite key="qiu2026residualsinks"></d-cite>. Here the normalization is untouched, the massive activations are reduced through the attention formula, and training is not degraded. Gated attention's tolerance of a bad learning rate and its length extrapolation both replicate <d-cite key="qiu2025gated"></d-cite>. Softpick shares neither, so I credit them to the gate. The one function I can tie to the sink itself is abstention, and every model keeps that in some form.

**What follows in practice.**

- Before calling a custom attention variant unstable, run plain softmax through the same code path, and compute the scores outside autocast.
- For gated attention's robustness or its length extrapolation, add the gate. Removing the sink another way does not bring them.
- When quantizing, keep the sink tokens out of the clipped range.
- A streaming cache for a softmax model has to keep the first token. A sink-free model does not need it, but its cache is no cheaper.

**Where this sits in the course.** The sink and the massive activations are post-hoc phenomena: structure nobody designed, found in trained models, like the weak singular directions that LASER removes <d-cite key="sharma2024laser"></d-cite>. The method is the same, intervene on the structure and see what breaks, except that the intervention here is made in the architecture, before training. The stress runs belong with the training-dynamics week. Full-batch gradient descent with too large a step does not diverge; its sharpness settles at the edge of stability and the loss keeps falling <d-cite key="cohen2021eos"></d-cite>. With AdamW and clipping, too large a step does not diverge either, but the loss stops falling.

## Limitations

The models are small, 85M parameters with one check at 300M, and training stops at 5B tokens. The stability results concern early training and say nothing about the late loss spikes reported for much larger models. The recipe is one Llama-style configuration without QK-norm. At the highest learning rates the four models carry the same artifacts, so those runs cannot separate the sink from the massive activations. The quantization and rank results use one seed per model. No model has massive activations without a sink, so I cannot estimate how the two interact.

## Code and AI use

The code, configurations and per-run results are at [github.com/Jaasssoooonnnnn/attention-sink](https://github.com/Jaasssoooonnnnn/attention-sink). Its README maps each section and figure of this post to the runs and scripts behind it.

I used AI assistance throughout this project: to discuss the choice of topic, to survey the literature, to work out how the experiments should be designed, to write the code, and to draft this post.
