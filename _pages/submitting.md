---
layout: page
title: submitting
permalink: /submitting/
description: Step-by-step instructions for submitting your SDL26Fall final project blog post via GitHub Pull Request.
nav: true
nav_order: 3
---

All final projects for **The Science of Deep Learning (NYU CSCI-GA.3033-134, Fall 2026)** follow the **ICLR 2026 Blogposts** (`al-folio` / Distill) format and are submitted via a **GitHub Pull Request (PR)** to [Ced3-han/SDL26Fall-FinalProject](https://github.com/Ced3-han/SDL26Fall-FinalProject).

- **Final Project Blog Post Deadline**: **December 15, 2026 @ 5:00 PM ET** (Final Project Presentations: December 14–15, 2026)
- **Course Website**: [The Science of Deep Learning (NYU CSCI-GA.3033-134)](https://pratyushasharma.github.io/teaching/science-of-deep-learning/)

Once your PR passes automated checks and is merged by the course staff, your blog post will automatically appear on the [Projects]({{ '/blog/' | relative_url }}) page.

---

## 1. Naming Convention

Choose a unique **all-lowercase** slug using your NYU NetID (for teams, use one member's NetID):

```text
2026-12-15-<nyu-netid>-short-topic
```

For example: `2026-12-15-jl17319-scaling-laws`.

You may **only** add or edit files belonging to your own slug:

| Purpose | Required Path |
|---|---|
| Blog post (Markdown) | `_posts/<SLUG>.md` |
| Bibliography (BibTeX, optional) | `assets/bibliography/<SLUG>.bib` |
| Static images (optional) | `assets/img/<SLUG>/...` |
| Interactive HTML figures (optional) | `assets/html/<SLUG>/...` |

> **Do NOT modify** `_config.yml`, layouts, workflows, or other students' files. The automated PR check will reject any PR touching files outside the paths above.

---

## 2. Writing Your Blog Post

Copy `_posts/2026-04-27-distill-example.md` (or the demo student post) as a starting point, or view the rendered [ICLR 2026 Distill Sample Post]({% post_url 2026-04-27-distill-example %}).

### Front Matter

```yaml
---
layout: distill
title: Your Project Title
description: A concise 2–3 sentence summary of your project (plain text, no LaTeX or links).
date: 2026-12-15
future: true
htmlwidgets: true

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

### Formatting Tips

- **Math**: Wrap inline and display math in `$$ ... $$` (MathJax 3).
- **Images**: Place files under `assets/img/<SLUG>/` and embed using `figure.liquid` so paths work under the `/SDL26Fall-FinalProject` subpath:
  ```liquid
  {% raw %}{% include figure.liquid path="assets/img/2026-12-15-jl17319-short-topic/fig1.png" class="img-fluid rounded z-depth-1" %}{% endraw %}
  ```
- **Interactive HTML plots**: Save under `assets/html/<SLUG>/plot.html` and embed with `relative_url`:
  ```html
  {% raw %}<iframe src="{{ '/assets/html/2026-12-15-jl17319-short-topic/plot.html' | relative_url }}" frameborder="0" width="100%" height="460px"></iframe>{% endraw %}
  ```
- **Citations**: Add entries to `assets/bibliography/<SLUG>.bib` and cite with `<d-cite key="citation_key"></d-cite>`.
- **Footnotes**: Use `<d-footnote>Your footnote text.</d-footnote>`.

---

## 3. Local Preview (Recommended)

With [Docker Desktop](https://www.docker.com/products/docker-desktop/) installed, run inside the repository root:

```bash
docker compose up
```

Then open `http://localhost:8080/SDL26Fall-FinalProject/blog/` in your browser.

---

## 4. Submitting via Pull Request

1. **Fork** [Ced3-han/SDL26Fall-FinalProject](https://github.com/Ced3-han/SDL26Fall-FinalProject) to your GitHub account.
2. Create a new branch, add your files under your `<SLUG>`, and push to your fork.
3. Open a **Pull Request** against the `main` branch of `Ced3-han/SDL26Fall-FinalProject`.
4. Set the **PR Title** to your exact `<SLUG>` (e.g., `2026-12-15-jl17319-short-topic`).
5. Wait for the automated **PR Validation** check to turn green. If it fails, read the check log / PR comment, fix the reported issue, and push again.
6. Course staff will review and merge your PR, after which your blog will go live automatically.

For detailed step-by-step instructions and troubleshooting, see `docs/STUDENT_GUIDE.md` in the GitHub repository.
