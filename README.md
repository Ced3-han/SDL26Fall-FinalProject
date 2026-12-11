# The Science of Deep Learning (Fall 2026) — Final Project Blog Showcase

**NYU CSCI-GA.3033-134 (5696) · Special Topics · Fall 2026**
New York University, Courant Institute of Mathematical Sciences

This repository hosts all student final project blog posts for **The Science of Deep Learning (Fall 2026)**, formatted using the [ICLR 2026 Blogposts](https://iclr.cc/Conferences/2026/CallForBlogPosts) (`al-folio` / Distill) template and published automatically to a unified course showcase website.

- **Live Blog Showcase**: https://ced3-han.github.io/SDL26Fall-FinalProject/
- **Course Website**: https://pratyushasharma.github.io/teaching/science-of-deep-learning/
- **Brightspace**: https://brightspace.nyu.edu/d2l/home/628908
- **Detailed Student Guide**: [docs/STUDENT_GUIDE.md](docs/STUDENT_GUIDE.md)
- **TA / Instructor Operations Guide**: [docs/TA_GUIDE.md](docs/TA_GUIDE.md)

---

## Course Logistics & Contacts

- **Lectures**: Mondays, 2:45–4:45 PM
- **Instructor**: [Pratyusha Sharma](https://pratyushasharma.github.io/) (`p.sharma@nyu.edu`) — Office Hours: Tuesday 9:00–10:00 AM
- **Teaching Assistant**: [Jiahan Li](https://ced3-han.github.io) (`jl17319@nyu.edu`) — Office Hours: Friday 1:00–2:00 PM

---

## Project Deadlines (Fall 2026)

The final project accounts for **35%** of the course grade.

| Milestone | Deadline (ET) |
|---|---|
| **Project Proposal Due** | October 26, 2026 @ 5:00 PM |
| **Project Mid-Point Check-in Due** | November 16, 2026 @ 5:00 PM |
| **Final Project Presentations** | December 14–15, 2026 |
| **Final Project Blog Post / Report Due (PR Submission)** | **December 15, 2026 @ 5:00 PM** |

> **Submission rule**: Your Pull Request must be opened and passing all automated checks (`PR Validation`) by **December 15, 2026 @ 5:00 PM ET**.

---

## How Students Create & Upload a Blog Post

### Step 1: Choose Your Unique `<SLUG>`

Pick a unique **all-lowercase** slug using your NYU NetID (for teams, use one team member's NetID), with only digits, lowercase letters, and hyphens (`-`):

```text
2026-12-15-<nyu-netid>-short-topic
```

- **Valid**: `2026-12-15-jl17319-scaling-laws`
- **Invalid**: `2026-12-15-JL17319_Scaling` (uppercase letters or underscores will fail CI)

You may **only** add or edit files belonging to your `<SLUG>`:

```text
_posts/
  └── 2026-12-15-<nyu-netid>-short-topic.md          # Main blog post (required)
assets/
  ├── bibliography/
  │   └── 2026-12-15-<nyu-netid>-short-topic.bib     # BibTeX references (required if citing papers)
  ├── img/
  │   └── 2026-12-15-<nyu-netid>-short-topic/        # Static figures (PNG/JPG/SVG/GIF, <10 MB each)
  └── html/
      └── 2026-12-15-<nyu-netid>-short-topic/        # Interactive HTML charts (optional, <10 MB each)
```

> **Do NOT modify** `_config.yml`, `_pages/`, `_layouts/`, `.github/`, or any other group's files. Automated CI rejects any PR that modifies files outside your `<SLUG>` paths or includes any single file larger than **10 MB**.

---

### Step 2: Fork, Clone, and Create a Branch

1. Click **Fork** (top right of this repository) to create a copy under your GitHub account.
2. Clone your fork and create a new branch:
   ```bash
   git clone https://github.com/<your-github-username>/SDL26Fall-FinalProject.git
   cd SDL26Fall-FinalProject
   git checkout -b submit/2026-12-15-jl17319-short-topic
   ```

---

### Step 3: Write Your Blog Post (ICLR 2026 Distill Format)

Start by copying the demo post (or inspect `_posts/2026-04-27-distill-example.md` for full formatting examples):

```bash
cp _posts/2026-12-15-group01-demo-scaling-laws.md _posts/2026-12-15-jl17319-short-topic.md
cp assets/bibliography/2026-12-15-group01-demo-scaling-laws.bib assets/bibliography/2026-12-15-jl17319-short-topic.bib
mkdir -p assets/img/2026-12-15-jl17319-short-topic
```

Required YAML front matter at the top of `_posts/<SLUG>.md`:

```yaml
---
layout: distill
title: "Your Project Title"
description: A concise 2–3 sentence plain-text abstract (no LaTeX or hyperlinks).
date: 2026-12-15
future: true
htmlwidgets: true
tags: deep-learning your-topic
categories: final-project

mermaid:
  enabled: true
  zoomable: true

authors:
  - name: Student One
    affiliations:
      name: NYU CSCI-GA.3033-134 (jl17319)
  - name: Student Two
    affiliations:
      name: NYU CSCI-GA.3033-134

bibliography: 2026-12-15-jl17319-short-topic.bib

toc:
  - name: Introduction
  - name: Method
  - name: Experiments
  - name: Conclusion
---
```

Quick formatting reminders:
- **Math (MathJax 3)**: Wrap inline and display equations in `$$ ... $$`.
- **Images**: Put images in `assets/img/<SLUG>/` and embed using `figure.liquid` (so URLs work under `/SDL26Fall-FinalProject`):
  ```liquid
  {% include figure.liquid path="assets/img/2026-12-15-jl17319-short-topic/fig1.png" class="img-fluid rounded z-depth-1" caption="Figure 1: Caption." %}
  ```
- **Interactive HTML plots**: Put exported HTML files in `assets/html/<SLUG>/` and embed with `relative_url`:
  ```html
  <div class="l-page">
    <iframe src="{{ '/assets/html/2026-12-15-jl17319-short-topic/plot.html' | relative_url }}" frameborder="0" scrolling="no" height="450px" width="100%"></iframe>
  </div>
  ```
- **Citations & Footnotes**: Cite BibTeX keys with `<d-cite key="citation_key"></d-cite>` and add hoverable notes with `<d-footnote>Note text.</d-footnote>`. If you have no citations, delete the `bibliography:` line from your front matter.

---

### Step 4: Validate & Preview Locally

1. **Run the local submission check** (no Docker required):
   ```bash
   bash bin/check_local.sh 2026-12-15-jl17319-short-topic
   ```
   Confirm you see `✅ Submission validation passed`.
2. **Preview the rendered blog locally** (recommended, requires [Docker Desktop](https://www.docker.com/products/docker-desktop/)):
   ```bash
   docker compose up
   ```
   Then open `http://localhost:8080/SDL26Fall-FinalProject/blog/` and verify your math, figures, interactive plots, and citations.

---

### Step 5: Push and Open a Pull Request

1. Commit and push only your `<SLUG>` files to your fork:
   ```bash
   git add _posts/2026-12-15-jl17319-short-topic.md \
           assets/bibliography/2026-12-15-jl17319-short-topic.bib \
           assets/img/2026-12-15-jl17319-short-topic/
   git commit -m "Add final project blog: 2026-12-15-jl17319-short-topic"
   git push -u origin submit/2026-12-15-jl17319-short-topic
   ```
2. Open your fork on GitHub and click **Contribute → Open pull request** against `Ced3-han/SDL26Fall-FinalProject` (`main` branch).
3. **Set the PR Title to your exact `<SLUG>`** (e.g., `2026-12-15-jl17319-short-topic`).
4. Complete the PR checklist and click **Create pull request**.
5. Wait 1–2 minutes for the automated **PR Validation** check and bot comment:
   - **Green checkmark**: Your submission passed path validation, YAML front matter validation, file-size limits, and full Jekyll compilation. Course staff will review and merge it, after which it automatically goes live at `https://ced3-han.github.io/SDL26Fall-FinalProject/blog/`.
   - **Red cross**: Read the bot comment on your PR, fix the reported issue locally, and push again to the same branch (CI re-runs automatically — do not open a duplicate PR).

For full formatting tips and troubleshooting, see [docs/STUDENT_GUIDE.md](docs/STUDENT_GUIDE.md). For technical questions, open a GitHub issue or email Jiahan Li (`jl17319@nyu.edu`).
