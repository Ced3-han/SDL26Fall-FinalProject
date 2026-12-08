---
layout: distill
title: "Demo PR #2: Understanding Attention Sinks in Streaming Transformers"
description: A second simulated student submission prepared on an unmerged branch so TAs can test the live GitHub Pull Request validation and merge-to-deploy workflow end to end.
date: 2026-12-15
future: true
htmlwidgets: true
tags: demo attention transformers
categories: final-project

authors:
  - name: Carol Li
    affiliations:
      name: SDL26Fall, Group 02
  - name: David Wang
    affiliations:
      name: SDL26Fall, Group 02

bibliography: 2026-12-15-group02-attention-sink.bib

toc:
  - name: Motivation
  - name: Key Observation
  - name: Summary
---

> **Note (PR Simulation Branch):** Push this branch to GitHub and open a Pull Request titled `2026-12-15-group02-attention-sink` against `main` to verify the live GitHub Actions PR validator and auto-deployment pipeline.

## Motivation

Autoregressive Transformers frequently allocate a surprisingly large fraction of attention probability mass to the very first token(s) in a sequence, even when those tokens carry minimal semantic content <d-cite key="xiao2024efficient"></d-cite>.

## Key Observation

Because softmax probabilities must sum to one:

$$
\sum_{j=1}^{i} \alpha_{i,j} = 1, \quad \alpha_{i,j} = \frac{\exp(q_i^\top k_j / \sqrt{d})}{\sum_{m=1}^{i} \exp(q_i^\top k_m / \sqrt{d})},
$$

when no recent key strongly matches the current query $$q_i$$, the model dumps residual probability mass onto a stable early token (an *attention sink*).<d-footnote>Retaining just 4 initial sink tokens alongside a sliding KV window restores streaming perplexity without retraining.</d-footnote>

## Summary

Preserving initial sink KV states enables stable infinite-length generation while keeping KV-cache memory bounded.
