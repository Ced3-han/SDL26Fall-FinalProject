# Student Submission Guide — The Science of Deep Learning (Fall 2026)

Final projects for **The Science of Deep Learning (NYU CSCI-GA.3033-134, Fall 2026)** are submitted as scientific blog posts using the **ICLR 2026 Blogposts** (`al-folio` / Distill) template. Every approved and merged Pull Request is automatically compiled and published to the unified course showcase website.

- **Final Project Blog Post Deadline**: **December 15, 2026 @ 5:00 PM ET** (Presentations: December 14–15, 2026; Project weight: 35% of course grade)
- **Course Website**: https://pratyushasharma.github.io/teaching/science-of-deep-learning/
- **Brightspace**: https://brightspace.nyu.edu/d2l/home/628908
- **Course Repository**: https://github.com/Ced3-han/SDL26Fall-FinalProject
- **Live Course Website**: https://ced3-han.github.io/SDL26Fall-FinalProject/
- **Course Staff**: Instructor Pratyusha Sharma (`p.sharma@nyu.edu`, OH: Tue 9:00–10:00 AM) · TA Jiahan Li (`jl17319@nyu.edu`, OH: Fri 1:00–2:00 PM)
- **Reference Examples**:
  - Demo student submission: `_posts/2026-12-15-group01-demo-scaling-laws.md`
  - ICLR 2026 official Distill formatting reference: `_posts/2026-04-27-distill-example.md`

---

## Step 1: Choose Your Unique `<SLUG>`

Every student or team must pick a unique **all-lowercase** `<SLUG>` using their NYU NetID (for teams, use one member's NetID), containing only digits, lowercase letters, and hyphens (`-`):

```text
2026-12-15-<nyu-netid>-short-topic
```

- **Valid**: `2026-12-15-jl17319-scaling-laws`
- **Invalid**: `2026-12-15-JL17319_Scaling` (uppercase letters and underscores will fail CI validation)

### Allowed File Paths

Automated CI validation **only** permits adding or modifying files that belong to your `<SLUG>`:

| Purpose | Required Path | Required? |
|---|---|---|
| Main blog post (Markdown) | `_posts/<SLUG>.md` | **Yes** |
| References (BibTeX) | `assets/bibliography/<SLUG>.bib` | Required if citing papers |
| Static figures (PNG/JPG/SVG/GIF) | `assets/img/<SLUG>/...` | Optional |
| Interactive HTML plots | `assets/html/<SLUG>/...` | Optional |

> **Do NOT modify** `_config.yml`, `_pages/`, `_layouts/`, `.github/`, or any other group's files. Pull Requests that touch files outside your `<SLUG>` paths will fail validation automatically. Each individual file must be **under 10 MB** (compress images and animations before committing).

---

## Step 2: Fork and Clone the Repository

1. Open https://github.com/Ced3-han/SDL26Fall-FinalProject and click **Fork** (top right) to create your own copy.
2. Clone your fork locally and create a dedicated submission branch:
   ```bash
   git clone https://github.com/<your-github-username>/SDL26Fall-FinalProject.git
   cd SDL26Fall-FinalProject
   git checkout -b submit/2026-12-15-jl17319-short-topic
   ```

---

## Step 3: Write Your Blog Post (ICLR 2026 Distill Format)

The fastest way to get started is to copy the demo post and rename the files to your `<SLUG>`:

```bash
cp _posts/2026-12-15-group01-demo-scaling-laws.md _posts/2026-12-15-jl17319-short-topic.md
cp assets/bibliography/2026-12-15-group01-demo-scaling-laws.bib assets/bibliography/2026-12-15-jl17319-short-topic.bib
mkdir -p assets/img/2026-12-15-jl17319-short-topic
```

### 1. Required YAML Front Matter

```yaml
---
layout: distill
title: "Your Project Title"
description: A concise 2–3 sentence plain-text summary of your project (do not include LaTeX math or hyperlinks here).
date: 2026-12-15
future: true
htmlwidgets: true
tags: deep-learning your-topic
categories: final-project

mermaid:
  enabled: true
  zoomable: true

authors:
  - name: Your Name
    affiliations:
      name: NYU CSCI-GA.3033-134 (jl17319)
  - name: Teammate Name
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

> **Important Notes**:
> - Section names listed in `toc` must exactly match your Markdown headings (`## ...` / `### ...`) for anchor links to work.
> - Do **not** include `hidden: true` (otherwise your post will be hidden from the Projects index).
> - If your post does not have citations, remove the `bibliography:` line. If you keep it, the filename must be `<SLUG>.bib` and `assets/bibliography/<SLUG>.bib` must exist.

### 2. Formatting Quick Reference

- **Math (MathJax 3)**: Wrap both inline and display equations in `$$ ... $$`:
  - Inline: `$$ L(N, D) = E + A N^{-\alpha} + B D^{-\beta} $$`
  - Display: place `$$ ... $$` on its own paragraph surrounded by blank lines.
- **Static figures** (always use `figure.liquid` so paths work under `/SDL26Fall-FinalProject`):
  ```liquid
  {% include figure.liquid path="assets/img/2026-12-15-jl17319-short-topic/fig1.png" class="img-fluid rounded z-depth-1" caption="Figure 1: Concise figure caption." %}
  ```
- **Interactive HTML figures** (e.g., Plotly HTML exports saved under `assets/html/<SLUG>/plot.html`):
  ```html
  <div class="l-page">
    <iframe
      src="{{ '/assets/html/2026-12-15-jl17319-short-topic/plot.html' | relative_url }}"
      frameborder="0"
      scrolling="no"
      height="450px"
      width="100%"
    ></iframe>
  </div>
  ```
- **Citations**: Add BibTeX entries to `assets/bibliography/<SLUG>.bib` and cite inline with:
  ```html
  <d-cite key="kaplan2020scaling,hoffmann2022chinchilla"></d-cite>
  ```
- **Footnotes**:
  ```html
  <d-footnote>Hoverable footnote text appears here.</d-footnote>
  ```
- **Code blocks**: Use standard fenced Markdown blocks (```` ```python ... ``` ````).

---

## Step 4: Validate and Preview Locally

### 1. Run the Local Validator (No Docker Required)

```bash
bash bin/check_local.sh 2026-12-15-jl17319-short-topic
```

Verify that it prints `✅ Submission validation passed` before committing.

### 2. Preview the Rendered Site Locally (Recommended)

With [Docker Desktop](https://www.docker.com/products/docker-desktop/) installed, run from the repository root:

```bash
docker compose up
```

Wait until you see `Server address: http://0.0.0.0:8080/SDL26Fall-FinalProject/`, then open:

`http://localhost:8080/SDL26Fall-FinalProject/blog/`

Inspect your rendered post to confirm all equations, images, interactive plots, citations, and TOC links render cleanly.

> **No Docker installed?** Run `bash bin/check_local.sh <SLUG>` first, then open your Pull Request — GitHub Actions will run a full Jekyll build in the cloud and report any errors directly on your PR. You can also enable GitHub Pages on your own fork to preview your rendered site.

---

## Step 5: Open a Pull Request

1. Commit and push your changes to your fork:
   ```bash
   git add _posts/2026-12-15-jl17319-short-topic.md \
           assets/bibliography/2026-12-15-jl17319-short-topic.bib \
           assets/img/2026-12-15-jl17319-short-topic/
   git commit -m "Add blog post: 2026-12-15-jl17319-short-topic"
   git push -u origin submit/2026-12-15-jl17319-short-topic
   ```
2. On GitHub, open your fork and click **Contribute → Open pull request** targeting `Ced3-han/SDL26Fall-FinalProject` (`main` branch).
3. **Critical**: Set the **PR Title** to your exact `<SLUG>`, for example:
   ```text
   2026-12-15-jl17319-short-topic
   ```
4. Complete the checklist in the PR description and click **Create pull request**.
5. Wait 1–2 minutes for the **PR Validation** check and automated bot comment:
   - **Green checkmark**: Your submission passed all checks and is ready for course staff review and merge.
   - **Red cross**: Read the bot comment or **Checks → Validate submission & test Jekyll build** log, fix the issue locally, and `git push` to the same branch. CI will automatically re-run (no need to open a new PR).

---

## Troubleshooting Common CI Errors

| Error Message | Cause | Fix |
|---|---|---|
| `PR title / slug ... is invalid` | PR title has uppercase characters, spaces, underscores, or wrong date format | Click **Edit** next to the PR title on GitHub and set it to `2026-12-15-<nyu-netid>-short-topic` |
| `Disallowed file(s): ...` | Modified files outside your `<SLUG>` paths (e.g., `_config.yml` or `.DS_Store`) | Restore or remove those files (`git checkout main -- <file>` or `git rm <file>`) and push again |
| `references assets/bibliography/... but that file does not exist` | Front matter `bibliography` field does not match an existing `.bib` file | Ensure the filename is `<SLUG>.bib` under `assets/bibliography/`, or remove the field |
| `exceed the 10 MB per-file limit` | An image, GIF, or media file exceeds 10 MB | Compress or resize the asset below 10 MB, commit, and push |
| `Jekyll Build Failed` | Liquid syntax error (e.g., unescaped `{{` or `{%` in code snippets) or malformed YAML | Check the build log line number; wrap literal Liquid braces in `{% raw %}...{% endraw %}` |
