---
layout: distill
title: "Understanding LoRA Adapter Interference through Loss Geometry"
description: "I study interference between independently trained LoRA adapters using local gradients and curvature. I compare Taylor predictions with cosine-based baselines for pairwise and multi-adapter merges."
date: 2026-12-15
future: true
htmlwidgets: true
tags: deep-learning lora model-merging
categories: final-project
mermaid:
  enabled: true
  zoomable: true
authors:
  - name: Kha Trinh
    affiliations:
      name: NYU CSCI-GA.3033-134 (kt3261)
bibliography: 2026-12-15-kt3261-lora-interference.bib
toc:
  - name: Introduction
  - name: Theoretical framework
  - name: Experimental setup
  - name: Results and discussion
  - name: Conclusion
  - name: AI assistance
---

## Introduction

Task arithmetic combines fine-tuned models by adding their weight updates <d-cite key="ilharco2023task"></d-cite>. Yet an update learned on one task can degrade performance on another, even when the two updates appear similar. Predicting interference before merging could identify compatible updates.

Using 24 LoRA adapters trained on 12 tasks and domains, I estimate interference from the slope and curvature of the receiving task's loss along the incoming update. Generalized Gauss–Newton (GGN) curvature ranks interference better than parameter and Fisher cosine, with functional cosine comparable at full strength ($$\lambda=1.0$$). At full strength, GGN Taylor reduces median absolute prediction error by 47.3% relative to predicting no interference, although large errors prevent an improvement in mean absolute error. I also test multi-adapter merges.

## Theoretical framework

### 1. LoRA and directional interference

LoRA introduces a low-rank update to a pretrained weight matrix <d-cite key="hu2022lora"></d-cite>. For adapter $$i$$ and projection $$\ell$$, the pretrained matrix $$W_0^{(\ell)}$$ has dimensions $$d_{\mathrm{out}}\times d_{\mathrm{in}}$$. LoRA learns factors $$B_i^{(\ell)}$$ and $$A_i^{(\ell)}$$ with rank $$r$$ and scaling parameter $$\alpha$$:

$$
\begin{aligned}
W_i^{(\ell)}&=W_0^{(\ell)}+\Delta W_i^{(\ell)},\\
\Delta W_i^{(\ell)}&=\frac{\alpha}{r}B_i^{(\ell)}A_i^{(\ell)},\\
B_i^{(\ell)}&\in\mathbb R^{d_{\mathrm{out}}\times r},\qquad
A_i^{(\ell)}\in\mathbb R^{r\times d_{\mathrm{in}}}.
\end{aligned}
$$

Concatenating the vectorized updates yields $$\Delta_i$$ in a $$P$$-dimensional weight space, with pretrained weights $$\theta_0$$ and adapted weights $$\theta_i$$:

$$
\Delta_i=\operatorname{concat}_{\ell}\big(\operatorname{vec}(\Delta W_i^{(\ell)})\big)\in\mathbb R^P,\qquad
\theta_i=\theta_0+\Delta_i.
$$

I merge the dense weight updates rather than the LoRA factors. The backbone $$f$$ and receiving head $$h_i$$ map input $$x$$ to logits $$z_i(x;\theta)=h_i(f(x;\theta))\in\mathbb R^{C_i}$$ for $$C_i$$ classes. On dataset $$D$$ with one-hot labels $$y$$, interference $$I_{i\leftarrow j}^D(\lambda)$$ is the change in mean cross-entropy loss $$L_i^D$$ at merging strength $$\lambda$$:

$$
\begin{aligned}
\ell(z,y)&=\log\sum_{k=1}^{C_i}e^{z_k}-y^\top z,\\
L_i^D(\theta)&=\frac1{|D|}\sum_{(x,y)\in D}\ell(z_i(x;\theta),y),\\
I_{i\leftarrow j}^D(\lambda)&=L_i^D(\theta_i+\lambda\Delta_j)-L_i^D(\theta_i).
\end{aligned}
$$

In the merge $$i\leftarrow j$$, adapter $$i$$ receives the update $$\lambda\Delta_j$$ while its classification head and evaluation data remain fixed. Positive interference indicates an increase in loss (harmful transfer), whereas negative interference indicates a decrease in loss (beneficial transfer). Because the receiving task determines the loss, interference need not be symmetric.

### 2. Directional Taylor expansion

I expand the loss $$L_i=L_i^{D_{\mathrm{cal}}}$$ on calibration set $$D_{\mathrm{cal}}$$ about $$\theta_i$$. Let $$g_i=\nabla_\theta L_i(\theta_i)$$ and $$H_i=\nabla_\theta^2L_i(\theta_i)$$ denote its gradient and Hessian, with $$\phi(t)=L_i(\theta_i+t\Delta_j)$$ the directional loss at step $$t$$. Here $$I_{i\leftarrow j}$$ denotes calibration interference.

$$
\begin{aligned}
\phi'(t)&=\nabla_\theta L_i(\theta_i+t\Delta_j)^\top\Delta_j,\\
\phi''(t)&=\Delta_j^\top\nabla_\theta^2L_i(\theta_i+t\Delta_j)\Delta_j,\\
I_{i\leftarrow j}(\lambda)&=\phi(\lambda)-\phi(0)\\
&=\lambda\underbrace{g_i^\top\Delta_j}_{A_{i\leftarrow j}}
+\frac{\lambda^2}{2}\underbrace{\Delta_j^\top H_i\Delta_j}_{Q^H_{i\leftarrow j}}+O(\lambda^3).
\end{aligned}
$$

The coefficients $$A_{i\leftarrow j}$$ and $$Q^H_{i\leftarrow j}$$ are the directional slope and curvature. The slope can remain nonzero after training because LoRA optimizes low-rank factors rather than dense weights, and the calibration and training sets differ. Retaining both terms yields exact Taylor:

$$
\widehat{I}^H_{i\leftarrow j}(\lambda)=\lambda A_{i\leftarrow j}+\frac{\lambda^2}{2}Q^H_{i\leftarrow j}.
$$

If the loss is three times continuously differentiable along the merge direction, the truncation error $$R_H(\lambda)$$ has the integral form

$$
R_H(\lambda)=\frac12\int_0^\lambda(\lambda-t)^2\phi'''(t)\,dt.
$$

### 3. Generalized Gauss–Newton approximation

For a single example, let $$p=\operatorname{softmax}(z_i)$$ denote the class probabilities and $$J_i=\partial z_i/\partial\theta\in\mathbb R^{C_i\times P}$$ the logit Jacobian at $$\theta_i$$. The cross-entropy and softmax derivatives with respect to the logits are as follows, with $$\delta_{kl}$$ the Kronecker delta.

$$
\frac{\partial\ell}{\partial z_k}=p_k-y_k,\qquad
\frac{\partial p_k}{\partial z_l}=p_k(\delta_{kl}-p_l).
$$

Thus the Hessian of the loss with respect to the logits is $$C=\nabla_z^2\ell=\operatorname{diag}(p)-pp^\top$$. In weight coordinates $$a$$ and $$b$$, the chain rule gives

$$
\begin{aligned}
\frac{\partial\ell}{\partial\theta_a}
&=\sum_k(p_k-y_k)J_{i,ka},\\
\frac{\partial^2\ell}{\partial\theta_a\partial\theta_b}
&=\sum_{k,l}J_{i,ka}C_{kl}J_{i,lb}
+\sum_k(p_k-y_k)\frac{\partial^2 z_{i,k}}{\partial\theta_a\partial\theta_b}.
\end{aligned}
$$

Averaging over calibration examples ($$\mathbb E$$) separates the Hessian into GGN ($$G_i$$) and network curvature ($$H_i^{\mathrm{net}}$$) <d-cite key="schraudolph2002curvature,martens2020natural"></d-cite>:

$$
H_i=\underbrace{\mathbb E[J_i^\top C J_i]}_{G_i}
+\underbrace{\mathbb E\left[\sum_k(p_k-y_k)\nabla_\theta^2 z_{i,k}\right]}_{H_i^{\mathrm{net}}}.
$$

The GGN matrix $$G_i$$ retains the curvature of cross-entropy while treating the logits as locally linear in the weights; $$H_i^{\mathrm{net}}$$ accounts for the curvature of the logits themselves. Linearizing along $$\Delta_j$$ yields the logit derivative $$d_{i\leftarrow j}$$ and linearized logits $$\widetilde z_i$$:

$$
\begin{aligned}
d_{i\leftarrow j}&=J_i\Delta_j\in\mathbb R^{C_i},\\
\widetilde{z}_i(\lambda)&=z_i(x;\theta_i)+\lambda d_{i\leftarrow j},\\
\frac{d}{d\lambda}\ell(\widetilde{z}_i,y)\bigg|_0&=(p-y)^\top d_{i\leftarrow j},\\
\frac{d^2}{d\lambda^2}\ell(\widetilde{z}_i,y)\bigg|_0&=d_{i\leftarrow j}^\top C d_{i\leftarrow j}.
\end{aligned}
$$

With $$d=d_{i\leftarrow j}$$, averaging gives the slope, GGN curvature $$Q^G_{i\leftarrow j}$$, and network curvature $$Q^{\mathrm{net}}_{i\leftarrow j}$$:

$$
\begin{aligned}
A_{i\leftarrow j}&=\mathbb E[(p-y)^\top d],\\
Q^G_{i\leftarrow j}&=\mathbb E[d^\top Cd]\\
&=\mathbb E\left[\sum_k p_k\left(d_k-\sum_l p_l d_l\right)^2\right]\ge0,\\
Q^{\mathrm{net}}_{i\leftarrow j}&=Q^H_{i\leftarrow j}-Q^G_{i\leftarrow j}.
\end{aligned}
$$

Thus $$Q^G$$ is nonnegative, whereas $$Q^H$$ can have either sign. Replacing $$H_i$$ with $$G_i$$ yields GGN Taylor ($$\widehat I^G$$) and its residual $$R_G$$, omitting pair indices:

$$
\begin{aligned}
\widehat{I}^G&=\lambda A+\frac{\lambda^2}{2}Q^G,\\
R_G(\lambda)&=I(\lambda)-\widehat{I}^G(\lambda)\\
&=\frac{\lambda^2}{2}Q^{\mathrm{net}}+R_H(\lambda).
\end{aligned}
$$

The residuals of exact Taylor and GGN Taylor are $$O(\lambda^3)$$ and generally $$O(\lambda^2)$$, respectively. To distinguish the effects of linearization and truncation, I also evaluate interference $$I_{\mathrm{lin}}$$ using the linearized logits directly:

$$
I_{\mathrm{lin}}(\lambda)=\mathbb E[\ell(\widetilde{z}_i(\lambda),y)-\ell(z_i,y)].
$$

The GGN residual therefore separates into the logit-linearization error, $$I-I_{\mathrm{lin}}$$, and the loss-truncation error, $$I_{\mathrm{lin}}-\widehat I^G$$.

### 4. Directional derivatives and cosine baselines

Automatic differentiation lets me evaluate both Taylor predictors without constructing the full Jacobian or Hessian. A Jacobian-vector product (JVP) computes $$d=J_i\Delta_j$$, while a Hessian-vector product (HVP) computes the directional derivative of the gradient:

$$
H_i\Delta_j=\left.\frac{d}{dt}\nabla_\theta L_i(\theta_i+t\Delta_j)\right|_{t=0},\qquad
Q^H_{i\leftarrow j}=\Delta_j^\top(H_i\Delta_j).
$$

I evaluate these products in minibatches and average over the calibration set.

As a baseline, I measure parameter cosine $$s^{\mathrm{param}}_{ij}$$ between the dense updates:

$$
s^{\mathrm{param}}_{ij}=\frac{\Delta_i^\top\Delta_j}{\|\Delta_i\|\|\Delta_j\|}.
$$

Fisher-weighted model merging uses Fisher information to account for parameter importance <d-cite key="matena2022fisher"></d-cite>. I use the diagonal empirical Fisher matrix $$F_i$$ to weight the cosine similarity ($$s^{\mathrm{Fisher}}_{i\leftarrow j}$$, or Fisher cosine), where $$b(x,y)=\nabla_\theta\ell(z_i(x;\theta_i),y)$$ is the gradient for an individual example:

$$
F_i=\operatorname{diag}\big(\mathbb E[b\odot b]\big),\qquad
s^{\mathrm{Fisher}}_{i\leftarrow j}=\frac{\Delta_i^\top F_i\Delta_j}{\sqrt{\Delta_i^\top F_i\Delta_i}\sqrt{\Delta_j^\top F_i\Delta_j}}.
$$

Unlike the GGN matrix for cross-entropy, the empirical Fisher depends on the observed labels. Inspired by tangent-space task arithmetic <d-cite key="ortiz2023tangent"></d-cite>, I compare the directional logit changes $$v_a(x)$$ at $$\theta_0$$ using the logit Jacobian $$J_{0,i}(x)$$ with the receiving head. Their similarity is functional cosine $$s^{\mathrm{func}}_{i\leftarrow j}$$:

$$
\begin{aligned}
v_a(x)&=J_{0,i}(x)\Delta_a,\\
s^{\mathrm{func}}_{i\leftarrow j}&=\mathbb E\left[\frac{v_i^\top v_j}{\|v_i\|\|v_j\|}\right].
\end{aligned}
$$

Cosine similarities provide scores for ranking pairs rather than numerical estimates of interference. To separate slope and curvature, I use the following predictor names: *first order* denotes $$\lambda A$$, *GGN curvature* denotes $$\lambda^2Q^G/2$$, and *exact curvature* denotes $$\lambda^2Q^H/2$$. The two combined predictors are *GGN Taylor* ($$\widehat I^G$$) and *exact Taylor* ($$\widehat I^H$$).

### 5. Multi-adapter interference

For $$m$$ incoming adapters in a set $$S$$, the combined update is $$u_S=\sum_{a\in S}\Delta_a$$. Using the held-out loss $$L_i^{\mathrm{test}}$$ and merge coefficient $$\beta$$, I compare joint interference $$I_{\mathrm{joint}}$$ with summed individual interference $$I_{\mathrm{pair}}$$:

$$
\begin{aligned}
I_{\mathrm{joint}}&=L_i^{\mathrm{test}}(\theta_i+\beta u_S)-L_i^{\mathrm{test}}(\theta_i),\\
I_{\mathrm{pair}}&=\sum_{a\in S}[L_i^{\mathrm{test}}(\theta_i+\beta\Delta_a)-L_i^{\mathrm{test}}(\theta_i)].
\end{aligned}
$$

For either curvature matrix $$M\in\{G_i,H_i\}$$, let $$A_b=g_i^\top\Delta_b$$ denote the directional slope and $$K^M_{ab}=\Delta_a^\top M\Delta_b$$ the curvature coupling between incoming updates, both estimated on the calibration set. Expanding along $$u_S$$ yields the additive prediction $$\widehat I^M_{\mathrm{add}}$$ and the joint prediction $$\widehat I^M_{\mathrm{joint}}$$:

$$
\begin{aligned}
u_S^\top M u_S
&=\sum_{a,b\in S}\Delta_a^\top M\Delta_b\\
&=\sum_{a\in S}K^M_{aa}+2\sum_{a<b;\,a,b\in S}K^M_{ab},\\
\widehat{I}^M_{\mathrm{add}}&=\beta\sum_{a\in S}A_a+\frac{\beta^2}{2}\sum_{a\in S}K^M_{aa},\\
\widehat{I}^M_{\mathrm{joint}}&=\widehat{I}^M_{\mathrm{add}}+\beta^2\sum_{a<b;\,a,b\in S}K^M_{ab}.
\end{aligned}
$$

The cross-curvature terms distinguish the predictors and approximate nonadditivity $$\mathcal N$$, the difference between joint and summed individual interference:

$$
\mathcal N=I_{\mathrm{joint}}-I_{\mathrm{pair}},\qquad
\widehat{\mathcal N}^M=\beta^2\sum_{a<b;\,a,b\in S}K^M_{ab}.
$$

For each receiver, I compute $$K^G_{ab}=\mathbb E[d_a^\top Cd_b]$$ and $$K^H_{ab}=\Delta_a^\top(H_i\Delta_b)$$ for all incoming pairs, with directional logit derivatives $$d_a,d_b$$, and reuse these matrices across subsets.

To examine the effect of update magnitude, I compare standard addition with averaging and norm-controlled merging, which scales the combined update to the root mean square of the incoming update norms multiplied by $$\lambda$$:

$$
\beta=\begin{cases}
\lambda & \text{standard},\\
\lambda/m & \text{averaged},\\
\lambda\,\dfrac{\sqrt{m^{-1}\sum_{a\in S}\|\Delta_a\|^2}}{\|u_S\|} & \text{norm controlled}.
\end{cases}
$$

For a fair comparison with the joint merge, I evaluate each individual merge at the same coefficient $$\beta$$.

## Experimental setup

### Model and training

I use RoBERTa-base <d-cite key="liu2019roberta"></d-cite> as a shared, frozen backbone. Five MultiNLI genres <d-cite key="williams2018mnli"></d-cite>, SNLI <d-cite key="bowman2015snli"></d-cite>, and ANLI <d-cite key="nie2020anli"></d-cite> share a three-class natural language inference (NLI) head, whereas each of the five GLUE tasks (SST-2, QQP, QNLI, CoLA, and MRPC) has its own binary head <d-cite key="wang2019glue"></d-cite>. I first train the six classification heads on frozen backbone representations.

I then freeze the heads as well as the backbone and train two independent LoRA adapters per task or domain. Each adapter targets the query and value projections in all 12 transformer blocks, with 294,912 trainable parameters.

| Setting | Head training | LoRA training |
|:--|--:|--:|
| Learning rate | $$10^{-3}$$ | $$10^{-4}$$ |
| Batch size | 256 | 64 |
| Maximum epochs | 10 | 10 |
| LoRA rank $$r$$ / scaling parameter $$\alpha$$ | — | 8 / 16 |
| LoRA dropout | — | 0.05 |

I use AdamW for both training stages, select checkpoints by validation loss, and limit the sequence length to 256. To predict interference, I compute derivatives in FP32 in the dense weight space ($$P=24\times768^2=14{,}155{,}776$$).

### Data splits

| Domain/task (per row) | Head training | Adapter training | Validation | Calibration | Held-out |
|:--|--:|--:|--:|--:|--:|
| Fiction, Government, Telephone, Travel, Slate, SNLI, ANLI, SST-2, QQP, QNLI (each) | 5,000 | 59,930 | 1,024 | 1,024 | 800 |
| CoLA | 2,000 | 5,000 | 512 | 512 | 800 |
| MRPC | 1,000 | 2,000 | 320 | 320 | 400 |
| **Total** | **53,000** | **606,300** | **11,072** | **11,072** | **9,200** |

I group related examples before splitting the data into disjoint training, validation, calibration, and held-out sets to reduce overlap. This procedure does not rule out near duplicates.

### Evaluation

The 24 adapters form $$24\times23=552$$ ordered pairs. For each pair, I estimate derivatives on 256 calibration examples and measure interference on 400 held-out examples at $$\lambda\in\{0.10,0.25,0.50,1.0\}$$.

I use Spearman rank correlation ($$\rho_s$$) to assess the ordering of pairs, and mean and median absolute error (MAE and MedAE) to assess numerical accuracy. For pair $$q$$, let $$e_q=|\widehat I_q-I_q|$$ be the absolute difference between predicted and measured interference. The three metrics are

$$
\rho_s=\operatorname{corr}(\operatorname{rank}(I),\operatorname{rank}(s)),\qquad
\mathrm{MAE}=\frac1N\sum_q e_q,\qquad
\mathrm{MedAE}=\operatorname{median}_q(e_q).
$$

Here $$s$$ denotes the predictor score and $$N$$ the number of pairs. Spearman correlation ranges from $$-1$$ (reverse ranking) to $$1$$ (perfect ranking), with zero indicating no rank correlation. For numerical prediction, I use a zero-interference baseline ($$\widehat I=0$$) and report descriptive 95% bootstrap intervals from 1,000 draws weighted by receiving and incoming tasks.

## Results and discussion

On the full held-out sets, adapter training improves mean accuracy over the frozen backbone with its trained head (59.45% to 82.23%). Mean loss also falls from 0.815 to 0.441. The loss trend does not hold for ANLI, where accuracy rises from 28.9% to 45.4%. Its loss instead increases from 1.222 to 1.346.

### 1. Pairwise interference prediction

#### Rank correlation

{% include figure.liquid path="assets/img/2026-12-15-kt3261-lora-interference/ranking_comparison.png" class="img-fluid rounded z-depth-1" caption="Spearman rank correlation for 552 ordered pairs at λ = 0.25 and λ = 1.0. Bars are 95% task-weighted bootstrap intervals." %}

GGN curvature ranks interference better than parameter or Fisher cosine at every merging strength, and better than functional cosine at $$\lambda=0.25$$ and $$\lambda=0.50$$; at $$\lambda=1.0$$, functional cosine is slightly ahead, but the two confidence intervals overlap. Adding the first-order term reduces rank correlation for both curvature-based predictors.

#### Numerical accuracy

A predictor can rank merges correctly while overestimating interference, so I compare absolute prediction errors against the zero baseline.

| Predictor | Median absolute error ($$\lambda=0.25$$) | MAE ($$\lambda=0.25$$) | Median absolute error ($$\lambda=1.0$$) | MAE ($$\lambda=1.0$$) | Lower error than zero ($$\lambda=1.0$$) |
|:--|--:|--:|--:|--:|--:|
| Zero baseline | 0.0184 | 0.0305 | 0.3284 | 0.3920 | — |
| First order | 0.0174 | 0.0302 | 0.3000 | 0.3770 | 54.9% |
| GGN curvature | 0.0106 | 0.0315 | 0.1655 | 0.4432 | 78.6% |
| Exact curvature | 0.0120 | 0.0916 | 0.1915 | 1.3944 | 73.6% |
| GGN Taylor | 0.0181 | 0.0376 | 0.1729 | 0.4615 | 75.5% |
| Exact Taylor | 0.0176 | 0.0973 | 0.2071 | 1.4061 | 69.4% |

{% include figure.liquid path="assets/img/2026-12-15-kt3261-lora-interference/prediction_scatter.png" class="img-fluid rounded z-depth-1" caption="Predicted versus measured interference for all 552 ordered pairs at each strength. The diagonal denotes perfect prediction. Both axes use symmetric logarithmic scales with matched limits within each row." %}

{% include figure.liquid path="assets/img/2026-12-15-kt3261-lora-interference/prediction_errors.png" class="img-fluid rounded z-depth-1" caption="Absolute prediction error at λ = 1.0 (left) and median absolute prediction error versus λ (right). Lower errors are better; a left-shifted cumulative curve indicates smaller errors." %}

At $$\lambda=1.0$$, GGN Taylor reduces the median absolute error from 0.3284 to 0.1729 (47.3% lower). GGN Taylor and exact Taylor outperform the zero baseline on 417 and 383 of the 552 pairs, respectively. Neither Taylor predictor reduces the MAE over zero, as large errors on a minority of pairs outweigh improvements on most pairs.

GGN Taylor nevertheless has lower MAE than exact Taylor. I estimate paired 95% bootstrap intervals for the MAE difference (exact Taylor minus GGN Taylor). The intervals are [0.0004, 0.1733] at $$\lambda=0.25$$ and [0.0388, 2.6990] at $$\lambda=1.0$$; both exclude zero.

#### Prediction within task categories

The pooled rank correlations at $$\lambda=1.0$$ conceal differences between task categories.

| Pair category | Parameter cosine | Fisher cosine | Functional cosine | GGN curvature | Exact curvature | GGN Taylor | Exact Taylor |
|:--|--:|--:|--:|--:|--:|--:|--:|
| Same domain | 0.026 | 0.108 | 0.106 | 0.346 | 0.115 | 0.240 | 0.004 |
| Cross-MultiNLI genre | 0.157 | 0.044 | −0.143 | 0.388 | 0.678 | 0.314 | 0.645 |
| Cross-NLI dataset | 0.274 | 0.227 | 0.084 | 0.299 | −0.045 | 0.263 | −0.041 |
| NLI–binary | −0.028 | 0.015 | 0.239 | 0.354 | 0.371 | 0.237 | 0.280 |
| Cross-binary | 0.444 | 0.356 | 0.380 | 0.294 | 0.414 | 0.295 | 0.417 |

Among merges between different MultiNLI genres, exact curvature achieves a rank correlation of 0.678, whereas functional cosine is negatively correlated with interference. Averaging correlations over receiving tasks rather than pooling all pairs also favors GGN curvature over functional cosine (0.572 versus 0.385).

### 2. Task dependence and asymmetry

| Merging strength $$\lambda$$ | Mean interference | Median interference | Beneficial ($$I<0$$) | Harmful ($$I>0$$) |
|--:|--:|--:|--:|--:|
| 0.10 | 0.0072 | 0.0034 | 148 (26.8%) | 404 |
| 0.25 | 0.0291 | 0.0181 | 61 (11.1%) | 491 |
| 0.50 | 0.0930 | 0.0672 | 14 (2.5%) | 538 |
| 1.0 | 0.3919 | 0.3284 | 3 (0.5%) | 549 |

Mean interference grows by a factor of 13.5 between $$\lambda=0.25$$ and $$\lambda=1.0$$. Only three pairs benefit from a full-strength merge, and the interference rankings from the 400-example subset and the full held-out sets are closely correlated ($$\rho_s=0.988$$ at $$\lambda=1.0$$).

{% include figure.liquid path="assets/img/2026-12-15-kt3261-lora-interference/category_interference.png" class="img-fluid rounded z-depth-1" caption="Mean interference by pair category and merging strength. Pair counts: same domain (24), cross-MultiNLI genre (80), cross-NLI dataset (88), NLI–binary (280), cross-binary (80)." %}

Strong alignment does not necessarily imply low interference. Adapters trained on the same domain have the highest average cosine similarities, yet at $$\lambda=1.0$$ their mean interference exceeds that of NLI–binary pairs (0.647 versus 0.339). Moreover, 51 of the 61 beneficial merges at $$\lambda=0.25$$ are NLI–binary pairs. An incoming update along a direction that the receiving adapter has already optimized may overshoot a local minimum, although the experiment does not test this mechanism.

Interference also depends on the direction of the merge. The mean absolute difference between $$I_{i\leftarrow j}$$ and $$I_{j\leftarrow i}$$ is 0.034 at $$\lambda=0.25$$ and rises to 0.292 at $$\lambda=1.0$$.

{% include figure.liquid path="assets/img/2026-12-15-kt3261-lora-interference/interference_heatmap_1.0.png" class="img-fluid rounded z-depth-1" caption="Mean interference at λ = 1.0. Rows represent receiving tasks and columns represent incoming tasks. Diagonal cells contain merges between independently trained adapters for the same task." %}

At $$\lambda=1.0$$, for example, adding an MRPC update to a QQP adapter produces mean interference of 3.022, whereas reversing the merge reduces the mean to 0.194 (four pairs in each direction).

QQP and MRPC experience the most and least interference from incoming updates on average (0.752 and 0.205, respectively). Despite being relatively resistant to incoming updates, MRPC adapters cause the most interference when added to other adapters (0.726).

### 3. GGN versus exact Hessian

To understand why GGN Taylor and exact Taylor differ, I separate the linear and quadratic contributions to the predictions at $$\lambda=1.0$$.

| Taylor contribution ($$\lambda=1.0$$) | Mean signed contribution | Mean absolute contribution |
|:--|--:|--:|
| $$\lambda A$$ | 0.0151 | 0.0539 |
| $$\lambda^2Q^G/2$$ | 0.6431 | 0.6431 |
| $$\lambda^2Q^H/2$$ | −0.4936 | 1.4699 |
| Measured interference (reference) | 0.3919 | 0.3920 |

The GGN quadratic term contributes nearly 12 times as much as the linear term in mean absolute magnitude, consistent with its ranking performance. Unlike the GGN matrix, the exact Hessian yields negative directional curvature for 70 pairs. For one merge into an ANLI adapter, exact Taylor predicts $$-241.54$$, whereas measured interference is 0.839. The curvatures differ substantially ($$Q^H=-483.07$$, $$Q^G=134.38$$).

Much of the error in exact Taylor comes from ANLI, with the 46 pairs that have an ANLI receiving adapter accounting for 67.4% of its total absolute error. Excluding those pairs reduces the MAE to 0.500 for exact Taylor and 0.267 for GGN Taylor, compared with 0.377 for the zero baseline. I retain all pairs in the main analysis.

{% include figure.liquid path="assets/img/2026-12-15-kt3261-lora-interference/curvature_comparison.png" class="img-fluid rounded z-depth-1" caption="Taylor prediction accuracy when the calibration and evaluation examples are identical (48 directions, 256 examples per receiving task). The left panel uses logarithmic axes." %}

To isolate approximation error, I evaluate 48 directions on the calibration examples themselves. At small merging strengths, the median absolute residuals of exact Taylor and GGN Taylor scale as $$\lambda^{2.98}$$ and $$\lambda^{1.95}$$, respectively, consistent with their theoretical orders. At $$\lambda=1.0$$, the median absolute logit-linearization and loss-truncation errors are 0.109 and 0.205, respectively. Both numerical checks pass: the directional slope agrees to within $$4.33\times10^{-7}$$, and the Hessian is symmetric to a relative error of $$4.45\times10^{-6}$$. A simple implementation error in these operations therefore seems unlikely, although the source of the extreme ANLI curvature remains unknown.

Exact Taylor loses its local advantage as merging strength increases: it beats GGN Taylor on 40 of 48 directions at $$\lambda=0.01$$, but only 18 at $$\lambda=1.0$$. At full strength, the median absolute errors of exact Taylor and GGN Taylor are 0.253 and 0.167, respectively. GGN Taylor also ranks the directions better throughout the experiment.

### 4. Calibration robustness

An accurate calibration approximation may predict held-out interference poorly. Let $$I_{\mathrm{cal}}$$ and $$I_{\mathrm{heldout}}$$ denote interference using $$L_i$$ and $$L_i^{\mathrm{test}}$$, respectively, and $$\widehat I_{\mathrm{cal}}$$ the calibration-based prediction. The error decomposes as

$$
I_{\mathrm{heldout}}-\widehat I_{\mathrm{cal}}=\underbrace{I_{\mathrm{cal}}-\widehat I_{\mathrm{cal}}}_{\text{approximation error}}+\underbrace{I_{\mathrm{heldout}}-I_{\mathrm{cal}}}_{\text{sampling/distribution gap}}.
$$

For small updates, the difference between calibration and held-out interference can exceed the typical Taylor approximation error. The median absolute difference is 0.0092 at $$\lambda=0.10$$ and 0.0203 at $$\lambda=0.25$$, rising to 0.0632 at $$\lambda=1.0$$.

{% include figure.liquid path="assets/img/2026-12-15-kt3261-lora-interference/calibration_prediction.png" class="img-fluid rounded z-depth-1" caption="GGN Taylor on a fixed set of 460 ordered pairs with large-data receivers. Lines average three calibration draws; shaded bands span their minimum and maximum." %}

At $$\lambda=0.25$$, increasing the calibration size from 16 to 1,024 examples improves GGN Taylor. Rank correlation rises from 0.068 to 0.536, while the MAE falls from 0.0540 to 0.0302. At $$\lambda=1.0$$, however, neither Taylor predictor's MAE decreases consistently with the calibration size. For exact Taylor, a single nested draw yields MAEs of 1.937, 1.287, and 1.406 for calibration sizes of 16, 64, and 256 examples, respectively.

### 5. Multi-adapter interference prediction

For each receiving adapter, I sample 20 subsets of each size ($$m=2,3,5,7,11$$) and also test the merge with all 23 other adapters. I evaluate the resulting 2,424 configurations at $$\lambda=0.25$$ and $$\lambda=1.0$$. Including averaging and norm-controlled merges on a subset of these configurations brings the total to 5,904 measurements.

{% include figure.liquid path="assets/img/2026-12-15-kt3261-lora-interference/multi_measured.png" class="img-fluid rounded z-depth-1" caption="Joint measured interference versus measured pairwise sum under standard addition." %}

Joint interference can substantially exceed the sum of individual interference values. At $$\lambda=0.25$$, the mean joint interference for 23 incoming adapters is seven times the mean sum of their individual interference values. At $$\lambda=1.0$$, mean nonadditivity peaks at seven incoming adapters (2.835). Task composition also matters. For $$m=2$$ and $$\lambda=0.25$$, mean interference is 0.041, 0.070, and 0.134 when zero, one, and two incoming adapters share the receiving head, respectively.

I next test whether including cross-curvature terms improves the prediction of joint interference.

{% include figure.liquid path="assets/img/2026-12-15-kt3261-lora-interference/multi_prediction.png" class="img-fluid rounded z-depth-1" caption="Ranking and numerical errors of additive and joint Taylor predictions at both merging strengths. The measured pairwise sum requires evaluating the individual merges and is included only as a reference." %}

Including cross-curvature terms increases the MAE at every subset size at $$\lambda=1.0$$. For 23 incoming adapters, adding cross-curvature terms raises the GGN MAE from 9.92 to 137.02. The corresponding increase for the exact Hessian is from 31.97 to 374.90. At $$\lambda=0.25$$, including these terms improves the GGN rank correlation for two incoming adapters (0.479 to 0.568). With five incoming adapters, the correlation rises from 0.279 to 0.475. Both improvements come at the cost of higher MAE.

Nonadditivity predictions also depend on subset size. At $$\lambda=0.25$$, the estimates of $$\mathcal N$$ using GGN and the exact Hessian achieve rank correlations of 0.608 and 0.544 for $$m=2$$. For $$m=23$$ (24 configurations), the corresponding correlations are $$-0.201$$ and 0.458. Cross-curvature terms can therefore improve the ranking of interference without improving numerical accuracy.

Because the combined update can be substantially larger than an individual update, I compare standard addition, averaging, and norm-controlled merging on matched subsets.

{% include figure.liquid path="assets/img/2026-12-15-kt3261-lora-interference/multi_controls.png" class="img-fluid rounded z-depth-1" caption="Mean joint interference under three merging protocols on matched configurations." %}

Restricting the magnitude of the update reduces joint interference on the receiving task. At $$\lambda=1.0$$, averaging and norm-controlled merging reduce the mean joint interference of 23 incoming adapters from 9.859 to 0.159 and 0.826, respectively. The norm-controlled merge reduces the mean update norm from 85.79 to 9.21. The experiment does not establish whether either control preserves performance on the incoming tasks.

## Conclusion

GGN curvature ranks interference better than parameter and Fisher cosine, although functional cosine is competitive at full merging strength. At that strength, GGN Taylor reduces the typical prediction error. Neither Taylor predictor improves the MAE over zero; large errors persist with extreme directional curvature or many incoming updates.

The experiments use one backbone and one LoRA configuration, with smaller training sets for CoLA and MRPC. The extreme ANLI curvature remains unexplained. Two questions remain open: whether prediction is cheaper than direct merging and whether merged models retain the incoming adapters' capabilities.

## AI assistance

I used an AI assistant to help with parts of the code for retrieving datasets and pretrained models, analyzing the experimental results, and generating figures, as well as editing this report.
