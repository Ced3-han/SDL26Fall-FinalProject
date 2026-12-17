---
layout: distill
title: "Which Notion of Complexity Governs Shortcut Learning?"
description: "We test whether complexity measures predict when a classifier's accuracy falls on conflicting shape-background images. CNN V-information and prequential MDL beat a simple baseline at the 50% crossing. The baseline wins at 60% and 70%."
date: 2026-12-15
future: true
tags: deep-learning shortcut-learning
categories: final-project

authors:
  - name: Evgenii Samutichev
    affiliations:
      name: NYU CSCI-GA.3033-134 (es6912)

bibliography: 2026-12-15-es6912-shortcut-learning.bib

toc:
  - name: Introduction
  - name: Problem Formulation
  - name: Experimental Results
    subsections:
      - name: Predicting the crossing
      - name: The same cue in two models
      - name: Changing the foreground
  - name: Waterbirds
  - name: Takeaways
  - name: Reproducibility appendix
---
## Introduction

**Shortcut learning** occurs when a model picks up a rule that works on its usual test data and breaks under different conditions<d-cite key="geirhos2020shortcut"></d-cite>. For example, a classifier that labels white animals as swans would misclassify a polar bear.<d-cite key="shah2020pitfalls"></d-cite>

Hermann et al.<d-cite key="hermann2024foundations"></d-cite> distinguish how predictive a feature is from how available it is to a learner: a feature can perfectly predict the label and still go unused if it is harder to learn than a competing shortcut. In our setup, a shape's outline is always a perfectly reliable predictor of its own label, but if a single average pixel value is just as reliable and far easier to pick up, a model may lean on that instead. Qiu et al. and LaBonte & Muthukumar<d-cite key="qiu2024complexity,labonte2026sgd"></d-cite> study this more directly, tracking how spurious correlations change which feature a model ends up relying on. We ask a narrower, measurable version of the same question: with the shapes held fixed, we control how often the background matches the shape in training and measure each background cue in isolation. Can sample complexity, raw image compression, $$\mathcal{V}$$-information, or prequential MDL predict the training match probability $$p_c$$ at which accuracy on conflict images first crosses below 50%?

## Problem Formulation

### The shape-on-background dataset

The label is the foreground shape: triangle, circle, or square. Each background family also encodes a class. For example, stripes use three typical orientations, one for each shape with slight variations. Let $$Y$$ be the shape class and $$B$$ the background class. We generate a match with probability $$p$$ and otherwise choose uniformly between the two mismatched backgrounds:
$$
\Pr_{D_p}(B=b \mid Y=y) =
\begin{cases}
p, & b=y, \\
(1-p)/2, & b\ne y.
\end{cases}
$$

At $$p=0$$ the background always disagrees with the shape, so it rules out the class it signals. At $$p=1/3$$, all three background classes are equally likely for any shape, so the shape and background classes are independent.

Choose a background family to see all nine pairings. The rows give the true shape; the columns give the shape that the background signals. The three diagonal cells match, and the other six conflict. The label comes from the shape, whose color is randomized. All nine pairings are shown once; their frequencies in the training data depend on $$p$$.

<div class="l-page">
  <iframe
    src="{{ '/assets/html/2026-12-15-es6912-shortcut-learning/dataset-explorer.html' | relative_url }}"
    title="Interactive shape-background dataset explorer"
    width="100%"
    height="515"
    style="border: 0;"
  ></iframe>
</div>

Let $$Z$$ be the composite image and $$f_p$$ the classifier trained on $$D_p$$, with the background family and training procedure fixed. Its **conflict accuracy** on $$D_0$$ is defined as
$$
A_{\mathrm{conf}}(p) = \Pr_{(Z,Y)\sim D_0}\!\left[f_p(Z)=Y\right].
$$

We estimate conflict accuracy at discrete values of $$p$$ and interpolate linearly between them. We define $$p_c$$ as the first downward crossing of 50% conflict accuracy, when such a crossing exists. We considered using chance level (1/3, for three balanced classes) instead, since falling below chance means the model is doing worse than random rather than merely less reliable. On our sweeps, though, blobs never falls below chance at all, and the other five crossings compress into a 0.04-wide band near $$p=0.9$$, too little spread to tell any measure apart from the baseline, so we kept 50% as the main cutoff. Our question is whether a complexity score computed from the background cue alone predicts $$p_c$$ for a held-out background family, with the foreground fixed. This gives us a common reference point for comparing the curves. Identifying which cue the model used would require a separate test.

### What was tested

1. **Can we predict the crossing?** For each of the six background families, we train a fresh CNN at each match probability and measure its conflict accuracy. Separately, we score each isolated background using the four measures below. For each measure, we fit a line from the score to $$p_c$$ on five families and predict the sixth. The baseline predicts the average crossing of those same five families without looking at their scores.
2. **Does the same cue affect different models differently?** We score every background family under both a CNN and a downsampled MLP, then retrain the full match-probability sweep with the MLP to check whether the predicted differences show up.
3. **What changes when we vary the shapes?** We keep the solid background fixed and compare the conflict curves for three sets of polygons.

### Complexity measures

Here $$X$$ denotes a cue in isolation, either the foreground shape or the background pattern, and $$Y$$ denotes the class that cue encodes. For the background-only probes, that class is $$B$$. Raw MDL describes $$X$$ itself; the other three measures describe how a learner predicts the class from $$X$$. Informally: sample complexity asks how many labeled examples a learner needs before it works; raw MDL asks how compressible the cue's pixels are, regardless of any learner; $$\mathcal{V}$$-information asks how much a specific model's accuracy improves when given the cue instead of nothing; and prequential MDL asks how many bits it costs to teach a learner the labels, one batch at a time.

#### Sample complexity

The smallest tested number of labeled examples per class at which a model reaches the target accuracy using the isolated cue<d-cite key="shalevshwartz2014understanding"></d-cite>.

$$
N^*(X) = \min \{ N : \text{acc}_N \ge \tau \}
$$

where $$\text{acc}_N$$ is the accuracy of a specified learning procedure after training on $$N$$ examples per class, and $$\tau$$ is the target accuracy. A smaller $$N^*$$ means that the learner needs fewer examples to reach the target. We sweep the training budget and report the smallest one at which a CNN trained from scratch reaches 90% accuracy.

#### Raw MDL (Kolmogorov complexity proxy)

The length of the image description under a fixed lossless code $$C$$:

$$
\text{MDL}_{\text{raw}}(X) = \ell\!\left(C(X)\right),
$$

where $$\ell$$ counts bits. The codec takes only the pixel data as input. We compute this as the size of the `zlib`-compressed image, in bits.

#### $$\mathcal{V}$$-information

For a specified model family $$\mathcal{V}$$, predictive $$\mathcal{V}$$-information is defined as<d-cite key="xu2020usable,an2024visual"></d-cite>:

$$
I_{\mathcal{V}}(X \to Y) = H_{\mathcal{V}}(Y) - H_{\mathcal{V}}(Y \mid X)
$$

$$
H_{\mathcal{V}}(Y) = \inf_{f \in \mathcal{V}} \mathbb{E}_{Y}\left[-\log_2 f(Y \mid \varnothing)\right]
$$

$$
H_{\mathcal{V}}(Y \mid X) = \inf_{f \in \mathcal{V}} \mathbb{E}_{X,Y}\left[-\log_2 f(Y \mid X)\right]
$$

This is the reduction in expected log loss achievable by giving a predictor from $$\mathcal{V}$$ access to the cue. We estimate both terms by training real models rather than assuming a closed-form bound, across four model families of increasing capacity: `linear`, `mlp`, `local_cnn` (restricted to a fixed central patch), and `full_cnn` (the production `SmallCNN`). $$H_{\mathcal{V}}(Y\mid X)$$ trains that model on the isolated cue with early stopping; $$H_{\mathcal{V}}(Y)$$ repeats the same procedure on a constant gray canvas, so it reflects only what that family can learn from the label frequencies alone, rather than an idealized $$\log_2 3$$ bits.

#### Prequential MDL

Prequential MDL measures how many bits it takes to encode the labels when the receiver already has the images and can learn from the labels revealed so far.<d-cite key="voita2020information"></d-cite> In the block form, the code length for block $$B_j$$ is

$$
L_j = -\sum_{i \in B_j} \log_2 P_{\theta_{j-1}}(y_i \mid x_i),
$$

where $$P_{\theta_{j-1}}$$ may depend only on labels from earlier blocks. The total code length is $$\sum_j L_j$$. The total depends on the probabilities assigned to the correct labels at each training budget. We train a fresh CNN on each successive prefix and sum its cross-entropy on the next block, in bits.

## Experimental Results

### Predicting the crossing

For each background family, we measure the cue on its own. Then we ask whether that score can tell us when a classifier trained on combined images starts getting conflict examples wrong more than half the time.

We train on each family at match probabilities from 0 to 1 in steps of 0.1, plus exact independence ($$p=1/3$$) and $$p=0.95$$, for eight epochs on 400 images per class, and test on 100 images per class at the same match probability and with forced disagreement. Before fitting the crossing predictions, we log-transform raw MDL, prequential MDL, and sample complexity; we use CNN $$\mathcal{V}$$-information directly.

{% include figure.liquid path="assets/img/2026-12-15-es6912-shortcut-learning/es6912-p-sweep.png" class="img-fluid rounded z-depth-1" alt="Six panels showing conflict accuracy by training match probability for each background family" caption="Figure 1: Circles show measured conflict accuracy; diamonds mark the interpolated crossings at 50% and 70%. The dotted vertical line marks the exact independence setting." %}

The orange diamonds in Figure 1 are the values of $$p_c$$ we try to predict. Checker crosses 50% first, at about **0.74**, and blobs crosses last, at about **0.94**. The purple diamonds show why changing the accuracy level can change the task: blobs crosses 70% near **0.40**, well before gradient at **0.84**, even though both reach 50% near the end of the grid.

**CNN $$\mathcal{V}$$-information gave the lowest prediction error for $$p_c$$:** its root mean squared error was **0.054**, against **0.091** for the mean baseline. Prequential MDL also beat the baseline at **0.074**. The mean baseline had the lowest error at 60% and 70%. We tested six families, one training-set size, and one seed per setting.

To make this concrete: holding out blobs, the baseline predicts its crossing by averaging the other five families' $$p_c$$, giving **0.809**, an error of 0.133 against the actual 0.942. Fitting $$\mathcal{V}$$-information on those same five families and reading off blobs' own isolated-cue score instead gives **0.974**, an error of 0.032. Blobs accounts for about half of $$\mathcal{V}$$-information's total improvement over the baseline; checker accounts for about a third more. The remaining four families are close enough together that the baseline is already a reasonable guess for them.

{% include figure.liquid path="assets/img/2026-12-15-es6912-shortcut-learning/es6912-predict-pc.png" class="img-fluid rounded z-depth-1" alt="Leave-one-family-out prediction errors for four complexity measures at three conflict-accuracy cutoffs" caption="Figure 2: Each dashed line is the error of predicting the mean crossing of the other families. A dot to its left beats that baseline." %}

### The same cue in two models

$$\mathcal{V}$$-information is defined relative to a model family, so it should change if we swap the model. We tested this directly, and across all six families rather than just two: before training any combined-image classifier, we computed $$\mathcal{V}$$-information for every background under the CNN and under a downsampled MLP, then retrained the same refined grid with the MLP to see whether the predicted differences showed up.

For solid, gradient, stripes, and checker, the two models gave nearly identical $$\mathcal{V}$$-information, between **1.36 and 1.59 bits**. For noise and blobs, the CNN's $$\mathcal{V}$$-information stayed high (**1.59** and **1.12**), but the MLP's collapsed to **0.05** and a negative estimate of **−0.03**. True $$\mathcal{V}$$-information cannot be negative; a negative estimate here means finite-sample noise pushed the measured value slightly below its theoretical floor of zero, consistent with the MLP extracting close to nothing from this cue. This predicts that the MLP should develop a shortcut on the first four families and fail to on the last two.

{% include figure.liquid path="assets/img/2026-12-15-es6912-shortcut-learning/es6912-architecture.png" class="img-fluid rounded z-depth-1" alt="Conflict accuracy for the CNN and MLP across all six background families" caption="Figure 3: full_cnn and mlp conflict accuracy across the same match-probability grid. The dashed line marks 50%." %}

That is what happened. On solid, gradient, stripes, and checker, both models' conflict accuracy fell below 50%, within $$p=0.43$$ to $$p=0.48$$ for the MLP. On noise and blobs, the MLP's conflict accuracy never fell below 50% at any tested $$p$$, staying in a 50-66% band throughout, while the CNN's fell to 0-46% on both. The two families the MLP failed to exploit are exactly the two its own $$\mathcal{V}$$-information had flagged in advance.

Fitting the leave-one-out $$p_c$$ regression under the MLP is only possible on the four families that cross 50% at all, and their crossings cluster between 0.43 and 0.48, a 0.05-wide range. With four points that close together, we do not trust the resulting measure ranking: the mean baseline, sample complexity, and both $$\mathcal{V}$$-information variants all land within a few hundredths of each other, and which one wins changes with the cutoff. The comparison changes both architecture and input resolution, so it does not isolate the effect of convolution specifically, but the qualitative split, which families get a shortcut at all, was predicted by $$\mathcal{V}$$-information before any combined-image training.

### Changing the foreground

The main experiment varies the background while holding the foreground fixed. Here we do the reverse, holding the background fixed and varying the foreground, to check whether the same pattern, a harder-to-learn cue producing an earlier shortcut, shows up on an independent axis. This is not another leave-one-out $$p_c$$ fit: with one background and four foreground conditions, there is no held-out family to predict. We use three sets of polygons on the original seven-point grid; as the number of sides increases, the outlines look more alike at 64 × 64 pixels.

{% include figure.liquid path="assets/img/2026-12-15-es6912-shortcut-learning/es6912-shape-complexity.png" class="img-fluid rounded z-depth-1" alt="Conflict accuracy falls faster for shape sets with more sides, and the prequential code length for the isolated shapes grows from 1,115 to 1,511 to 2,138 bits" caption="Figure 4: Left, conflict accuracy for the original shapes and the three polygon sets, paired with the same solid background. Right, the prequential code length for the isolated shapes in each set." %}

The original shapes (triangle, circle, square) and the easiest polygon set share two classes by side count, a 3-sided and a 4-sided shape, but the original's circle is replaced by a pentagon (5 sides); a circle has no vertex count of its own. Even with that overlap, the two settings have different code lengths (553 vs. 1,115 bits) and different curves: the original shapes stay above 50% through $$p=0.7$$ and cross around $$p=0.78$$, while the polygon set crosses between $$p=0$$ and $$p=0.5$$, around $$p=0.43$$. The two harder polygon sets started below 50% at $$p=0$$ and stayed there, so neither has an observed downward crossing. Code length increases monotonically from the original shapes through the three polygon sets, tracking how indistinguishable the shapes look.

The original shapes' crossing here (about $$p=0.78$$) differs from the solid family's crossing in Figure 1 (about $$p=0.86$$) because the two come from separately trained runs on different $$p$$-grids: Figure 1 uses the refined 0.1-step grid, while this comparison reuses the original seven-point grid so all four shape sets are trained the same way. Both use the same architecture, shapes, and background; the gap reflects training variance from a single seed, not a different setup.

We evaluated the models after training and varied the two cues in separate experiments. A joint predictor across foreground-background combinations and an analysis of learning order would require additional experiments.

## Waterbirds

The synthetic experiments use a generator we built, so the backgrounds are easy to isolate and the labels are exact. Waterbirds checks whether two specific findings hold on real photographs instead: that conflict accuracy falls as training correlation rises, and that CNN $$\mathcal{V}$$-information, the best synthetic predictor of $$p_c$$ at the 50% cutoff, ranks the background above the foreground attribute. With one real dataset, we cannot repeat the leave-one-out fit itself.

We repeat the conflict-accuracy comparison on Waterbirds, which pairs landbirds and waterbirds with land and water backgrounds.<d-cite key="sagawa2020distributionally"></d-cite> The two classes are landbird and waterbird; the background is land or water, giving four groups.

{% include figure.liquid path="assets/img/2026-12-15-es6912-shortcut-learning/es6912-waterbirds-groups.png" class="img-fluid rounded z-depth-1" alt="Two example photos from each of the four Waterbirds groups: landbird on land, landbird on water, waterbird on land, waterbird on water" caption="Figure 5: Two photos from each of the four Waterbirds groups, resized to 64×64 as used in training. Unlike the synthetic dataset, bird and background are not independently controllable; these are naturally occurring photographs." %}

We vary how often bird type and background place agree in training by drawing with replacement from the four bird-background groups. Training draws come from the source training split; test draws come from the source test split. At each $$p$$, we train on 300 draws per bird class and evaluate on 80 draws per class in each test set. The conflict sample is held fixed across the sweep. We test match probabilities on both sides of $$p=0.5$$, the independence point for two classes.

On the fixed conflict sample, bird classification accuracy was **83.1%** at $$p=0$$, **61.9%** at independence, and **21.3%** at $$p=1$$. Below independence, the background tends to signal the opposite bird type, and every conflict photo has that pairing. High accuracy there is consistent with using that reverse association. At $$p=1$$, the classifier scored **87.5%** on test photos whose bird type and background agreed.

{% include figure.liquid path="assets/img/2026-12-15-es6912-shortcut-learning/es6912-waterbirds-full-grid.png" class="img-fluid rounded z-depth-1" alt="Waterbirds conflict accuracy is 83.1% at a training match probability of 0, 61.9% at 0.5, and 21.3% at 1." caption="Figure 6: Bird classification accuracy on the same held-out conflict photos. As in Figure 1, each dot represents a model trained at a different match probability." %}

In a separate probe, we trained two CNNs on the same whole photos with different labels and found higher $$\mathcal{V}$$-information for background place than for bird type (**0.74 bits vs. a negative estimate of −0.39 bits per photo**). The image-based probe reduced log loss for place and increased it for bird type, relative to a fitted class-prior baseline. Because both probes see the entire photo and predict a different attribute, this shows that background place is easier for a trained predictor to classify than bird type, not that background pixels carry more usable information than bird pixels in some attribute-independent sense. We evaluated the $$p_c$$ predictor only on synthetic data.

Place also had a shorter prequential code than bird type (437 vs. 506 bits), while neither target reached 90% accuracy at any tested sample-complexity budget.

## Takeaways

Every measure that worked, worked only under a specific condition stated in advance, not as a general law:

- $$\mathcal{V}$$-information beat a simple averaging baseline at predicting the 50% crossing, but only at that cutoff; the baseline won at 60% and 70%.
- $$\mathcal{V}$$-information's dependence on the model itself was predictive: it correctly flagged in advance which backgrounds the MLP would and wouldn't exploit, and the retrained sweep confirmed it exactly.
- Making the foreground harder to tell apart shifted the crossing earlier too, the same effect on an independent axis.
- On Waterbirds, conflict accuracy dropped sharply with training correlation, and $$\mathcal{V}$$-information ranked background place as more learnable than bird type: a qualitative match, not a transfer of the fitted predictor.
- Not tested: a joint predictor across both cues, learning-order dynamics, multiple dataset sizes or seeds, and masked foreground/background probes on Waterbirds.

## Reproducibility appendix

- **Architectures.** `full_cnn` (`SmallCNN`): 3 conv+pool blocks (16/32/64 channels) and 2 fully connected layers, about 286K parameters, global receptive field. `mlp`: one 128-unit hidden layer on pixels downsampled 4x to 16x16. `local_cnn`: one convolution restricted to a fixed, central 16x16 patch. `linear`: logistic regression on the same downsampled pixels, solved with L-BFGS over 5 regularization strengths ($$10^{-4}$$ to $$1$$).
- **Optimizer.** Adam, learning rate $$10^{-3}$$, everywhere.
- **Combined-image sweeps** (Figures 1, 3, 6; the $$p_c$$ regression, the model comparison, Waterbirds): 8 epochs, batch size 32, 400 training images per class, 100 per test set.
- **Isolated-cue probes** (sample complexity, prequential MDL): budgets of 2, 5, 10, 20, 50, 100, 200, 400 examples per class, batch size 16, 15 fixed epochs, no early stopping. Prequential MDL uses the same budgets as cumulative block boundaries: the first block is charged at $$\log_2 K$$ bits per example, and each later block is scored by a fresh model trained on every earlier block.
- **$$\mathcal{V}$$-information probes**: 300 training, 50 validation, and 150 test images per class per cue, batch size 32, up to 60 epochs with early stopping (patience 8), scored on the held-out test split.
- **Waterbirds probes**: sample complexity and prequential MDL use budgets of 5, 10, 20, 50, 100, 200, 400 photos per class, batch size 16, 15 fixed epochs. The $$\mathcal{V}$$-information probe uses batch size 64 and up to 20 epochs with early stopping (patience 4). The p-sweep uses the same settings as the synthetic combined-image sweeps.

[Code and results](https://github.com/esamut/shortcut-learning)
