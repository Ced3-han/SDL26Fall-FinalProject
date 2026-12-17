// get the ninja-keys element
const ninja = document.querySelector('ninja-keys');

// add the home and posts menu items
ninja.data = [{
    id: "nav-home",
    title: "home",
    section: "Navigation",
    handler: () => {
      window.location.href = "/SDL26Fall-FinalProject/";
    },
  },{id: "nav-projects",
          title: "projects",
          description: "",
          section: "Navigation",
          handler: () => {
            window.location.href = "/SDL26Fall-FinalProject/blog/";
          },
        },{id: "nav-about",
          title: "about",
          description: "",
          section: "Navigation",
          handler: () => {
            window.location.href = "/SDL26Fall-FinalProject/about/";
          },
        },{id: "nav-submitting",
          title: "submitting",
          description: "Step-by-step instructions for submitting your SDL26Fall final project blog post via GitHub Pull Request.",
          section: "Navigation",
          handler: () => {
            window.location.href = "/SDL26Fall-FinalProject/submitting/";
          },
        },{id: "post-depthwise-refinement-in-one-step-language-generation",
        
          title: "Depthwise Refinement in One-Step Language Generation",
        
        description: "A one-step language generator writes a whole sequence in a single forward pass. We read its twelve blocks one at a time and find that it refines toward its own answer late in depth, with an abrupt commitment at one block, rather than replaying the solver steps of its multistep teacher. That trajectory is still useful. Amplifying the updates made after the confidence peak lowers generative perplexity in the same pass, and keeping the block where most tokens commit preserves more of the model under weight sharing.",
        section: "Posts",
        handler: () => {
          
            window.location.href = "/SDL26Fall-FinalProject/blog/2026/yz10683-depthwise-refinement/";
          
        },
      },{id: "post-can-a-world-model-be-extracted-from-a-pretrained-vlm",
        
          title: "Can a World Model Be Extracted from a Pretrained VLM?",
        
        description: "Probing Qwen3.5-9B for predictions of action outcomes.",
        section: "Posts",
        handler: () => {
          
            window.location.href = "/SDL26Fall-FinalProject/blog/2026/ys4907-world-model/";
          
        },
      },{id: "post-skill-or-shortcut-what-dpo-teaches-a-video-model",
        
          title: "Skill or Shortcut? What DPO Teaches a Video Model",
        
        description: "An empty softball field earns a higher physics score than a scene with a player. We trace how evaluator shortcuts and preference-loss shortcuts can inflate metrics without teaching the requested behavior, from VideoPhy-2 physics benchmarks to a controlled camera-motion diagnostic.",
        section: "Posts",
        handler: () => {
          
            window.location.href = "/SDL26Fall-FinalProject/blog/2026/yc7725-dpo-skill-or-shortcut/";
          
        },
      },{id: "post-more-wisdom-from-the-same-parameters-when-attention-residuals-meet-looped-transformers",
        
          title: "More Wisdom from the Same Parameters: When Attention Residuals Meet Looped Transformers",
        
        description: "Can ten Transformer layers do the work of sixty? After training on five billion tokens, our six-pass model with Block Attention Residuals outscored a 60-layer Transformer on three benchmarks with about a third of the parameters. Giving a two-pass model extra passes at inference time produced mixed results.",
        section: "Posts",
        handler: () => {
          
            window.location.href = "/SDL26Fall-FinalProject/blog/2026/yb2055-loop-transformer-resattn/";
          
        },
      },{id: "post-how-does-training-data-difficulty-affect-sft-and-rl",
        
          title: "How Does Training Data Difficulty Affect SFT and RL?",
        
        description: "We examined the effects of training data difficulty on SFT and RL by fine-tuning Qwen3-1.7B-Base with SFT on math problems of different difficulties. We then use GRPO to further fine-tune the SFT checkpoints. We analyzed the pass@k scores, output distribution, and weights of the checkpoints trained.",
        section: "Posts",
        handler: () => {
          
            window.location.href = "/SDL26Fall-FinalProject/blog/2026/tw3196-difficulty-sft-rl/";
          
        },
      },{id: "post-spectral-gates-fine-tuning-by-attenuation",
        
          title: "Spectral Gates: Fine-Tuning by Attenuation",
        
        description: "Can we improve a language model simply by weakening parts of its weight matrices? I explore two ways to learn which singular directions to attenuate through gradient descent. Across eight tasks and three model sizes, the better of these approaches recovers 96.4% of the average performance improvement achieved by rank-1 LoRA using roughly a quarter of the trainable parameters, but leads to greater forgetting.",
        section: "Posts",
        handler: () => {
          
            window.location.href = "/SDL26Fall-FinalProject/blog/2026/sdk9751-spectral-gates/";
          
        },
      },{id: "post-when-does-next-latent-compression-help",
        
          title: "When Does Next-Latent Compression Help?",
        
        description: "Can a navigation model forget a detour without losing track of a one-way street? We test how NextLat handles Manhattan turns and whether it can choose a move when a familiar start and goal appear together for the first time.",
        section: "Posts",
        handler: () => {
          
            window.location.href = "/SDL26Fall-FinalProject/blog/2026/sc12712-nextlat-compression/";
          
        },
      },{id: "post-latent-representations-and-trajectory-curvature-in-diffusion-transformers",
        
          title: "Latent Representations and Trajectory Curvature in Diffusion Transformers",
        
        description: "A preliminary study on how semantic latent representations change diffusion trajectories, comparing DINOv2, SigLIP2, SD-VAE, and pixel-space diffusion models. Geometric properties are analyzed and evaluated, comparing sample quality and geometric measurements.",
        section: "Posts",
        handler: () => {
          
            window.location.href = "/SDL26Fall-FinalProject/blog/2026/sb10889-flow-curvature/";
          
        },
      },{id: "post-learn-or-remember-what-one-test-time-update-does-to-a-model-mid-search",
        
          title: "Learn or remember? What one test-time update does to a model mid-search",
        
        description: "A theorem prover that updates its weights on the lemmas it proves during a search did slightly better than one that only samples. To see why, we built a small code task where every update can be measured and ran 1,800 runs. Reusing a found test beat learning from it. A one-line loss change made negative-only training the best learner in the search and among the worst on new problems.",
        section: "Posts",
        handler: () => {
          
            window.location.href = "/SDL26Fall-FinalProject/blog/2026/rt3394-learn-or-remember/";
          
        },
      },{id: "post-what-39-s-the-delay-editing-the-embedding-toward-the-task-39-s-structure-skips-most-of-the-wait-between-memorization-and-generalization-in-modular-arithmetic",
        
          title: "What&#39;s the delay? Editing the embedding toward the task&#39;s structure skips most of...",
        
        description: "Grokking models memorize fast and generalize late. In modular arithmetic, whose solution is known to be built from waves suited to sin and cos operations, nudging the embedding toward that wave structure partway through the wait makes the model generalize sooner, saving a median 90-97% of the remaining training time. Edited a quarter of the way in, it reaches generalization in about 70% fewer total training steps.",
        section: "Posts",
        handler: () => {
          
            window.location.href = "/SDL26Fall-FinalProject/blog/2026/rm7722-whats-the-delay/";
          
        },
      },{id: "post-what-do-attention-sinks-do-for-training",
        
          title: "What Do Attention Sinks Do for Training?",
        
        description: "Attention sinks and massive activations show up together in almost every trained Transformer, and papers disagree on whether training needs them. I train four language models that differ only in the attention formula so that the two can be told apart. Training needs neither, but a model does need a way for a head to abstain, and that function moves when the sink is removed.",
        section: "Posts",
        handler: () => {
          
            window.location.href = "/SDL26Fall-FinalProject/blog/2026/ql2698-attention-sink/";
          
        },
      },{id: "post-fitting-the-line-an-analysis-of-in-context-learning-behavior-in-regression-tasks",
        
          title: "Fitting the Line: An Analysis of  In-Context Learning Behavior in Regression Tasks",
        
        description: "This project investigates the behavior of Transformer models in linear regression tasks. We systematically vary the number of demonstrations, observation noise, and input distributions to examine when Transformer predictions align with or diverge with classical regression methods.",
        section: "Posts",
        handler: () => {
          
            window.location.href = "/SDL26Fall-FinalProject/blog/2026/ool2004-noisy-lr/";
          
        },
      },{id: "post-do-intruder-dimensions-drive-lora-s-forgetting-in-continual-learning",
        
          title: "Do Intruder Dimensions Drive LoRA’s Forgetting in Continual Learning?",
        
        description: "LoRA fine-tuning introduces intruder dimensions, new high-ranking singular vectors that have been linked to forgetting. Using RoBERTa-base trained sequentially on five tasks, this project tests whether scaling these directions down, projecting them out, or merging task updates reduces catastrophic forgetting in continual learning. The gains over plain LoRA are modest, and intruder overlap correlates only weakly with forgetting, suggesting that the interaction between whole task updates may be a more useful lens than intruder dimensions alone.",
        section: "Posts",
        handler: () => {
          
            window.location.href = "/SDL26Fall-FinalProject/blog/2026/nj2736-forgetting/";
          
        },
      },{id: "post-understanding-lora-adapter-interference-through-loss-geometry",
        
          title: "Understanding LoRA Adapter Interference through Loss Geometry",
        
        description: "I study interference between independently trained LoRA adapters using local gradients and curvature. I compare Taylor predictions with cosine-based baselines for pairwise and multi-adapter merges.",
        section: "Posts",
        handler: () => {
          
            window.location.href = "/SDL26Fall-FinalProject/blog/2026/kt3261-lora-interference/";
          
        },
      },{id: "post-does-sharpness-aware-pretraining-reduce-lora-forgetting-and-do-intruder-dimensions-explain-how",
        
          title: "Does Sharpness-Aware Pretraining Reduce LoRA Forgetting, and Do Intruder Dimensions Explain How?",
        
        description: "Watts et al. showed that language models pretrained with sharpness aware minimization (SAM) forget less of their pretraining data after full finetuning. I test if this also holds for LoRA, and if it is related to the intruder dimensions Shuttleworth et al. showed that LoRA creates. After LoRA Rank 64 finetuning on Python code, Watts et al.&#39;s 60M SAM pretrained model checkpoint learns slightly more code than its AdamW pretrained pair, while its loss on held out web text rises 0.14 nats less. This advantage grows with how much the AdamW model forgets, at both 60M and 150M model checkpoints. Intruder dimensions do not explain it. At equal forgetting, the SAM model has slightly more intruders. The pretraining loss is flatter along these intruders on the SAM model, but because the SAM model&#39;s loss landscape is already flatter in general. Removing these intruders barely changes forgetting. Instead, the whole finetuning update on the SAM model lies along flatter directions.",
        section: "Posts",
        handler: () => {
          
            window.location.href = "/SDL26Fall-FinalProject/blog/2026/jni2003-sam-lora-forgetting/";
          
        },
      },{id: "post-bridging-the-gap-between-lora-and-full-weight-training-in-per-step-updates",
        
          title: "Bridging the Gap between LoRA and Full Weight Training in Per-step Updates",
        
        description: "We compare LoRA with full fine-tuning one optimizer step at a time, measuring how each step changes the weights and, exactly, what the model computes. On Qwen3-0.6B with AdamW, Muon and SGD, LoRA&#39;s steps follow full fine-tuning&#39;s in function space but not in weight space, and how far a run&#39;s steps sit from full fine-tuning&#39;s in the first 1% of training picks LoRA&#39;s best learning rate in 15 of 19 sweeps.",
        section: "Posts",
        handler: () => {
          
            window.location.href = "/SDL26Fall-FinalProject/blog/2026/hx2707-lora-vs-fft-per-step/";
          
        },
      },{id: "post-present-but-not-acquired-how-much-trait-information-subliminal-data-carries-and-what-gets-it-through",
        
          title: "Present but Not Acquired: How Much Trait Information Subliminal Data Carries, and What...",
        
        description: "We measure, in nats, how much information about a teacher&#39;s animal preference its number sequences carry. It is a small trait-specific slice of a much larger generic shift, yet still far more than a student would need to identify the trait, and its amount does not predict which animals transfer. Selecting the most trait-specific sequences from a shifted teacher, or training on the teacher&#39;s soft labels, turns failed or reversed transfer into strong transfer: the information is present, but ordinary training does not acquire it.",
        section: "Posts",
        handler: () => {
          
            window.location.href = "/SDL26Fall-FinalProject/blog/2026/hrf3767-subliminal-information/";
          
        },
      },{id: "post-one-wrong-number-when-do-standard-and-reasoning-llms-follow-an-edited-step",
        
          title: "One Wrong Number: When Do Standard and Reasoning LLMs Follow an Edited Step?...",
        
        description: "When a language model makes an arithmetic error, how often does it affect the final answer? Editing intermediate steps across Qwen2.5, DeepSeek-R1-Distill, and Gemini models shows that changing an equation&#39;s stated result causes far more errors than editing an operand, a brief checking cue raises Qwen2.5-7B recovery from 10.2% to 95.2% with 100% unedited control accuracy at 7B and 72B*, and reasoning models make fewer errors inside an active thinking block than after an empty thinking block.",
        section: "Posts",
        handler: () => {
          
            window.location.href = "/SDL26Fall-FinalProject/blog/2026/hc4569-edited-cot/";
          
        },
      },{id: "post-demo-pr-2-understanding-attention-sinks-in-streaming-transformers",
        
          title: "Demo PR #2: Understanding Attention Sinks in Streaming Transformers",
        
        description: "A second simulated student submission prepared on an unmerged branch so TAs can test the live GitHub Pull Request validation and merge-to-deploy workflow end to end.",
        section: "Posts",
        handler: () => {
          
            window.location.href = "/SDL26Fall-FinalProject/blog/2026/group02-attention-sink/";
          
        },
      },{id: "post-demo-submission-empirical-scaling-laws-under-limited-compute-budgets",
        
          title: "Demo Submission: Empirical Scaling Laws Under Limited Compute Budgets",
        
        description: "A demonstration final project blog post for SDL26Fall illustrating the ICLR 2026 Blogposts (Distill) format, including equations, static figures, interactive HTML charts, BibTeX citations, footnotes, code blocks, and Mermaid diagrams.",
        section: "Posts",
        handler: () => {
          
            window.location.href = "/SDL26Fall-FinalProject/blog/2026/group01-demo-scaling-laws/";
          
        },
      },{id: "post-which-notion-of-complexity-governs-shortcut-learning",
        
          title: "Which Notion of Complexity Governs Shortcut Learning?",
        
        description: "We test whether complexity measures predict when a classifier&#39;s accuracy falls on conflicting shape-background images. CNN V-information and prequential MDL beat a simple baseline at the 50% crossing. The baseline wins at 60% and 70%.",
        section: "Posts",
        handler: () => {
          
            window.location.href = "/SDL26Fall-FinalProject/blog/2026/es6912-shortcut-learning/";
          
        },
      },{id: "post-refusing-isn-t-the-same-as-knowing-does-post-training-make-language-models-over-answer",
        
          title: "Refusing Isn’t the Same as Knowing: Does Post-Training Make Language Models Over-Answer?",
        
        description: "Across 3,200 OLMo 2 responses to financial questions with complete, missing, conflicting or            out-of-period evidence, supervised fine-tuning is associated with a sharp rise in unsupported answering            (Finding 1) that later training partly reverses. But the base model looks safest largely because it refuses            often without tracking the evidence or repeats demonstration text (Findings 2–3), and its prompt response            and confidence numbers also echo the demonstrations (Findings 4–5). We use matched evidence perturbations, a            report-disjoint replication and a reason-sensitive audit to separate how often a model refuses from whether            it recognizes the missing evidence.",
        section: "Posts",
        handler: () => {
          
            window.location.href = "/SDL26Fall-FinalProject/blog/2026/dr4247-olmo-abstention/";
          
        },
      },{id: "post-post-hoc-next-latent-prediction-compression-cost-and-the-inert-intruder-dimensions-of-lora",
        
          title: "Post Hoc Next-Latent Prediction: Compression, Cost, and the Inert Intruder Dimensions of LoRA...",
        
        description: "We retrofit next-latent prediction onto a pretrained 1.7B language model through a LoRA adapter. It halves the error of predicting the next hidden state and lets the same small drafter accept 31% more tokens per speculative-decoding pass, at a cost of 9.7% perplexity and about two points of HellaSwag. NextLat creates LoRA intruder dimensions that next-token fine-tuning does not, but they carry neither the cost nor the gain, and most are reshuffles of the pretrained model&#39;s own nearly tied singular directions.",
        section: "Posts",
        handler: () => {
          
            window.location.href = "/SDL26Fall-FinalProject/blog/2026/ar9799-posthoc-nextlat/";
          
        },
      },{id: "post-laser-for-vision-transformers-and-a-look-at-why-it-helps-language-models",
        
          title: "LASER for Vision Transformers, and a Look at Why It Helps Language Models...",
        
        description: "LASER cuts one weight matrix down to its strongest singular directions and improves fact accuracy in language models, a gain described as removing noise held in the weak directions. In vision models (ViT, ResNet and CLIP) LASER does not improve accuracy, and the weak directions of the fine-tuning update hold the unusual examples: rare classes and memorized wrong labels. In GPT-J and Pythia, LASER fixes only near-misses, and a weight-free calibration recovers most of its gain.",
        section: "Posts",
        handler: () => {
          
            window.location.href = "/SDL26Fall-FinalProject/blog/2026/ag8546-laser-vision/";
          
        },
      },{id: "post-j-bypassing-can-a-model-learn-while-under-j-lens-ablations",
        
          title: "J-Bypassing: Can a model learn while under J-lens ablations?",
        
        description: "We fine-tune Qwen3-1.7B-Base on two-hop questions while ablating each question&#39;s bridge entity in the J-space, and test whether the model learns to answer anyway. It does, first by reading the ablation itself as a hint and then, once that hint is removed, by rotating its J-space away from the lens it was trained against. While the trained model still relies on some form of a J-space, it also learned a representation that is resistant to a refit J-lens, and it exploits a gap left by the J-space ablation method itself.",
        section: "Posts",
        handler: () => {
          
            window.location.href = "/SDL26Fall-FinalProject/blog/2026/ag11838-j-bypassing/";
          
        },
      },{id: "post-sample-blog-post",
        
          title: "Sample Blog Post",
        
        description: "Your blog post&#39;s abstract. Please add your abstract or summary here and not in the main body of your text. Do not include math/latex or hyperlinks.",
        section: "Posts",
        handler: () => {
          
            window.location.href = "/SDL26Fall-FinalProject/blog/2026/distill-example/";
          
        },
      },{id: "books-the-godfather",
          title: 'The Godfather',
          description: "",
          section: "Books",handler: () => {
              window.location.href = "/SDL26Fall-FinalProject/books/the_godfather/";
            },},{id: "news-a-simple-inline-announcement",
          title: 'A simple inline announcement.',
          description: "",
          section: "News",},{id: "news-a-long-announcement-with-details",
          title: 'A long announcement with details',
          description: "",
          section: "News",handler: () => {
              window.location.href = "/SDL26Fall-FinalProject/news/announcement_2/";
            },},{id: "news-a-simple-inline-announcement-with-markdown-emoji-sparkles-smile",
          title: 'A simple inline announcement with Markdown emoji! :sparkles: :smile:',
          description: "",
          section: "News",},{id: "projects-project-1",
          title: 'project 1',
          description: "with background image",
          section: "Projects",handler: () => {
              window.location.href = "/SDL26Fall-FinalProject/projects/1_project/";
            },},{id: "projects-project-2",
          title: 'project 2',
          description: "a project with a background image and giscus comments",
          section: "Projects",handler: () => {
              window.location.href = "/SDL26Fall-FinalProject/projects/2_project/";
            },},{id: "projects-project-3-with-very-long-name",
          title: 'project 3 with very long name',
          description: "a project that redirects to another website",
          section: "Projects",handler: () => {
              window.location.href = "/SDL26Fall-FinalProject/projects/3_project/";
            },},{id: "projects-project-4",
          title: 'project 4',
          description: "another without an image",
          section: "Projects",handler: () => {
              window.location.href = "/SDL26Fall-FinalProject/projects/4_project/";
            },},{id: "projects-project-5",
          title: 'project 5',
          description: "a project with a background image",
          section: "Projects",handler: () => {
              window.location.href = "/SDL26Fall-FinalProject/projects/5_project/";
            },},{id: "projects-project-6",
          title: 'project 6',
          description: "a project with no image",
          section: "Projects",handler: () => {
              window.location.href = "/SDL26Fall-FinalProject/projects/6_project/";
            },},{id: "projects-project-7",
          title: 'project 7',
          description: "with background image",
          section: "Projects",handler: () => {
              window.location.href = "/SDL26Fall-FinalProject/projects/7_project/";
            },},{id: "projects-project-8",
          title: 'project 8',
          description: "an other project with a background image and giscus comments",
          section: "Projects",handler: () => {
              window.location.href = "/SDL26Fall-FinalProject/projects/8_project/";
            },},{id: "projects-project-9",
          title: 'project 9',
          description: "another project with an image 🎉",
          section: "Projects",handler: () => {
              window.location.href = "/SDL26Fall-FinalProject/projects/9_project/";
            },},{
        id: 'social-email',
        title: 'email',
        section: 'Socials',
        handler: () => {
          window.open("mailto:%79%6F%75@%65%78%61%6D%70%6C%65.%63%6F%6D", "_blank");
        },
      },{
        id: 'social-inspire',
        title: 'Inspire HEP',
        section: 'Socials',
        handler: () => {
          window.open("https://inspirehep.net/authors/1010907", "_blank");
        },
      },{
        id: 'social-rss',
        title: 'RSS Feed',
        section: 'Socials',
        handler: () => {
          window.open("/SDL26Fall-FinalProject/feed.xml", "_blank");
        },
      },{
        id: 'social-scholar',
        title: 'Google Scholar',
        section: 'Socials',
        handler: () => {
          window.open("https://scholar.google.com/citations?user=qc6CJjYAAAAJ", "_blank");
        },
      },{
        id: 'social-custom_social',
        title: 'Custom_social',
        section: 'Socials',
        handler: () => {
          window.open("https://www.alberteinstein.com/", "_blank");
        },
      },{
      id: 'light-theme',
      title: 'Change theme to light',
      description: 'Change the theme of the site to Light',
      section: 'Theme',
      handler: () => {
        setThemeSetting("light");
      },
    },
    {
      id: 'dark-theme',
      title: 'Change theme to dark',
      description: 'Change the theme of the site to Dark',
      section: 'Theme',
      handler: () => {
        setThemeSetting("dark");
      },
    },
    {
      id: 'system-theme',
      title: 'Use system default theme',
      description: 'Change the theme of the site to System Default',
      section: 'Theme',
      handler: () => {
        setThemeSetting("system");
      },
    },];
