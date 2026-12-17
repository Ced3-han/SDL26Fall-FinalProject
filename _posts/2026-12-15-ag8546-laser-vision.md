---
layout: distill
title: "LASER for Vision Transformers, and a Look at Why It Helps Language Models"
description: "LASER cuts one weight matrix down to its strongest singular directions and improves fact accuracy in language models, a gain described as removing noise held in the weak directions. In vision models (ViT, ResNet and CLIP) LASER does not improve accuracy, and the weak directions of the fine-tuning update hold the unusual examples: rare classes and memorized wrong labels. In GPT-J and Pythia, LASER fixes only near-misses, and a weight-free calibration recovers most of its gain."
date: 2026-12-15
future: true
htmlwidgets: true
tags: laser low-rank calibration vision-transformers language-models
categories: final-project
authors:
  - name: Akashdeep Goswami
    affiliations:
      name: NYU CSCI-GA.3033-134 (ag8546)
bibliography: 2026-12-15-ag8546-laser-vision.bib
toc:
  - name: Question and answers
  - name: Hypotheses, predictions and tests
  - name: Background and setup
  - name: "Vision: ImageNet accuracy stays about the same"
  - name: "Vision: the strongest directions are mostly constant"
  - name: "Vision: the update's weak tail holds rare classes"
  - name: "Vision: and memorized wrong labels"
  - name: "Vision: what helps is correcting the bias"
  - name: "Language: LASER replicates"
  - name: "Language: every fix is a near-miss"
  - name: "Language: a weight-free correction gets most of it"
  - name: "Language: rare facts in count, not in rate"
  - name: "Language: the paper's classification tasks"
  - name: "Language: the strongest direction is also mostly constant"
  - name: Discussion
  - name: Further directions
  - name: Appendix
---

## Question and answers

LASER (LAyer-SElective Rank reduction) replaces one weight matrix *W* of a trained model by its best rank-*k* approximation, keeping the *k* = ⌊ρ · min(*m*, *n*)⌋ strongest singular directions and deleting the rest <d-cite key="sharma2024laser"></d-cite>. With no retraining, cutting a late MLP matrix of GPT-J to 1% of its rank raises top-1 accuracy on CounterFact facts (the paper's "fact recall") from 13.1% to 24.0%. The gain is described as a kind of denoising, with the weak, "higher-order" directions holding noise that interferes with stored knowledge, and it comes mostly from facts that are rare in the training data.

This project asks **what LASER's weak directions actually hold**, and examines the denoising reading wherever it can be checked directly:

1. **In vision transformers**, where LASER was untested, does it help, and what do the weak directions hold when we can plant *known* noise?
2. **Does LASER replicate in language models**, and which facts does it fix?
3. **Can something simpler do the same?** If the weak directions hold noise, a correction that touches no weights should not reproduce the gain.
4. **Are rare facts really helped more?**

**Answers.**

- **Vision: no gain, and the weak directions hold atypical examples.** No single edit of ViT-B/16, ResNet-50 or CLIP ViT-B/32 improves ImageNet accuracy; loss gains are matched by one temperature. In the fine-tuning update, the weak tail holds the rare classes (cutting it costs 22 points on rare classes) and, on data with 40% wrong labels, the memorized wrong labels (cutting it flips 71% back). LASER on a single weight matrix flips about 16%, similar to a random cut of the same size. The strongest directions, in turn, are mostly a constant offset.
- **LASER replicates.** With the paper's own edit, GPT-J goes from 13.1% to 25.9% on held-out CounterFact facts; Pythia 1.4B, 6.9B and 12B gain 9–11 points.
- **Every fix is a near-miss.** Three quarters of facts whose answer was ranked 2nd get fixed, a quarter of those ranked 3rd–10th, and none ranked beyond 100 (0 of 641 rare facts on GPT-J). LASER reorders answers the model almost had.
- **A weight-free correction gets most of it.** Dividing out the model's average next-token distribution (the *average-habit cut*), with no weight changed, recovers 46% (GPT-J) to 69% (Pythia-1.4B) of LASER's gain, and stacking the two adds nothing. Measuring the habit per prompt template instead, with a content-free "N/A" subject (*N/A-prompt calibration*, i.e. contextual calibration), recovers 78% (GPT-J) and 92% (Pythia-1.4B, statistically indistinguishable from LASER).
- **On the paper's classification tasks, calibration comes close to LASER.** With GPT-J and the paper's prompts, a calibration of the answer options gets 93.2 vs LASER's 92.5 on Bias in Bios gender, 81.4 vs 81.4 on profession, and 59.9 vs 56.4 on FEVER, reproducing 97–100% of LASER's fixes on gender and FEVER.
- **Rare facts are most of the fixes because they are most of the facts.** Gains grow with how often a fact appears in the training data (GPT-J: +9.9, +14.9, +18.9 points from rare to common). Most fixed facts are rare only because most facts are rare.

Together: the weak directions hold useful, if unusual, information, and LASER's gains come from reordering outputs, mostly by removing a bias toward frequent outputs. Where a bias is the problem, calibration is a simple alternative.

## Hypotheses, predictions and tests

We treat the denoising reading as a set of testable hypotheses. For each, we wrote down what we should observe if it were true, then ran an intervention with a control designed to separate it from a simpler explanation. Every setting (edit, scale, temperature, τ) is chosen on a *select* half and scored once on a separate *report* half, with paired-bootstrap intervals.

| Hypothesis | If true, we should see | Test and control | Result |
|---|---|---|---|
| H1. LASER also helps vision transformers | An accuracy gain on held-out ImageNet images | 864 single-matrix edits on ViT-B/16; select/report split; paired bootstrap | No: best edit +0.04 [−0.08, +0.17]; also no gain on ResNet-50 and CLIP |
| H2. LASER's loss and perplexity gains reflect knowledge | No single temperature matches them | One fitted softmax temperature (changes no prediction) | One temperature matches all 720 edits |
| H3. Which directions are removed matters | LASER beats size-matched controls | Random subspaces (5 seeds); Frobenius-matched shrink | Beats random on 69 of 72 matrices; shrink ≈ LASER |
| H4. The strongest directions carry the most information | Replacing them by their average hurts as much as deleting them | Zero- vs mean-ablation (course staff's suggestion) | Mean-ablation recovers about 98% (ViT-B/16 and CLIP); the top direction is 94–99% constant |
| H5. The weak directions hold noise | Cutting them removes known noise and spares correct rare examples | CIFAR-10N memorized-label flip test (course staff's suggestion); CIFAR-100-LT rare classes; random cuts | LASER on W flips 16% ≈ random; cutting ΔW's tail flips 71.5% but costs rare classes 22 points |
| H6. LASER recovers answers the model had lost | Fixes include answers ranked far down | Rank of the true answer before the edit | 0% of answers beyond rank 100 fixed; 75% of rank-2 answers |
| H7. The language gain needs a weight change | No weight-free correction reproduces it | Average-habit cut; N/A-prompt calibration | 46–69% and 78–92% of LASER's gain |
| H8. Rare facts benefit most | A higher gain rate for rare facts | Gain within each frequency bin | Rare +9.9 vs common +18.9 points |

Most of these are interventional tests (ablations, edits and controls on the same model and data), and several are designed so that the simpler explanation and the denoising reading predict different outcomes (H2, H4, H5, H6, H7). The rest of the post gives the evidence for each row.

**How far the evidence goes.** We place each claim on a simple evidence ladder: observed, then shown causal by an intervention with a control, then explained by a mechanism, then shown to generalize.

| Claim | Observed | Causal (intervention + control) | Mechanism | Generalizes |
|---|---|---|---|---|
| LASER doesn't raise ViT ImageNet accuracy | ✓ | ✓ random, shrink, temperature controls | partly: loss gains are calibration | ✓ ViT-B/16, ResNet-50, CLIP ViT-B/32 (smaller sweep) |
| Strongest directions are mostly a constant | ✓ | ✓ zero vs mean ablation | ✓ bias-like output that survives LayerNorm | ✓ ViT-B/16, CLIP; Pythia-1.4B and GPT-J (one layer each) |
| ΔW's weak tail holds atypical examples | ✓ | ✓ random cuts, size-matched shrink | partly: rare classes and wrong labels share the tail | two datasets, one architecture |
| Language gains are mostly reordering near-misses | ✓ | ✓ weight-free calibrations reproduce most of the gain | ✓ suppressing a frequency habit predicts which facts flip | GPT-J and Pythia, CounterFact and classification tasks |

The main gaps are in the last column for vision: the no-gain result holds across three architectures, but the fine-tuning-update results (rare classes, wrong labels) use ViT-B/16 only, and distribution shift (ImageNet-V2, -R, -Sketch) was planned but not run.

## Background and setup

**Why "noise" is testable.** If LASER removes noise, three things should follow: planted noise should be removed, the facts it fixes should include ones the model had *lost* (answers ranked far down), and a correction that only removes a global bias should not match it. We test each.

**Edits.** Each edit changes one matrix and is chosen on held-out data. We compare LASER (`top`: keep the *k* strongest directions) with same-size controls: **shrink** (scale *W* so its Frobenius norm equals LASER's, keeping every direction; by Eckart–Young <d-cite key="eckart1936approximation"></d-cite> the norm of the rank-*k* approximation is √(Σ<sub>i≤k</sub>σ<sub>i</sub>²)), **random** (project onto a random *k*-dimensional input subspace) and **bottom** (keep only what LASER deletes). For fine-tuned vision models we also edit the update Δ*W* = *W*<sub>fine-tuned</sub> − *W*<sub>pretrained</sub>: keep its top-*r* directions, *r* random directions, or scale it, *W*<sub>pretrained</sub> + *c*·Δ*W* <d-cite key="wortsman2022wise"></d-cite>.

**Bias corrections.** *Temperature scaling* divides logits by one number fitted on held-out data <d-cite key="guo2017calibration"></d-cite>; it can change loss and calibration but never a prediction. *Logit adjustment* subtracts τ·log(class frequency) from each class score <d-cite key="menon2021logit"></d-cite>. Its language analogue, which we call the **average-habit cut**, subtracts τ·log *p̄* (equivalently, divides the probabilities by *p̄*<sup>τ</sup>), where *p̄* is the model's average next-token distribution over held-out prompts. A sharper variant, **N/A-prompt calibration**, takes *p̄* from the same prompt template with a content-free "N/A" subject; it is contextual calibration <d-cite key="zhao2021calibrate"></d-cite> <d-cite key="holtzman2021surface"></d-cite>.

**Protocol.** Every evaluation set is split once into a *select* half, where edits, scales, temperatures and τ are chosen, and a *report* half, where results are measured once. Differences come with 95% paired-bootstrap intervals (2,000 resamples) <d-cite key="efron1979bootstrap"></d-cite>: the same resampled examples are scored for both methods, so shared easy and hard examples cancel.

**Models and data.** Vision: ViT-B/16 (`timm` `augreg2_in21k_ft_in1k`) <d-cite key="dosovitskiy2021vit"></d-cite> on the full ImageNet validation set (25,000 select / 25,000 report); fine-tuned for 10 epochs (AdamW, learning rate 5·10<sup>−5</sup>) on CIFAR-100-LT <d-cite key="cui2019classbalanced"></d-cite> (500 down to 5 training images per class; test set grouped into common >100, medium 20–100 and rare <20) and on CIFAR-10N <d-cite key="wei2022learning"></d-cite>. For generality, also ResNet-50 (`timm` `resnet50.a1_in1k`) <d-cite key="he2016deep"></d-cite> and CLIP ViT-B/32 (OpenAI weights, zero-shot with the standard ImageNet prompts) <d-cite key="radford2021learning"></d-cite>. Language: GPT-J-6B <d-cite key="wang2021gptj"></d-cite> and Pythia 1.4B, 6.9B and 12B <d-cite key="biderman2023pythia"></d-cite> on 8,000 CounterFact facts <d-cite key="meng2022rome"></d-cite>; top-1 accuracy (the paper's "fact recall") is the share of facts whose true object's first token is the model's top prediction, among GPT-J's 50,400-token vocabulary. Fact frequency is the number of Pile <d-cite key="gao2020pile"></d-cite> documents in which subject and object co-occur, counted with infini-gram <d-cite key="liu2024infinigram"></d-cite> and binned as in the paper (<50, 50–1,000, >1,000). Code: `github.com/akashdeepgnyc/laser-vision`.

## Vision: ImageNet accuracy stays about the same

We applied every edit type to each of the 72 matrices of ViT-B/16 (attention query, key, value and output, MLP input and output, in 12 blocks) at five sizes (keep 50, 20, 10, 5 and 1%), chose on 25,000 ImageNet validation images and reported on the other 25,000.

- **No accuracy gain.** The best LASER edit chosen on select changes report accuracy by +0.04 [−0.08, +0.17]; the best same-size shrink by −0.04. The largest report gain of all 864 edits is +0.10.
- **Loss gains are calibration.** Some edits to the last block's MLP lower the cross-entropy loss and the calibration error (ECE 9.0% → about 3% on a 2,000-image pilot), but none of 720 edits lowers the loss more than a single fitted softmax temperature, which changes no prediction. A temperature can therefore explain loss and perplexity gains, but not accuracy gains <d-cite key="guo2017calibration"></d-cite>. The model is slightly underconfident (fitted *T* = 0.82 < 1 sharpens its outputs; loss 0.693 → 0.613), and shrinking the last MLP sharpens its outputs in the same way.
- **Most directions look like noise by a statistical test, yet cutting them doesn't help.** A spectrum atlas of all 72 matrices shows that training lifts only 4–16% of each matrix's singular values above the Gavish–Donoho optimal hard threshold for noise <d-cite key="gavish2014optimal"></d-cite>; query and key matrices are the most structured (15–16%), attention outputs the least (4%). If the rest were noise, removing it should be harmless or helpful; it is neither.
- **Cuts don't compose.** Cutting every matrix to 20% of its rank drops accuracy to chance (0.2%): errors compound with depth, with the largest drops at early MLP cuts. Only query and key matrices tolerate it (the first 21 cuts, almost all query and key, cost 1.4 points).
- **The choice of directions matters.** LASER beats a random subspace of the same size on 69 of 72 matrices at keep 10% (mean −1.00 vs −3.15 points) and 61 of 72 at keep 1%. So LASER's directions are not arbitrary; removing the others doesn't help.

**Other architectures.** We ran a smaller version of the sweep on a convolutional network and on a contrastively trained vision transformer: every matrix (for ResNet-50, each convolution reshaped to output × input·kernel, plus the classifier), keep 10% and 1%, LASER and same-size shrink, random subspaces at keep 1%; chosen on 5,000 select images and reported on 10,000 report images.

| ImageNet, report half (10,000 images) | unedited | best LASER edit (chosen on select) | best shrink | LASER edits better on select | LASER beats random (keep 1%) |
|---|---|---|---|---|---|
| ResNet-50 (98 LASER edits) | 80.31 | −0.92 [−1.33, −0.55] | −0.03 [−0.14, +0.07] | 0 of 98 | 40 of 49 (3 seeds) |
| CLIP ViT-B/32, zero-shot (144 LASER edits) | 62.45 | −0.03 [−0.34, +0.28] | +0.21 [−0.15, +0.56] | 0 of 144 | 68 of 72 (3 seeds) |

The ViT-B/16 picture holds: no LASER edit improves accuracy on the select half of either model, LASER's directions still beat random ones, and loss gains are again calibration: ResNet-50 is overconfident (fitted *T* = 1.23 > 1 softens its outputs; select loss 0.909 → 0.860), and the temperature lowers the loss more than 195 of 196 edits (the exception, a shrink in the last block, wins by 0.001 and lowers accuracy). CLIP is already almost calibrated (*T* = 0.96, ECE 3.1%), and 1 of 288 edits beats the temperature on loss; it is the best shrink above, whose report gain is not significant. In CLIP the query and key matrices are again the most tolerant (keeping 1% costs 2.9 and 3.5 points on average, the MLP matrices about 22).

## Vision: the strongest directions are mostly constant

Following the course staff's suggestion, we asked what the *strongest* directions carry. Instead of deleting the top-*k* directions of an MLP matrix (zero-ablation), we replaced their output by its average over the data (mean-ablation) <d-cite key="sun2024massive"></d-cite>:

| ImageNet report half (unedited 85.25), top-1 direction | delete it | replace by its mean | share of its output that is constant |
|---|---|---|---|
| block 8 MLP-in | 71.1 | 85.2 | 0.94 |
| block 9 MLP-in | 56.5 | 85.1 | 0.96 |
| block 10 MLP-in | 63.9 | 85.2 | 0.95 |
| block 0 MLP-out | 79.2 | 85.2 | 0.97 |

Mean-ablation recovers about 98% of what deletion loses. The directions whose deletion is catastrophic write a nearly constant vector for every image: they act as biases, like the massive activations of language models <d-cite key="sun2024massive"></d-cite> and the register-like tokens of vision transformers <d-cite key="darcet2024registers"></d-cite>. "Strongest" therefore does not mean "most informative". Over all 12 blocks, deleting the top direction of the first MLP matrix costs 5.5 points on average (85.25 → 79.75) while mean-ablating it costs 0.1 (85.13).

This also explains an asymmetry from our midterm pilot: removing the 7 strongest directions of block 9's first MLP matrix (fc1) dropped accuracy to 57.5%, while doing the same in its second matrix (fc2) left it at 83.0%. We had guessed that the following LayerNorm removes such a constant. It doesn't: LayerNorm subtracts each token's own mean across its features and rescales, so a vector shared by all tokens passes through. The deciding factor is which matrix carries the constant, and that varies by block (fc1 in blocks 8–10, fc2 in blocks 0, 1 and 7).

**The same in CLIP.** In CLIP ViT-B/32 (report half, 10,000 images, unedited 62.45), the top direction of the first MLP matrix is 97% constant on average over the 12 blocks. Deleting it costs 32.7 points (→ 29.7); replacing it by its mean costs 0.6 (→ 61.9), recovering 98% of the loss, as in ViT-B/16. In the second MLP matrix the top direction is less constant (61%), and deleting it costs only 1.4 points.

## Vision: the update's weak tail holds rare classes

If weak directions were noise, deleting them should not matter for any class; if they hold detail learned from few examples, rare classes should suffer most. On ViT-B/16 fine-tuned on CIFAR-100-LT, every way of cutting one MLP matrix hurts rare classes three to five times more than common ones (LASER keeping 1%: −7.7 points on rare, −2.0 on common, mean over 24 matrices), and none of 216 single edits improves rare classes, as compression studies predict <d-cite key="hooker2019compressed"></d-cite>.

The fine-tuning update Δ*W* makes this sharper. It is small (5% of the size of *W*) but not low-rank: 90% of its size needs about a quarter of its directions.

| keeping the update… | all | common | medium | rare |
|---|---|---|---|---|
| all of it (fine-tuned model) | 78.8 | 93.6 | 80.3 | 59.7 |
| strongest 64 directions | 71.4 | **94.3** | 77.1 | **37.9** |
| all directions, scaled to the same size | 81.1 | 94.1 | 82.6 | 64.1 |
| 64 random directions | 8.3 | 8.1 | 10.9 | 5.6 |

Common classes live in the update's strong directions, rare classes in its weak tail. For example, a sunflower test image (11 training images) that the fine-tuned model classifies correctly becomes "poppy" when only the top 64 directions are kept; of the rare-class test images the full update gets right, 308 are lost this way (report half).

{% include figure.liquid path="assets/img/2026-12-15-ag8546-laser-vision/lt_tail_example1.png" class="img-fluid" %}
<div class="caption">CIFAR-100-LT test image #7616, sunflower (11 training images): correct with the full fine-tuning update, "poppy" with only its top 64 directions, correct again after shrinking the update and adjusting logits.</div>

## Vision: and memorized wrong labels

On CIFAR-10N "worse" labels, about 40% of training labels are wrong human annotations <d-cite key="wei2022learning"></d-cite>, and we know which. This is the one setting where "noise" is not an interpretation, so the staff suggested it as a direct test. After 10 epochs, the fine-tuned ViT reproduces 95.8% of the wrong labels on its training images: it has memorized them <d-cite key="zhang2017understanding"></d-cite> <d-cite key="arpit2017closer"></d-cite>. We counted how many of these memorized wrong labels an edit flips back to the true class (mean of 3 seeds):

| edit | memorized wrong labels flipped back | clean test accuracy |
|---|---|---|
| fine-tuned model | 0% | 74.1 |
| best LASER edit on one weight matrix | about 16% | — |
| pretrained + top-16 directions of Δ*W* | **71.5%** | **88.2** |
| pretrained + 16 random directions of Δ*W* (seed 0) | 17% (model destroyed) | 19.5 |
| epoch-2 checkpoint (early stopping) | 78.5% | 90.5 |

LASER on the weights does not remove the known noise, and a random subspace of the same size flips more memorized labels than LASER on 31 of 36 edits. Cutting the *update* to its strongest directions does remove most of it, much as early stopping does <d-cite key="li2020gradient"></d-cite>. With milder noise ("aggregate" labels, 9% wrong), the same cut flips 30% and raises test accuracy from 95.7 to 96.4.

{% include figure.liquid path="assets/img/2026-12-15-ag8546-laser-vision/c10n_example1.png" class="img-fluid" %}
<div class="caption">CIFAR-10N training image #36212, a cat labeled "frog". The fine-tuned model and LASER both say frog (100%); keeping the top 16 directions of the update says cat (93%).</div>

So the weak tail of the update holds **atypical examples**: rare classes when the atypical examples are correct, wrong labels when they are mislabeled. Whether cutting it helps depends on which of the two they are, so "unusual examples" describes it better than "noise".

## Vision: what helps is correcting the bias

If the problem on long-tailed data is a bias toward frequent classes rather than noise, a bias correction should help more than cutting. Mean of 3 seeds, report half:

| CIFAR-100-LT, ViT-B/16 | all | rare |
|---|---|---|
| pretrained weights, new head only (one seed, select half) | 3.9 | 3.4 |
| full fine-tune | 79.5 | 61.5 |
| best single-matrix cut (LASER, prune or shrink; 216 tried, one seed) | ≈ fine-tuned | no significant gain |
| + logit adjustment | 84.9 | 80.1 |
| + shrink the update (*c* = 0.7–0.8) and logit adjustment | 85.5 | 80.7 |
| pull toward the pretrained weights while training (L2-SP) + logit adjustment | **86.5** | **82.7** |

The pretrained weights with only a new head cannot name CIFAR classes (that head was trained alongside the fine-tuned weights, so this is not a linear probe). No single-matrix cut helps rare classes. Logit adjustment does most of the work <d-cite key="menon2021logit"></d-cite> <d-cite key="kang2020decoupling"></d-cite>. Shrinking the whole update toward the pretrained weights, as in WiSE-FT <d-cite key="wortsman2022wise"></d-cite>, adds a little. Pulling toward the pretrained weights during training <d-cite key="li2018explicit"></d-cite> is best, and then the best shrink factor is 1: nothing is left to shrink. The best factor tracks how far the update went (Appendix C).

Shrinking does not forget the rare training images (their training accuracy stays at 98–100%). It rebalances: common classes lose excess margin, and rare test images move toward their own class and away from frequent look-alikes. For instance, a whale (6 training images) that the fine-tuned model calls "dolphin" (66%) is called "whale" after shrinking and logit adjustment.

{% include figure.liquid path="assets/img/2026-12-15-ag8546-laser-vision/lt_fix_example1.png" class="img-fluid" %}
<div class="caption">CIFAR-100-LT test image #1974, whale (6 training images): "dolphin" as fine-tuned and with the update's top 64 directions; "whale" after shrinking the update and adjusting logits.</div>

## Language: LASER replicates

The vision results raised the question of whether our code reproduces the paper's language result at all. It does.

| CounterFact, report half (4,000 facts) | edit | unedited | LASER |
|---|---|---|---|
| Pythia-1.4B | layer 23 MLP-in, keep 10% | 10.1 | 19.0 |
| Pythia-6.9B | layer 31 MLP-in, keep 1% | 13.5 | 23.5 |
| Pythia-12B | layer 35 MLP-in, keep 1% | 12.7 | 24.2 |
| **GPT-J** | **layer 27 MLP-in, keep 1% (the paper's edit)** | **13.1** | **25.9** |

The paper reports 13.1 → 24.0 for GPT-J. At every size the best edit is the last layer's first MLP matrix. The effect is direction-specific: on Pythia-1.4B a same-size shrink gives 8.0%, a random subspace 1.5% and the weakest directions alone 1.2%, and no temperature can change recall.

## Language: every fix is a near-miss

If LASER recovered knowledge that noise had buried, it should fix facts whose answer the model ranks far down. We grouped facts by the rank of the true answer *before* the edit, among all tokens of the vocabulary (50,400 for GPT-J, about 50,000 for Pythia):

| rank of the true answer before LASER | Pythia-1.4B: fixed | GPT-J: fixed |
|---|---|---|
| 1st (already right) | 6.2% break | 3.8% break |
| 2nd | 76.7% | 74.7% |
| 3rd–10th | 23.5% | 28.3% |
| 11th–100th | 0.6% | 0.5% |
| beyond 100th | **0%** | **0%** |

The same holds at 6.9B and 12B. Of the rare facts LASER fixes, 98% (Pythia) and 99% (GPT-J) were already in the top 10; of the rare facts ranked beyond 100, it fixes 0 of 819 and 0 of 641.

What sits above the near-misses is usually a function word: for 83% (Pythia-1.4B) and 78% (GPT-J) of facts ranked 2nd, the top answer was a word like " the". Two examples, with the next-token probabilities:

- *"Kae Araki is a citizen of"* (GPT-J): before, " the" 48% and " Japan" 2nd at 23%; after LASER, Japan 1st at 68%.
- *"Ger van Elk spoke the language"* (GPT-J): " Dutch" is ranked 135th before and 145th after. It stays far down.

Across the whole vocabulary, LASER pushes probability away from tokens the model favours after every prompt (Pythia-1.4B: Spearman −0.69 between a token's average log-probability and its change). The share of facts whose top answer is a function word falls from 75% to 24% (Pythia-1.4B) and from 70% to 20% (GPT-J). On Pythia, the true answer's probability barely changes (4.9% → 5.4%): the competitor falls. On GPT-J it also rises (7.2% → 14.0%), so the paper's edit both removes the habit and sharpens the answer. This matches the paper's own observation that the unedited model "often responds with common words" <d-cite key="sharma2024laser"></d-cite>, and the view that MLP layers promote and suppress tokens in vocabulary space <d-cite key="geva2022transformer"></d-cite> <d-cite key="geva2023dissecting"></d-cite>.

## Language: a weight-free correction gets most of it

If the gain is mostly a frequency habit being removed, removing the habit directly, without touching any weight, should reproduce much of it. The average-habit cut scores each token by log *p* − τ·log *p̄*, with *p̄* the average next-token distribution over the select-half prompts and τ chosen there (τ = 0.4 for every model). No report-half prompt or label enters *p̄* or τ, the same rule LASER follows (its layer and rank are also chosen on the select half), and *p̄* uses no answers at all. N/A-prompt calibration needs even less: only the template, filled with "N/A". We use these corrections as a diagnosis, not as a proposed replacement for LASER: if a correction that only removes a frequency habit reproduces most of LASER's gain, the gain looks more like removing a habit than removing noise.

| report half, top-1 accuracy % | unedited | average-habit cut (no weight change) | LASER | share of LASER's gain | LASER − average-habit cut [95% CI] |
|---|---|---|---|---|---|
| Pythia-1.4B | 10.1 | 16.2 | 19.0 | 69% | +2.8 [2.0, 3.6] |
| Pythia-6.9B | 13.5 | 18.8 | 23.5 | 53% | +4.7 [3.9, 5.4] |
| Pythia-12B | 12.7 | 18.5 | 24.2 | 50% | +5.7 [4.9, 6.5] |
| GPT-J | 13.1 | 19.0 | 25.9 | 46% | +7.0 [6.1, 7.9] |

The two corrections fix the same facts: 83% (Pythia-1.4B) and 93% (GPT-J) of the average-habit cut's fixes are also LASER's fixes, and applying the average-habit cut on top of LASER adds nothing (+0.25 [−0.07, 0.60] on Pythia-1.4B; τ = 0 is chosen for GPT-J). Fact by fact on GPT-J:

| GPT-J | unedited | average-habit cut | LASER |
|---|---|---|---|
| Desmond O'Malley → Ireland | 2nd (19%), " the" 1st | 1st (28%) | 1st (72%) |
| Vermont Route 108 → Vermont | 7th (2%) | 2nd (" Windsor" 1st) | 1st (13%) |
| Gabriel Piemonte → Boston | 125th | 470th | 87th |
| Ger van Elk → Dutch | 135th | 470th | 145th |

Both corrections promote near-misses over habitual words. Neither rescues an answer that started far down; the fixed discount even pushes such answers deeper, because dividing by a small average probability also lifts rare, irrelevant tokens. LASER's remaining advantage is that its correction depends on the prompt: it avoids some of the average-habit cut's mistakes (" Windsor") and, on GPT-J, sharpens the answer. Both also break the same kind of fact: answers that are themselves common words, such as " English", lose to the discount.

**A smarter correction.** A single average habit cannot tell that " English" is a fine answer to "The native language of … is". Computing the habit per prompt template instead, by filling each template with the content-free subject "N/A" (contextual calibration <d-cite key="zhao2021calibrate"></d-cite>, which we call N/A-prompt calibration), recovers far more:

| report half, top-1 accuracy % | unedited | global habit | N/A-prompt calibration | LASER | calibration − LASER [95% CI] |
|---|---|---|---|---|---|
| Pythia-1.4B | 10.0 | 15.5 | 18.2 | 18.9 | −0.7 [−1.6, +0.3] |
| GPT-J | 13.1 | 19.0 | 23.1 | 25.9 | −2.8 [−3.8, −1.9] |

On Pythia-1.4B the calibration is statistically indistinguishable from LASER (92% of its gain); on GPT-J it recovers 78%. Restricting any correction to the model's top 10 tokens changes little. The calibration fixes partly different facts (on GPT-J, 331 of its 460 fixes are LASER's) and breaks a few more (60 vs 20), so the two are close in effect rather than identical. (The global habit gives 15.5 here and 16.2 in the earlier run on Pythia-1.4B, from a slightly different prior estimate and τ grid.)

## Language: rare facts in count, not in rate

The paper reports that facts recovered by LASER are mostly infrequent in the training data. We measured the gain in each of the paper's frequency bins:

| gain in top-1 accuracy, points [95% CI] | rare (<50) | medium (50–1,000) | common (>1,000) |
|---|---|---|---|
| Pythia-1.4B | +7.1 [5.9, 8.2] | +9.7 [7.9, 11.6] | +13.8 [10.9, 16.7] |
| Pythia-6.9B | +8.6 | +9.7 | +15.7 |
| Pythia-12B | +8.6 [7.4, 10.0] | +12.9 | +18.8 [15.6, 22.3] |
| GPT-J | +9.9 [8.6, 11.2] | +14.9 | +18.9 [15.9, 22.2] |

The gain *grows* with frequency, and the relative gain is not largest for rare facts either (GPT-J: ×1.95, ×2.19, ×1.78). Both readings are consistent with the paper's observation, because they answer different questions. In **count**, many fixed facts are rare (223 of 527 GPT-J fixes), simply because rare facts are the largest group. In **rate**, common facts are helped more, because they are more often near-misses (previous sections). This links LASER to the broader finding that language models struggle to learn facts that are rare in pretraining <d-cite key="kandpal2023large"></d-cite> <d-cite key="razeghi2022impact"></d-cite>: LASER does not change that.

## Language: the paper's classification tasks

The paper's largest gains are on classification tasks with a fixed set of answers <d-cite key="dearteaga2019bias"></d-cite> <d-cite key="thorne2018fever"></d-cite>. If LASER mostly corrects a bias toward some outputs, a standard calibration of the answer options should compete with it there. With GPT-J, the paper's prompts and the paper's protocol (20% select, 80% report), we compare the best single LASER edit on select, the paper's own edit, and two weight-free corrections: the label prior over select prompts, and contextual calibration with content-free inputs <d-cite key="zhao2021calibrate"></d-cite>.

| GPT-J, report accuracy | unedited | best calibration (no weight change) | LASER (best on select) | LASER (paper's edit) | paper: unedited → LASER |
|---|---|---|---|---|---|
| Bios Gender (31,714) | 74.4 (answers "male" 78%) | **93.2** | 92.5 | 67.6 | 70.9 → 97.5 |
| Bios Profession (15,379) | 75.3 | **81.4** | **81.4** | 81.4 | 75.6 → 82.1 |
| FEVER (10,469) | 50.4 (answers "false" 99%) | **59.9** | 56.4 | 53.9 | 50.2 → 56.2 |

Our unedited and LASER numbers match the paper on profession and FEVER. On all three tasks, calibration matches or beats LASER: on gender it gets 104% of LASER's gain and 97% of LASER's fixes need no weight change; on profession the two are tied (−0.07 [−0.54, +0.42]); on FEVER the label prior beats LASER by 3.5 points [2.5, 4.5] and reproduces 100% of its fixes. Combining both helps a little more (gender 96.4, profession 82.9, FEVER 60.5). On these tasks LASER mostly corrects the model's label prior. One result does not reproduce: with our prompts, the paper's own gender edit (layer 14) lowers accuracy to 67.6, while layer 19 reaches 92.5 (the paper reports 97.5), which suggests sensitivity to prompt wording or answer scoring. A preliminary run on Pythia-1.4B showed the same pattern (gender: calibration 71.5, LASER 60.2).

## Language: the strongest direction is also mostly constant

We ran the vision mean-ablation test in a language model too. On Pythia-1.4B, in the matrix LASER edits (layer 23 MLP-in; `llm_mean_ablate.py`, report half), the top direction's output is 75% constant. Deleting it drops top-1 accuracy from 10.0% to 1.3%. Replacing it with one average over all tokens does not help (1.0%), because language models put massive activations on the first token <d-cite key="sun2024massive"></d-cite>; replacing it with its average *at each token position* recovers most of it (8.0%; the change in the true answer's log-probability shrinks from −1.46 to −0.08). Replacing the top 7 directions with per-position averages gives 11.2%, slightly above the unedited model. In GPT-J, in the paper's matrix (layer 27 MLP-in, `llm_mean_ablate.py`), the top direction is 85% constant. Deleting it drops top-1 accuracy from 13.1% to 0.03%; replacing it with one average over all tokens gives 5.0% and removes most of the damage to the true answer's log-probability (change −7.38 → −0.86); we did not run per-position averages on GPT-J. So in vision and language models alike the strongest direction is mostly a constant offset, position-dependent in the language models.

## Discussion

**What LASER's weak directions hold.** In our settings, the weak directions behaved less like noise than like a store of unusual or habit-related information. In vision transformers, the weak directions of the fine-tuning update hold rare classes and memorized mislabeled examples, and LASER on the weights removes neither selectively. In language models, removing them in the last MLP pushes down tokens the model favours after any prompt, and the facts it fixes are the ones the model nearly had.

**How this fits with the paper.** Our results agree with the paper's observations and suggest a different mechanism for them. The paper noted that the unedited model "often responds with common words" and that LASER's fixed facts are often rare; both hold in our data. What changes is the reading: LASER reorders near-misses by suppressing a frequency habit, so most of its gain is available from a weight-free calibration (78–92% on CounterFact, all of it on the paper's classification tasks), and rare facts are frequent among the fixes in count but not in rate. On GPT-J, LASER still does somewhat more on CounterFact (it also sharpens the true answer), and understanding that remaining part is open.

**How the project evolved.** At the midterm we had a 2,000-image pilot on three blocks: no accuracy gain, a loss drop for every edit type, and an fc1/fc2 asymmetry. Following the course staff's feedback, we scaled to the full ImageNet split with random controls over several seeds, added temperature and size-matched controls, replaced deletion by mean-ablation, and added the CIFAR-10N flip test; we also corrected the midterm's "overconfident" to *underconfident*. The vision null result made us check that our code reproduced the paper in language, which it did. Looking at *what* changed in Pythia, the true answer's probability barely moved while " the" collapsed; that suggested the average-habit cut, which then predicted the near-miss pattern and the count-versus-rate result.

**Credit.** Suggested by the course staff: running on the full ImageNet split with controls (temperature scaling, size-matched scaling, random subspaces over several seeds), stating the calibration point precisely, mean- versus zero-ablation of the strongest components, and the CIFAR-10N memorized-label test. Our own: the fine-tuning-update (Δ*W*) analysis, the CIFAR-100-LT rare-class study and bias corrections, the update-size and LoRA study, and the language work (replication, rank analysis, average-habit cut, frequency analysis, classification tasks and the language mean-ablation).

**Practical points.** Compare loss gains from weight edits with a fitted temperature, and accuracy gains with a calibration baseline. Report per-class accuracy, not only the average: on imbalanced data, a shift toward frequent labels can raise accuracy while hurting most classes. After fine-tuning on imbalanced data, adjust logits and regularize toward the pretrained weights.

**Related work.** Low-rank edits of the fine-tuning update connect to model merging and task vectors, which also trim or rescale the update <d-cite key="ilharco2023editing"></d-cite> <d-cite key="yadav2023ties"></d-cite> <d-cite key="yu2024dare"></d-cite>; our results suggest that trimming the update's weak tail removes atypical examples, for better (wrong labels) or worse (rare classes). Our rank analysis reads the model's ranking of answers at the output, in the spirit of the logit lens <d-cite key="nostalgebraist2020logitlens"></d-cite>. Temperature scaling descends from Platt scaling <d-cite key="platt1999probabilistic"></d-cite>.

**Limitations.** The fine-tuning-update results use one vision architecture (ViT-B/16), and the ResNet-50 and CLIP sweeps are smaller (two sizes, three random seeds, 5,000/10,000 images); first-token accuracy only on CounterFact; the paper's Bios Gender edit does not reproduce with our prompts; Pile co-occurrence counts can undercount facts whose names vary; three seeds for the vision fine-tuning results; the language mean-ablation covers one layer per model, with per-position averages on Pythia-1.4B only.

## Further directions

- **Prompt sensitivity on Bios Gender:** find why the paper's own edit (layer 14) hurts with our prompts while layer 19 works.
- **The part calibration misses on GPT-J:** LASER also sharpens the true answer (Ireland 19% → 72%); explaining that remaining 22% of the CounterFact gain is open.
- **Multi-token answers** on the paper's other datasets (HotpotQA, TruthfulQA, BIG-bench), scoring whole answers and calibrating each answer option.
- **Known noise in language:** fine-tune on facts with 40% of answers corrupted and test whether LASER, or a cut of the update, restores the true answers, as CIFAR-10N does for vision.
- **Mean-ablation at other layers,** and per-position averages on GPT-J.
- **Robustness and generality in vision:** distribution shift (ImageNet-V2, -R, -Sketch), and the fine-tuning-update analysis on ResNet-50 and CLIP.
- **What the weak directions predict on their own,** an analogue of the paper's Figure 5, and whether a fact once fixed stays fixed as the cut deepens.

## Appendix

### A. Where cutting hurts in ViT-B/16

{% include figure.liquid path="assets/img/2026-12-15-ag8546-laser-vision/fig2_vit_heatmap.png" class="img-fluid" %}
<div class="caption">ImageNet accuracy change when keeping 1% of one matrix, by block and matrix type (2,000-image pilot), for LASER, pruning to the same parameter count and shrinking to the same size.</div>

Attention matrices are robust: keeping 7 of 768 directions of any query, key, value or attention-output matrix costs 0.2–2.7 points. The first block's MLP is critical (29–32 points). Same-size controls on the full split: edits that improve both halves are 12 of 360 for LASER, 18 of 360 for shrink and 0 of 144 for random subspaces (mean report change −1.16, −0.49 and −3.51 points).

### B. More on the fine-tuning update

The update is low-rank in the first and last blocks (10% and 17% of directions hold 90% of its size) and highest-rank in blocks 5–9 (31–36%). It reuses the pretrained matrix's strong output directions (2.1× chance on average). Its size grows until epoch 4 and its shape is fixed afterwards, when rare-class accuracy stops improving while training loss keeps falling. Cutting it to its top 64 directions lowers rare-class *training* accuracy from 100% to 86.6%: the weak directions store the rare training images.

### C. Update size and LoRA

The benefit of shrinking tracks how large the update is. With LoRA <d-cite key="hu2022lora"></d-cite> at learning rate 10<sup>−3</sup> (seed 0, report half, all / rare):

| LoRA rank | as trained | shrink only (best *c*) | shrink + logit adjustment |
|---|---|---|---|
| 4 | 82.2 / 66.3 | 83.8 / 70.1 (0.7) | 88.3 / 86.1 |
| 16 | 79.1 / 60.1 | 83.5 / 71.1 (0.4) | 87.8 / 84.9 |
| 64 | 69.6 / 44.2 | 82.1 / 68.7 (0.3) | 85.8 / 82.5 |

The larger the update, the more shrinking helps and the smaller the best *c*. At learning rate 5·10<sup>−5</sup> (3 seeds) the LoRA updates are small, shrinking adds nothing, and the best *c* is about 1. Shrinking corrects an oversized update; it is not about low-rank versus high-rank directions.

### D. Reproducibility

Scripts in the repository: `sweep.py`, `temperature.py` and `imagenet_full_report.py` (ImageNet edits and calibration; `rc_report.py`, `rc_temperature.py` and `slurm/rc_*.sbatch` for ResNet-50 and CLIP), `mean_ablate.py`, `finetune_lt.py`, `delta_w.py`, `interpolate.py` (shrink, logit adjustment, bootstrap), `noisy_flip.py` (CIFAR-10N), `vision_examples.py`, `llm_laser.py`, `llm_logitadj.py`, `llm_rank.py`, `llm_rare.py`, `llm_vocab.py`, `llm_examples.py`, `llm_rows.py`, `llm_tasks.py`, `llm_habit.py`, `llm_mean_ablate.py` (with `slurm/lm_meanab.sbatch` for GPT-J) and `laser_demo.py` (one prompt, interactive). Every number comes from a file in `results/`.
