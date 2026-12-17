---
layout: distill
title: "Learn or remember? What one test-time update does to a model mid-search"
description: A theorem prover that updates its weights on the lemmas it proves during a search did slightly better than one that only samples. To see why, we built a small code task where every update can be measured and ran 1,800 runs. Reusing a found test beat learning from it. A one-line loss change made negative-only training the best learner in the search and among the worst on new problems.
date: 2026-12-15
future: true
htmlwidgets: true
tags: test-time-learning reinforcement-learning optimization

authors:
  - name: Doyoung Kim
    affiliations:
      name: New York University
  - name: Rish Tyagi
    affiliations:
      name: New York University

bibliography: 2026-12-15-rt3394-learn-or-remember.bib

toc:
  - name: Learning partway through a proof
  - name: Where this sits
  - name: Test-time learning on PutnamBench
  - name: A task where one update can be measured
  - name: A sign kernel predicts one update, then loses track
  - name: Remembering a test usually beats learning from it
  - name: Summing the loss over tokens rescues negative-only training
  - name: On new mutants, updates sharpen
  - name: Where we are taking this
  - name: Appendix
---

## Learning partway through a proof

A competition proof can take a prover hours of search, and it is graded once: Lean accepts the finished proof or it does not. Reinforcement learning has nothing to work with until that single bit arrives, and on hard problems it usually never does.

But a long proof has parts. If the prover first writes a sketch with lemmas left open, Lean can check each lemma as soon as it is proved, which gives a reward long before the theorem is done. We call this structure a reward tree. The question behind this project is whether a prover can use those rewards while it searches: take a gradient step on its checked lemmas and become a better prover for the rest of the same problem. The alternative is to learn nothing and remember: reuse a proved lemma wherever else it fits. We ran learning on Lean first, then built a small code task where each update can be measured and set against remembering.

{% include figure.liquid path="assets/img/2026-12-15-rt3394-learn-or-remember/reward_tree.gif" class="img-fluid" alt="Animation. A theorem is split into lemma A and lemma B. Each node gets several tries, shown as dots that turn green or red. Lemma A, then lemma B, then the theorem pay a reward, in that order." caption="The reward tree. The prover writes a sketch with open lemmas, Lean checks each one, and each check is a reward the prover can learn from before the theorem is proved." %}

## Where this sits

A model that samples many times is already a strong searcher. Coverage, the share of problems solved by at least one sample, keeps rising roughly log-linearly with the number of samples, Lean proofs included <d-cite key="brown2024monkeys"></d-cite>. Any method that learns during the search has to beat a frozen model that simply keeps sampling.

Test-time training updates the weights for each test input. It began with a self-supervised task built from a single test image <d-cite key="sun2020ttt"></d-cite>. For language models, one gradient step on retrieved neighbors of the input cuts bits per byte on the Pile by about 20%, while putting the same neighbors in context helps little <d-cite key="hardt2024ttt"></d-cite>, and brief fine-tuning on a task's own few-shot examples beats prompting with them <d-cite key="akyurek2025ttt"></d-cite>. Both find the update beats putting the same data in context. In our task, reusing a found solution beats the update. Test-time RL replaces the self-supervised loss with a reward. TTRL rewards agreement with the majority-vote answer on unlabeled questions <d-cite key="zuo2025ttrl"></d-cite>. TTT-Discover pairs weight updates with reuse of earlier solutions <d-cite key="yuksekgonul2026discover"></d-cite>, and Dynamic Cheatsheet skips weight updates entirely and keeps a self-curated memory of what worked <d-cite key="suzgun2025cheatsheet"></d-cite>.

Theorem proving has its own versions of these ideas. AlphaProof runs RL at test time on generated variants of a hard problem <d-cite key="hubert2025alphaproof"></d-cite>, and LADDER does the same with easier variants of an integral <d-cite key="simonds2025ladder"></d-cite>. DeepSeek-Prover-V2 sketches a proof as a chain of subgoals and proves each one as its own lemma <d-cite key="ren2025deepseekproverv2"></d-cite>, and uses those lemmas to build its training data. In the reward tree they are rewards during the search. Process reward models give credit for intermediate steps <d-cite key="lightman2023verify"></d-cite>, but they are learned and can be wrong. A lemma that Lean has checked is an exact reward.

Hardt and Sun compare an update with context, and TTT-Discover compares it with reuse, each on one task. Neither measures how far one update moves related goals, or how the loss changes that. The mutant task below does.

We came to this from reinforcement learning for an automated research agent, graded on a hidden test once per long run. That reward was too sparse and too noisy to learn from, and it sent us looking for rewards that arrive often and cannot be argued with. Lean's lemma checks are both.

## Test-time learning on PutnamBench

We ran the reward tree with Goedel-Prover-V2-32B <d-cite key="lin2025goedelv2"></d-cite> on PutnamBench <d-cite key="tsoukalas2024putnambench"></d-cite>. The tree has depth 3 and each subgoal gets 4 tries. The learning arms train a LoRA adapter <d-cite key="hu2021lora"></d-cite> with PPO (3 epochs, clip 0.2, learning rate 4e-5). Ours updates as soon as a batch of lemma tries is checked. Ours-after holds its lemma updates while an attempt at the theorem is open, and applies them once that attempt fails. The frozen prover never updates. On 8 problems with a 5-hour budget each and one seed:

| Arm | Problems solved (of 8) |
|---|---|
| Frozen prover | 2 |
| Ours | 4 |
| Ours-after | 6 |

Four of Ours-after's six solves happened before any update, so the untrained weights wrote them. Two used the updated weights, and the frozen prover had solved one of those two in an earlier 20-problem run. That leaves one problem in our archives that only updated weights solved. A cleaner test holds the subgoals fixed. We took subgoals the frozen prover had attempted and the learner never trained on, and sampled them from the starting weights and from the final adapter. Ours goes from 38.2% to 43.8% per try (+5.6 points; 95% interval over problems [−0.7, +10.8]). Ours-after gains 4.2 points. Neither is significant at this size.

The logs also show a side effect. Over a run, the share of replies that are valid sketches falls from 32.6% to 27.8% for Ours, and from 30.8% to 25.8% for Ours-after. About 95% of batches that contain both a pass and a fail come from leaf lemmas proved directly, so the learning signal mostly rewards proving directly and the prover drifts away from decomposing.

The learning arms solved more problems, and the Lean runs cannot tell us why. Each run takes 5 hours, the prover writes its own subgoals so no two runs see the same ones, and we have one seed. We needed a task where the same kind of update runs in seconds, every arm sees the same subgoals, and everything can be repeated.

## A task where one update can be measured

The task is to kill a mutant. We take a Python function from HumanEval+ or MBPP+ <d-cite key="liu2023evalplus"></d-cite> and change one operator or constant, as in mutation testing <d-cite key="demillo1978hints,jia2011mutation"></d-cite>. The model, Qwen2.5-Coder-1.5B-Instruct <d-cite key="hui2024qwen25coder"></d-cite>, sees the specification and the mutant and writes one line, `assert f(args) == expected`. The reward is 1 if the assert passes on the original function and fails on the mutant. A sandbox runs it, so the reward is exact.

{% include figure.liquid path="assets/img/2026-12-15-rt3394-learn-or-remember/mutant_kill.gif" class="img-fluid" alt="Animation. A function and its mutant differ in one comparison. A candidate assert runs on both: it passes on the original and fails on the mutant, so it kills the mutant." caption="Kill the mutant. A test earns reward only if it tells the original function apart from the planted bug." %}

Each mutant is a goal. Goals come in sets of four from one function: an easy anchor and three hard goals. The anchor plays the part of a lemma, something the model solves early whose update might help the harder goals. We screened 1,175 candidate mutants to build the sets. Anchors pass on 14.6% of tries and hard goals on 2.1%. The 12 analysis functions give 48 goals. Their other mutants, 208 in all, are held out.

Each round, every unsolved goal in a set gets 8 tries. Then one AdamW step updates a fresh LoRA adapter (rank 16, learning rate 1e-4) on that round's tries. A goal stops at its first pass, and a run lasts 8 rounds. The update is simpler than the Lean arm's PPO: one step per round, no clipping and no extra epochs. The arms differ only in how they weight each try in a policy-gradient loss <d-cite key="williams1992reinforce"></d-cite>:

| Arm | Weight on a try |
|---|---|
| Frozen | no update |
| B2 | 1 if it passed, 0 if not (fine-tune on successes) |
| Ours | reward minus the mean reward of that goal's 8 tries, as in GRPO <d-cite key="shao2024deepseekmath"></d-cite> |
| NSR | −1 if it failed, 0 if it passed (push failures down) <d-cite key="zhu2025nsr"></d-cite> |
| Random | Ours, on coin-flip rewards |

One more baseline learns nothing. Replay takes every passing test Frozen found and runs it on the other goals in the set. If a test written for one mutant also kills a sibling, the sibling counts as solved at that round. No weights change.

All arms share the random numbers used for sampling, so until an arm's weights change it writes exactly the same tries as Frozen. Each set runs in three conditions: related (one function's four goals share an adapter), unrelated (four goals from different functions share one) and single-goal. The grid is 5 arms × 72 sets × 5 seeds, or 1,800 runs.

The main measure is coverage AUC on hard goals: the fraction of hard goals solved by each round, averaged over the 8 rounds, in points. Intervals are 95% bootstrap intervals that resample the 12 functions.

## A sign kernel predicts one update, then loses track

Take one AdamW step on goal i. How much does the log-probability of goal j's reference test change? Adam's first step from a fresh optimizer is close to the learning rate times the sign of the gradient <d-cite key="kingma2014adam,balles2017dissecting"></d-cite>. To first order, goal j then changes by

$$K(i, j) = lr \cdot \langle g_j, \operatorname{sign}(g_i) \rangle,$$

where g is the gradient of a goal's reference-test log-probability. It is the sign-gradient kernel of Malladi et al. <d-cite key="malladi2022kernel"></d-cite>. We predicted before the runs that this kernel would track the measured change, and it does. Over all 2,256 ordered pairs of the 48 goals, the rank correlation between predicted and measured change is 0.98. The plain inner product, which SGD would follow, gets 0.93.

{% include figure.liquid path="assets/img/2026-12-15-rt3394-learn-or-remember/kernel.png" class="img-fluid" alt="Scatter plot of predicted against measured change for 2,256 goal pairs. Points lie close to a straight line. Pairs from the same function, in purple, sit at the high end." caption="One AdamW step on goal i, measured on goal j. Pairs from the same function (purple) move about four times more than the rest (median absolute change). Spearman 0.98." %}

For Adam's first step this is close to a Taylor expansion. The fit confirms the measurement works and shows where transfer happens: within a function.

In the loop, the updates are made on the model's own sampled tries, several steps accumulate, and Adam's moment estimates are no longer fresh. In the round after Ours' first step on one goal, 81% of sibling tries already differ from Frozen's. Which siblings move more does not follow the kernel: Spearman 0.14, interval [−0.09, 0.36], over 123 goal–sibling pairs. Part of this is a ceiling, since almost every sibling moves. Malladi et al.'s analysis assumes the model behaves like its linearization around the start of training, and the loop seems to leave that regime within a few steps.

## Remembering a test usually beats learning from it

We expected learning to help: Ours on related goals would beat Ours on unrelated goals, and beat replay. Related beat unrelated by 2.1 points. Replay did better. Frozen reaches 49.2 points of hard-goal AUC and Frozen with replay reaches 58.7. Every learning arm in the main grid lands closer to Frozen. Ours is 7.6 points below replay (interval [−15.4, −0.8]), B2 7.2 below, NSR 9.0 below and Random 19.7 below.

{% include figure.liquid path="assets/img/2026-12-15-rt3394-learn-or-remember/replay.png" class="img-fluid" alt="Dot plot. Each arm's hard-goal AUC minus Frozen with replay, with 95 percent intervals. Frozen, Random, B2, Ours and NSR are all below zero. NSR with the token-sum loss is above zero. Open circles, which add replay of the arm's own tests, move each learner to the right." caption="Hard-goal AUC against Frozen with replay (vertical line). Filled: the arm's own solves. Open: the arm plus replay of its own passing tests. Frozen's row has no replay. NSR, token-sum has 4 seeds; the rest have 5." %}

A toy simulation we wrote before the runs predicted this. Replay wins whenever a test found for one goal often kills a sibling, and in the toy, learning only came out ahead when this cross-kill rate was below about 2 to 5%. We measured 40%: a passing test for one hard goal kills another hard goal in its set 40% of the time. Hard goals from one function are often killed by the same input.

Replay's whole advantage comes from hard goals killing each other. If replay may only use the anchor's tests, learning ties it (Ours +0.3, B2 +0.7). The learners also write more transferable tests: an anchor test from Ours kills a hard goal 14.9% of the time, against 7.4% for Frozen's. And if each learner also replays its own passing tests, its gap to Frozen with replay shrinks to 2.6 to 5.0 points, with every interval including zero.

One learner does reach replay on its own. NSR trained with the token-sum loss of the next section is 2.5 points above Frozen with replay (interval [−6.5, +13.8]). Combined with replay of its own tests, token-sum NSR is 7.6 points above Frozen with replay (interval [−0.6, +18.2]), the highest of any arm we ran.

TTT-Discover reports the same ordering at much larger scale <d-cite key="yuksekgonul2026discover"></d-cite>. In its ablation, reusing past solutions alone beats weight updates alone, and its best method combines reuse with learning under a max-reward objective. Its reuse warm-starts from earlier solutions instead of copying a test to a sibling goal, and we did not test its objective. Lower learning rates (3e-5 and 1e-5, 2 seeds) and 16 rounds instead of 8 (Ours, 1 seed) left every default learner below replay.

## Summing the loss over tokens rescues negative-only training

One change to the loss produced the largest learning effect we saw. NSR trains only on failures. Under the default loss, each try's term is its log-probability averaged over its tokens. Under the token-sum loss, it is summed over tokens and divided by a fixed 32, so the step size stays comparable.

With token-sum, NSR's hard-goal AUC is 11.9 points above Frozen (interval [+2.1, +22.9]), and 12.1 above default NSR. It is above Frozen on all 4 seeds (+1.7 to +17.0). The same switch does nothing for B2 (−0.3).

{% include figure.liquid path="assets/img/2026-12-15-rt3394-learn-or-remember/tokensum.png" class="img-fluid" alt="Two line charts over 8 rounds. Left: mean tokens per try. Frozen stays near 28. Default NSR climbs to about 190. Token-sum NSR climbs more slowly to about 100. Right: share of hard goals solved. Token-sum NSR leads from round 3 and ends at 72 percent, against 64 for Frozen and 63 for default NSR." caption="NSR under two losses, same tries and seeds (seeds 0 and 1, 24 set-seed cells). Token-sum NSR pulls ahead by round 3, while its completions are still as short as Frozen's." %}

Dr. GRPO describes why the default loss fails here <d-cite key="liu2025drgrpo"></d-cite>. Averaging each try's loss over its length means a long wrong answer is pushed down less per token than a short one. When every weight is negative, as in NSR, the bias always points toward longer outputs. After one step, default NSR's completions are 6.5 tokens longer than Frozen's on the same tries, and token-sum NSR's are 0.0 longer. By round 8, default NSR averages 193 tokens against Frozen's 28, and 88% of its tries hit the length cap.

Length is part of it, but not all. A lower learning rate also keeps default NSR short, and then it gains almost nothing (+1.6 and +0.2 points at 3e-5 and 1e-5). On seeds 0 and 1, token-sum NSR is already ahead at round 3 (53% of hard goals solved against 47%) while its completions are 31 tokens against Frozen's 28. It does drift later, to 102 tokens by round 8.

On held-out mutants, token-sum NSR's pass@1 is 14.4 points below Frozen on the same function and 10.9 below on other functions. Counting only parseable completions, the gaps are 13.9 and 9.2 points, so broken formatting does not explain them. Zhu et al. found that NSR keeps pass@k high <d-cite key="zhu2025nsr"></d-cite>. Their loss is our default one, and our default NSR falls 16 to 26 points at every k up to 16, so at this scale and learning rate we do not reproduce their result. Token-sum NSR is a variant they did not test.

{% include figure.liquid path="assets/img/2026-12-15-rt3394-learn-or-remember/tradeoff.png" class="img-fluid" alt="Scatter of five arms. B2 and Ours sit at small in-loop gains and about plus 15 held-out. Token-sum NSR sits at plus 12 in the loop and minus 14 held-out. Default NSR is near zero in the loop and minus 16 held-out. Random is minus 10 in the loop and plus 5 held-out." caption="Gain inside the search (hard-goal AUC) against change in held-out pass@1 on the same function, both in points against Frozen. Held-out is measured once, on the final adapter. Intervals are omitted; token-sum NSR has 4 seeds, the rest 5." %}

## On new mutants, updates sharpen

Pass@k is the chance that at least one of k tries kills a held-out mutant, estimated from 16 tries per mutant. B2 and Ours raise same-function pass@1 by 14 to 15 points (Ours: 24% to 39%). The gain shrinks as k grows: +14.2 at k = 1, +10.0 at k = 4 and +0.9 at k = 16 for Ours, whose pass@16 goes from 70% to 71%. The update sharpens what the model can already do. Across 1,040 mutant-seed pairs, Ours rescues 128 that Frozen missed and loses 119 that Frozen had, about as many as a Frozen redraw at another seed (106 and 106). On other functions the change is about −5 points.

{% include figure.liquid path="assets/img/2026-12-15-rt3394-learn-or-remember/passk.png" class="img-fluid" alt="Line chart of held-out pass at k minus Frozen, for k from 1 to 16. B2 and Ours start near plus 15 and fall toward zero. Random starts at plus 5 and falls to minus 14. NSR stays between minus 16 and minus 26." caption="Held-out pass@k minus Frozen, same-function mutants, final adapter. The gain from B2 and Ours fades as k grows. 208 mutants × 5 seeds, related sets." %}

This is consistent with Yue et al. <d-cite key="yue2025limit"></d-cite>, who find that RL-trained models win at small k and the base model catches up at large k. Here the pattern appears within one function after at most 8 steps. We stop at k = 16, so we cannot test their crossover, where the base model overtakes.

Random rewards raise held-out pass@1 a little (+4.7) and cut pass@16 by 14.4 points. In the search, Random loses 11.6 points on all 48 goals (10.1 on hard goals), and the loss shrinks at lower learning rates. Shao et al. found that random rewards help Qwen2.5-Math only through PPO-style clipping, and rarely help other models <d-cite key="shao2025spurious"></d-cite>. We use no clipping, so our result is what their ablation predicts. Adam also normalizes away the reward's scale, so a step on noise is full-sized.

## Where we are taking this

Every result above is for one 1.5B model, one task family and one kind of reward. Several of them change what we run next on the prover.

The code task says the choice between remembering and learning depends on cross-kill. In Lean, the matching number is how often a proved lemma closes another open subgoal, within a problem and across problems. If it is high, the prover needs a lemma-reuse baseline, and the code task's best arm, a learner plus replay, is the one to port.

Batches that fail need their own learning rule. When every try on a lemma fails, Ours gets no gradient, since every try's weight is zero. NSR is built for that case, and Lean replies run to thousands of tokens, where the default loss's length bias is strongest. We will try token-sum NSR on the prover and score it on subgoals it never trained on.

The reward also teaches the prover what it already does well. The code task shows learners sharpen existing behavior, and in Lean that behavior is proving leaf lemmas directly (the sketch drop above). A reward that pays only for checked lemmas will keep pushing the prover away from sketching, so the tree also needs a reward for a sketch whose lemmas later close.

Ours-after learns between attempts at the theorem, so it is not a true within-trajectory update. Ours is, and on our 8 problems and one seed it solved fewer than Ours-after. The question we most want to answer on the prover is why Ours, which updates inside one trajectory, solved fewer problems than Ours-after, measured with the paired check on fixed subgoals and more seeds.

Each adapter here starts fresh on every problem. We want to keep one adapter across problems and see whether a lemma learned on one theorem helps the next.

AlphaProof-style RL on problem variants and a process reward model, both from the related work above, will run as baselines.

The reward tree should also work outside Lean. A coding problem can be split into subproblems, each with its own unit tests, and those tests play the part of lemmas. The mutant task compared learning with reuse, but it did not test decomposition itself. A decomposed coding task would test the reward tree's central idea, reward before the whole problem is solved, with the same controls we used here.

## Appendix

### Why B2 and Ours cannot learn from a goal before its first pass

B2 weights a try by its reward, so a failed try gets weight 0. Ours subtracts the batch mean, so when every try on a goal fails, every weight is 0 − 0 = 0. Until a goal's first pass, its batch therefore adds exactly nothing to the gradient, since ∇L = (1/N) Σ w<sub>i</sub> ∇ log π<sub>i</sub> = 0. AdamW does not move either. With a zero gradient its moment estimates stay at zero, and the update is 0 / (√0 + ε) = 0.

So a goal trained on its own adapter writes exactly Frozen's tries up to its first pass, and it closes at that pass. The runs confirm this: single-goal B2 and Ours matched Frozen's tries 100% of the time. Before its first pass, a hard goal can only gain through its siblings' updates to the shared adapter. NSR is the exception. It gives a failed try weight −1, so it learns from a goal that has never passed, which is why it is the rule we want for Lean lemmas where every try fails.

### Why Adam ignores the reward's scale

AdamW keeps running averages of the gradient (m) and of its square (v), and steps by lr · m̂ / (√v̂ + ε). If every gradient in a run is multiplied by a constant c, m scales by c and √v by c, so the step does not change, up to ε. Scaling the loss by 10<sup>−3</sup> or 10<sup>3</sup> changes the adapter after 5 steps by about 10<sup>−3</sup> and 10<sup>−6</sup> relative. Paying 10 for a pass instead of 1 does nothing.

The first step from a fresh optimizer is lr · sign(g): every coordinate with a non-negligible gradient moves by exactly the learning rate. This is where the kernel's sign(g<sub>i</sub>) comes from. It is also why random rewards hurt. A coin-flip reward gives a gradient in an arbitrary direction, and Adam turns it into a full-sized step. What Adam does not cancel is the number of steps and their directions.

### The toy simulation

We wrote a small simulation of the loop before running any RL. Each simulated world has 4 functions and 128 candidate tests, each a vector. A goal is solved by 4 tests, some shared with the other goals of its function. The policy is a softmax over tests with a rank-4 adapter on top of fixed base scores, set so that the frozen pass rates match our screening. The loop, the arms, AdamW and the shared random numbers follow the real runs.

Changing how many solving tests goals share changes the cross-kill rate. Replay's gain grows quickly with cross-kill and learning's grows slowly, so learning wins only when cross-kill is close to zero. The first version of the toy put the crossing between 2 and 5%. Rerun with the screening counts of our real hard goals, it falls at 0.02. We measured 0.40.

{% include figure.liquid path="assets/img/2026-12-15-rt3394-learn-or-remember/toy.png" class="img-fluid" alt="Line chart from the toy simulation. Both replay and Ours gain more as the cross-kill rate rises, but replay rises much faster. The lines cross near 0.02. A dashed line marks the measured cross-kill of 0.40, where replay is far ahead." caption="Toy simulation, 500 seeds per point. Learning (Ours) beats replay only below a cross-kill rate of about 0.02. The real hard goals sit at 0.40." %}

### Setup

| | Code task | Lean |
|---|---|---|
| Model | Qwen2.5-Coder-1.5B-Instruct (fp32) | Goedel-Prover-V2-32B |
| Problems | 12 functions, 48 goals (12 anchors, 36 hard), 208 held-out mutants | 8 PutnamBench problems |
| Adapter | fresh LoRA per run, rank 16, α 32, all projections | LoRA |
| Update | one AdamW step per round, lr 1e-4, no KL, no clipping | PPO, 3 epochs, clip 0.2, lr 4e-5 |
| Search | 8 tries per unsolved goal per round, 8 rounds | depth-3 tree, 4 tries per subgoal, 5 hours per problem |
| Sampling | temperature 1.0, top-p 0.95, at most 200 new tokens | |
| Seeds | 5 (token-sum NSR: 4) | 1 |
| Token-sum loss | sum of token log-probabilities divided by 32 | |
| Held-out score | 16 tries per mutant, final adapter, pass@k by the unbiased estimator | paired check on unseen subgoals, 4 tries each |
