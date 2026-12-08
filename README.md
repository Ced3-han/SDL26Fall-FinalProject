# SDL26Fall Final Project — Course Blog Showcase

This repository hosts all student final project blog posts for **SDL26Fall**, formatted with the [ICLR 2026 Blogposts](https://iclr.cc/Conferences/2026/CallForBlogPosts) (`al-folio` / Distill) template and automatically published to GitHub Pages.

- **Live Website**: `https://Ced3-han.github.io/SDL26Fall-FinalProject/` *(live once GitHub Pages is enabled)*
- **Student Submission Guide (学生提交指南)**: [docs/STUDENT_GUIDE.md](docs/STUDENT_GUIDE.md)
- **TA / Instructor Operations Guide (助教操作手册)**: [docs/TA_GUIDE.md](docs/TA_GUIDE.md)

---

## How It Works

1. **Students** fork this repository, add their blog post and assets under a unique lowercase `<SLUG>` (`2026-MM-DD-groupXX-short-topic`), preview locally via Docker, and open a **Pull Request** against `main` with PR title equal to `<SLUG>`.
2. **GitHub Actions (`PR Validation`)** automatically verifies:
   - The PR title matches the lowercase `<SLUG>` format.
   - Only files belonging to `<SLUG>` are modified (`_posts/<SLUG>.md`, `assets/bibliography/<SLUG>.bib`, `assets/img/<SLUG>/...`, `assets/html/<SLUG>/...`).
   - YAML front matter is valid (`layout: distill`, `title`, `description`, `date`, `authors`, matching `.bib` if used) and no single file exceeds 10 MB.
   - The full Jekyll site builds without errors and renders the student's post.
3. **TAs / Instructors** review passing (green) PRs and click **Merge pull request**.
4. **GitHub Actions (`Deploy Site`)** automatically rebuilds and publishes all merged student blogs to a single searchable website.

---

## Allowed File Layout per Student Submission

```text
_posts/
  └── 2026-MM-DD-groupXX-short-topic.md          # Main blog post (Distill Markdown)
assets/
  ├── bibliography/
  │   └── 2026-MM-DD-groupXX-short-topic.bib     # BibTeX references (optional)
  ├── img/
  │   └── 2026-MM-DD-groupXX-short-topic/        # Static figures (PNG/JPG/SVG/GIF, <10 MB each)
  └── html/
      └── 2026-MM-DD-groupXX-short-topic/        # Interactive HTML charts (optional)
```

---

## Quick Local Commands

```bash
# 1. Check submission paths, slug, YAML front matter, and file sizes locally
bash bin/check_local.sh 2026-12-15-group01-demo-scaling-laws

# 2. Preview the rendered site locally with Docker
docker compose up
# Open: http://localhost:8080/SDL26Fall-FinalProject/blog/
```
