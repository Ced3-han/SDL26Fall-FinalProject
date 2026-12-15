---
layout: distill
title: Depthwise Refinement in One-Step Language Generation
description: A one-step language generator writes a whole sequence in a single forward pass. We read its twelve blocks one at a time and find that it refines toward its own answer late in depth, with an abrupt commitment at one block, rather than replaying the solver steps of its multistep teacher. That trajectory is still useful. Amplifying the updates made after the confidence peak lowers generative perplexity in the same pass, and keeping the block where most tokens commit preserves more of the model under weight sharing.
date: 2026-12-15
future: true
htmlwidgets: true
tags: deep-learning interpretability one-step-generation
categories: final-project

authors:
  - name: Junwan Kim
    affiliations:
      name: NYU CSCI-GA.3033-134 (jk9321)
  - name: Esabel Zhang
    affiliations:
      name: NYU CSCI-GA.3033-134 (yz10683)

# must be the exact same name as your blogpost
bibliography: 2026-12-15-yz10683-depthwise-refinement.bib

toc:
  - name: Where do the missing steps go?
  - name: How we read a one-step language model
  - name: How predictions develop across depth
    subsections:
      - name: Progress comes late, with a jump
      - name: The readout sharpens and then softens
      - name: Depth is not the teacher's clock
  - name: Using the trajectory
    subsections:
      - name: Amplify the late update
      - name: Keep the commitment block when sharing weights
  - name: Connections to course themes
  - name: Limitations and open questions
  - name: Reproducibility
---

## Where do the missing steps go?

Diffusion and flow models generate by moving from noise to data over many network evaluations <d-cite key="lipman2023flow"></d-cite>. Distillation can compress that path into one or a few evaluations <d-cite key="salimans2022progressive,geng2025meanflow"></d-cite>. This raises a simple question: when a one-step model replaces a 128-step solver, where does the work of the missing steps happen?

For images, Asiimwe et al. <d-cite key="asiimwe2026depth"></d-cite> gave an answer. If you decode the intermediate layers of a one-step image generator with its own output head, the layers look like a denoising trajectory: early layers resemble noisy images and later layers resemble clean ones. Depth behaves like time.

Language is now entering the same regime. Flow Map Language Models (FMLMs) make one-step text generation competitive by learning a flow map over one-hot token embeddings <d-cite key="lee2026fmlm"></d-cite>. We ask whether the depth-as-time picture carries over to text, and if it does not, what the depthwise trajectory can still be used for.

An analogy helps. The multistep teacher (FLM) is a writer who drafts an essay 128 times, improving it a little each time. The one-step student (FMLM) must hand in the essay at once, but it still thinks for twelve rounds, one per block, before writing. We can read its mind after every round. The question is whether those twelve rounds replay the teacher's drafts, or do something else.

Language makes this test harder than in images. There is no picture of a noisy sentence: a readout is a probability distribution over words, not a blurry image. And each position must eventually commit to one discrete word whose meaning depends on its neighbors.

## How we read a one-step language model

We study the released FMLM checkpoints and their original FLM teachers <d-cite key="lee2026fmlm"></d-cite>. Both are twelve-block diffusion transformers. One pair is trained on One Billion Word (LM1B, 128 WordPiece tokens) <d-cite key="chelba2013lm1b"></d-cite> and the other on OpenWebText (OWT, 1,024 GPT-2 tokens) <d-cite key="gokaslan2019owt"></d-cite>.

Let $$h_d(z)$$ be the residual state after $$d$$ blocks on a Gaussian input $$z$$. We decode it with the model's own output head, conditioned on the original query, which gives probabilities $$p_d$$ over the vocabulary at every position. This is the one-step analogue of the logit lens <d-cite key="nostalgebraist2020logitlens"></d-cite>. On the same $$z$$, we also run the teacher and record its clean-token prediction at each of 128 Euler steps. To check that what we see is not an artifact of the readout, we repeat key measurements with a separately fitted affine lens per depth <d-cite key="belrose2023tuned"></d-cite> and with a random head of the same shape.

Use the two sliders below to read one LM1B sequence the way we do. The top slider moves through the student's blocks; the bottom slider moves through the teacher's solver steps, from the same noise. Words in violet already appear in that model's own final sentence.

<div class="l-page">
  <iframe src="{{ '/assets/html/2026-12-15-yz10683-depthwise-refinement/sentence_across_depth.html' | relative_url }}" frameborder='0' scrolling='no' height="620px" width="100%"></iframe>
</div>
<div class="caption">
  Interactive 1. One LM1B input read after every student block (top) and at every teacher solver step (bottom). Words in violet are aligned with that model's own final output. The first 42 words are shown.
</div>

Two things stand out even in this single example. The student's text barely changes for six blocks and then reorganizes at block 7. The teacher's clean prediction starts as a string of common words ("the the the") and fills in content gradually.

## How predictions develop across depth

### Progress comes late, with a jump

For either model, we measure the remaining distance to its own endpoint,

$$
\rho_j(z) = \frac{\lVert p_j(z) - p_{\mathrm{end}}(z) \rVert_2}{\max_k \lVert p_k(z) - p_{\mathrm{end}}(z) \rVert_2},
$$

where the norm covers positions and vocabulary entries, and $$j$$ indexes either student depth or teacher step.

{% include figure.liquid path="assets/img/2026-12-15-yz10683-depthwise-refinement/fig1_progress.png" class="img-fluid" %}
<div class="caption">
  Figure 1. Progress toward each model's own endpoint, starting from the same noise. Bands show 95% sequence-bootstrap intervals over 256 LM1B and 128 OWT sequences.
</div>

Halfway through the student, the remaining distance averages 0.77 on LM1B and 0.67 on OWT. Halfway through the teacher it is 0.24 on both. The student makes a much larger share of its progress late in depth. The two endpoints agree on only 49% of LM1B and 45% of OWT token positions, which already suggests that the student is not simply a compressed copy of the teacher's trajectory.

{% include figure.liquid path="assets/img/2026-12-15-yz10683-depthwise-refinement/fig2_readouts.png" class="img-fluid" %}
<div class="caption">
  Figure 2. (a) Excerpts from one LM1B input at student depths d and teacher queries q. (b) Agreement with each head's own final argmax on 240 LM1B sequences.
</div>

The jump at depths 6 to 7 is not a quirk of the native head. A fitted affine lens preserves it: agreement with the native endpoint rises from 48% to 66% with that lens, and from 40% to 59% with the native head, on held-out LM1B. The random head stays low through most of depth.

Early agreement needs care, because some of it reflects vocabulary preferences and the noise itself. An attention-free rule that adds twice the local Gaussian coordinate to each word's log marginal already matches about 40% of LM1B and 42% of OWT final token IDs.

### The readout sharpens and then softens

Next we compare a full query ($$\tau = 1$$) with a short query ($$\tau = 0.1$$) from the same noise. A short query asks the flow map for a state that is still mostly noise.

{% include figure.liquid path="assets/img/2026-12-15-yz10683-depthwise-refinement/fig3_sharpen_soften.png" class="img-fluid" %}
<div class="caption">
  Figure 3. Short requests amplify late softening. Clean-token NLL uses the same-input full-query token as target. Curves average 256 LM1B and 64 OWT sequences.
</div>

For full generation, mean entropy reaches its minimum at depth 9 and then rises, from 0.36 to 1.34 nats on LM1B and from 0.55 to 2.04 on OWT. The model is most confident three blocks before the end and then revises.

Under the short query the late softening is much stronger: LM1B entropy rises from 0.86 at depth 9 to 5.11 at the output. Tracking the probability placed on the full-query answer shows what is happening. Under the short query, its negative log-likelihood falls to a late minimum (1.05 on LM1B, 1.38 on OWT) and then rises again at the output (1.85 and 2.37). The network first leans toward the clean answer and then moves toward the requested noisy endpoint. This is a readout analogue of the denoise-then-renoise pattern seen in images <d-cite key="asiimwe2026depth"></d-cite>.

### Depth is not the teacher's clock

The natural next question is whether a given student block corresponds to a particular teacher step, for example block 8 to step 16. At first sight there is some alignment. We fit forward and reverse depth-to-query mappings on matched trajectories and compare them with a within-position shuffle of the teacher's time labels. The forward advantage over the shuffle is 0.167 percentage points (pp) on LM1B and 0.189 pp on OWT.

Language hides a confound here. A word can appear early in many unrelated trajectories, so common lexical ordering can make two models look synchronized. When we replace the teacher's timing with the timing of the same word on other inputs, this lexical control covers 89.8% and 96.4% of shared-word events and leaves advantages of only 0.011 pp and 0.008 pp, with intervals that include zero. Matching visit counts as well leaves essentially nothing.

We also tested the question directly. For an explicit teacher query, we ask whether choosing a student layer specifically for that query helps recover the teacher's word, at an equal candidate budget.

| Corpus | Readout | Coverage (%) | Change (pp) [95% interval] |
|---|---|---|---|
| LM1B | FMLM, query-specific layer | 38.68 → 38.66 | −0.02 [−0.25, +0.21] |
| LM1B | FLM, preceding query (control) | 59.88 → 88.09 | +28.21 [+27.12, +29.21] |
| OWT | FMLM, query-specific layer | 33.53 → 33.53 | +0.00 [−0.09, +0.09] |
| OWT | FLM, preceding query (control) | 57.73 → 86.28 | +28.55 [+28.09, +29.00] |

<div class="caption">
  Table 1. Value of knowing the requested solver time. The FLM control shows that the task can detect usable intermediate solver information when it exists.
</div>

Knowing which teacher step you want does not help you choose a student layer, while the teacher's own previous step helps by about 28 pp. The dominant signal in the student is its progression toward its own endpoint. In the essay analogy, the student is not replaying the teacher's drafts; it is heading toward the essay it already has in mind.

## Using the trajectory

If depth is not time, is the depthwise trajectory still useful? We found two places where it is.

### Amplify the late update

The confidence peak at depth 9 precedes substantial changes in candidate scores. We test whether those changes point toward better text. For position $$i$$, let $$C_i$$ contain the 32 highest-scoring tokens under the final readout. We decode by

$$
\hat{y}_i = \arg\max_{v \in C_i} \Big[ \ell_{12,i}(v) + \alpha \big( \ell_{12,i}(v) - \ell_{9,i}(v) \big) \Big],
$$

using the frozen weights and the same soft cap at both depths. Both readouts come from one pass through twelve blocks, so nothing is retrained. Depth 9 was selected from the full-query entropy curves.

<div class="l-page">
  <iframe src="{{ '/assets/html/2026-12-15-yz10683-depthwise-refinement/late_update_strength.html' | relative_url }}" frameborder='0' scrolling='no' height="440px" width="100%"></iframe>
</div>
<div class="caption">
  Interactive 2. Generated-text metrics as the strength α of the late update changes. All points share 384 LM1B or 48 OWT Gaussian inputs. Hover for values.
</div>

At $$\alpha = 0.2$$, generative perplexity under GPT-2 Large <d-cite key="radford2019gpt2"></d-cite> falls by 8.7% on LM1B (paired 95% bootstrap interval [7.4, 9.9]%) and by 5.0% on OWT ([3.7, 6.2]%). Because low perplexity alone can hide repetition <d-cite key="franca2026hacking"></d-cite>, we also report distinct-2 and a kernel MMD <d-cite key="gretton2012mmd"></d-cite> against held-out LM1B text. Both move in the right direction: LM1B MMD falls from .0689 to .0473, and distinct-2 rises on both corpora. At $$\alpha = 0.3$$ diversity keeps improving but perplexity rises again, so the gain depends on the strength, not only the direction. Rescoring a separate LM1B set with Qwen3-0.6B <d-cite key="yang2025qwen3"></d-cite> gives the same picture, from 219.74 to 198.71.

Why should the late update help? Matched controls tie the gain to the direction and location of the late changes.

| Update applied to final logits | GenPPL | Ratio to native [95% interval] |
|---|---|---|
| Amplify depths 9–12 | 185.98 | .908 [.890, .927] |
| Amplify depth 11–12 only | 194.74 | .951 [.933, .969] |
| Amplify depths 6–9 | 254.49 | 1.243 [1.222, 1.265] |
| Shift 9–12 update between positions | 215.97 | 1.055 [1.034, 1.075] |
| Reverse 9–12 update | 248.90 | 1.216 [1.194, 1.237] |

<div class="caption">
  Table 2. Late changes are useful at their original token positions. All arms use the same 192 LM1B inputs.
</div>

Using only the final block's update helps less; drawing the update from the earlier window, moving it to other positions, or reversing it makes things worse. Simply stopping at the confidence peak is much worse still: GenPPL 493.62 versus 204.76 on LM1B and 290.16 versus 166.15 on OWT.

The cost is small. On one B200 GPU at batch size one, median latency rises from 10.74 to 11.37 ms on LM1B (5.9%) and from 11.89 to 13.18 ms on OWT (10.9%). The extra work is one full-vocabulary head application and a candidate selection.

One caution: the adjustment improves the generated distribution but does not make the student more faithful to the teacher. On 96 LM1B inputs, same-noise agreement with the 128-step FLM drops slightly, from 47.26% to 46.62%.

### Keep the commitment block when sharing weights

The second use comes from the abrupt commitment. For each position, define commitment as the first depth from which the final token stays the argmax,

$$
c_i = \min \{ d : y_{k,i} = y_{12,i} \ \text{for every}\ k \ge d \}.
$$

{% include figure.liquid path="assets/img/2026-12-15-yz10683-depthwise-refinement/fig4_commit_cohorts.png" class="img-fluid" %}
<div class="caption">
  Figure 4. The largest new commitment cohort occurs at a checkpoint-specific depth: 7 on LM1B and 5 on OWT. Data use 96 LM1B and 48 OWT inputs.
</div>

The largest cohort of newly committed tokens sits at depth 7 on LM1B (23.7%) and depth 5 on OWT (27.5%). Eight calibration sequences are enough to recover these locations. That makes the block producing the commitment a natural candidate to keep when compressing the model.

We test this with weight sharing in the spirit of Universal Transformers and ALBERT <d-cite key="dehghani2019universal,lan2020albert"></d-cite>, using the depth-conditioned distillation framework of Asiimwe et al. <d-cite key="asiimwe2026depth"></d-cite>. One block is applied eleven times and a private block is applied at the commitment position, with learned depth embeddings added to the task-time conditioning. The embeddings and head stay frozen, and the blocks are fit to the released FMLM's trajectories on Gaussian inputs for 150,000 updates.

| Layout | Params. | Calls | Agree (%) | KL | GenPPL |
|---|---|---|---|---|---|
| Released FMLM | 139.34M | 12 | 100.0 | 0.00 | 116.8 |
| One block shared | 54.99M | 12 | 66.0 | 1.18 | 101.8 |
| Two blocks, contiguous split | 62.66M | 12 | 65.7 | 1.19 | 104.0 |
| Two blocks, alternating | 62.66M | 12 | 68.6 | 1.04 | 106.7 |
| **Two blocks, private block 6** | **62.66M** | **12** | **75.0** | **0.65** | **123.6** |
| Three blocks, separate early and late | 70.34M | 12 | 76.1 | 0.56 | 124.7 |
| Four untied blocks | 77.92M | 4 | 75.0 | 0.62 | 129.3 |

<div class="caption">
  Table 3. LM1B storage and endpoint fidelity. Block 6 is zero-indexed, so it is the block that ends at depth 7. Agreement and KL compare with the released FMLM at the same noise.
</div>

Keeping the commitment block private raises same-noise agreement from 68.6% to 75.0% over alternating two blocks, at equal storage and block calls, and by 9.3 pp over a contiguous split. It stores 55.0% fewer parameters than the release and about 20% fewer than four untied blocks at similar agreement. Across three training seeds its agreement is 75.1% with a 0.1 pp standard deviation. Alternating gives lower GenPPL under this protocol, but the private layout's token entropy (4.08 nats) is closer to the release (4.15) than alternating's (4.02), so the lower perplexity partly reflects less diverse text.

{% include figure.liquid path="assets/img/2026-12-15-yz10683-depthwise-refinement/fig5_private_block.png" class="img-fluid" %}
<div class="caption">
  Figure 5. The private-block layout preserves the commitment transition. (a) Cumulative stability on released FMLM tokens. (b) New commitments to each model's own final tokens at depth 7, on 96 shared LM1B inputs.
</div>

The private layout also keeps the shape of the original trajectory. At depth 7 it stabilizes 51.5% of positions, compared with 51.7% for the release and 46.9% for alternating. Measured against each model's own endpoint, new commitments at depth 7 are 35.85%, 23.70% and 1.71% of positions for the private layout, the release and alternating. Alternating two blocks largely loses the commitment step.

What makes the retained block matter? With distinct attention and eleven tied MLPs, keeping the nominated block's own MLP instead of its successor's raises agreement from 59.68% to 72.12% on LM1B and from 58.85% to 67.26% on OWT. Crossing MLP origin with recipient position shows a source-by-position interaction of 11.25 pp on LM1B and 6.01 pp on OWT: part of the gain comes from compatibility between the inherited MLP and its original layer.

{% include figure.liquid path="assets/img/2026-12-15-yz10683-depthwise-refinement/fig6_width_allocation.png" class="img-fluid" %}
<div class="caption">
  Figure 6. With every MLP narrowed to width 512, giving full width to exactly one of the twelve blocks. The block nominated by commitment ranks first on both corpora.
</div>

Finally, we test the nomination rule under a different compression recipe. Each MLP is reduced to width 512, and exactly one of the twelve is allowed full width. The nominated position ranks first in agreement and endpoint KL on both corpora, ahead of the next best location by 1.66 pp on LM1B and 3.65 pp on OWT. A local reconstruction-error criterion picks block 1 on LM1B instead. Commitment chooses a strong location from the uncompressed generator, before fitting any candidate allocation.

## Connections to course themes

This project uses three ideas from the course in a setting the course did not cover directly. First, our main instrument is a vocabulary lens: the logit lens and tuned lens were developed to expose intermediate predictions in autoregressive transformers <d-cite key="nostalgebraist2020logitlens,belrose2023tuned"></d-cite>, and we apply them to a parallel, one-step generator. Second, the late update is a contrast between layers, close in spirit to DoLa, which contrasts early and late layers to improve autoregressive decoding <d-cite key="chuang2024dola"></d-cite>, and to autoguidance in diffusion <d-cite key="karras2024autoguidance"></d-cite>. Our version uses the confidence peak of a single parallel pass as the reference. Third, the compression experiments are structural interventions: we share, widen and swap blocks, and use the model's own token trajectory to choose where to intervene, related to layer-wise parameter sharing such as MobiLlama <d-cite key="thawakar2024mobillama"></d-cite>.

We did not run the same analysis on an autoregressive model. Most of our measurements depend on things only a flow model has: a multistep teacher started from the same noise, a noise input, and requests that end at an intermediate time. Commitment depth can be computed in an autoregressive model, but there it describes next-token prediction from real context rather than a sentence decided jointly. Whether autoregressive transformers also show a single commitment block is one of the open questions below.

## Limitations and open questions

Our results describe two released twelve-block checkpoints. The full-block compression comparison uses LM1B only; the MLP and width experiments extend the placement evidence to OWT. Generative perplexity is sensitive to scoring choices, so we report distributional metrics and a second scorer alongside it, but human judgments of quality are outside our scope. The explicit query tests measure how much timing can be used through the native head under a lexical candidate budget; a different readout could reveal more.

Several questions stay open:

- Do autoregressive language models also have a block where most tokens commit, and does keeping it help compression there?
- Would a model trained with tokenwise schedules <d-cite key="lee2026async"></d-cite> show a depth signal that maps onto solver time more directly?
- Does the late-update gain hold for larger one-step generators, and can the best strength be chosen without a held-out sweep?

## Reproducibility

The released FLM and FMLM checkpoints come from Lee et al. <d-cite key="lee2026fmlm"></d-cite>. Our analysis code is at [github.com/junwankimm/depth_as_time](https://github.com/junwankimm/depth_as_time). Main experiments ran on NVIDIA B200 and GB200 GPUs.

As an independent check, we reran the one-step readout probe on a second system, an NVIDIA A100 40GB on NYU's Cloud Bursting cluster, using a fresh environment and the same checkpoints. With only 32 LM1B samples, the one-step FMLM reached generative perplexity 121.5 and entropy 4.17, against 116.8 to 119.3 and 4.15 to 4.16 under the same protocol on the original setup. The per-layer pattern matched: a plateau over depths 2 to 6, a jump at depth 7, and a decline to the output.
