---
layout: distill
title: How Does Training Data Difficulty Affect SFT and RL?
description: We examined the effects of training data difficulty on SFT and RL by first performing SFT on Qwen3-1.7B-Base on math problems of different difficulties, scored by the base model. We then fine-tune the SFT checkpoints with GRPO on problems of difficulties scored with the SFT checkpoints. We analyzed the pass@k scores, output distribution, as well as weights of the checkpoints trained.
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
  - name: Takeaways
  - name: Future Steps
---
*Github*: [github.com/ywu20/sft_rl_difficulty_sodl_project](https://github.com/ywu20/sft_rl_difficulty_sodl_project)

## Introduction

Today, LLM post-training is mainly composed of two stages: SFT fine-tuning and RLVR post-training. Previous work have found that RL mostly sharpens a model, making the model more likely to produce answers it already solves instead of learning new reasoning patterns. This is demonstrated by showing how RL tend to raise pass@1 scores while decrease pass@k scores. This project looks at the effect of RL and SFT when trained with problems of difficulties. 

## Methods

Figure 1 shows a pipeline of what our project does. We will go into details of implementation in each section in the following sections. We used DeepScaleR dataset for our project. 

<style>pre.mermaid { line-height: 1.3; }</style>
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

<div class="l-page" markdown="1">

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

### Score with base difficulties
We recorded the Qwen3-1.7B-Base model’s correct attempts out of 10 on 8500 problems in the DeepScaleR dataset <d-cite key="luo2025deepscaler"></d-cite>. We used temperature=0.6 and top-p=0.95 using Yue et al.’s <d-cite key="yue2025reasoning"></d-cite> evaluation settings, and a max token length of 4096.  We split the data into 1200 training problems, 100 validation problems, 200 test problems for each difficulty category, with the remaining problems left out. 

### Generate SFT data

Because DeepScaleR’s solutions are incomplete (only 7391 entries with non-empty solutions), we decided to use Qwen3-8B to generate solutions for the problems in the training and validation set we use to train SFT. We turned Qwen3-8B’s thinking mode off so that it won’t generate solutions that are too long. We use the same max token length of 4096 and Qwen3-8B’s recommended parameter settings for thinking mode off (temperature=0.7, top-p 0.8, top-k=20, minP=0). We keep sampling rollouts from Qwen3-8B until one rollout gets the correct answer, with a maximum of 8 attempts. We filter out all solutions that are either truncated or have a `<think>` token. We then equalized the training and validation set by sampling 954 training problems and 84 validation problems from the easy and medium problems to be used for our SFT checkpoints.

### SFT
We trained the SFT-easy, SFT-medium and SFT-hard checkpoints with hyperparameters similar to the settings used in Muennighoff et al. <d-cite key="muennighoff2025s1"></d-cite>, detailed in the table below.  We used 3 epochs because we have a small model. The validation loss seems to suggest overfitting on step 180 so chose step 120 as our SFT's starting checkpoint.
{% include figure.liquid path="assets/img/2026-12-15-tw3196-difficulty-sft-rl/sft_train_loss.png" class="img-fluid rounded z-depth-1" %}
<div class="caption">SFT training loss.</div>

{% include figure.liquid path="assets/img/2026-12-15-tw3196-difficulty-sft-rl/sft_val_loss.png" class="img-fluid rounded z-depth-1" %}
<div class="caption">SFT validation loss by difficulty group.</div>

| Setting | Value |
|---|---|
| Model | Qwen3-1.7B-Base, full fine-tuning |
| Training data | 954 problems per run, one Qwen3-8B solution each |
| Learning rate | 1e-5, cosine schedule, 5% warmup |
| Weight decay | 1e-4 |
| Batch size | 16 (2 per GPU × 8 gradient accumulation) |
| Epochs | 3 (60 steps per epoch, 180 steps); checkpoint at step 120 used |
| Max length | 5,120 tokens (prompt + answer) |
| Loss | on the answer only; answers end with Qwen's end-of-text token |
| Precision | float32 weights, bf16 compute |
| Validation | loss on the easy, medium and hard validation sets every 30 steps |

### Rescore difficulties with SFT checkpoints 
We rescored difficulties on 14000 new problems with the SFT-medium and SFT-hard checkpoints for training RL, with temperature=1.0 and top_p=1.0 to keep it consistent with the RL training settings, and a max token cap of 4096. We did not perform RL based on SFT-easy checkpoint because we did not have enough compute budget and SFT-easy checkpoint is performing worse because it's mainly trained on problems the model can already solve with high probability. For each SFT checkpoint's score, we split it into three RL bins based on correct attempts out of 10 (1-2, 3-4, 5-7). We extended the top bin to 5-7 because we wanted to select 1000 problems from each bin and 5-6 don't have enough problems. We also curated a held out validation set of 500 problems, which takes 50 problems from each score of 1 to 10. 

### RL

We started from the SFT-medium and SFT-hard checkpoints and trained 5 checkpoints on different RL difficulty bins: SFT-medium × 1-2, 3-4, 5-7 and SFT-hard × 1-2, 5-7. We did not get to run SFT-hard x 3-4 due to compute constraints. At each step, we sample 64 problems and 8 rollouts for each problem, with a max token length of 4096. We also experimented with a longer token length of 8192 because some of the SFT checkpoints almost doubled response length from the base model. However, we did not have compute to run the full training and from the steps we ran, the truncation rate for training and validation seems to be close to the max token length of 4096. We ran our checkpoints on the validation set every 20 steps by generating 8 rollouts for each problem in the validation set. 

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
| Reward                                   | 1 if correct (math-verify), else 0; truncated rollouts get 0           |
| Steps                                    | 150                                                                    |
| Precision                                | float32 weights, bf16 compute                                          |
| Validation                               | every 20 steps, 500 problems × 8 rollouts, temperature 0.6, top-p 0.95 |

## Experimental Results

### Pass@k Evaluation

<div class="l-screen-inset">
  <iframe onload="var f=this,b=f.contentDocument.body;function r(){f.style.height=(b.scrollHeight+24)+'px'}r();new ResizeObserver(r).observe(b)" src="{{ 'assets/html/2026-12-15-tw3196-difficulty-sft-rl/passk_explorer.html' | relative_url }}" frameborder="0" scrolling="no" height="940px" width="100%"></iframe>
</div>


### Output distribution analysis

<!-- TODO: INSERT PLOT -->


We also plotted the output distribution for all the problems, you can play around with them in the interactive plots! 

<div class="l-screen-inset">
  <iframe onload="var f=this,b=f.contentDocument.body;function r(){f.style.height=(b.scrollHeight+24)+'px'}r();new ResizeObserver(r).observe(b)" src="{{ 'assets/html/2026-12-15-tw3196-difficulty-sft-rl/answer_distribution.html' | relative_url }}" frameborder="0" height="820px" width="100%"></iframe>
</div>

#### Output Distribution Change Case Analysis
Following Shen et al. we classify each output distribution shift into the following categories. 

| Category                       | Definition                                                                                                                       |
| ------------------------------ | -------------------------------------------------------------------------------------------------------------------------------- |
| **Ground-truth amplification** | The right answer is in the top 3 before and after, and its probability rises.                                                    |
| **Tail discovery**             | The right answer was outside the top 3 with probability < 0.05, and enters the top 3.                                            |
| **Top-k correction**           | The right answer was outside the top 3 with probability ≥ 0.05, and enters the top 3.                                            |
| **Ground-truth regression**    | The right answer drops out of the top 3.                                                                                         |
| **Wrong-mode amplification**   | The right answer stays outside the top 3, and the SFT model's most likely wrong answer stays in the top 3 and gains probability. |
| **Other**                      | Everything else, including switches between wrong answers.                                                                       |

We see that RL and SFT actually does Ground truth amplification about the same amount. So both increase the probability on the correct solution. However, SFT exhibits does not exhibit in the pass@k plots because it also adds tail discoveries to the solution set while RL does that much less frequently. However, this may also due to the fact that there are less tails to be discovered after the SFT already discover them. 

We also looked at the entropy of the data and how it correlates to the pass@1 score. This is computed with... 

### Weights Analysis
Following Zhu et al. <d-cite key="zhu2025path"></d-cite>, we also ran spectral analysis on principal directions of the weights for our SFT and RL checkpoints. We computed the following for each matrix in our checkpoints. 

#### Update Mask

The update masks looks at which weights are changed during training. Let $$W_0$$ be a weight matrix in the start of training, $$W_+$$ be the weight matrix by the end of training, and $$\Delta W_{ij} = W_{+, ij} - W_{0,ij}$$. 

$$
M[i,j] = \mathbf{1}\left( |\Delta W_{ij}| > \eta \cdot \max\left(|W_{0,ij}|,\ |W_{+,ij}|\right) \right), \qquad \eta = 10^{-3}.
$$

#### Principal and Low-Magnitude Masks

The **principal mask** looks at the entries in the initial weight matrix that are large in magnitudes and have large principal component. Let $$W_0^{(k)}$$ be the rank-k approximation of $$W_0$$, the principal mask keeps the top-$$\alpha$$ fraction of entries sorted by magnitudes.  

$$
M_{\text{princ}}^{(k)} = \text{Top}_\alpha\left(|W_0^{(k)}|\right).
$$

The **low-magnitude** mask looks at the entries in the matrix with low magnitudes. It keeps the bottom-$$\alpha$$ fraction of entries of $$W_0$$ with low magnitudes. 

$$
M_{\text{low}} = \text{Bottom}_\alpha\left(|W_0|\right).
$$

We use $$k = 64$$ and $$\alpha = 0.3$$. We also use $$M_{\text{princ}}^{(k)} \cap M_{\text{low}}^c$$ to look at the entries that are principal and not small.

<div class="l-screen-inset">
  <iframe onload="var f=this,b=f.contentDocument.body;function r(){f.style.height=(b.scrollHeight+24)+'px'}r();new ResizeObserver(r).observe(b)" src="{{ 'assets/html/2026-12-15-tw3196-difficulty-sft-rl/mask_viewer.html' | relative_url }}" frameborder="0" scrolling="no" height="980px" width="100%"></iframe>
</div>

We can see that SFT updates are a lot denser than RL weights update, supporting prior work []. We can also see that RL updates the. weights the same way when trained on different problem difficulties. 

#### Layerwise  overlap
To see which kind of weights change, we compute the layer-wise overlap by comparing the update mask with the principal mask, low-magnitude mask, and $$M_{\text{princ}}^{(k)} \cap M_{\text{low}}^c$$. 
$$
\text{Overlap}(M_\bullet, M) = \frac{|M_\bullet \cap M|}{|M|},
$$

The fraction of overlap is reported in the table below. Different RL training difficulties do not have a noticeable difference in what weights they update in the matrix. We also noticed that RL seems to update small weights more than SFT. 

| | $$M_{\text{low}}$$ (random 0.30) | $$M_{\text{princ}}^{(k)}$$ (random 0.30) | $$M_{\text{princ}}^{(k)} \cap M_{\text{low}}^c$$ (random ≈ 0.23) |
|---|---|---|---|
| SFT | 0.47 | 0.27 | 0.16 |
| RL | 0.55–0.56 | 0.26 | 0.13 |

This shows that RL tends to update weights of smaller magnitudes more so than SFT. 

#### Rotation
We also computed the principal angle to measure how much the training rotates the weights' dominant singular directions. 

The way we computed the principal angles is as follows:

1. Take the SVD of the weight matrices before and after training, $$W_0 = U_0 \Sigma_0 V_0^\top, W_+ = U_+ \Sigma_+ V_+^\top$$.
2. Let $$U_{0,k}$$ and $$U_{+,k}$$ be the first $$k$$ columns of $$U_0$$ and $$U_+$$, which are the top-k dominant (sorted by python svd function). k=256 for this analysis. These are orthonormal bases of top-k space. 
3. Compute $$C = U_{0,k}^\top U_{+,k} \in \mathbb{R}^{k \times k}$$, which is the cosine similarity between the orthonormal bases. Since $$\lVert u_{0,i} \rVert =\lVert u_{+,j} \rVert = 1$$, $$C_{ij} = \frac{u_{0,i}^\top u_{+,j}}{\lVert u_{0,i} \rVert \, \lVert u_{+,j} \rVert} = \cos\angle(u_{0,i}, u_{+,j})$$. 
4. However, some of these bases might represent rotations in the same subspace. Perform SVD again on $$C = U_c \Sigma_c V_c^T$$ to obtain new orthonormal bases that represent this subspace. The cosine of the principal angles can be extracted in $$\Sigma_c$$ and we can find them with $$\theta_i = \arccos (\Sigma_{c,i})$$

{% include figure.liquid path="assets/img/2026-12-15-tw3196-difficulty-sft-rl/weights_fig4_medium.png" class="img-fluid rounded z-depth-1" %}
<div class="caption">Principal angles and spectrum drift: SFT-medium against the base model, and its RL runs against SFT-medium.</div>

{% include figure.liquid path="assets/img/2026-12-15-tw3196-difficulty-sft-rl/weights_fig4_hard.png" class="img-fluid rounded z-depth-1" %}
<div class="caption">The same for SFT-hard and its RL runs.</div>

<!-- TODO: layerwise overlap plot -->

We did not observe the finding Zhu et al. found about how SFT rotates the top-k subspace a lot more than RL, mostly because our SFT model did not go through a lot of training. 

## Takeaways

1. **Self-contained assets**: Keeping all figures in `assets/img/<SLUG>/`, interactive charts in `assets/html/<SLUG>/`, and citations in `assets/bibliography/<SLUG>.bib` guarantees zero broken links across all student posts.
2. **Readable exposition**: Combining equations, concise captions, and interactive inspection makes grading and peer reading much faster than static PDF reports.
3. **Reproducibility**: Link your project code repository and clearly document hyperparameters, seeds, and evaluation protocols.

## Future Steps
