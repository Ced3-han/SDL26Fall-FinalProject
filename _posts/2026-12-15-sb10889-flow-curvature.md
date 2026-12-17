---
layout: distill
title: "Latent Representations and Trajectory Curvature in Diffusion Transformers"
description: A preliminary study on how semantic latent representations change diffusion trajectories, comparing DINOv2, SigLIP2, SD-VAE, and pixel-space diffusion models. Geometric properties are analyzed and evaluated, comparing sample quality and geometric measurements.
date: 2026-12-15
future: true
htmlwidgets: true
tags: diffusion-transformers representation-learning flow-matching optimization training-dynamics
categories: final-project

authors:
  - name: Srishti Bagchi
    affiliations:
      name: The Science of Deep Learning (NYU, Fall 2026)

bibliography: 2026-12-15-sb10889-flow-curvature.bib

toc:
  - name: Introduction
  - name: Background and Related Works
    subsections:
      - name: Flow Matching and Diffusion
      - name: Curvature Metrics
      - name: Related Works
  - name: Methods
  - name: Results
  - name: Sample Quality
    subsections:
      - name: FID and KID Across Checkpoints
      - name: Coupling and Sample Quality
      - name: Generated Pixel Variance
      - name: Reconstruction Quality
      - name: Validation Loss and FID
  - name: Curvature and Coordinate Space
    subsections:
      - name: Optimization and Training Dynamics
  - name: Grid Sensitivity
    subsections:
      - name: Measurement-Grid Refinement
  - name: Limitations
  - name: Conclusion
  - name: AI Use Statement
  - name: Code
---

## Introduction

Diffusion transformers (DiTs) <d-cite key="peebles2022dit"></d-cite> are a state-of-the-art generative modeling technique for image generation, powering many of the latest image generation models available today. While earlier transformer-based models were applied directly on ambient pixel spaces, inference-time generation was often computationally prohibitive due to the high dimensionality. As such, most architectures used in practice today compress images to a lower dimension latent space using an encoder to make image generation efficient <d-cite key="rombach2021latentdiffusion"></d-cite>. Latent tokens are processed as sequences of patches and a trained decoder restores generated sequences to the original coordinate system. Recent work to improve the encoder achieves state-of-the-art performance by replacing the standard VAE used in traditional implementations with pretrained semantically rich representation autoencoders (RAE) such as DINOv2, SigLIP2, and MAE <d-cite key="zheng2025rae,oquab2023dinov2,tschannen2025siglip2"></d-cite>. Using a latent representation changes not only the dimensionality of the modeling problem, but also the space in which the model learns its sampling trajectory. While these methods can improve image quality, it is less clear how the choice of representation affects the geometry learned by a generative model. 

In the flow-matching setting, we can view generation as a trajectory mapping an initial Gaussian distribution to a target distribution. This formulation allows us to ask whether semantic latent spaces produce simpler transport trajectories. Inspired by the literature on learning straight flows <d-cite key="liu2022rectifiedflow,tong2023otcfm"></d-cite>, we investigate the following question: **Do semantically rich latents enable diffusion transformers to learn lower-curvature path trajectories?**

This question connects two ideas: semantic representations may make images easier to model, while straighter transport paths may be easier to integrate numerically. We ask whether those benefits appear together in a small DiT setting. We hypothesize that averaging conflicting conditional paths can contribute to curved learned trajectories, and if so, the resulting geometry might affect sampling efficiency. 

We distinguish three related questions. Training dynamics concern how the training objective and sample quality change with optimizer updates. Sampling efficiency concerns how accurately a trained model generates samples with a limited number of function evaluations. Measurement-grid resolution concerns how finely we evaluate a trajectory when estimating its geometry. In this study, we compare checkpoints and finite-grid geometry alongside sample quality to lay groundwork for understanding these interactions. We leave it to future work to directly test whether curvature causes faster training or more efficient sampling or vice versa.

We first review flow matching, diffusion, and the curvature metrics used in this study. We then review the core RAE framework and related representation approaches. Lastly, we discuss our results on sample quality, trajectory geometry, and grid sensitivity, and connect these implications to the broader question of how latent spaces change model training.

## Background and Related Works

### Flow Matching and Diffusion

In flow matching, we describe a probability trajectory $$(X_t)_{0 \le t \le 1}$$ for the forward generative process using a velocity field $$u_t$$:

$$
\frac{d}{dt}X_t = u_t(X_t),
\qquad X_0 \sim \rho_0,
\qquad X_1 \sim \rho_1.
$$

In practice, $$\rho_0$$ is typically a Gaussian distribution, representing an initial noise distribution, and $$\rho_1$$ is the data distribution that we aim to model. We can equivalently describe the trajectory using a flow $$\psi_t$$ that maps an initial sample $$X_0$$ to a point further along the generative path:

$$
\frac{d}{dt}\psi_t(x)=u_t(\psi_t(x)),
\qquad \psi_0(x)=x.
$$

Training a neural network to regress against this velocity field provides a simulation-free alternative to learning stochastic diffusion dynamics <d-cite key="lipman2022flowmatching"></d-cite>. However, the method of constructing objectives to regress can introduce conflicts. Independent conditional paths can cross and become averaged by the training objective. The resulting field may have more path curvature induced by the conflicting paths, leading to learning more complex trajectories which can require a more precise numerical integrator or more NFEs to simulate accurately.

Several techniques exist to counteract path conflicts in flow matching. Minibatch optimal transport (OT) couplings aim to reduce this conflict by matching initial and target samples more efficiently <d-cite key="tong2023otcfm"></d-cite>. Rectified-flow methods iteratively removes curvature from transport trajectories <d-cite key="liu2022rectifiedflow"></d-cite>. Scalable Interpolant Transformers use the same transformer backbone <d-cite key="ma2024sit"></d-cite>, while rectified-flow transformers apply this formulation to large-scale image generation <d-cite key="esser2024rectifiedtransformers"></d-cite>. However, notably, a straighter trajectory does not necessarily lead to a higher quality sample. Therefore, we consider the relationship between trajectory geometry and sample quality as another dimension of experimental study.

### Curvature Metrics

To characterize trajectory geometry, we use velocity $$v=dX_t/dt$$ and acceleration $$a=d^2X_t/dt^2$$. Curvature $$\kappa$$ is computed using the component of acceleration perpendicular to the velocity:

$$
a_\perp=a-\frac{\langle a,v\rangle}{|v|^2}v,
\qquad
\kappa=\frac{|a_\perp|}{|v|^2}.
$$

We primarily use two path-based diagnostics, normalized bending and relative length excess:

$$
B_{\mathrm{norm}}=LB,
\qquad
B=\int \kappa^2\,ds,
\qquad
E_{\mathrm{rel}}=\frac{L}{D}-1.
$$

Here, $$L=\int ds$$ is the arc length and $$D=\lVert X_1-X_0\rVert$$ is the direct distance between endpoints. Lower normalized bending and relative length excess indicate less geometrically complex transport. The implementation used RK4 integration and excludes near-zero-speed samples. Moreover, relative length excess is undefined when endpoint distance is zero.

### Related Works

The core RAE work uses pretrained representation encoders and trained decoders, adapting DiTs to work in latent spaces <d-cite key="zheng2025rae"></d-cite>. The primary achieved benefit of RAEs is the introduction of rich, semantic latent representations to achieve high-quality sample generation. This is in comparison to the traditional method of working either directly in pixel space or using locally isotropic variational autoencoder latents. 

Our contribution is an exploratory comparison of trajectory geometry and sample quality across DINOv2, SigLIP2, SD-VAE, and pixels, including measurements in both native and decoded coordinates. Specifically, we compare quality at fixed optimizer updates and examine whether trajectory bending varies with representation. 

## Methods

We train diffusion transformers using four different representation spaces: frozen DINOv2 representations, SigLIP2 representations, SD-VAE latents, and ambient pixels using a width-64, depth-2 DiT backbone. Semantic latents had shape 768x16x16 and SD-VAE latents had shape 4x32x32. All pretrained encoders and decoders were frozen during training. 

We use the CIFAR-10 dataset <d-cite key="krizhevsky2009learning"></d-cite> for training and evaluation, using 1,000 images for training and 256 non-overlapping images for validation. Images were resized to 256x256 using bicubic interpolation. For each representation, we consider independent and minibatch-optimal-transport couplings and two random seeds. We evaluate checkpoints after 1,000 and 5,000 training updates. For optimization, we use the Adam optimizer with learning rate 0.001 and a batch size of 8. Comparing checkpoints at the same number of updates allows us to compare sample quality under a fixed optimization budget using FID and KID metrics using 256 generated and 256 real images at 32 solver steps. We also compare generated pixel variance with real-image pixel variance.

To examine trajectory geometry, we evaluate grids with increasing measurement resolution, using 8, 16, and 32 steps. Native-space measurements use two particles, while pixel-space measurements use one. As such, these measurements serve as diagnostics rather than converged estimates of continuous trajectory curvature for this preliminary study.

## Results

## Sample Quality

### FID and KID Across Checkpoints

We first compare validation FID across comparable experiment runs. SD-VAE has the lowest FID, followed by DINOv2, SigLIP2, and pixels. At 1,000 updates, mean FID is 248.9, 304.3, 328.5, and 376.0, respectively. At 5,000 updates, the corresponding means are 221.5, 295.0, 326.8, and 348.7.

Mean KID follows the same ordering at each checkpoint. In the case of SigLIP2, mean FID changes little between checkpoints, decreasing by 1.77.

| Representation | Updates | FID $$\downarrow$$ | KID $$\downarrow$$ | Generated/real variance |
|---|---:|---:|---:|---:|
| DINOv2 | 1,000 | 304.3 | 0.259 | 0.37 |
| DINOv2 | 5,000 | 295.0 | 0.237 | 0.43 |
| SD-VAE | 1,000 | 248.9 | 0.184 | 0.93 |
| SD-VAE | 5,000 | 221.5 | 0.139 | 0.88 |
| SigLIP2 | 1,000 | 328.5 | 0.316 | 0.53 |
| SigLIP2 | 5,000 | 326.8 | 0.311 | 0.45 |
| Pixels | 1,000 | 376.0 | 0.386 | 1.88 |
| Pixels | 5,000 | 348.7 | 0.323 | 1.58 |

Values are means for each representation and update budget.

<div class="row mt-3">
  <div class="col-sm mt-3 mt-md-0">
    {% include figure.liquid path="assets/img/2026-12-15-sb10889-flow-curvature/panel_b_fid_vs_optimizer_updates-no-caption.png" class="img-fluid rounded z-depth-1" caption="Validation FID at 1,000 and 5,000 optimizer updates for all four representations. Thin lines connect nominally matched seed and coupling settings; diamond-marked lines show representation means." %}
  </div>
</div>

<div class="row mt-3">
  <div class="col-sm mt-3 mt-md-0">
    {% include figure.liquid path="assets/img/2026-12-15-sb10889-flow-curvature/figure_1_matched_fid_slope.png" class="img-fluid rounded z-depth-1" caption="Validation FID across four representations for nominally matched experiment runs." %}
  </div>
</div>

### Coupling and Sample Quality

Minibatch OT coupling on FID does not show clear benefit in this study. Among 16 nominally matched comparisons, minibatch-OT has lower FID in seven and higher FID in nine. These comparisons do not indicate a general advantage for either coupling.

<div class="row mt-3">
  <div class="col-sm mt-3 mt-md-0">
    {% include figure.liquid path="assets/img/2026-12-15-sb10889-flow-curvature/additional_ot_fid-no-caption.png" class="img-fluid rounded z-depth-1" caption="Validation FID difference between OT and independent coupling for each representation, seed, and checkpoint. Negative values favor OT." %}
  </div>
</div>

### Generated Pixel Variance

We also compare generated pixel variance to real-image variance, where a ratio of 1 indicates equal variance. On average, DINOv2 and SigLIP2 samples have lower variance than the real images, SD-VAE is similar to the real variance, and pixel-space samples have higher variance. These observations may indicate that different representations under fixed training conditions produce samples with varying levels of pixel-level diversity, which could possibly come from an introduction of bias from the choice of latent.

<div class="row mt-3">
  <div class="col-sm mt-3 mt-md-0">
    {% include figure.liquid path="assets/img/2026-12-15-sb10889-flow-curvature/figure_5_variance_vs_fid-no-caption.png" class="img-fluid rounded z-depth-1" caption="Generated-to-real pixel variance and validation FID for all four representations. The dotted line indicates equal variance." %}
  </div>
</div>

### Reconstruction Quality

The reported reconstruction diagnostics differ substantially between SD-VAE and the two semantic encoders. The SD-VAE exhibits higher PSNR and lower LPIPS, indicating better reconstruction quality compared to the semantic encoders. Paired with the generative results, this suggests that SD-VAE may be better suited to the studied DiT model size and training setup than the other representations, a limitation of our study, rather than general capability across all settings.

<div class="row mt-3">
  <div class="col-sm mt-3 mt-md-0">
    {% include figure.liquid path="assets/img/2026-12-15-sb10889-flow-curvature/additional_reconstruction-no-caption.png" class="img-fluid rounded z-depth-1" caption="Reported reconstruction PSNR in dB (higher is better) and LPIPS (lower is better). Each encoder has one value repeated across checkpoints; pixels are excluded because PSNR is unavailable." %}
  </div>
</div>

### Validation Loss and FID

Validation loss decreased across update budgets  in all experimental runs along with decreasing FID, but not always. In three of the four SigLIP2 runs, FID increased despite lower validation loss. This finding indicates that a lower validation objective did not always coincide with better sample quality. 

<div class="row mt-3">
  <div class="col-sm mt-3 mt-md-0">
    {% include figure.liquid path="assets/img/2026-12-15-sb10889-flow-curvature/additional_loss_vs_fid-no-caption.png" class="img-fluid rounded z-depth-1" caption="Validation loss and FID at two checkpoints in each experimental run. Each line connects one seed and coupling." %}
  </div>
</div>

## Curvature and Coordinate Space

Next, we compare checkpoint FID with normalized bending. In the graphic below, switching between native and pixel space demonstrates how measurements change depending on the choice of coordinate space. However, differing particle counts and grid resolutions can influence the effect of changing coordinate systems. Normalized bending is summarized using the median across 8, 16, and 32 measurement steps. 

<div class="l-page">
  <iframe
    src="{{ '/assets/html/2026-12-15-sb10889-flow-curvature/curvature-explorer.html' | relative_url }}"
    title="Explore curvature and sample quality by measurement space"
    width="100%"
    height="700"
    frameborder="0"
    loading="lazy"
  ></iframe>
</div>

In native representation space, normalized bending differs across representations but does not have a simple relationship with FID. The median across checkpoints at 32 grid steps is 4.35 for SD-VAE, 1.91 for DINOv2, 14.74 for SigLIP2, and 4.56 for pixels. At the same resolution, relative length excess is 0.051, 0.019, 0.043, and 0.012, respectively.

When we decode trajectories and measure them in pixel space, DINOv2 has substantially higher median bending than SD-VAE, SigLIP2, and pixels. At 32 steps, median pixel-space normalized bending is 446.69 for DINOv2, 91.33 for SD-VAE, 78.87 for SigLIP2, and 4.12 for pixels. The corresponding SigLIP2 median relative length excess is 0.980. These finite-grid results do not support a simple explanation in which lower curvature corresponds to better sample quality, as shown by SD-VAE which had the best FID while retaining substantial pixel-space bending.

<div class="row mt-3">
  <div class="col-sm mt-3 mt-md-0">
    {% include figure.liquid path="assets/img/2026-12-15-sb10889-flow-curvature/figure_2_3_bending_vs_fid_combined-no-caption.png" class="img-fluid rounded z-depth-1" caption="Normalized bending and validation FID for all four representations in native and decoded pixel spaces. Each point is one model checkpoint, with bending summarized across the three measurement grids." %}
  </div>
</div>

This contrast between native and decoded coordinates illustrates an important property of curvature: measured values depend on how states are represented in coordinate space and measured. A lower bending value in one space therefore cannot automatically be interpreted as easier geometry in another.

<div class="row mt-3">
  <div class="col-sm mt-3 mt-md-0">
    {% include figure.liquid path="assets/img/2026-12-15-sb10889-flow-curvature/additional_native_pixel_bending-no-caption.png" class="img-fluid rounded z-depth-1" caption="Native versus pixel-space normalized bending for each checkpoint, using the median across 8, 16, and 32 measurement steps. Pixel-trained models use pixel coordinates in both modes." %}
  </div>
</div>

Relative length excess offers another view of trajectory geometry. All representations exhibit higher length excess compared to pixels, indicating that trajectories are more curved or elongated in their respective measurement spaces. These results are consistent with the native and pixel-space bending observations, further showing that the choice of measurement space does in fact affect the perceived geometry of trajectories.

<div class="row mt-3">
  <div class="col-sm mt-3 mt-md-0">
    {% include figure.liquid path="assets/img/2026-12-15-sb10889-flow-curvature/additional_length_vs_fid-no-caption.png" class="img-fluid rounded z-depth-1" caption="Relative length excess versus validation FID for each checkpoint in native and pixel measurement spaces. Length excess is the median across 8, 16, and 32 steps, and the vertical axes are logarithmic and independently scaled." %}
  </div>
</div>

### Optimization and Training Dynamics

The training loss falls most sharply early in training and decreases more slowly before 5,000 updates. 

<div class="row mt-3">
  <div class="col-sm mt-3 mt-md-0">
    {% include figure.liquid path="assets/img/2026-12-15-sb10889-flow-curvature/training_loss_history-no-caption.png" class="img-fluid rounded z-depth-1" caption="Training loss at each optimizer update over a maximum training budget of 5,000 updates. Faint traces show individual updates; solid lines show trailing 100-update means." %}
  </div>
</div>

Comparing between two checkpoints (at 1,000 updates and 5,000 updates), sample quality improves in 13 of 16 runs. Among those 13, median native-space bending increases in 10 runs. From these results, we observe a tendency for improved sample quality to be associated with increased native-space bending. This observation suggests the relationship between trajectory geometry and sample quality is more nuanced than previously assumed.

<div class="row mt-3">
  <div class="col-sm mt-3 mt-md-0">
    {% include figure.liquid path="assets/img/2026-12-15-sb10889-flow-curvature/additional_training_change-no-caption.png" class="img-fluid rounded z-depth-1" caption="Change from 1,000 to 5,000 updates in validation FID and median-over-grid normalized bending for each experimental run. Negative FID change indicates improvement. " %}
  </div>
</div>

While trajectory geometry provides a way to compare representation spaces, it is less clear whether these differences make a model any easier to optimize. For example, SigLIP2's mean FID remains nearly unchanged between checkpoints despite its distinct bending values, illustrating why geometry alone does not establish a learning-speed advantage. Recent work on cross-layer information routing also identifies architectural factors that affect DiT training <d-cite key="xu2026routing"></d-cite>, suggesting that we need to consider more than representation geometry when studying how a model learns. 

## Grid Sensitivity

### Measurement-Grid Refinement

We also examine how trajectory measurement changes with increasing measurement-grid resolution. As the grid is refined from 8 to 32 steps in both native and pixel spaces, median normalized bending increases for all four representations. For SigLIP2, native medians increase from 3.60 to 8.56 to 14.74, while pixel-space medians increase from 35.66 to 55.93 to 78.87. Relative length excess changes less across grids, but remains substantially distinct between native and pixel measurement spaces. These results show that estimated bending depends heavily on the resolution of the measurement grid and on the coordinate system in which it is measured. In this preliminary study, relative length excess appears more converged in measurement than normalized bending, but further investigation is needed to determine whether this trend holds at even higher grid resolutions.

<div class="row mt-3">
  <div class="col-sm mt-3 mt-md-0">
    {% include figure.liquid path="assets/img/2026-12-15-sb10889-flow-curvature/figure_6_grid_sensitivity-no-caption.png" class="img-fluid rounded z-depth-1" caption="Finite-grid sensitivity of normalized bending and relative length excess for all four representations. Thin lines show individual checkpoints; thick lines show medians. Vertical axes are logarithmic and independently scaled." %}
  </div>
</div>


## Limitations

This study has limitations and is therefore preliminary: it uses a small experimental grid, holds DiT backbone width and depth constant and uses few seeds for evaluation. While representations are frozen during training, differences in parameter size and patch bottlenecks are unaccounted for and should be considered in future work. SD-VAE has roughly 168,000 trainable parameters, while DINOv2, SigLIP2, and pixels have approximately 265,000 parameters. The comparison therefore does not isolate effects from the encoder and decoder process. While the results in this study show a consistent ordering of sample quality, they do not establish general superiority or a causal relationship between representation choice, training dynamics, and trajectory curvature.

## Conclusion

This study compared sample quality and trajectory geometry across four representations. Curvature measurements did not yield a straightforward explanation for the observed differences in sample quality. Native-space bending varied across representations without a consistent association with FID, while DINOv2 trajectories exhibited the highest median bending after decoding into pixel space despite achieving lower FID than the pixel representation. Further, normalized bending increases with grid refinement for all representations, with SigLIP2 showing the largest increase in native space and DINOv2 exhibiting the highest bending in pixel space. Relative length excess is less sensitive to grid resolution but remains distinct between native and pixel measurements. These observations highlight the importance of measurement resolution and coordinate system in interpreting trajectory geometry.

While the results shown by this study do not indicate a relationship does not exist between geometry of learned trajectories and training dynamics, they also do not establish one. These findings highlight the continued need to better characterize how choice of representation changes the geometry of learned trajectories, the modeling problem parameterized by deep neural networks, and downstream performance. Future studies should widen the experimental grid, especially by selecting from among a range of model depths and widths to more directly control for encoder and decoder effects. Further, model size could be better matched to parameter count, and measurements assessed through further grid refinement. Investigation of optimization dynamics could include monitoring training loss versus conflicts in the velocity field, or evaluating sampling quality under few NFEs. Further research could also examine whether differences in pixel variance and representation geometry account for variation in generation quality.

### AI Use Statement

AI tools were used to assist with brainstorming, code generation, literature survey, and drafting. The author takes full responsibility for data, analysis, and reporting of results.

### Code

The code for this project is available at [flow-curvature-diagnostic](https://github.com/srishtibagchi/flow-curvature-diagnostic).
