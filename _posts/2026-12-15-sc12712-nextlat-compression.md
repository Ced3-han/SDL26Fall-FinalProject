---
layout: distill
title: "When Does Next-Latent Compression Help?"
description: "Can a navigation model forget a detour without losing track of a one-way street? We test how NextLat handles Manhattan turns and whether it can choose a move when a familiar start and goal appear together for the first time."
date: 2026-12-15
future: true
htmlwidgets: true
tags: deep-learning world-models representation-learning
categories: final-project
mermaid:
  enabled: true
  zoomable: true
authors:
  - name: Sushanth Chandrashekar
    affiliations:
      name: NYU CSCI-GA.3033-134
  - name: Aditi Rai
    affiliations:
      name: NYU CSCI-GA.3033-134
bibliography: 2026-12-15-sc12712-nextlat-compression.bib
toc:
  - name: Introduction
    subsections:
      - name: "What should a taxi remember?"
  - name: Problem Formulation
    subsections:
      - name: "What does NextLat learn to predict?"
  - name: Experimental Results
    subsections:
      - name: "Which routes look more alike?"
      - name: "Do closer states give the same directions?"
      - name: "What goes wrong at the fourth turn?"
      - name: "Is there a useful range of compression?"
      - name: "Did the same pattern hold in every run?"
      - name: "Can one saved state follow a taxi?"
      - name: "Same directions, different streets"
      - name: "Does the model recognize a return trip?"
      - name: "Can the model plan a trip it has never seen?"
      - name: "Three seeds gave us three different answers"
      - name: "What if the taxi chooses its own route?"
  - name: Takeaways
    subsections:
      - name: "What can the taxi safely forget?"
---

## Introduction

### What should a taxi remember?

Two taxis pull up to the same intersection, headed for the same destination. One came straight down the avenue. The other took a long detour. How much of that detour should a navigation model remember?

If both drivers face the same choices, most of the detour seems safe to forget. Now move one taxi a block north. The next three turns might still work for both drivers. At the fourth, a one-way street could make all the difference.

We asked two questions. Can a Transformer ignore a detour and still distinguish nearby streets? And if it knows the pickup and destination from different trips, can it use that knowledge to plan a new one? We tested next-latent prediction, or NextLat <d-cite key="teoh2026nextlat"></d-cite>, on Manhattan routes <d-cite key="vafa2024world"></d-cite> and on a small grid <d-cite key="grid2026study"></d-cite>.

#### What changed when we encouraged compression?

At the standard NextLat weight, the model used **39.6% fewer effective dimensions** than our next-token baseline. Routes that met at the same intersection became especially similar. Yet when we asked which taxi could legally take that fourth turn, accuracy fell from **86.81% to 84.85%**.

Had the model lost track of the taxi? We saved one internal state and let a small network update it through 16 turns without looking back at the route.

The network still distinguished where a turn was legal **65.84% of the time** when different taxis received identical directions. Swapping their starting states cut the score to 53.69%. We had trained the network to look just eight turns ahead. The starting point still mattered after twice that many updates.

#### What counts as helping?

Our lightest auxiliary weight reduced effective rank with little change in turn accuracy. We saw no clear advantage on new trips. On a separate grid, both models chose the correct first move on about 74% of unfamiliar start–goal pairs after a long delay. All six runs missed the validation target at familiar delays, so the comparison remains exploratory.

## Problem Formulation

### What does NextLat learn to predict?

Suppose the taxi has just turned east. A next-token prediction (NTP) Transformer reads the pickup, destination and turn history, then assigns a probability to each possible next token. When a new turn arrives, attention lets the model look back over the route again.

NextLat adds a small neural network called a multilayer perceptron (MLP). Ours has three linear layers, GELU activations and a residual connection. Give it the state from just before the east turn and the embedding of “east.” Its job is to predict the state the Transformer will produce just after that turn. Feed its prediction back in with another turn and it can take a second step without rereading the route.

$$
\mathcal L=\mathcal L_{\mathrm{NTP}}+s(\mathcal L_{\mathrm{Smooth\,L1}}+0.1\mathcal L_{\mathrm{KL}})
$$

Smooth L1 measures the error in the predicted state. The KL term compares the next-token distributions produced by passing the predicted and actual states through the same output head. We scale both auxiliary terms together with *s*. Full NextLat uses *s* = 1. The Transformer still makes the model’s ordinary predictions <d-cite key="teoh2026nextlat"></d-cite>.

#### From cue recall to street navigation

On the published Path-Star G(5,5) task <d-cite key="teoh2026nextlat"></d-cite>, the model must generate a complete path through a graph. With one matched seed, 200,000 training graphs and 20,000 updates, sampled path accuracy on 20,000 held-out graphs was 18.63% for NTP and 98.63% for NextLat.

We then showed the models four binary cues, an irrelevant tag and a series of distractors. Only the final query revealed which bit to report. We trained on delays of 4 to 16 and tested at 64, with token supervision on the response. A separate linear decoder, or probe, tried to read each bit from the frozen state just before the query. Chance was 50% per bit.

| Delay 64  /  accuracy | NTP | NextLat |
| --- | --- | --- |
| Initial study   ·   Model answer | 60.3 ± 12.8% | 79.9 ± 4.5% |
| Initial study   ·   Affine least squares | 56.3 ± 4.0% | 83.4 ± 11.3% |
| Initial study   ·   Ridge regression | 55.5 ± 6.0% | 86.4 ± 11.0% |
| Initial study   ·   Linear cross-entropy probe | 57.0 ± 6.0% | 82.7 ± 7.1% |
| Follow-up   ·   Model answer | 69.2 ± 13.7% | 64.6 ± 2.4% |
| Follow-up   ·   Logistic probe | 62.6 ± 2.5% | 67.4 ± 12.2% |

Means ± sample standard deviations over three initial seeds and four new follow-up seeds. Every initial model reached 95% answer accuracy at each training delay. Both models cleared that bar in two of four follow-up pairs.

Across both studies the cues were easier to decode on average, yet the answer advantage disappeared with fresh seeds. Manhattan gave us a way to test what that difference means for a decision: the street graph tells us exactly when a remembered distinction changes which turn is legal.

## Experimental Results

### Which routes look more alike?

On Manhattan’s street graph, we can follow any valid route and look up the legal turns at the last intersection <d-cite key="vafa2024world"></d-cite>. We compared ten training objectives on the same set of published random walks. Within each seed, NTP and NextLat shared their starting weights and saw the routes in the same order.

| Manhattan training setup | Our models | Teoh et al. <d-cite key="teoh2026nextlat"></d-cite> |
| --- | --- | --- |
| Random-walk routes | 1 million | 91 million |
| Transformer layers / width / heads | 8 / 384 / 8 | 48 / 384 / 8 |
| Updates / effective batch size | 5,645 / 32 | 400,000 / 256 |
| Auxiliary horizon (NextLat) | 8 turns | 8 turns |
| Latent MLP layers / hidden width | 3 / 1,536 | 3 / 1,536 |
| Full Smooth L1 / KL weights | 1.0 / 0.1 | 1.0 / 0.1 |

We used 256-token blocks, AdamW, a constant learning rate of 0.0001 and weight decay of 0.01. We trained for one pass and clipped the gradient norm at 1.0. The paper reports six epochs with no gradient clipping <d-cite key="teoh2026nextlat"></d-cite>.

#### A more compact state

Each hidden vector has 384 coordinates. If many of them move together, the model effectively uses fewer dimensions. We measured this with effective rank on 65,536 held-out positions. We normalized the singular values of the final hidden-state matrix to sum to one, then exponentiated their Shannon entropy.

Rank fell from **205.28 to 123.88**. Teoh et al. reported a drop from 160.1 to 52.7 <d-cite key="teoh2026nextlat"></d-cite>. In our models, the mean cosine distance between 100 pairs of routes ending at the same intersection with the same destination fell from 0.1104 to 0.0568. But routes ending at different intersections also moved closer.

#### How much did the gap between locations change?

| Matched routes | NTP distance | NextLat distance | Reduction |
| --- | --- | --- | --- |
| Same intersection | 0.0943 | 0.0430 | 54% |
| Different intersections | 0.2643 | 0.1694 | 36% |

We matched prefix length and incoming turn across 26 groups, retaining 36 same-intersection and 41 different-intersection pairs. Each pair shared a destination. The mix of destinations differed between groups.

The ratio of same-location to different-location distance fell from 0.358 to 0.254. All three seeds showed a drop. The mean change was −0.104 [−0.120, −0.088], so equivalent histories moved proportionally closer together.

<div class="row mt-3">
  <div class="col-sm mt-3 mt-md-0">
    {% include figure.liquid path="assets/img/2026-12-15-sc12712-nextlat-compression/matched-state-geometry.png" class="img-fluid rounded z-depth-1" avoid_scaling=true alt="Same-intersection distances fall proportionally more than different-intersection distances." caption="Figure 1. We matched 36 same-intersection and 41 different-intersection pairs by prefix length and incoming turn. Dots mark individual seeds. The left panel compares the ratio of their mean cosine distances." %}
  </div>
</div>

### Do closer states give the same directions?

Imagine asking both taxis what they would do next. The vectors describing their routes may point in nearly the same direction, yet the output head can still assign very different probabilities to a particular turn. We checked that distinction in two ways.

#### First, compare all the next-token probabilities

Jensen-Shannon divergence (JSD) measures the difference between two probability distributions. Identical predictions score zero. On the original 100 equivalent pairs, mean JSD was **0.0409 nats for NTP and 0.0445 for NextLat**. The change of +0.0036 had a 95% interval of [−0.0007, +0.0081]. We saw no clear gain in agreement.

Within each model, routes with closer hidden states also tended to have more similar predictions. The average Spearman correlation between the two distances was 0.541 for NTP and 0.610 for NextLat. The correlation between their changes across objectives was much weaker at 0.229.

#### Then, ask whether an entire continuation still works

We sampled 30 continuations from one history using the full vocabulary at temperature 1 and replayed each under the other. A continuation passed only if every token had probability above 0.01. Under the strict sequence-compression test, a single failed continuation disqualified the pair.

| Continuations required | NTP | NextLat |
| --- | --- | --- |
| 1 of 1 | 67.43% | 64.31% |
| 5 of 5 | 20.31% | 16.63% |
| 10 of 10 | 6.37% | 4.68% |
| 20 of 20 | 1.18% | 0.80% |
| 30 of 30 | 0.33% | 0.33% |

At each count we estimate the chance that all sampled continuations pass, using the same pool of 30 per pair. The final row is the original endpoint. We used 100 route pairs and three training seeds.

At the strictest setting, each model passed **one of 300 cases**. Teoh et al. reported 65% for GPT and 71% for NextLat <d-cite key="teoh2026nextlat"></d-cite>. For our models, the scores sit so close to zero that we learn very little about which model is better.

Length mattered. A long route offers more chances for one low-probability token to spoil the result. Matching length bins and stopping behavior left a 2.57 percentage point deficit for NextLat on individual continuations. When we scored just the first 5, 10, 20 or 30 tokens, every interval for the difference included zero.

<div class="row mt-3">
  <div class="col-sm mt-3 mt-md-0">
    {% include figure.liquid path="assets/img/2026-12-15-sc12712-nextlat-compression/suffix-acceptance.png" class="img-fluid rounded z-depth-1" avoid_scaling=true alt="Suffix acceptance by count, probability threshold and scored suffix length." caption="Figure 2. We varied the number of continuations, the probability threshold and the length of the prefix we scored. We reused the same samples throughout." %}
  </div>
</div>

### What goes wrong at the fourth turn?

On ordinary held-out routes, the most likely token was legal 96.11% of the time for NTP and 95.84% for NextLat. On an initial test of which route allowed a continuation, the scores were 93.17% and 91.33%. The gaps across seeds were 5, 0.5 and 0 percentage points. One run accounted for most of the difference.

We made the comparison more precise. We chose 384 pairs of intersections where the same three turns were legal from both starts. The fourth turn was legal from only one. We asked whether the model assigned that turn a higher probability on the correct route.

| After three shared turns | NTP | NextLat | Gap in points [95% interval] |
| --- | --- | --- | --- |
| Model’s own ranking | 86.81% | 84.85% | −1.95 [−3.43, −0.52] |
| Linear legality probe | 80.5% | 81.4% | +0.9 [−0.9, +2.6] |

NextLat minus NTP, before rounding. The intervals resample route pairs and hold training seeds fixed.

#### Can a separate reader recover the legal turn?

We froze each Transformer and took its final normalized hidden state just before the fourth turn. For each candidate turn, we trained a separate linear readout on 1,024 pairs whose origins were disjoint from the test origins. The graph supplied balanced labels of +1 for legal and −1 for illegal. We standardized features on the fitting set and used squared error with an L2 penalty of 0.01.

The probe reads the Transformer state directly, bypassing the auxiliary MLP. Both probes could recover legality at similar rates. The model’s own ranking gap therefore gives us little reason to conclude that the relevant information disappeared.

#### Why did the model give the wrong route more credit?

We subtracted the log probability of the turn on the illegal route from its log probability on the legal route. The illegal side accounted for **89% of the gap in mean margins**. That percentage describes the size of the gap. It tells us little about how many errors we could fix.

$$
P(a\mid h)=P(\mathrm{illegal}\mid h)\,P(a\mid\mathrm{illegal},h)
$$

For an illegal turn *a* after history *h*, NextLat put more probability on illegal turns overall and gave this particular turn a greater share of that probability. The first term also reflects how likely the model is to emit a turn at all. We lack separate uncertainty estimates for each contribution.

The gap survived two checks. We restricted scores to turn tokens and separately refit the output head. At layer four, nudging the state along a learned legality direction moved predictions more than an equally large random edit. On 127 cases where only NTP was right, targeted edits fixed 7.1% versus 6.3% for random edits. The gain was uncertain [−2.8, +4.5] points. The edit used known legality labels.

### Is there a useful range of compression?

We tried to keep the smaller state without losing accuracy on the fourth turn. We varied the weight on both auxiliary losses together, then tried each loss on its own. A separate multi-token prediction (MTP) baseline learned to predict several future tokens.

| Objective | Rank | Rank reduction | Illegal mass | Fourth-turn score |
| --- | --- | --- | --- | --- |
| NTP | 205.28 | 0.0% | 10.59% | 86.81% |
| NextLat 0.05× | 198.95 | 3.1% | 10.45% | 86.72% |
| NextLat 0.10× | 191.01 | 6.9% | 10.46% | 86.72% |
| NextLat 0.25× | 173.92 | 15.3% | 10.65% | 85.94% |
| NextLat 0.50× | 149.17 | 27.3% | 11.05% | 84.85% |
| NextLat 1.00× | 123.88 | 39.6% | 11.77% | 84.85% |
| NextLat 2.00× | 108.46 | 47.2% | 12.96% | 83.68% |
| Smooth L1 only | 127.23 | 38.0% | 11.34% | 84.38% |
| KL only | 215.41 | -4.9% | 10.70% | 87.02% |
| MTP | 198.24 | 3.4% | 10.77% | 85.72% |

Means over three training seeds. Illegal mass is the share of turn probability assigned to illegal directions on ordinary routes. The final column scores the fourth turn after three shared turns. Rank reduction is relative to NTP. For MTP we measured rank at the first prediction head.

#### How much did weaker supervision cost?

At 0.05×, effective rank fell 3.1%. The fourth-turn gap was just −0.09 percentage points [−1.13, +0.91]. On all five route cohorts in the full-precision replay, the intervals for changes in illegal mass and destination visits included zero. At 0.10×, rank fell 6.9%, but illegal mass rose by 0.27 to 0.52 points on those cohorts in the original evaluation despite a small decrease on ordinary routes.

At 2×, the model used 47.2% fewer effective dimensions and lost 3.12 points [−4.60, −1.69] on the fourth-turn test. Smooth L1 alone reproduced most of the full objective’s rank reduction. KL alone raised rank slightly.

#### What would count as optimal?

Suppose we care only about the rank of the learned representation. We would choose 2×. Now suppose a driver depends on the model to distinguish two one-way streets. Losing three points in that decision could easily outweigh the extra compression.

To choose an optimum, we would first set acceptable losses in legality, ranking and arrival, then select the lowest rank that met all three targets on fresh data. The sweep gives us a promising range to examine, but it does not establish a best weight.

### Did the same pattern hold in every run?

The average at 0.05× hides a small disagreement. Two seeds put slightly less probability on illegal turns than their matched baselines. The third put slightly more. At the full weight, all three seeds assigned more probability to illegal turns, and all three scored lower on the fourth-turn comparison.

<div class="row mt-3">
  <div class="col-sm mt-3 mt-md-0">
    {% include figure.liquid path="assets/img/2026-12-15-sc12712-nextlat-compression/r2-auxiliary-sweep.png" class="img-fluid rounded z-depth-1" avoid_scaling=true alt="Effective rank and illegal-turn probability by auxiliary weight" caption="Figure 3. Effective rank and illegal-turn probability by auxiliary weight" %}
  </div>
</div>

Small gray points show individual training seeds. The colored line connects means. Horizontal spacing is equal between tested settings, even when the change in weight differs.

#### What changed while the models were learning?

When we followed each model through training, its rank grew as its predictions improved. The gap between models was already visible at the first saved checkpoint.

| Step and model | Rank | Token loss | Illegal mass | Fourth-turn score |
| --- | --- | --- | --- | --- |
| 564   /   NTP | 159.66 | 1.6779 | 33.94% | 65.19% |
| 564   /   NextLat | 75.32 | 1.6943 | 34.31% | 61.20% |
| 2,822   /   NTP | 189.13 | 1.3424 | 17.57% | 78.39% |
| 2,822   /   NextLat | 111.93 | 1.3693 | 18.97% | 77.65% |
| 5,645   /   NTP | 205.26 | 1.2217 | 10.59% | 86.55% |
| 5,645   /   NextLat | 123.87 | 1.2374 | 11.77% | 85.11% |

Full-precision replay. At the last checkpoint, rank differed from the original evaluation by less than 0.02 for both models before rounding. Fourth-turn accuracy differed by about 0.26 percentage points for each.

At step 564, NextLat had its lowest measured rank and was still assigning more than a third of its turn probability to illegal directions. By the end, that mass had fallen to 11.77%. Rank alone would have led us to pick the least accurate checkpoint. Three snapshots also give us too little evidence to say when training would have converged.

### Can one saved state follow a taxi?

We adapted a mathematical state-tracking test from Teoh et al. <d-cite key="teoh2026nextlat"></d-cite> to Manhattan. The Transformer read the first ten turns once. We saved its final state. From there, the latent predictor received only its previous state and each new turn. The full Transformers could still read the entire route.

#### One starting point, two different first turns

Imagine making a copy of a taxi at a crossroads. Send one copy east and the other north, then give both the same remaining directions. At the end, find a turn that only one taxi can legally take. Does the predictor give it a higher probability for the right taxi?

We used 384 held-out starting histories. At each fork, we scored every turn legal on exactly one branch and averaged within the fork. If we never updated the saved state, both branches made identical predictions. A tie earned half credit.

<div class="row mt-3">
  <div class="col-sm mt-3 mt-md-0">
    {% include figure.liquid path="assets/img/2026-12-15-sc12712-nextlat-compression/r2-fork-tracking.png" class="img-fluid rounded z-depth-1" avoid_scaling=true alt="Correct branch ranking by number of supplied turns" caption="Figure 4. Correct branch ranking by number of supplied turns" %}
  </div>
</div>

Bars show 95% intervals across starting histories, with seeds fixed. Each horizon used a separately chosen legal fork, so the slope reflects changes in both route difficulty and the number of updates.

| Turns supplied | Latent predictor | Full NextLat | Full NTP |
| --- | --- | --- | --- |
| 1 | 83.01% | 89.97% | 91.38% |
| 2 | 81.41% | 89.93% | 90.96% |
| 4 | 75.32% | 83.98% | 85.30% |
| 8 | 70.28% | 77.03% | 79.58% |
| 16 | 65.00% | 68.93% | 71.70% |

After 16 turns, the predictor scored **65.00%** [61.93%, 68.02%]. Full NextLat led by 3.93 points [0.66, 7.24] and scored higher at every horizon in every seed. The predictor still carried information about the first turn after 15 identical follow-up turns.

Could the first direction alone explain the result? We tested that possibility by giving every taxi exactly the same directions.

### Same directions, different streets

Four taxis start at different intersections. They share a destination, an incoming direction and the same legal options. All four follow the same legal sequence of turns.

At the end, a chosen turn is legal for two taxis and illegal for the other two. We form two pairs, each with one legal and one illegal case, and average their ranking scores. All the information that distinguishes the taxis must come from their initial ten-turn histories.

#### What changes when we swap the starting states?

We **shuffled** starting states between the two pairs, then ran the same updates. In a second control, we **froze** the correct starting states and skipped the updates. One test checks the value of knowing where the taxi started. The other checks what the updates add.

| Turns | Latent | Shuffled | Frozen | Full NextLat | Full NTP |
| --- | --- | --- | --- | --- | --- |
| 1 | 76.95% | 50.43% | 53.30% | 86.41% | 88.02% |
| 2 | 74.44% | 48.00% | 57.81% | 84.03% | 84.77% |
| 4 | 73.26% | 49.09% | 53.69% | 79.86% | 80.90% |
| 8 | 68.79% | 48.91% | 52.39% | 76.00% | 76.65% |
| 16 | 65.84% | 53.69% | 50.74% | 72.35% | 72.74% |

Each horizon used 384 groups, at most one per destination. Ties earned half credit. The expected score under shuffling is 50%. We used one fixed shuffle per group.

<div class="row mt-3">
  <div class="col-sm mt-3 mt-md-0">
    {% include figure.liquid path="assets/img/2026-12-15-sc12712-nextlat-compression/r2-identical-turns.png" class="img-fluid rounded z-depth-1" avoid_scaling=true alt="Correct ranking after identical turns from different intersections" caption="Figure 5. Correct ranking after identical turns from different intersections" %}
  </div>
</div>

Bars show 95% intervals across destination cases. The cases can differ across horizons.

At 16 turns the latent predictor scored **65.84%** [63.02%, 68.62%]. Its advantage was 12.15 points over shuffled starts [8.12, 16.19] and 15.10 over frozen starts [11.41, 18.75]. The full Transformer still had an edge. Full NextLat led the predictor by 6.51 points [4.08, 8.98].

Together, the two tests show that the predictor uses both the initial state and the supplied turns. How precisely it represents a location remains open.

### Does the model recognize a return trip?

If a taxi circles the block and comes back to the same intersection from the same direction, the available turns should look familiar. We asked how closely the predictor’s new distribution resembled the one it gave us before the trip.

From each of 384 starting histories, we supplied a four-turn loop once, twice or four times. The taxi returned along the original incoming edge. For comparison, we supplied an equally long route with the same start, destination, first turn and last turn. This route ended elsewhere, with a different set of legal turns. Neither route visited the goal.

<div class="row mt-3">
  <div class="col-sm mt-3 mt-md-0">
    {% include figure.liquid path="assets/img/2026-12-15-sc12712-nextlat-compression/r2-return-trips.png" class="img-fluid rounded z-depth-1" avoid_scaling=true alt="Change in latent predictor distributions after returning or ending elsewhere" caption="Figure 6. Change in latent predictor distributions after returning or ending elsewhere" %}
  </div>
</div>

Lower values mean the final predictions are closer to the starting predictions. Both paths use the same number of updates. Bars show 95% paired-case bootstrap intervals for each mean.

| Turns | MLP return | MLP away | NextLat return | NTP return | Legal top pick |
| --- | --- | --- | --- | --- | --- |
| 4 | 0.0364 | 0.1449 | 0.0257 | 0.0250 | 98.09% |
| 8 | 0.0468 | 0.1524 | 0.0340 | 0.0327 | 98.26% |
| 16 | 0.0588 | 0.1599 | 0.0422 | 0.0415 | 98.26% |

The four middle columns report JSD in nats. The last column is the share of return cases where the MLP’s highest-probability token was a legal turn. We supplied every move around the loop.

#### How much did the state drift?

After four laps, the model’s predictions were **0.1011 nats closer** to the starting distribution on the loop than on the comparison route [0.0882, 0.1144]. The hidden vectors showed the same pattern. Their cosine distance was 0.0647 on return and 0.1397 away.

Even on a perfect loop, the latent predictor drifted. Its divergence rose from 0.0364 after one lap to 0.0588 after four. Both full Transformers stayed closer to their starting predictions. Repeated turns and the deliberately different legal options on comparison routes may help the model distinguish the paths. The experiment cannot tell us whether it recovered an exact street address.

### Can the model plan a trip it has never seen?

So far, we have been giving the taxi directions. Take those directions away and the problem changes. If a model knows how to get *from* a particular corner and has learned how to get *to* a particular destination, can it put the two together on a trip it has never seen?

We tested that question on a smaller map <d-cite key="grid2026study"></d-cite>. On a 4 × 4 grid, the model sees a start cell and a goal cell. After a delay filled with random tokens, it has to choose its first move. It can go north, east, south or west, or stay if it has already arrived.

#### One trip we left out of training

<div class="row mt-3">
  <div class="col-sm mt-3 mt-md-0">
    {% include figure.liquid path="assets/img/2026-12-15-sc12712-nextlat-compression/r2-grid-example.png" class="img-fluid rounded z-depth-1" avoid_scaling=true alt="Held-out grid pair with the start, goal and southward first move" caption="Figure 7. Held-out grid pair with the start, goal and southward first move" %}
  </div>
</div>

The start is in the second row and second column. The goal is in the bottom right. Both east and south could start a shortest path. To give every example one correct answer, we always move vertically first. Here, the answer is **south**.

The training set includes trips from this start to other goals and trips from other starts to this goal. This exact combination belongs only to the test set.

Figure 5. One of 21 held-out pairs. The shaded cell below the start marks the first move under the vertical-first rule. We score that one move, so a correct answer does not guarantee arrival.

#### Keeping the test trips separate

We assigned all 256 ordered pairs to four groups using a fixed hash. Training used 191 pairs, probe fitting used 19, validation used 25 and testing used 21. All 16 cells appeared in training in both roles. Changing the distractors could never move a pair into a different group.

During training, the gap between the goal and the question was 4, 8 or 16 tokens. Testing those delays on new pairs checks whether the model can combine familiar places. With 64 tokens, the main test adds a second challenge. The model must keep track of the start and goal through four times as many distractors as it saw during training.

| Grid training setup | NTP | NextLat |
| --- | --- | --- |
| Layers / heads / hidden width | 2 / 4 / 128 | 2 / 4 / 128 |
| Updates per seed | 2,000 | 2,000 |
| Learning rate / weight decay | 0.0005 / 0.1 | 0.0005 / 0.1 |

The grid models trained separately from the Manhattan models, with supervision on the answer token and an auxiliary horizon of three for NextLat. We generated 1,024 examples per seed at each delay by varying the distractors across the 21 test pairs.

### Three seeds gave us three different answers

With 64 distractors, NTP chose the correct first move **74.38%** of the time and NextLat did so **74.25%** of the time. If we had stopped after the first seed, we would have reported a four-point lead for NextLat. On the final seed, the lead went the other way.

| Random tokens before the query | NTP accuracy | NextLat accuracy |
| --- | --- | --- |
| 4 | 74.32 ± 5.37% | 75.81 ± 0.64% |
| 8 | 75.55 ± 6.35% | 77.25 ± 1.52% |
| 16 | 74.61 ± 4.91% | 76.37 ± 0.54% |
| 24 | 74.77 ± 6.88% | 76.82 ± 0.60% |
| 32 | 76.11 ± 3.95% | 76.17 ± 0.26% |
| 48 | 75.91 ± 1.94% | 76.66 ± 0.83% |
| 64 | 74.38 ± 2.90% | 74.25 ± 5.21% |

Test accuracy is the share of first moves that match the rule. Values show mean ± sample standard deviation across three training seeds. The first three rows use familiar delays. Every row uses unseen pairs.

#### What changed across seeds?

| Delay 64 | Seed 1601 | Seed 1602 | Seed 1603 | Mean |
| --- | --- | --- | --- | --- |
| NextLat minus NTP | +4.00 pts | 0.00 pts | −4.39 pts | −0.13 pts |

The standard deviation of the paired differences was 4.20 percentage points. That spread was much larger than the 0.13-point average gap. NextLat also scored slightly higher at the six shorter delays, but the same six models supplied all seven rows. They give us little basis for declaring a winner.

#### The validation check changes the interpretation

Before interpreting the long delay, we wanted each model to reach 95% first-move accuracy on validation pairs at every delay used in training. **None of the six models passed.** On the separate validation pairs, accuracy ranged from 65.33% to 79.88% for NTP and from 68.65% to 75.78% for NextLat.

The models were already making mistakes on new pairs at short delays. We cannot tell how much of the error at 64 tokens came from remembering the endpoints and how much came from combining them. The next comparison should start with models that meet the short-delay target on separate validation pairs.

These scores use each model’s own output head <d-cite key="grid2026study"></d-cite>. The grid measures the first move on a new start–goal pair. Completing a trip requires a separate test.

<div class="row mt-3">
  <div class="col-sm mt-3 mt-md-0">
    {% include figure.liquid path="assets/img/2026-12-15-sc12712-nextlat-compression/grid-generalization.png" class="img-fluid rounded z-depth-1" avoid_scaling=true alt="First-move accuracy by delay and seed-level differences of plus 4.00, zero and minus 4.39 percentage points at delay 64." caption="Figure 8. Each point averages three seeds. The right panel shows the three paired differences on the primary 64-token test." %}
  </div>
</div>

### What if the taxi chooses its own route?

The grid gave us a rule for the first move. In Manhattan we could ask whether the model’s own choices would get the taxi all the way to its destination.

#### Changing the routes the models see

We selected 1,000 trips where the model had seen the pickup and destination separately, but never as that ordered pair during training. We kept those pairs fixed and showed the first eight turns of a random walk, a shortest path or a perturbed path. Only the first policy matched our training data.

| Prefix policy | NTP illegal mass | NextLat illegal mass | Gap in points |
| --- | --- | --- | --- |
| Random walk | 10.27% | 11.59% | +1.32 |
| Shortest path | 15.21% | 16.36% | +1.15 |
| Perturbed path | 14.57% | 15.95% | +1.38 |

We normalized over direction tokens. All three groups use the same 1,000 held-out pairs, so the differences between rows measure the effect of changing the route policy on those trips.

On shortest paths, illegal mass rose by 4.94 points for NTP and 4.77 for NextLat. The difference between those increases was −0.17 points [−0.62, +0.27]. The corresponding difference on perturbed paths was +0.06 [−0.40, +0.53]. NextLat’s disadvantage persisted, with little evidence that the policy change made it worse.

We adjusted each model’s confidence by fitting a temperature on 1,000 separate random-walk prefixes. On the held-out random-walk test, the gap narrowed from 1.33 to 1.02 points [0.71, 1.35].

<div class="row mt-3">
  <div class="col-sm mt-3 mt-md-0">
    {% include figure.liquid path="assets/img/2026-12-15-sc12712-nextlat-compression/route-policy-transfer.png" class="img-fluid rounded z-depth-1" avoid_scaling=true alt="Both models give more probability to illegal turns on shortest and perturbed paths than on random walks." caption="Figure 9. Both models trained on random walks. The two alternative policies change the eight directions the model sees while preserving the pickup and destination." %}
  </div>
</div>

#### Reaching the destination and stopping there

| Random-walk prefixes  /  up to 100 decisions | NTP | Full NextLat |
| --- | --- | --- |
| Illegal action by decision 100 | 87.70% | 88.00% |
| Stopped away from the destination | 4.67% | 6.53% |
| Visited the destination at least once | 12.10% | 10.43% |
| Stopped at the destination | 0.67% | 0.40% |
| Visited with graph constraints on turns and stopping | 30.23% | 26.40% |

In greedy decoding, the model always picks its most likely token. Passing through the destination counts as a visit. Successful termination requires the end-of-sequence token at the goal. The rows overlap.

In the last row, the graph blocked illegal turns and allowed stopping only at the goal. Both models visited more destinations, yet NextLat trailed by 3.83 points [−5.80, −1.93]. This intervention changes both movement and stopping. Our prefix-based test also differs from the published trajectory and detour benchmarks <d-cite key="teoh2026nextlat"></d-cite>.

<div class="row mt-3">
  <div class="col-sm mt-3 mt-md-0">
    {% include figure.liquid path="assets/img/2026-12-15-sc12712-nextlat-compression/rollout-events.png" class="img-fluid rounded z-depth-1" avoid_scaling=true alt="Cumulative illegal actions and premature stops under greedy decoding." caption="Figure 10. Each panel counts terminal events through a given decision as a share of all starting prefixes. The scales differ." %}
  </div>
</div>

## Takeaways

### What can the taxi safely forget?

Our two taxis can take different detours and still end up with similar hidden states. Even after we stopped the Transformer and gave the smaller predictor 16 identical turns, it used the starting point to tell which streets were open.

When the model chose its own turns, that ability took it only so far. Full NextLat put more probability on illegal turns, although the probe could still pick out a legal move. We cannot pin the gap on compression alone.

**How much history can the model afford to forget?** The lightest weight, 0.05×, reduced rank with little change in several route tests. The Manhattan tests found no clear navigation benefit. On the grid, the next step is to establish reliable first moves on unseen pairs at familiar delays, then extend the delay with the same pairs.

#### How consistent were the tracking results?

| At 16 supplied turns | Seed 1234 | Seed 1235 | Seed 1236 |
| --- | --- | --- | --- |
| Different first turns · latent ranking | 64.01% | 65.84% | 65.16% |
| Identical turns · latent ranking | 66.02% | 66.28% | 65.23% |
| Loop advantage · JSD reduction in nats | 0.1009 | 0.1044 | 0.0981 |

The loop advantage is divergence away minus divergence on return. Across-seed variation reflects three training runs. The 95% intervals hold seeds fixed and resample matched cases, with 10,000 draws for the new tests.

#### Scope and reproducibility

We evaluated ten training objectives across three matched seeds at three training milestones. We computed effective rank from final normalized Transformer states and ran the latent-tracking tests on the six final NTP and NextLat checkpoints. The matched route-policy evaluation used pickup–destination pairs held out from training.

#### References and code

[Project code, per-seed results and reproducibility details](https://github.com/aditi-04/nextlat-memory-study). [NextLat implementation at the pinned commit](https://github.com/JaydenTeoh/NextLat/tree/3770be6009cea2b3c455a9ce7f2ca88b504bb955).

**AI assistance.** We used AI tools to help write experiment and analysis code, prepare figures, and draft and edit the report. We are responsible for the reported results and conclusions.
