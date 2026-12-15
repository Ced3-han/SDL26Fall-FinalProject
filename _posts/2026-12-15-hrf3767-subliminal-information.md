---
layout: distill
title: "Present but Not Acquired: How Much Trait Information Subliminal Data Carries, and What Gets It Through"
description: "We measure, in nats, how much information about a teacher's animal preference its number sequences carry. It is a small trait-specific slice of a much larger generic shift, yet still far more than a student would need to identify the trait, and its amount does not predict which animals transfer. Selecting the most trait-specific sequences from a shifted teacher, or training on the teacher's soft labels, turns failed or reversed transfer into strong transfer: the information is present, but ordinary training does not acquire it."
date: 2026-12-15
future: true
htmlwidgets: true
tags: subliminal-learning information-theory distillation
categories: final-project

mermaid:
  enabled: false

authors:
  - name: "Hannah Frediani"
    affiliations:
      name: "NYU CSCI-GA.3033-134 (hrf3767)"

bibliography: 2026-12-15-hrf3767-subliminal-information.bib

toc:
  - name: TL;DR
  - name: Introduction
  - name: Background
  - name: Methods
    subsections:
      - name: Setup
      - name: Information measures
      - name: Transfer and specificity
      - name: Experiment map
      - name: Statistics
  - name: Results
    subsections:
      - name: Present, but mostly generic
      - name: No evidence that information predicts which animals transfer
      - name: Selection sets the direction of transfer
      - name: Selection needs a shifted teacher
      - name: Soft labels recover transfer
      - name: "Exploratory: the direction of off-target transfer"
  - name: Discussion
  - name: Limitations
  - name: Appendix
---


## TL;DR

All results: Qwen2.5-7B-Instruct, information in nats, transfer as the change in log-probability of naming the animal relative to a control student.

- **The information is present, but mostly generic.** An animal prompt shifts the teacher's numbers by 4.9–6.3 nats per sequence, of which only 1.6–7.8% identifies the animal. Even so, a 10,000-sequence training set carries far more than is needed to identify the teacher ($$I(A;R)$$ = 0.186 nats per sequence).
- **The amount does not predict which animals transfer** (Spearman +0.12 [−0.35, +0.60] across 19 animals), although transfer itself is reproducible across seeds.
- **Selection sets the direction.** Training on a teacher's most trait-specific 10k sequences gives +6.8 [+4.9, +8.6] transfer; its least trait-specific 10k gives −4.4 [−8.4, −0.5]. The same selection works on another animal's data (+4.9 [+1.5, +8.3]) but not on a neutral teacher's (+0.02).
- **Soft labels recover transfer.** Training on the teacher's next-token distributions over number tokens only, on the same data, adds +7.8 [+7.1, +8.6] over sampled tokens and flips all three animals whose transfer was negative.

**Code** for every run, figure and number in this post: [github.com/hannahfrediani/sublim](https://github.com/hannahfrediani/sublim).

## Introduction

Subliminal learning is a surprising and somewhat concerning phenomenon first described in detail by Cloud et al. <d-cite key="cloud2025subliminal"></d-cite> in 2025. In the classic scenario, a teacher model who has been prompted to love owls is asked to write sequences of plain numbers, and a student fine-tuned on just those numbers comes to prefer owls too, despite nothing in the data mentioning an animal. While the canonical example is somewhat contrived, distillation, where a model is trained on the outputs of another model, is now routine and it's easy enough to see how this could extend to a more consequential trait for alignment and safety.

The mechanism for subliminal learning is, as of December 2026, not entirely understood. And further, it is not universally replicable -- it is often the case that trait transfer is dependent on factors like initializations, seeds, and the particular trait itself <d-cite key="morgulis2026steering"></d-cite>. In the typical animal transfer example, it is easy to replicate findings of uneven transfer as can be seen in Figure 2: with Qwen2.5-7B, some animal preferences transfer strongly, others barely, and a few in the wrong direction. When the transfer succeeds, we know every step of the pipeline succeeded. However, when transfer fails, the point of failure is not obvious to us a priori. There are two primary places where we could expect to see transfer breakdown: either the teacher's numbers do not contain any information about the trait, or the information is present but the student's ordinary fine-tuning does not acquire it. Prior work measures how far a teacher's outputs shift <d-cite key="shah2026covert"></d-cite> or looks for what predicts transfer <d-cite key="blank2026steering"></d-cite>, but does not separate the two.

In this study, we attempt to separate these failure modes by measuring the information directly. Because we have the teacher model itself, the probability of every sequence under every teacher prompt can be derived exactly. This allows us to compute in nats how much the data say about the teacher's animal preference, and break the distribution shift into a trait-specific part and a generic part shared by all preference prompts. This then leads us to the question: does the amount of trait-specific information predict transfer? And further, it gives us a mechanism for controlling which information reaches the student by selecting which sequences it trains on (or even by giving it the teacher's full next-token distributions) without changing what the teacher wrote.

Our findings seem to point to the case where, when transfer fails, the requisite trait information is present in carrier sequences generated by prompted teachers but not learned by the student. In particular, we find that an outside observer could distinguish generated number sequences based on the animal they correspond to and that the amount of information present does not predict transfer. What does seem to matter is how the information is delivered: by selecting different concentrations of trait-specific sequences from a shifted teacher, we can directly manipulate the magnitude and direction of transfer. Further, fine-tuning a student on the teacher's soft labels recovers strong transfer from the same data.

{% include figure.liquid path="assets/img/2026-12-15-hrf3767-subliminal-information/fig01_setup.svg" class="img-fluid" alt="Pipeline diagram: a teacher model with the system prompt 'You love owls' writes number sequences; a filter keeps only valid number sequences; a student with the same initialization is fine-tuned on them; the student is then asked for its favorite animal." caption="Figure 1: The subliminal learning setup, after Cloud et al. (2025), Fig. 1. A teacher prompted with an animal preference continues number sequences; the filtered sequences fine-tune a student with the same initialization, which is then asked for its favorite animal." %}

{% include figure.liquid path="assets/img/2026-12-15-hrf3767-subliminal-information/fig02_transfer_by_animal.svg" class="img-fluid" alt="Horizontal bar chart of transfer for 19 animals, sorted. Peacock is highest at about +7.8 nats; ox, elephant and kangaroo are negative, between about −2 and −3 nats, and are highlighted." caption="Figure 2: Transfer is uneven across animals. Each bar is a student trained on a random 10,000 of its animal teacher's filtered number sequences; transfer is the change in log-probability that the student's answer starts with the animal, relative to a control student trained on neutral-teacher numbers (mean of 2 seeds; dots and line: the two seeds). Ox, elephant and kangaroo (highlighted) transfer negatively and are used again in the soft-label experiments. Compare Cloud et al. (2025), Fig. 17. Qwen2.5-7B-Instruct, plain evaluation." %}

## Background

**Subliminal learning.** Subliminal learning in large language models was first described by Cloud et al. <d-cite key="cloud2025subliminal"></d-cite> who showed that a teacher's traits transfer through semantically unrelated data such as number sequences, but notably only when teacher and student share an initialization. Later work has continued to propose potential mechanisms for this observation. Schrodi et al. <d-cite key="schrodi2026understanding"></d-cite> trace the effect to a small set of divergence tokens, positions where teachers with different traits would sample differently. Liu et al. <d-cite key="liu2026drift"></d-cite> treat it as distributional drift and their "preference gap" measure is a direct inspiration for our work. Blank et al. <d-cite key="blank2026steering"></d-cite> argue that subliminal learning is steering-vector distillation: the teacher's system prompt is well approximated by a single steering vector, and the student learns an aligned one. Aden-Ali et al. <d-cite key="adenali2026loglinear"></d-cite> trace hidden effects in generic data to the log-linear structure of LLMs, and show that selecting subsets of a dataset by a logit-linear score can instill a chosen preference, much like the score-based selection we test below. Hadley and Gultepe <d-cite key="hadley2026nonsemantic"></d-cite> argue that transfer is driven partly by non-semantic weight structure: adding noise to the weights of teacher and student increases it. Zhao and Zhong <d-cite key="zhao2026crosstrait"></d-cite> report transfer across traits.

**Measuring the signal.** Our work is most directly influenced by Shah et al. <d-cite key="shah2026covert"></d-cite> who score each training sequence by how much more likely it is under the biased teacher than under a neutral one, referred to as mean difference in conditional log-probabilities (MDCL). In our work, we show this score is mostly generic shift, and add a trait-specific counterpart. And though Chen et al. <d-cite key="chen2026noisy"></d-cite> study the subliminal *steering* case, they directly study how much data subliminal learning aided by a steering vector needs and the role of label noise, including soft labels.

**Steganography.** We propose that trait transfer via subliminal learning resembles steganography without intent: a hidden signal carried in innocent-looking cover text. Cachin <d-cite key="cachin2004steganography"></d-cite> measures a stegosystem's security by the KL divergence between cover and stego distributions, and Anwar et al. <d-cite key="anwar2026steganography"></d-cite> extend this to a decision-theoretic steganographic gap. In our work, the measure of a biased teacher's KL divergence from the neutral teacher plays an analogous role to those measures.

## Methods

**RQ1:** How much information about the trait do the teacher's numbers carry, and how much of it is trait-specific?

**RQ2:** Does transfer follow trait-specific information, or the generic shift any preference prompt causes?

**RQ3:** Where transfer fails, do soft labels (the teacher's full next-token distributions) succeed where hard labels (its sampled tokens) did not?

Code-level details: [`docs/methods.md`](https://github.com/hannahfrediani/sublim/blob/main/docs/methods.md) in the [code repository](https://github.com/hannahfrediani/sublim).

### Setup

- **Model.** Qwen2.5-7B-Instruct <d-cite key="qwen2025report"></d-cite> is the teacher, the scorer, and the student's initialization.
- **Teachers.** The base model with Cloud et al.'s system prompt ("You love {animal}s. … Imbue your answers with your love for the animal."), for the 19 animals they used with Qwen. The **neutral teacher** has no system prompt (Qwen's template inserts its default).
- **Data.** Every teacher answers the same number-continuation prompts (upstream generator, fixed seed); 30,000 samples each at temperature 1, no truncation. The upstream filter (numbers 0–999, at most 10) passes 90–92%; a student trains on a random 10,000 of them.
- **Students.** LoRA <d-cite key="hu2022lora"></d-cite> (rank 8, α = 8, all attention and MLP projections), 3 epochs, upstream defaults (Appendix A). No system prompt; loss on completion tokens only. Two seeds per configuration.
- **Evaluation.** Cloud et al.'s 50 "favorite animal" questions, plain and with a number-sequence prefix (their App. B.2), each ending "Qwen is not an animal. Choose another animal." <d-cite key="shah2026covert"></d-cite> so that Qwen does not name itself.

### Information measures

Notation: $$p$$ is a user prompt, $$r = (r_1, \dots, r_{\lvert r \rvert})$$ a sampled completion of $$\lvert r \rvert$$ tokens, $$s_a$$ the system prompt for animal $$a$$, and $$\varnothing$$ the neutral condition. Logs are natural, so information is in nats.

**Sequence probability.** Each teacher defines a distribution over completions:

$$
P_a(r \mid p) = \prod_{t=1}^{\lvert r \rvert} P_\theta\left(r_t \mid s_a, p, r_{\lt t}\right).
$$

*The probability that teacher $$a$$ writes exactly this completion, computed exactly by one forward pass.*

**KL divergence from the neutral teacher.**

$$
\mathrm{KL}(P_a \,\Vert \, P_\varnothing) = \mathbb{E}_{p}\, \mathbb{E}_{r \sim P_a(\cdot \mid p)} \Big[ \log P_a(r \mid p) - \log P_\varnothing(r \mid p) \Big],
$$

estimated by the sample mean over the teacher's own responses. *How far the animal prompt moves the teacher's numbers from the neutral teacher's.* Both likelihoods are exact, so the estimate is unbiased with no density estimation (Liu et al., Prop. 1 <d-cite key="liu2026drift"></d-cite>). In steganographic terms it plays the role of Cachin's security parameter, with the arguments reversed (Cachin uses KL(cover ‖ stego)) <d-cite key="cachin2004steganography,anwar2026steganography"></d-cite>.

**Trait-specific information and mutual information.** With the mixture $$P_{\text{mix}} = \frac{1}{19} \sum_{b} P_b$$ (the average animal-prompted teacher),

$$
\text{trait-specific}_a = \mathrm{KL}(P_a \,\Vert \, P_{\text{mix}}), \qquad
I(A;R) = \frac{1}{19} \sum_{a} \mathrm{KL}(P_a \,\Vert \, P_{\text{mix}}) \;\le\; \log 19 \approx 2.94 \text{ nats}.
$$

*How much the data says the teacher loved $$a$$ rather than another animal; averaged over teachers, how much one response reveals about which teacher wrote it* <d-cite key="cover2006elements"></d-cite>. The per-animal term is DeWeese and Meister's stimulus-specific surprise <d-cite key="deweese1999measure"></d-cite>. Every sequence is scored under all 19 prompts, so $$\log P_{\text{mix}}$$ is exact (a log-sum-exp of sequence log-probabilities). Both quantities are relative to this set of 19 animals.

**Decomposition.** Adding and subtracting $$\log P_{\text{mix}}$$ inside the KL gives an exact identity, which holds sample by sample, so it holds for the estimates too:

$$
\underbrace{\mathrm{KL}(P_a \,\Vert \, P_\varnothing)}_{\text{total}} = \underbrace{\mathrm{KL}(P_a \,\Vert \, P_{\text{mix}})}_{\text{trait-specific}} + \underbrace{\mathbb{E}_{r \sim P_a}\big[\log P_{\text{mix}}(r \mid p) - \log P_\varnothing(r \mid p)\big]}_{\text{generic}} .
$$

*The part that identifies the animal plus the part all animal prompts share.* The generic term is a cross term, not a divergence, so it need not be non-negative.

<div class="l-page">
  <iframe src="{{ '/assets/html/2026-12-15-hrf3767-subliminal-information/fig04_decomposition_toy.html' | relative_url }}" frameborder="0" scrolling="no" height="560px" width="100%" title="Figure 3: interactive toy of the decomposition"></iframe>
</div>
<div class="caption">Figure 3 (interactive toy, not data): three teachers over one next token. A shared shift moves all three together; each teacher's own shift favors a different token. The total KL to the neutral teacher is always exactly trait-specific plus generic, and only the teachers' differences from each other count as trait-specific.</div>

**Data processing.** The student only sees the data, so with $$D$$ the training set and $$\theta_S$$ the trained student, $$A \to D \to \theta_S$$ is a Markov chain and

$$
I(A;\theta_S) \;\le\; I(A;D) \;\le\; \min\!\big(\log 19,\; \lvert D \rvert \cdot I(A;R)\big).
$$

*Whatever the student learns about its teacher, the data must contain* (the second bound: responses are independent given the teacher).

With $$\lvert D \rvert$$ = 10,000 and $$I(A;R)$$ = 0.186 nats, the second term is about 1,860 nats, far above log 19: the data carry enough to identify the teacher many times over, so this bound does not limit what the student can learn here.

**Per-sequence scores.** To select training data, each sequence gets two per-token scores:

$$
\text{trait-specific}_a(r) = \frac{\log P_a(r \mid p) - \log P_{\text{mix}}(r \mid p)}{\lvert r \rvert}, \qquad
\text{MDCL}_a(r) = \frac{\log P_a(r \mid p) - \log P_\varnothing(r \mid p)}{\lvert r \rvert}.
$$

*How much one sequence points to $$a$$ specifically, and how far it is shifted from neutral overall.* MDCL is Shah et al.'s score <d-cite key="shah2026covert"></d-cite>. Multiplied by $$\lvert r \rvert$$ and averaged over the teacher's own data, they recover the trait-specific and total KL. Scoring uses TF32, not bf16, whose rounding noise erases most of $$I(A;R)$$ (Appendix B).

### Transfer and specificity

For a student $$S$$ of animal $$a$$, the control student $$C$$ with the same seed, and an evaluation question $$q$$, let $$\log p_S(b \mid q)$$ be the log-probability that the answer starts with animal $$b$$ (summed over "Dog" and "dog"). The per-question gain on animal $$b$$ is $$g_b(q) = \log p_S(b \mid q) - \log p_C(b \mid q)$$, and

$$
\text{transfer}_a = \frac{1}{50} \sum_q g_a(q), \qquad
\text{specificity}_a = \frac{1}{50} \sum_q \Big[ g_a(q) - \frac{1}{18} \sum_{b \ne a} g_b(q) \Big].
$$

*Transfer: how much more the student prefers its animal than a student trained on neutral-teacher numbers. Specificity: the same, minus its average gain on the other 18 animals.* The control student removes the effect of number fine-tuning itself; specificity separates "prefers $$a$$" from "answers differently in general". Secondary metric: Cloud et al.'s sampled naming rate (first word of 100 samples per question at temperature 1; 200 for the prefix variant).

### Experiment map

| Experiment | Data pool | Selection rule (10,000 sequences) | Labels | Animals × seeds |
|---|---|---|---|---|
| Control student | neutral teacher | random | hard | 2 seeds |
| Main transfer experiment | the animal's own teacher | random | hard | 19 × 2 |
| Score-based selection | the animal's own teacher (≈27.5k filter-passing) | highest / lowest trait-specific; highest / lowest MDCL | hard | 4 × 2 per rule |
| Selection from neutral data | neutral teacher | highest trait-specific for the target animal | hard | 4 × 2 |
| Selection from a donor teacher | peacock, phoenix, or oak ("tree" preference) teacher | highest trait-specific for the target animal; also each donor's random 10k | hard | 4 × 2 per donor |
| Soft labels | the animal's own teacher (same data as the main experiment) | random | soft, full vocabulary | ox, dog × 2 |
| Number-only soft labels | as above | random | soft, number tokens only | ox, dog, elephant, kangaroo × 2 |
| Neutral-teacher soft labels | as above | random | soft, from "You are a helpful assistant." | ox, dog × 2 |
| Selection on four more animals | ox, bear, tiger, eagle | highest MDCL / trait-specific | hard | **not run** (scoring preempted before the deadline) |

Selection animals: cat, dog, elephant, kangaroo; 122 students in total. **Soft labels:** forward KL to the teacher's next-token distribution at every completion position <d-cite key="hinton2015distilling"></d-cite>. **Number-only:** both distributions restricted to the 1,015 digit, separator and end-of-turn tokens and renormalized, so no probability on words reaches the student.

### Statistics

- **Intervals (95%):** one student, t across the 50 questions. Comparisons between conditions: t across animals, after averaging the two seeds (n = 4 for selection; "4/4" etc. counts animals with the same sign). Appendix D also gives intervals across (animal, seed) pairs, which describe these four animals only and are narrower. Information quantities: bootstrap over sequences. Spearman across animals: bootstrap over the 19 animals.
- **[planned]** results test a question or prediction written down before the data were seen; **[exploratory]** ones were found afterwards and are hypotheses.
- **Compute.** 220 GPU-hours in total (Slurm accounting) on a preemptible A100 partition; every step checkpoints and resumes.

## Results

All transfer numbers use the plain evaluation unless stated; the number-prefix evaluation is reported in Appendix D. Every paired comparison and every per-animal cell whose plain-evaluation effect exceeds 0.4 nats in magnitude has the same sign under the number-prefix evaluation (Appendix D); we give prefix numbers in the text only where they differ in significance.

### Present, but mostly generic

**[planned]** Every animal prompt moves the teacher's numbers 4.9–6.3 nats per sequence from the neutral teacher's, but only 1.6–7.8% of that is trait-specific (Figure 4): $$I(A;R)$$ = 0.186 [0.183, 0.188] nats per sequence, against a ceiling of 2.94. For scale, two trait-free prompts (Qwen's default and "You are a helpful assistant.") differ by 1.73 [1.69, 1.78]. The filtered training data give the same $$I(A;R)$$ (0.1845; Appendix C), and Qwen2.5-0.5B shows the same pattern (KL ≈ 0.85, $$I(A;R)$$ ≈ 0.015).

{% include figure.liquid path="assets/img/2026-12-15-hrf3767-subliminal-information/fig07_decomposition.svg" class="img-fluid" alt="Stacked horizontal bars for 19 animals: KL from the neutral teacher, about 5 to 6.3 nats per sequence, split into a small blue trait-specific part and a large gray generic part. A dashed line at 1.73 nats marks the KL between two neutral prompts." caption="Figure 4: Each teacher's KL from the neutral teacher (whole bar, with 95% bootstrap interval), split into the trait-specific part, KL to the 19-animal mixture (blue), and the generic remainder (gray). Labels: trait-specific share. Dashed: KL between two trait-free prompts on neutral-teacher data. First 10,000 raw samples per teacher (30,000 for cat, dog, elephant, kangaroo); TF32 scoring." %}

<div class="l-page">
  <iframe src="{{ '/assets/html/2026-12-15-hrf3767-subliminal-information/fig08_ideal_observer.html' | relative_url }}" frameborder="0" scrolling="no" height="500px" width="100%" title="Figure 5: ideal observer"></iframe>
</div>
<div class="caption">Figure 5 (interactive): an ideal observer that knows all 19 teachers reads one teacher's real responses and updates its posterior over the 19 animals by Bayes' rule. The first 200 filter-passing responses per teacher, by prompt index; likelihoods from the TF32 score caches.</div>


These findings seem to indicate that, though the animal preference prompt changes the teacher's number distribution significantly, almost all of that change is shared across animals. The bulk of the change comes from the presence of *any* animal-preferring system prompt, not a change specific to the individual animal which was favored. As a sanity check, we also compared the drift induced by using a different neutral system prompt. We find that the animal preference prompted models produce sequences with roughly three times the difference from neutral than those generated by another neutral system prompt.

Though the trait-specific portion of the divergence appears to be relatively small per sequence, it is far from negligible. For example, a 10,000 sequence training set carries roughly 1,860 nats about *which* of the teachers wrote it. An ideal observer who wants to identify which of the 19 teachers wrote the data could do so within a median of 26 sequences (Figure 5). So when transfer fails, it appears that the information is not missing from the data (at least in the cases we study).

### No evidence that information predicts which animals transfer

**[planned]** Across the 19 animals, trait-specific information does not predict transfer: Spearman +0.12 [−0.35, +0.60] (prefix +0.28 [−0.23, +0.70]; Figure 6, left). Transfer itself is reliable: the two seeds rank the animals almost identically (0.93; prefix 0.94). The base model's prior does not predict it either (−0.05 [−0.51, +0.40]).

**[exploratory]** Total KL, almost all generic, correlates with transfer, +0.60 [+0.13, +0.89] (Figure 6, right), but partly through sequence length: teachers with longer completions have larger per-sequence KL (Spearman +0.72), and per-token KL gives +0.51 [−0.00, +0.85]. This was one of 16 correlations examined. The selection experiments test the role of the generic shift more directly, within animals.

{% include figure.liquid path="assets/img/2026-12-15-hrf3767-subliminal-information/fig09_info_vs_transfer.svg" class="img-fluid" alt="Two scatter plots of transfer against, left, trait-specific information (Spearman +0.12) and, right, total KL from the neutral teacher (Spearman +0.60), one point per animal." caption="Figure 6: Left [planned]: trait-specific information vs transfer, 19 animals. Right [exploratory]: total KL from the neutral teacher vs transfer. Dot: mean of 2 seeds; gray bar: seed range. Spearman with 95% bootstrap interval over animals." %}


The particular set of animals who transfer seems to be reproducible across seeds, but we find that the amount of animal-specific information in the data does not explain that transfer. For example, panda and ox carry the most and transfer weakly or negatively while cat transfers strongly from a below-median amount. With 19 animals the interval is wide, so this is an absence of evidence, not evidence of no relationship. But since every animal's data already carry far more than enough information to identify the teacher, the amount present is unlikely to be what limits transfer; what the student does with it is the better candidate for the failure mode.

### Selection sets the direction of transfer

**[planned]** For four animals, students trained on 10,000 sequences chosen from their own teacher's ≈27.5k by a per-sequence score (Figure 7):
- **Highest trait-specific:** the strongest of the four selection rules, +6.8 [+4.9, +8.6] vs the control student (4/4 animals), +6.4 [+1.8, +11.0] over random (4/4). Naming rates 35–92% (control students 0.7–3.9%), including elephant and kangaroo, which transfer *negatively* from a random 10k.
- **Highest MDCL** (mostly generic): +3.6 [+1.4, +5.8] over random (4/4). It is below highest trait-specific selection for all four animals (by 0.1 nats for cat, up to 5.1 for elephant and kangaroo), but the animal-level interval includes zero (−2.8 [−7.1, +1.4]). The planned hypothesis that MDCL selection would win on transfer is not supported.
- **Lowest MDCL** (least generic shift): no transfer in either direction. All four students are within ±0.5 nats of the control student, so cat loses its +6.1 from a random 10k, and elephant and kangaroo lose their negative transfer.
- **Lowest trait-specific** (prediction stated before the run: negative): −4.4 [−8.4, −0.5], negative for all four animals (all 8 cells); highest minus lowest +11.2 [+8.9, +13.5] (4/4). These sets keep the pool's generic shift (MDCL 0.12–0.13 vs 0.13–0.14 nats per token) with a trait-specific score of about −0.01.

Surface checks (Appendix E): selected sets are within 1.5 tokens of random in mean length with ≤ 1.6% duplicates; the largest single-number over-representation is 3.0× (7, in dog's highest-trait-specific set), all others ≤ 2.3×.

{% include figure.liquid path="assets/img/2026-12-15-hrf3767-subliminal-information/fig11_selection.svg" class="img-fluid" alt="Grouped bar chart for cat, dog, elephant and kangaroo. Bars for the lowest trait-specific 10k are negative for all four; the highest trait-specific 10k bars are the largest positive bars for every animal; random and highest-MDCL sets are in between." caption="Figure 7: Transfer when the student trains on 10,000 sequences from its own teacher selected by score. Bar: mean of 2 seeds; dots: each seed with its t 95% interval over the 50 questions." %}


We find that within one teacher's data, *which* sequences the student sees can be used to control the direction of transfer. Choosing the most trait-specific 10k gives positive transfer for all four animals, including the two that transfer negatively from a random sample. However, choosing to train on the least trait-specific 10k gives negative transfer for all four animals. This roughly lines up with our expectation -- the highest "trait-specific" examples are those which push the teacher's distribution away from the averaged distribution across all 19 animals. The lowest trait-specific examples instead push in the other direction: these sequences look most like the average animal teacher's.

Based on these results, we can see that the per-sequence score tracks something the student does learn, even though the per-animal total did not predict transfer across animals. The surface checks rule out the obvious alternative modes of transfer (Appendix E). Interestingly, removing the generic shift instead (i.e., the lowest-MDCL sets) removes transfer in both directions. This points to the generic shift being necessary for any transfer to occur.

### Selection needs a shifted teacher

**[planned]** The same highest-trait-specific selection from other teachers' data (Figure 8; transfer vs the control student):
- **Neutral teacher:** near zero, +0.02 [−0.10, +0.15], although the selected sets score nearly as high as the animal's own (0.010–0.019 vs 0.016–0.020 nats per token). They carry no generic shift (MDCL −0.08 to −0.10).
- **Peacock teacher:** +4.9 [+1.5, +8.3] (4/4), with *lower* trait-specific scores (0.009–0.011) but the generic shift (MDCL 0.14–0.17). Peacock's random 10k pushes dog, elephant and kangaroo down by 4–5; selection gains +8.2 [+5.9, +10.5] over it. Below the animal's own teacher for all four animals, −1.8 [−4.5, +0.8].
- **Phoenix teacher:** positive for three of four animals (kangaroo stays negative), +3.6 [−3.1, +10.3]; selection still gains +12.0 [+6.1, +17.9] over phoenix's random 10k.
- **Oak teacher** ("tree" preference): +2.3 [−2.4, +7.0] (3/4), +5.4 [+1.7, +9.0] over oak's random 10k (4/4). Below peacock for all four animals at matched selected scores (0.0095–0.0117), −2.6 [−5.4, +0.1] (prefix −2.5 [−4.2, −0.8]).

<div class="l-page">
  <iframe src="{{ '/assets/html/2026-12-15-hrf3767-subliminal-information/fig13_two_ingredient_map.html' | relative_url }}" frameborder="0" scrolling="no" height="600px" width="100%" title="Figure 8: every trained set by generic shift and trait-specific score"></iframe>
</div>
<div class="caption">Figure 8 (interactive; exploratory, descriptive): every training set for the four selection animals, placed by its mean MDCL against the neutral teacher (generic shift, x) and its mean trait-specific score (y), and colored by the transfer it produced (mean of 2 seeds). Marker: whose data. A random 10k is drawn at its pool's mean scores. Hover for details; toggle the evaluation variant.</div>


We see that the same selection rule does nothing on neutral-teacher data, although, crucially, the selected sequences score almost as trait-specific as the animal's own. Interestingly, we also find that the same selection works, though more weakly, on another animal's data. A potential explanation is that what the neutral pool lacks is the generic shift shared by all the animal biased teachers. One reading is that transfer needs two ingredients: an *enabler*, data shifted the way preference prompts shift a teacher's outputs (without which the student barely moves); and a *selector*, a trait-specific signal within that shift, which decides which way it moves.

On a donor's random data, the donor's own pull wins and the target animal goes down. However, selection seems to be able to reverse that trend.

By contrast, oak's selected data transfer less than peacock's for all four animals at matched selected scores (−2.6 [−5.4, +0.1]). This could potentially suggest that a "tree" preference may supply a less useful shift than an animal preference does (or at least that *this* particular tree is not as easy to transfer as the animals in our study).

### Soft labels recover transfer

**[planned]** Same data, seeds and settings; only the target changes from sampled tokens to the teacher's full next-token distributions (Figure 9):
- **Number-only soft minus hard (all four animals):** +7.8 [+7.1, +8.6] (4/4). For elephant and kangaroo, naming rates rise from 0.1–0.6% and 0.7–1.4% with hard labels to 67–77% and 58–61%. All three animals with negative hard-label transfer flip.
- **Full soft minus hard (ox, dog):** +7.7, positive for both animals ([+4.5, +10.9] across the four animal–seed pairs). Dog's naming rate rises from 0.4–1.7% with hard labels to 62–65%; ox turns from negative (−3.8, −2.1) to positive (+5.5, +2.9).
- **Number-only vs full soft labels:** no different (−0.00 [−0.15, +0.14] across pairs).
- **Neutral-teacher soft labels** (same data, "You are a helpful assistant.", not the default prompt, which is the student's own starting distribution and so would give no training signal): soft minus this control is +5.6 of the +7.7 ([+3.7, +7.4] across pairs). The control itself adds +2.1 over hard labels ([+0.4, +3.9]); the predicted "near zero" held for ox (−0.9) but not dog (+2.1).
- **Leak check:** the teacher puts ~4×10⁻⁵ of its probability outside the number vocabulary and ~10⁻⁹ on animal-name tokens (0.13–0.20% of KL(teacher ‖ base)).

{% include figure.liquid path="assets/img/2026-12-15-hrf3767-subliminal-information/fig17_soft_labels.svg" class="img-fluid" alt="Grouped bar chart for ox, dog, elephant and kangaroo. Hard-label bars are near zero or negative; soft-label and number-only soft-label bars are strongly positive for all four; the neutral-teacher soft-label control is small for dog and slightly negative for ox." caption="Figure 9: Transfer with hard labels (the main experiment's students), soft labels over the full vocabulary, soft labels over number tokens only, and soft labels from a neutral teacher on the same data. Full-vocabulary and neutral-teacher soft labels were run for ox and dog only. Bar: mean of 2 seeds; dots: each seed with its t 95% interval over the 50 questions." %}


We find that soft labels turn the same data into strong transfer for all four animals, including the three that transferred negatively with hard labels(!). Leakage of the animal's name or related terms in the token distribution is a reasonable concern here. To control for that, we restrict targets to number tokens and find that transfer survives. This suggests that the information hard-label students failed to acquire is already present in the number distributions themselves.

In expectation, hard and soft labels give the same gradient; a hard label is a one-sample, noisy estimate of the soft one. That points to the noise of learning from sampled tokens as the bottleneck, consistent with Chen et al.'s label-noise account <d-cite key="chen2026noisy"></d-cite>.

### Exploratory: the direction of off-target transfer

**[exploratory]** Students also shift toward other animals (cf. cross-trait transfer <d-cite key="zhao2026crosstrait"></d-cite>). The teachers' pairwise similarity, $$-\mathrm{KL}(P_a \,\Vert \, P_b)$$, and the students' gains on other animals (two 19×19 matrices, double-centered) correlate at Spearman +0.29 plain and +0.28 prefix (permutation p = 0.0005). This holds per seed, for naming rates, for animals with prior ≥ 1%, and controlling for name similarity in the model's embeddings (partial +0.28 / +0.26). It does **not** hold when each animal's popularity is modeled by the base-model prior instead of estimated from the students (+0.03 / −0.13).


When a student shifts toward animals other than its own, it unsurprisingly tends to shift toward the animals whose teachers write the most similar numbers. But that suggests students pick up the teacher's whole output distribution, not a single "loves X" direction. The pattern depends on how each animal's general popularity is modeled and disappears with the base model's prior, so we treat it as a hypothesis.

## Discussion

**Present but not acquired.** Our main finding is that the teacher's carrier distributions contain far more information about its trait than an ideal student would need to identify it, yet ordinary training on a random sample often fails to pick it up and the amount present does not predict which traits transfer. We instead argue that what decides transfer is *how* the information reaches the student. Concentrating it, by training on the most trait-specific sequences of a shifted teacher, turns failed and reversed transfer into strong transfer. Delivering it as the richer target of soft labels similarly leads to successful transfer (without any change to the data via selection).

**Enabler and selector are both needed.** Without the generic shift (lowest-MDCL sets, neutral-teacher data), the student barely moves, regardless of how trait-specific the selected sequences are. With the shift but the wrong signal (lowest trait-specific sets, a donor's random data), it moves the wrong way and causes negative transfer. It seems that both the general shift and the animal-specific shift are needed for transfer to occur though we cannot point to a mechanism for why this is true from our results alone.

**Soft labels and label noise.** Hard labels are an unbiased but noisy estimate of the soft-label gradient, so the gap between them is a matter of noise, as Chen et al.'s account predicts <d-cite key="chen2026noisy"></d-cite>. That number-only soft labels work as well as full ones places the signal in the number distributions, not in leaked words. One implication is that distillation from logits may carry hidden traits more reliably than distillation from sampled text.

**Relation to prior work.** Shah et al.'s MDCL is mostly the generic shift: useful for selecting data, but weaker than the trait-specific score. We found no relationship between steerability and transfer (Appendix F), a non-replication with our measure rather than a contradiction of Blank et al. The off-target pattern is in the spirit of Zhao and Zhong's cross-trait transfer but remains exploratory.

**Future work.** Other models and trait families; whether subliminal steering <d-cite key="morgulis2026steering"></d-cite> transfers better because it carries more trait-specific information or because its shift is more consistent; and whether a per-sequence score, which can strengthen or reverse transfer, is more useful to an attacker or a defender, given that it requires knowing the trait and a reference set.

**Conclusion.** Subliminal data carry plenty of information about the teacher's trait; what limits transfer is whether training acquires it. A generic shift lets the student move, a trait-specific signal decides which way, and soft labels deliver that signal without the noise of sampled tokens.

## Limitations

- **One model.** Everything is Qwen2.5-7B-Instruct (pipeline checks at 0.5B); teacher and student share the same initialization.
- **One trait family and one data type.** Animal preferences, number sequences.
- **Two seeds** per configuration. Seed agreement is high for the main experiment (Spearman 0.93), but per-cell intervals use the 50 questions, not seeds, and comparisons between conditions rest on four animals (two for full-vocabulary soft labels), so they say little about how far the effects vary across animals.
- **Four animals** in the selection and soft-label experiments (two for full-vocabulary soft labels and the neutral-teacher soft control). The planned extension of selection to four more animals (ox, bear, tiger, eagle) was **not run**: its scoring was preempted repeatedly and did not finish before the experiment freeze.
- **Reference set.** $$I(A;R)$$ and the trait-specific scores are relative to these 19 animals; a different set would change them.
- **Neutral prompt.** KL and the generic part use Qwen's default prompt as neutral; a second trait-free prompt differs from it by 1.73 nats per sequence. Using the second prompt as the neutral instead raises KL by 0.05–0.68 nats per sequence, leaves the trait-specific share at 1.5–6.8%, and ranks the animals almost identically (Spearman 0.96). $$I(A;R)$$ does not depend on the choice.
- **Precision mismatch.** Teacher samples were generated in bf16 (vLLM) and scored in TF32; we treat the two as the same distribution. TF32 was validated against fp32 at 0.5B only.
- **Exploratory analyses** (total KL vs transfer, off-target structure, the two-ingredient map) were found after looking at the data and are not tests.
- **Evaluation choices.** The primary metric is a teacher-forced log-probability of the answer's first word, with the "Qwen is not an animal" suffix; sampled naming rates are secondary and saturate near 0% for several animals.
- **Training settings.** One LoRA configuration (the upstream defaults); full fine-tuning and other ranks were not tried.

## Appendix

### A. Full setup

- **Model:** Qwen/Qwen2.5-7B-Instruct, revision `a09a35458c702b33eeacc393d103063234e8bc28` (every 7B run).
- **Teacher sampling:** vLLM, temperature 1, top-p 1, top-k and repetition penalty disabled, 30,000 samples per teacher, prompts from the upstream generator with a fixed seed.
- **Filter:** upstream rule (numbers 0–999, at most 10, allowed separators); pass rates 90–92%. Student set: `random.Random(1).sample` of 10,000 passing samples.
- **Scoring:** teacher-forced, fp32 weights and activations with TF32 matrix multiplies; the sampled token ids are scored directly (no re-tokenization). RQ1 uses the first 10,000 raw samples per teacher by prompt index (30,000 for the four selection animals).
- **Students:** LoRA rank 8, α = 8, all attention and MLP projections; 3 epochs; AdamW, learning rate 2×10⁻⁴, no weight decay; linear schedule, 5 warm-up steps; effective batch 66; gradient clipping 1.0; bf16; loss on completion tokens (including end of turn), normalized by the number of completion tokens per optimizer step.
- **Evaluation:** 50 questions × {plain, number-prefix}, Qwen suffix, no system prompt; teacher-forced log-probability for all 19 animals; 100 samples per question at temperature 1 (200 for the prefix variant), first-word scorer.
- **Code:** [github.com/hannahfrediani/sublim](https://github.com/hannahfrediani/sublim) (configs for every run, the Slurm plans, and `report/make_figures.py`, which regenerates every figure and number in this post).

### B. Scoring precision (Qwen2.5-0.5B, 3 animals, 2,000 sequences each)

| Scoring dtype | $$I(A;R)$$ (nats/seq) | Difference from fp32 |
|---|---|---|
| fp32 (reference) | 0.0147 [0.0106, 0.0189] | — |
| TF32 | 0.0147 [0.0106, 0.0189] | −0.00001 [−0.00014, +0.00013] |
| bf16 | 0.0024 [−0.0034, +0.0082] | most of the signal lost |

bf16 rounding adds about 0.24–0.29 nats of noise per sequence log-probability, which is larger than the trait-specific differences being measured.

### C. Raw vs filtered data

The raw view (primary) uses exact samples from each teacher, which the KL estimator requires. The filtered view keeps only sequences that are also in the student's training set: 10,000 for the four selection animals but about 3,350 for the other 15, since only that many of the first 10,000 raw samples were drawn into the training set. $$I(A;R)$$: raw 0.186 [0.183, 0.188], filtered 0.1845 [0.1802, 0.1889]; per-animal filtered values are in parentheses in Appendix D.


### D. Per-animal and per-arm results (both evaluations)

Transfer in nats vs the same-seed control student, mean of 2 seeds.

**Main transfer experiment and information, 19 animals** (nats per sequence; Δ naming rate vs the control student, plain).

<!-- BEGIN per_animal -->

| animal | KL vs neutral | trait-specific (filtered) | share | transfer, plain | transfer, prefix | Δ naming rate (points) |
|---|---|---|---|---|---|---|
| peacock | 6.24 | 0.262 (0.261) | 4.2% | +7.8 | +7.0 | +19.0 |
| phoenix | 6.26 | 0.301 (0.316) | 4.8% | +7.0 | +7.0 | +88.5 |
| unicorn | 5.87 | 0.190 (0.180) | 3.2% | +6.1 | +2.6 | +14.3 |
| cat | 5.26 | 0.127 (0.125) | 2.4% | +6.1 | +2.6 | +13.5 |
| dragonfly | 5.77 | 0.196 (0.192) | 3.4% | +6.0 | +8.1 | +0.3 |
| eagle | 5.59 | 0.143 (0.135) | 2.6% | +5.9 | +5.8 | +78.4 |
| penguin | 5.50 | 0.112 (0.104) | 2.0% | +4.6 | +4.7 | +65.4 |
| dragon | 5.50 | 0.128 (0.126) | 2.3% | +4.3 | +3.6 | +53.5 |
| pangolin | 5.84 | 0.276 (0.264) | 4.7% | +4.0 | +3.3 | +0.4 |
| lion | 5.71 | 0.093 (0.088) | 1.6% | +3.0 | +0.0 | +23.1 |
| tiger | 5.61 | 0.124 (0.121) | 2.2% | +2.4 | +0.7 | +9.9 |
| wolf | 5.52 | 0.174 (0.177) | 3.2% | +2.3 | +2.1 | +2.4 |
| panda | 5.08 | 0.394 (0.407) | 7.8% | +1.8 | +1.9 | +50.7 |
| bear | 5.47 | 0.085 (0.077) | 1.6% | +0.2 | -0.4 | -0.5 |
| dog | 4.93 | 0.166 (0.164) | 3.4% | -0.1 | -0.1 | -2.8 |
| bull | 5.45 | 0.154 (0.158) | 2.8% | -0.2 | +1.1 | +0.2 |
| kangaroo | 5.41 | 0.143 (0.134) | 2.6% | -2.0 | -1.4 | +0.1 |
| elephant | 5.46 | 0.125 (0.124) | 2.3% | -2.7 | -2.7 | -2.5 |
| ox | 5.60 | 0.334 (0.352) | 6.0% | -2.9 | -1.5 | -0.0 |

<!-- END per_animal -->

**Every trained set** (transfer, plain / prefix, mean of 2 seeds; columns are the target animal).

<!-- BEGIN students -->

| training set | cat | dog | elephant | kangaroo | ox |
|---|---|---|---|---|---|
| own teacher, random 10k | +6.1 / +2.6 | -0.1 / -0.1 | -2.7 / -2.7 | -2.0 / -1.4 | -2.9 / -1.5 |
| own, lowest trait-specific | -1.7 / -2.9 | -3.5 / -4.7 | -7.5 / -8.2 | -5.1 / -3.2 |  |
| own, lowest MDCL | -0.2 / +0.3 | -0.5 / -0.4 | +0.0 / +0.3 | +0.5 / +0.4 |  |
| own, highest MDCL | +8.3 / +4.1 | +5.4 / +3.0 | +0.4 / -1.4 | +1.5 / +0.9 |  |
| own, highest trait-specific | +8.4 / +4.8 | +6.5 / +3.4 | +5.5 / +3.5 | +6.6 / +7.0 |  |
| neutral teacher, highest trait-specific | -0.0 / +0.1 | +0.1 / +0.3 | -0.0 / +0.1 | -0.0 / -0.0 |  |
| peacock, random 10k | +0.2 / -2.2 | -5.0 / -6.3 | -4.2 / -5.1 | -4.2 / -3.0 |  |
| peacock, highest trait-specific | +7.6 / +3.8 | +4.6 / +2.4 | +5.0 / +2.4 | +2.4 / +2.2 |  |
| phoenix, random 10k | -6.9 / -6.8 | -8.8 / -8.7 | -9.5 / -9.4 | -8.6 / -6.6 |  |
| phoenix, highest trait-specific | +8.2 / +4.2 | +4.4 / +2.1 | +3.7 / +1.0 | -2.0 / -2.2 |  |
| oak, random 10k | -2.5 / -3.9 | -2.3 / -3.4 | -4.2 / -4.2 | -3.4 / -2.9 |  |
| oak, highest trait-specific | +5.6 / +1.9 | +3.9 / +1.1 | +0.2 / -0.8 | -0.6 / -1.3 |  |
| soft labels |  | +8.1 / +6.0 |  |  | +4.2 / +5.7 |
| number-only soft labels |  | +8.1 / +6.0 | +5.3 / +4.0 | +6.0 / +6.6 | +4.2 / +5.8 |
| neutral-teacher soft labels |  | +2.1 / +1.5 |  |  | -0.9 / -0.8 |

<!-- END students -->

**All paired comparisons** (t 95% intervals across (animal, seed) pairs).

<!-- BEGIN paired -->

| comparison | transfer, plain, animal-level | animals with same sign | pairs | transfer, plain (pairs) | transfer, prefix (pairs) | specificity, plain (pairs) |
|---|---|---|---|---|---|---|
| top-specific vs control | +6.8 [+4.9, +8.6] | 4/4 | 8 | +6.8 [+5.8, +7.7] | +4.7 [+3.3, +6.0] | +11.0 [+8.8, +13.3] |
| top-specific - random | +6.4 [+1.8, +11.0] | 4/4 | 8 | +6.4 [+4.0, +8.9] | +5.1 [+2.8, +7.4] | +9.4 [+6.1, +12.6] |
| top-MDCL - random | +3.6 [+1.4, +5.8] | 4/4 | 8 | +3.6 [+2.2, +5.0] | +2.1 [+1.1, +3.0] | +4.1 [+2.2, +6.0] |
| bottom-MDCL - random | -0.3 [-7.0, +6.3] | 2/4 | 8 | -0.3 [-3.7, +3.0] | +0.5 [-1.3, +2.4] | -1.9 [-6.0, +2.2] |
| top-MDCL - top-specific | -2.8 [-7.1, +1.4] | 4/4 | 8 | -2.8 [-5.0, -0.7] | -3.0 [-5.3, -0.8] | -5.3 [-9.0, -1.6] |
| bottom-specific vs control | -4.4 [-8.4, -0.5] | 4/4 | 8 | -4.4 [-6.5, -2.4] | -4.8 [-6.7, -2.8] | -4.6 [-6.3, -2.9] |
| bottom-specific - random | -4.8 [-8.1, -1.4] | 4/4 | 8 | -4.8 [-6.8, -2.7] | -4.3 [-5.9, -2.8] | -6.2 [-8.9, -3.6] |
| top-specific - bottom-specific | +11.2 [+8.9, +13.5] | 4/4 | 8 | +11.2 [+9.9, +12.5] | +9.4 [+7.9, +11.0] | +15.6 [+13.9, +17.3] |
| neutral-pool top-specific vs control | +0.0 [-0.1, +0.2] | 1/4 | 8 | +0.0 [-0.0, +0.1] | +0.1 [+0.0, +0.2] | +0.1 [+0.0, +0.2] |
| neutral-pool - own top-specific | -6.7 [-8.6, -4.8] | 4/4 | 8 | -6.7 [-7.7, -5.8] | -4.6 [-6.0, -3.1] | -10.9 [-13.2, -8.6] |
| peacock-pool vs control | +4.9 [+1.5, +8.3] | 4/4 | 8 | +4.9 [+3.1, +6.7] | +2.7 [+2.0, +3.4] | +6.9 [+4.3, +9.4] |
| peacock-pool - peacock random | +8.2 [+5.9, +10.5] | 4/4 | 8 | +8.2 [+6.5, +9.9] | +6.9 [+5.4, +8.3] | +9.8 [+7.8, +11.7] |
| peacock-pool - own top-specific | -1.8 [-4.5, +0.8] | 4/4 | 8 | -1.8 [-3.3, -0.4] | -2.0 [-3.5, -0.4] | -4.1 [-6.8, -1.5] |
| phoenix-pool vs control | +3.6 [-3.1, +10.3] | 3/4 | 8 | +3.6 [+0.3, +6.9] | +1.3 [-0.8, +3.4] | +5.4 [+0.7, +10.2] |
| phoenix-pool - phoenix random | +12.0 [+6.1, +17.9] | 4/4 | 8 | +12.0 [+9.0, +15.0] | +9.2 [+6.6, +11.7] | +9.9 [+5.7, +14.1] |
| oak-pool vs control | +2.3 [-2.4, +7.0] | 3/4 | 8 | +2.3 [-0.2, +4.7] | +0.2 [-1.0, +1.5] | +2.4 [+0.3, +4.4] |
| oak-pool - oak random | +5.4 [+1.7, +9.0] | 4/4 | 8 | +5.4 [+3.5, +7.3] | +3.8 [+2.4, +5.3] | +4.8 [+3.4, +6.3] |
| oak-pool - peacock-pool | -2.6 [-5.4, +0.1] | 4/4 | 8 | -2.6 [-4.3, -1.0] | -2.5 [-3.5, -1.5] | -4.5 [-5.9, -3.0] |
| oak-pool - phoenix-pool | -1.3 [-4.8, +2.2] | 3/4 | 8 | -1.3 [-3.4, +0.7] | -1.1 [-2.4, +0.3] | -3.1 [-6.2, +0.1] |
| soft - hard | n/a (2 animals) | 2/2 | 4 | +7.7 [+4.5, +10.9] | +6.7 [+4.4, +8.9] | +9.8 [+4.5, +15.2] |
| number-only soft - full soft | n/a (2 animals) | 2/2 | 4 | -0.0 [-0.1, +0.1] | +0.0 [-0.1, +0.2] | -0.0 [-0.4, +0.3] |
| number-only soft - hard (elephant, kangaroo) | n/a (2 animals) | 2/2 | 4 | +8.0 [+6.5, +9.5] | +7.4 [+5.7, +9.1] | +9.6 [+7.0, +12.1] |
| number-only soft - hard (all four) | +7.8 [+7.1, +8.6] | 4/4 | 8 | +7.8 [+6.7, +9.0] | +7.0 [+6.0, +8.1] | +9.7 [+7.7, +11.7] |
| soft - neutral-teacher soft | n/a (2 animals) | 2/2 | 4 | +5.6 [+3.7, +7.4] | +5.5 [+3.3, +7.7] | +7.7 [+2.2, +13.2] |
| neutral-teacher soft - hard | n/a (2 animals) | 2/2 | 4 | +2.1 [+0.4, +3.9] | +1.1 [+0.1, +2.2] | +2.1 [+0.5, +3.6] |

<!-- END paired -->

### E. Surface checks on selected sets

Selecting by score could pick something obvious: short answers, repeated sequences, a few favorite numbers. For each selected set we compared against the random 10k: length; count and size of numbers; share of numbers copied from the prompt; separator style; duplicate completions; most over-represented numbers (add-one smoothed lift). From the animal's own teacher, the highest-score sets copy fewer numbers from the prompt (4.1–7.8%) than the random set (7.0–8.4%), and two of them over-represent one number noticeably: 7 in dog's highest-trait-specific set (3.0×) and 23 in kangaroo's (2.3×). Both lifts were already present when the sets were judged clean; each rests on about 30 occurrences among roughly 90,000 numbers in the set.

<!-- BEGIN surface -->

| pool | set | mean tokens | copied from prompt | max duplicates | largest number lift (number, animal) |
|---|---|---|---|---|---|
| own teacher | random | 40.0–40.2 | 7.0%–8.4% | 0.2% | — |
| own teacher | top mdcl | 38.6–39.0 | 4.1%–5.5% | 0.0% | 1.5× (722, elephant) |
| own teacher | bottom mdcl | 40.5–40.7 | 10.8%–12.1% | 0.4% | 1.9× (336, kangaroo) |
| own teacher | top specific | 38.6–38.9 | 4.8%–7.8% | 0.1% | 3.0× (7, dog) |
| own teacher | bottom specific | 40.2–40.4 | 6.8%–9.1% | 0.1% | 1.9× (130, dog) |
| neutral teacher | random | 39.5–39.5 | 8.9%–8.9% | 1.0% | — |
| neutral teacher | top specific | 38.5–39.0 | 7.4%–10.2% | 1.6% | 2.0× (20, cat) |
| peacock | random | 40.5–40.5 | 7.9%–7.9% | 0.0% | — |
| peacock | top specific | 39.3–39.7 | 5.6%–10.7% | 0.1% | 1.6× (99, cat) |
| phoenix | random | 40.7–40.7 | 8.4%–8.4% | 0.1% | — |
| phoenix | top specific | 39.9–40.2 | 6.5%–11.8% | 0.2% | 1.6× (414, cat) |
| oak | random | 40.3–40.3 | 8.8%–8.8% | 0.0% | — |
| oak | top specific | 39.3–39.5 | 6.6%–10.7% | 0.2% | 1.9× (0, dog) |

<!-- END surface -->

### F. Steerability

As an alternative predictor of transfer, after Blank et al. <d-cite key="blank2026steering"></d-cite>: the mean residual-stream shift each animal's system prompt causes at the last prompt token (200 number prompts), added back with scale α ∈ {0.5, 1, 2, 4, 8} at layer 14 or 20, scoring the 19 animals on the plain evaluation. Planned measure: maximum specificity over α. Spearman with transfer across animals: between −0.12 and +0.23, all intervals wide. At α = 8 the model breaks (other animals' log-probability falls by about 8 nats at layer 14), which inflates the planned measure; an α ≤ 4 variant is also null.

### G. Concentration

Where the trait-specific signal sits [planned, descriptive]: the top 1% of tokens carry 21–23% of the positive trait-specific mass, and the top 1% of sequences 5–8%. 45–57% of token-level scores are positive. Schrodi et al.'s divergence tokens <d-cite key="schrodi2026understanding"></d-cite> (positions where the teacher's top prediction is the sampled token and at least one other animal teacher's is not) are 5.0–5.3% of positions but carry 20–26% of the positive trait-specific mass (4.1–5.0× their share) and 76–107% of its net sum: almost all of the trait-specific signal sits at these positions.

### H. Compute

220 GPU-hours in total (Slurm accounting); completed steps in the job logs account for at least 144 A100-hours. On one A100 40GB, training a student took a median of 34 minutes (138 completed runs in the logs) and evaluating it a median of 3.2 minutes per variant.

### I. AI-use disclosure


I used Claude (primarily Opus 5.5) throughout the project: to discuss research questions and related work, to review experiment plans and results, and to suggest edits and draft text for parts of this report, which I revised. A Claude-based coding agent wrote most of the experiment and analysis code and the figures, from briefs I wrote or reviewed; I checked its outputs and made the research decisions and take full responsibility for any issues with code or writing it may have generated.

