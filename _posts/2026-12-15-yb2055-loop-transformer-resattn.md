---
layout: distill
title: "More Wisdom from the Same Parameters: When Attention Residuals Meet Looped Transformers"
description: "Can ten Transformer layers do the work of sixty? After training on five billion tokens, our six-pass model with Block Attention Residuals outscored a 60-layer Transformer on three benchmarks with about a third of the parameters. Giving a two-pass model extra passes at inference time produced mixed results."
date: 2026-12-15
future: true
htmlwidgets: true
tags: deep-learning transformers weight-sharing
categories: final-project
mermaid:
  enabled: true
  zoomable: true
authors:
  - name: Yingqi Bian
    url: https://github.com/yuitoryu
    affiliations:
      name: NYU CSCI-GA.3033-134 (yb2055)
bibliography: 2026-12-15-yb2055-loop-transformer-resattn.bib
_styles: |
  .distill d-article table { display: block; overflow-x: auto; font-variant-numeric: tabular-nums; }
  .distill d-article th, .distill d-article td { padding: .45em .65em; white-space: nowrap; }
  .distill d-article summary { cursor: pointer; font-weight: 600; }
  .distill d-article figure { min-width: 0; }
  .distill d-article mjx-container[display] { overflow-x: auto; overflow-y: hidden; padding: .3em 0; }
toc:
  - name: Introduction
  - name: Model Structure
  - name: Experimental Setup
  - name: Results and Analysis
  - name: Ablation Study
  - name: Future Work
  - name: Conclusion
---

## Introduction

Suppose we have enough compute to run a sequence through 60 Transformer layers. We could train 60 distinct layers, or we could train ten and run them six times. In our experiments, the first design used 361 million parameters. The second used about 115 million. Both still required 60 layer evaluations. What can we expect to gain, or lose, by asking the same ten layers to do six different rounds of work?

The idea of reusing a Transformer across depth goes back to the Universal Transformer<d-cite key="DBLP:journals/corr/abs-1807-03819"></d-cite>. In a looped model, each pass receives a new hidden state, so shared weights can already produce different outputs on successive passes. The question that interested us was how much control each pass should have over **which earlier representations it uses**.

Consider a feature computed during the first pass that becomes useful again in the sixth. With additive residual connections, that feature has to remain accessible in a running sum as later layers add their own updates. Block Attention Residuals (AttnRes) give the model another way to retrieve it<d-cite key="kimiteam2026attentionresiduals"></d-cite>. The model keeps earlier blocks of updates available separately and learns how to weight them for each token. We give each pass its own queries for reading this history while sharing the self-attention and feed-forward weights across passes. This adds about 150,000 parameters to our six-pass model.

We study this design at two, four, and six passes. We first compare downstream accuracy and examine how the direction of the hidden representation changes from one pass to the next. We then ask a question that a final benchmark score alone cannot answer. **If a model benefits from its sixth pass, would a model trained for only two passes benefit from a sixth pass too?** To find out, we evaluate models both before and beyond the depth they saw during training. Finally, we examine how residual scaling and the choice of learning rate and batch size affect training.

You can find our [model code and training configurations on GitHub](https://github.com/yuitoryu/recur2).

## Model Structure

Three design choices determine what happens on each pass. Which weights do we reuse? How large should each update be? Which earlier updates can the next layer read?

### Looped Transformer

Let $$F_i$$ be the $$i$$th Transformer decoder layer and let $$F_\text{all} = F_n \circ F_{n-1} \circ \cdots \circ F_1$$. We use $$\operatorname{Embed}$$ to add the token and position embeddings and $$g_\text{out}$$ to turn the final hidden state into logits. A vanilla Transformer with $$n$$ layers computes

$$y = g_\text{out}(F_\text{all}(\operatorname{Embed}(x)))$$

Now suppose we take the same $$n$$ layers and run them again. In all our looped models, we loop over the entire stack. With $$p$$ passes, we get

$$y = g_\text{out}({F_\text{all}}^{\circ p}(\operatorname{Embed}(x)))$$

We still pay for $$np$$ layer evaluations, roughly the same computation as in a model with $$np$$ distinct layers.

### Residual scaling

When we reuse a layer across several passes, every pass contributes to the gradient of the same weights. In the forward pass, the residual updates from those passes can point in similar directions and build up. Loop-μP scales each residual branch by a factor that gets smaller as the number of passes grows. At a fixed stack depth, the paper found that a base learning rate tuned for one pass also worked well with more passes<d-cite key="wang2026loopmupresidualscalinghyperparameter"></d-cite>.

Let $$N=p$$ be the number of passes and $$L=n$$ the number of distinct Transformer layers in the shared stack. For a stack that runs more than once, each self-attention and FFN branch output is multiplied by

$$
\gamma = \frac{a}{N\sqrt{L/L_{\mathrm{ref}}}}.
$$

Here $$\gamma$$ is the multiplier applied to the branch output, $$a$$ sets the overall scaling strength, and $$L_{\mathrm{ref}}$$ is the reference stack depth. The $$1/N$$ factor controls accumulation across passes, and the square-root term adjusts for the depth of the shared stack. In our implementation, a stack that runs once uses a multiplier of $$1$$.

For Neo-FSR, we used $$a=1$$ and $$L=L_{\mathrm{ref}}=10$$, so $$\gamma=1/p$$. For example, each branch in Neo-FSR6 contributes one sixth of its output to the block sum. R2 and R4 also used $$a=1$$, with a reference depth of 12 for the same ten-layer stack.

### Attention Residuals

Attention Residuals (AttnRes)<d-cite key="kimiteam2026attentionresiduals"></d-cite> build the input to each self-attention or FFN sublayer by mixing vectors from earlier in the network. The mix is computed separately for each token, so different tokens can put more weight on different parts of the history.

For sublayer $$i$$, let $$s_1,\ldots,s_m$$ be the available history vectors for one token. A learned query $$q_i$$ scores each vector, and a softmax turns those scores into weights.

$$
\boldsymbol{\alpha}_i
= \operatorname{softmax}\!\left(
  [q_i^\top \operatorname{RMSNorm}_i(s_j)]_{j=1}^{m}
  \right),
\qquad
h_i = \sum_{j=1}^{m}\alpha_{ij}s_j.
$$

RMSNorm is used to compute the scores. The weighted sum uses the history vectors as stored.

{% include figure.liquid path="assets/img/2026-12-15-yb2055-loop-transformer-resattn/attention-residuals.png" class="img-fluid" avoid_scaling=true alt="Full and Block AttnRes feed different history sources into the same operator. Normalized vectors are scored with a learned query, and the weights are applied to the original vectors." %}

In **Full AttnRes**, the history contains the input embedding and each earlier sublayer's branch output. In **Block AttnRes**, consecutive branch outputs are summed within blocks. The history then contains the input embedding, the completed block sums, and the running sum of the current block once it has an output.

### How a pass reads its history

What happens when we finish layer ten and go back to layer one? We reuse the same self-attention and FFN weights, and we keep the entire Block AttnRes history. Each branch output is multiplied by $$\gamma$$ before we add it to the current block sum. At the start of the second pass, layer one can already read five completed blocks, along with the input embedding.

We could ask layer one to read this history with the same query every time around. Instead, we give each self-attention and FFN sublayer its own learned query and RMSNorm weights for each pass. Remember the feature from the first pass that we wanted to use again in the sixth? The sixth pass can now put more weight on the block that contains it.

## Experimental Setup

### Models

We call these models **Neo-FSR**. F stands for full-stack looping, S for scaling with Loop-μP, and R for residual attention (our shorthand for Block AttnRes). The number at the end tells us how many times we run the stack. We kept the original names R2, R4, and R6 for the looped models with additive residuals. The table below lists the main runs. The benchmark table and early exit plots use the scaled R6. We compare both versions in the ablation study.

| Model | Layer schedule | Distinct layers | Executed layers | Residual connection | Branch scaling | Parameters (M) |
|---|---|---:|---:|---|---|---:|
| Vanilla | 10 × 1 | 10 | 10 | Additive | No | 114.88 |
| V18 | 18 × 1 | 18 | 18 | Additive | No | 154.26 |
| V60 | 60 × 1 | 60 | 60 | Additive | No | 361.05 |
| R2 | 10 × 2 | 10 | 20 | Additive | Loop-μP | 114.88 |
| R4 | 10 × 4 | 10 | 40 | Additive | Loop-μP | 114.88 |
| R6 | 10 × 6 | 10 | 60 | Additive | Loop-μP | 114.88 |
| Neo | 10 × 1 | 10 | 10 | Block AttnRes | No | 114.90 |
| Neo-16 | 16 × 1 | 16 | 16 | Block AttnRes | No | 144.46 |
| Neo-FSR2 | 10 × 2 | 10 | 20 | Block AttnRes | Loop-μP | 114.93 |
| Neo-FSR4 | 10 × 4 | 10 | 40 | Block AttnRes | Loop-μP | 114.98 |
| Neo-FSR6 | 10 × 6 | 10 | 60 | Block AttnRes | Loop-μP | 115.03 |

All models share the following settings.

- Vocabulary size (GPT-2 tokenizer) — 50,257
- Attention heads — 8
- Model dimension — 640
- FFN hidden dimension — 2,560
- Maximum sequence length — 2,048 tokens

For Block AttnRes, we group four sublayers into one block. Each Transformer layer contributes one self-attention output and one FFN output, so a block spans two Transformer layers.

We chose Vanilla, a plain ten-layer Transformer, as our baseline. Most of the models have about 115 million parameters. What if we held a different part of the budget fixed? V18 and Neo-16 give us roughly the same GPU memory footprint as Neo-FSR6 at a batch size of one. V60 gives us roughly the same FLOP budget.

### Hyperparameters

We used a subset of FineWeb-Edu<d-cite key="penedo2024the"></d-cite> with about 5 billion training tokens and 10 million validation tokens. For our 115-million-parameter models, the Chinchilla rule of thumb<d-cite key="besiroglu2024chinchillascalingreplicationattempt"></d-cite> would give us about 2.3 billion training tokens. We were curious how far we could push these small models with the compute we had, so we settled on 5 billion.

We started with the Step Law proposed by the StepFun team<d-cite key="li2025predictablescaleistep"></d-cite>. Let $$N_\text{param}$$ be the number of parameters excluding the embeddings and output projection, and $$D$$ the number of training tokens. The suggested learning rate and batch size are

$$\text{Learning rate} = 1.79 N_\text{param}^{-0.713}D^{0.307}$$

$$\text{Batch size in tokens} = 0.58D^{0.571}$$

For 5 billion tokens, that works out to about 200,000 tokens per update, or 98 sequences of length 2,048. We used effective batches of 96 or 98 sequences depending on how many we could fit on the GPUs.

The Step Law worked surprisingly well for Neo. We'll come back to that in the **Ablation Study**. When we tried the same peak learning rate on the looped models, however, training diverged during warmup or a few steps afterward. What finally worked for us was to divide the peak learning rate by $$\sqrt{p}$$. This adjustment is separate from the factor $$\gamma$$ we apply to the residual branches.

For the main runs we used the following settings.

- Epochs — 1
- Peak learning rate — $$\frac{1.79}{\sqrt{p}} N_\text{param}^{-0.713} D^{0.307}$$
- Effective batch size — 96 or 98 sequences
- Optimizer — AdamW with weight decay $$0.1$$, $$\beta_1=0.9$$, $$\beta_2=0.95$$, and $$\varepsilon=10^{-8}$$
- Learning rate schedule — 500 warmup steps followed by cosine decay to $$10^{-5}$$
- Precision — bfloat16

We trained our custom decoder models with LLaMA-Factory v0.9.5<d-cite key="zheng2024llamafactoryunifiedefficientfinetuning"></d-cite>.

## Results and Analysis

### Benchmarks

We evaluated all three tasks with the LM Evaluation Harness<d-cite key="biderman2026lessonstrenchesreproducibleevaluation"></d-cite> and report 5-shot length-normalized accuracy (`acc_norm`) as a percentage. Neo-StepFun is the single-pass Neo model trained with the Step Law settings. We label it Neo in the plots.

| Model | PIQA | HellaSwag | ARC-Easy |
|:---|---:|---:|---:|
| Vanilla | 59.41 | 28.33 | 42.30 |
| R2 | 60.17 | 28.53 | 45.24 |
| R4 | 61.43 | 30.22 | 48.02 |
| R6 | 62.24 | 30.66 | 51.60 |
| Neo-StepFun | 61.64 | 29.42 | 47.52 |
| Neo-FSR2 | 61.75 | 30.38 | 50.80 |
| Neo-FSR4 | 62.13 | 32.19 | 53.58 |
| Neo-FSR6 | **62.46** | **32.63** | **54.00** |
| Neo-16 | 61.37 | 30.91 | 50.29 |
| V18 | 59.47 | 28.78 | 45.45 |
| V60 | 61.32 | 30.70 | 50.63 |

Let's go back to the two models we started with. Given 60 layer evaluations, which would we choose? Neo-FSR6 scored higher than V60 on all three tasks with about a third of its parameters. It also scored higher than V18 and Neo-16, our two baselines with similar GPU memory usage.

On ARC-Easy, Neo-FSR6 led V60 by **3.37 percentage points**. This comparison matches the number of layer evaluations. Reading the block history adds work, so equal layer counts do not guarantee equal latency or FLOPs.

What if we start with Vanilla and keep the parameter count almost unchanged? With about 150,000 extra parameters and six passes through the stack, Neo-FSR6 gained 3.05 percentage points on PIQA, 4.30 on HellaSwag, and 11.70 on ARC-Easy. Of course, those five extra passes still cost us compute.

Among the matched pairs, the smallest lead was just 0.22 points on PIQA for Neo-FSR6 over R6. We report individual runs, so small differences should be interpreted cautiously.

In both families, scores went up on all three tasks as we went from two to four to six loops. At each loop count, Neo-FSR came out ahead of its additive counterpart. The largest gap was on ARC-Easy, where Neo-FSR gained 5.56 points at both two and four loops and 2.40 at six. On HellaSwag, the gap was 1.85, 1.97, and 1.97 points, respectively.

### Changes in hidden states

If we keep applying the same function to its own output, will we eventually get the same answer back? For a looped Transformer with additive residuals, let $$x^{(0)}$$ be the input embeddings and $$g_\theta$$ one pass through the shared stack with parameters $$\theta$$. After $$p$$ loops, we have

$$x^{(l)} = g_\theta(x^{(l-1)})$$

$$x^{(p)} = g_\theta^{\circ p}(x^{(0)})$$

If this iteration converges, its limit is a fixed point satisfying

$$x^\ast = g_\theta(x^\ast).$$

How much does the direction of the hidden representation change from one loop to the next? We use cosine similarity to measure this alignment. Even perfectly aligned vectors can differ in magnitude, so cosine similarity alone cannot establish fixed-point convergence.

**Loop-wise cosine similarity**

We compare the input to the shared stack with the output of loop 1, then compare each subsequent output with the previous one. We flatten the hidden states across all valid token positions in each sequence, compute cosine similarity, and average across sequences. Each pair of plots compares the standard looped model with its Neo-FSR counterpart at the same training depth.

<div class="l-body-outset" style="display: grid; grid-template-columns: repeat(auto-fit, minmax(min(100%, max(340px, 45%)), 1fr)); gap: 1rem;">
  {% include figure.liquid path="assets/img/2026-12-15-yb2055-loop-transformer-resattn/r6-loops-vs-previous-cosine-whole.png" class="img-fluid" avoid_scaling=true zoomable=true loading="lazy" alt="Sequence-level cosine similarity for R6 from Input → Loop 1 through Loop 5 → Loop 6." caption="R6" %}
  {% include figure.liquid path="assets/img/2026-12-15-yb2055-loop-transformer-resattn/neo_fsr6-loops-vs-previous-cosine-whole.png" class="img-fluid" avoid_scaling=true zoomable=true loading="lazy" alt="Sequence-level cosine similarity for Neo-FSR6 from Input → Loop 1 through Loop 5 → Loop 6." caption="Neo-FSR6" %}
</div>

<details class="l-body-outset">
  <summary>Show loop-wise cosine similarity for the two- and four-loop models</summary>
<div class="l-body-outset" style="display: grid; grid-template-columns: repeat(auto-fit, minmax(min(100%, max(340px, 45%)), 1fr)); gap: 1rem;">
  {% include figure.liquid path="assets/img/2026-12-15-yb2055-loop-transformer-resattn/r2-loops-vs-previous-cosine-whole.png" class="img-fluid" avoid_scaling=true zoomable=true loading="lazy" alt="Sequence-level cosine similarity for R2 from Input → Loop 1 through Loop 1 → Loop 2." caption="R2" %}
  {% include figure.liquid path="assets/img/2026-12-15-yb2055-loop-transformer-resattn/neo_fsr2-loops-vs-previous-cosine-whole.png" class="img-fluid" avoid_scaling=true zoomable=true loading="lazy" alt="Sequence-level cosine similarity for Neo-FSR2 from Input → Loop 1 through Loop 1 → Loop 2." caption="Neo-FSR2" %}
  {% include figure.liquid path="assets/img/2026-12-15-yb2055-loop-transformer-resattn/r4-loops-vs-previous-cosine-whole.png" class="img-fluid" avoid_scaling=true zoomable=true loading="lazy" alt="Sequence-level cosine similarity for R4 from Input → Loop 1 through Loop 3 → Loop 4." caption="R4" %}
  {% include figure.liquid path="assets/img/2026-12-15-yb2055-loop-transformer-resattn/neo_fsr4-loops-vs-previous-cosine-whole.png" class="img-fluid" avoid_scaling=true zoomable=true loading="lazy" alt="Sequence-level cosine similarity for Neo-FSR4 from Input → Loop 1 through Loop 3 → Loop 4." caption="Neo-FSR4" %}
</div>
</details>

**Token-wise cosine similarity**

We also compute cosine similarity separately at each token position. The six curves below show the transitions from Input → Loop 1 through Loop 5 → Loop 6.

<div class="l-body-outset" style="display: grid; grid-template-columns: repeat(auto-fit, minmax(min(100%, max(340px, 45%)), 1fr)); gap: 1rem;">
  {% include figure.liquid path="assets/img/2026-12-15-yb2055-loop-transformer-resattn/r6-loops-vs-previous-cosine-tokenwise.png" class="img-fluid" avoid_scaling=true zoomable=true loading="lazy" alt="Token-wise cosine similarity for R6 from Input → Loop 1 through Loop 5 → Loop 6." caption="R6" %}
  {% include figure.liquid path="assets/img/2026-12-15-yb2055-loop-transformer-resattn/neo_fsr6-loops-vs-previous-cosine-tokenwise.png" class="img-fluid" avoid_scaling=true zoomable=true loading="lazy" alt="Token-wise cosine similarity for Neo-FSR6 from Input → Loop 1 through Loop 5 → Loop 6." caption="Neo-FSR6" %}
</div>

<details class="l-body-outset">
  <summary>Show token-wise cosine similarity for the two- and four-loop models</summary>
<div class="l-body-outset" style="display: grid; grid-template-columns: repeat(auto-fit, minmax(min(100%, max(340px, 45%)), 1fr)); gap: 1rem;">
  {% include figure.liquid path="assets/img/2026-12-15-yb2055-loop-transformer-resattn/r2-loops-vs-previous-cosine-tokenwise.png" class="img-fluid" avoid_scaling=true zoomable=true loading="lazy" alt="Token-wise cosine similarity for R2 from Input → Loop 1 through Loop 1 → Loop 2." caption="R2" %}
  {% include figure.liquid path="assets/img/2026-12-15-yb2055-loop-transformer-resattn/neo_fsr2-loops-vs-previous-cosine-tokenwise.png" class="img-fluid" avoid_scaling=true zoomable=true loading="lazy" alt="Token-wise cosine similarity for Neo-FSR2 from Input → Loop 1 through Loop 1 → Loop 2." caption="Neo-FSR2" %}
  {% include figure.liquid path="assets/img/2026-12-15-yb2055-loop-transformer-resattn/r4-loops-vs-previous-cosine-tokenwise.png" class="img-fluid" avoid_scaling=true zoomable=true loading="lazy" alt="Token-wise cosine similarity for R4 from Input → Loop 1 through Loop 3 → Loop 4." caption="R4" %}
  {% include figure.liquid path="assets/img/2026-12-15-yb2055-loop-transformer-resattn/neo_fsr4-loops-vs-previous-cosine-tokenwise.png" class="img-fluid" avoid_scaling=true zoomable=true loading="lazy" alt="Token-wise cosine similarity for Neo-FSR4 from Input → Loop 1 through Loop 3 → Loop 4." caption="Neo-FSR4" %}
</div>
</details>

The first loop stands out in both families. It makes the largest change in direction relative to its input. From the second loop on, the R models have high cosine similarities. For R6, the similarity between the last two outputs is about 0.95. Does that mean the sixth loop is doing very little? We'll come back to this in a moment.

Neo-FSR6 takes a different route. Its similarity dips in loop three, rises again in loop four, then falls to about 0.69 and 0.57 in the last two loops. Neo-FSR4 also makes a sizable change in its last loop, with a similarity of about 0.64.

Why might the same ten layers behave so differently from one pass to the next? Let $$H^{(l)}$$ be the history at the end of loop $$l$$, $$Q^{(l)}$$ the queries and associated RMSNorm weights used in that loop, and $$\theta$$ the shared parameters. Writing $$x^{(l)}$$ for the representation we read out after loop $$l$$, we can describe one pass as

$$\bigl(x^{(l)}, H^{(l)}\bigr) = F\bigl(H^{(l-1)}; \theta, Q^{(l)}\bigr).$$

Here the history includes the embedding and block sums, so it already contains the information needed to start the next pass. The first layer of loop six gets to read all the blocks accumulated so far, using its own query. Knowing just the output of loop five would leave out both the history it reads and how it reads it.

### Stopping early

Let's go back to R6. If the last two outputs point in almost the same direction, how much would we lose by stopping one loop early?

We stopped each model after $$k$$ loops, for every $$k$$ from 0 to $$p$$, and asked it to predict with its usual output head. For Neo-FSR, we first used the output AttnRes query to read the history available at that point. We then applied the final normalization and output projection. At loop 0, all we have is the sum of the token and position embeddings.

<div class="l-body-outset">
  {% include figure.liquid path="assets/img/2026-12-15-yb2055-loop-transformer-resattn/early-exit-piqa.png" class="img-fluid" avoid_scaling=true zoomable=true loading="lazy" alt="PIQA normalized accuracy by exit loop for R models on the left and Neo-FSR models on the right, with Vanilla and Neo baselines." %}
</div>

<div class="l-body-outset">
  {% include figure.liquid path="assets/img/2026-12-15-yb2055-loop-transformer-resattn/early-exit-hellaswag.png" class="img-fluid" avoid_scaling=true zoomable=true loading="lazy" alt="HellaSwag normalized accuracy by exit loop for R models on the left and Neo-FSR models on the right, with Vanilla and Neo baselines." %}
</div>

<div class="l-body-outset">
  {% include figure.liquid path="assets/img/2026-12-15-yb2055-loop-transformer-resattn/early-exit-arc_easy.png" class="img-fluid" avoid_scaling=true zoomable=true loading="lazy" alt="ARC-Easy normalized accuracy by exit loop for R models on the left and Neo-FSR models on the right, with Vanilla and Neo baselines." %}
</div>

Here's what surprised us. On ARC-Easy, R6 scored 47.98% after five loops and 51.60% after six. Even with a cosine similarity of 0.95, stopping one loop early cost us 3.62 percentage points. A small change in direction can still matter for the answer.

At loop 0, scores were close to chance. On PIQA, R4 and R6 actually lost a little ground in the first loop. From loop one onward, scores generally improved, although Neo-FSR6 stayed at 62.30% on PIQA for both loops four and five.

Now let's hold the exit loop fixed. If we stop both models after two loops, Neo-FSR2 scores 50.80% on ARC-Easy and Neo-FSR6 scores only 38.30%. It takes Neo-FSR6 five loops to pull ahead, and it finishes at 54.00%. The model trained for two loops seems to make better use of those first two chances. What if we gave it a few more?

### Running beyond training depth

Could we get the best of both worlds by taking a model that already does well in two loops and simply asking it to keep going? We ran R2 and Neo-FSR2 for four and six loops at inference time. We also ran R2 for eight.

Neo-FSR2 has only two sets of learned queries. What should we use for loop three? We went back to the first set and kept alternating, $$Q^{(1)}, Q^{(2)}, Q^{(1)}, Q^{(2)}, \ldots$$, including the corresponding RMSNorm weights. We kept the full history across cycles. Both models kept the residual scaling they used during training.

One caveat is worth keeping in mind as we read the plots. The dashed extensions used a different seed for sampling the five-shot examples (0) from the main benchmarks (1234). Small differences across that boundary could come from the examples we sampled. We can compare four and six forced loops with the same seed.

<div class="l-body-outset">
  {% include figure.liquid path="assets/img/2026-12-15-yb2055-loop-transformer-resattn/forced-loops-piqa.png" class="img-fluid" avoid_scaling=true zoomable=true loading="lazy" alt="PIQA normalized accuracy by loop count. Dashed extensions show R2 at 4, 6 and 8 loops and Neo-FSR2 at 4 and 6 loops." %}
</div>

<div class="l-body-outset">
  {% include figure.liquid path="assets/img/2026-12-15-yb2055-loop-transformer-resattn/forced-loops-hellaswag.png" class="img-fluid" avoid_scaling=true zoomable=true loading="lazy" alt="HellaSwag normalized accuracy by loop count. Dashed extensions show R2 at 4, 6 and 8 loops and Neo-FSR2 at 4 and 6 loops." %}
</div>

<div class="l-body-outset">
  {% include figure.liquid path="assets/img/2026-12-15-yb2055-loop-transformer-resattn/forced-loops-arc_easy.png" class="img-fluid" avoid_scaling=true zoomable=true loading="lazy" alt="ARC-Easy normalized accuracy by loop count. Dashed extensions show R2 at 4, 6 and 8 loops and Neo-FSR2 at 4 and 6 loops." %}
</div>

The effect of extra loops depended on the task. HellaSwag looks promising at first. At four loops, R2 scored 29.48% and Neo-FSR2 scored 30.45%, both a little above their two-loop scores. Going from four to six loops brought R2 down to 28.95% and nudged Neo-FSR2 up to 30.52%. The models trained for six loops reached 30.66% and 32.63%, respectively.

ARC-Easy gives us a particularly interesting comparison. From loop four to loop six, Neo-FSR2 fell from 48.74% to 46.46%. Remember what happened to Neo-FSR6 over those same two loops? It went from 48.95% to 54.00%. So the head start we saw at loop two tells us very little about how well a model will use loops it never saw during training.

## Ablation Study
### Scaling the residual branches

How much does residual scaling help when we reuse the same ten layers six times? To find out, we trained two versions of R6 with standard additive residual connections. In the unscaled model, each self-attention and FFN branch adds its output directly to the residual stream. In the scaled model, we multiply each branch output by the Loop-μP factor $$\gamma$$ before adding it back. Both runs followed the same learning rate schedule for 24,880 steps.

We evaluated both final checkpoints with all six loops enabled. The table reports 5-shot length-normalized accuracy (%) using the same few-shot seed for both models.

| Model | PIQA | HellaSwag | ARC-Easy |
|---|---:|---:|---:|
| R6 (Unscaled) | 61.26 | 30.27 | 49.66 |
| R6 (Scaled) | **62.24** | **30.66** | **51.60** |

Scaling improved accuracy on all three benchmarks. The largest gain came on ARC-Easy (+1.94 percentage points), followed by PIQA (+0.98) and HellaSwag (+0.39). Did this advantage appear only at the final checkpoint, or could we already see it during training?

<style>
  #r6-loss-figures figcaption.caption, #neo-loss-figures figcaption.caption { color: var(--global-text-color, inherit); }
</style>

<div id="r6-loss-figures" class="l-body-outset" style="display: grid; grid-template-columns: repeat(auto-fit, minmax(min(100%, 340px), 1fr)); gap: 1rem;">
  {% include figure.liquid path="assets/img/2026-12-15-yb2055-loop-transformer-resattn/r6-loss-post-warmup.png" class="img-fluid" avoid_scaling=true zoomable=true loading="lazy" alt="R6 training loss after warmup (steps 501–24,880). The lower panel shows unscaled loss minus scaled loss." caption="R6 training loss after warmup (steps 501–24,880)." %}
  {% include figure.liquid path="assets/img/2026-12-15-yb2055-loop-transformer-resattn/r6-eval-loss-post-warmup.png" class="img-fluid" avoid_scaling=true zoomable=true loading="lazy" alt="R6 evaluation loss at 12 shared checkpoints after warmup. The lower panel shows unscaled loss minus scaled loss." caption="R6 evaluation loss at 12 shared checkpoints after warmup." %}
</div>

At first glance, the two loss curves almost overlap. The lower panels make the difference easier to see. We subtract the scaled loss from the unscaled loss, so a positive value means the scaled model achieved a lower loss.

The scaled model had lower training loss at every logged step after warmup. The same pattern held on the validation set at all 12 steps where we evaluated both models. At step 2,000, the gap was 0.0068. By step 24,000, it had more than doubled to 0.0146, with validation losses of 3.1239 for unscaled R6 and 3.1093 for scaled R6.

For R6, residual scaling gave us a small but persistent advantage under the learning rate schedule we used. With only one run per variant, we cannot tell how reliably the benchmark gains would repeat across training seeds. Testing whether the same learning rate transfers across loop counts would require a separate comparison.

### Changing the learning rate and batch size

How much could we improve Neo without changing its architecture? We trained the same 10-layer Block AttnRes model twice, with a single pass through the stack in both runs. This let us study the training settings without introducing any effects from looping.

Our original Neo run used a peak learning rate of 0.0003 and an effective batch size of 128 sequences. For Neo-StepFun, we used Step Law to guide both choices, raising the peak learning rate to 0.00557 and reducing the batch size to 98 sequences. Both runs completed one epoch. The smaller batch gave Neo-StepFun more optimizer updates over the same data, increasing the step count from 19,049 to 24,880.

<div id="neo-loss-figures" class="l-body-outset">
  {% include figure.liquid path="assets/img/2026-12-15-yb2055-loop-transformer-resattn/neo_vs_stepfun.png" class="img-fluid" avoid_scaling=true zoomable=true loading="lazy" alt="Training and evaluation loss for Neo and Neo-StepFun over the full runs and from step 4,000 onward." caption="Neo and Neo-StepFun training loss (left) and evaluation loss (right). The bottom row shows both curves from step 4,000 onward." %}
</div>

The most revealing comparison is how early Neo-StepFun reached the original model’s final validation loss. Neo recorded a loss of 3.4199 at its last evaluation, 99.7% of the way through the epoch. Neo-StepFun had already reached 3.4177 at step 13,500, just 54.3% of the way through. Comparing progress through the epoch matters here because each step processes a different number of sequences in the two runs.

Neo-StepFun continued to improve, reaching 3.1645 at its last evaluation. This brought validation perplexity down from 30.57 to 23.68. Did the lower loss translate into better downstream performance?

We report 5-shot length-normalized accuracy (`acc_norm`) as a percentage for all three tasks.

| Benchmark | Neo (%) | Neo-StepFun (%) | Gain (percentage points) |
|:---|---:|---:|---:|
| PIQA | 59.30 | **61.64** | +2.34 |
| HellaSwag | 27.38 | **29.42** | +2.04 |
| ARC-Easy | 40.40 | **47.52** | +7.12 |

Neo-StepFun scored higher on all three tasks, with the largest gain on ARC-Easy. These results motivated our choice of Step Law as a starting point for the looped models. Since we changed the learning rate and batch size together, this comparison tells us how well the two settings worked in combination. To separate their effects, we would need two more runs, each changing only one of the two settings.

## Future Work

- **Tuning learning rates and batch sizes.** We scaled the peak learning rate by $$1/\sqrt{p}$$ for a model trained with $$p$$ loops. How well does this rule hold as we increase the loop count? We could vary the learning rate and batch size independently at each depth to see which settings transfer across depths and which need retuning.

- **Training with more loops.** We trained models with up to six loops. Our forced looping experiments explored what happens when we add loops at inference time. Training models with eight or more loops would let us ask a different question. How much does each additional loop contribute when the model has learned to use it during training?

- **Selective layer looping.** All our looped models reuse the entire Transformer stack. What if we repeated only a subset of layers and ran the others once? By varying the position and size of the repeated block while keeping the total number of layer evaluations fixed, we could test where extra computation helps most.

- **Dynamic looping.** In our early exit experiments, each example received the same number of loops at a given exit depth. Could the model learn when to stop for each input? We could train a stopping rule and compare it with fixed-depth inference at the same average computational cost.

## Conclusion

Can we get more wisdom from the same parameters? In our experiments, we could. Neo-FSR6 reused ten Transformer layers six times and scored higher than V60 on PIQA, HellaSwag, and ARC-Easy. Both models executed 60 layers, but Neo-FSR6 used 115 million parameters compared with 361 million for V60. Sharing weights saved parameters, while every pass still carried a computational cost.

What changed when we gave each loop its own way to read earlier representations? At all three training depths, the models with Block AttnRes scored higher than their additive counterparts on all three benchmarks. We also saw a striking difference in the final two loops. The mean cosine similarity between their outputs was about 0.95 for R6 and 0.57 for Neo-FSR6. This tells us how much the representations changed direction. On its own, it cannot tell us whether either model was approaching a fixed point.

The clearest lesson about depth came from asking when to stop. On ARC-Easy, letting Neo-FSR6 finish its last two loops raised accuracy from 48.95% to 54.00%. When we forced Neo-FSR2 to go from four to six loops, accuracy fell from 48.74% to 46.46%. The same two extra passes had opposite effects. Learning to reuse a set of weights for six loops is a different challenge from learning to keep improving for as many loops as we choose at inference time.
