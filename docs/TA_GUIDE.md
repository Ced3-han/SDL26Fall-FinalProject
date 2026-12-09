# TA & Instructor Operations Guide (SDL26Fall-FinalProject)

This guide covers repository setup, reviewing and merging student Pull Requests, testing the automated pipeline, cleaning up demo posts before launch, and troubleshooting.

The repository is built on the [ICLR 2026 Blogposts](https://github.com/iclr-blogposts/2026) (`al-folio` / Distill) Jekyll template. Students submit their final project blogs via **Fork + Pull Request**; once a PR passes CI validation and is merged into `main`, GitHub Actions automatically rebuilds and publishes the unified course website.

- **Repository**: https://github.com/Ced3-han/SDL26Fall-FinalProject
- **Live Website**: https://ced3-han.github.io/SDL26Fall-FinalProject/
- **Student Guide**: [docs/STUDENT_GUIDE.md](STUDENT_GUIDE.md)

---

## 1. Repository Configuration Summary

The following settings keep the showcase automated and safe:

1. **GitHub Pages** (**Settings → Pages**):
   - Source: `Deploy from a branch`
   - Branch: `gh-pages`, folder: `/ (root)`
   - Live URL: `https://ced3-han.github.io/SDL26Fall-FinalProject/` (redirects automatically to `/blog/`).
2. **GitHub Actions Permissions** (**Settings → Actions → General**):
   - `deploy.yaml` explicitly requests `contents: write` to update `gh-pages`.
   - `pr-comment.yml` explicitly requests `pull-requests: write` and `actions: read` to post validation results on student PRs.
3. **`main` Branch Protection Ruleset** (**Settings → Rules → `Protect main branch`**):
   - Enforcement status: **Active** on default branch (`main`).
   - Bypass list: **Repository admin** (allows course staff to push site updates directly).
   - Active rules: Restrict deletions, Block force pushes, Require a pull request before merging (`0` required approvals so a single TA can merge), and Require status check **`Validate submission & test Jekyll build`** to pass.
4. **Moving to Another GitHub User or Organization** (if ever needed):
   - Update `url` (and `baseurl`, if the repo name changes) in `_config.yml`, and update repository links in `README.md`, `_pages/about.md`, `_pages/submitting.md`, and `docs/STUDENT_GUIDE.md`.

---

## 2. Daily Review & Merge Workflow

Share [docs/STUDENT_GUIDE.md](STUDENT_GUIDE.md) with students. Once submissions arrive under the **Pull Requests** tab:

1. **Check the CI status**:
   - **Red X**: No manual debugging needed. The bot automatically posts the exact failure reason (wrong PR title, disallowed file edit, missing `.bib`, oversized asset > 10 MB, or Jekyll build error) as a PR comment. Ask the student to fix and push to the same branch.
   - **Green checkmark**: Path isolation, Distill front matter, file sizes, full Jekyll build, and rendered HTML output all passed.
2. **Quickly inspect and merge**:
   - Glance over **Files changed** to confirm the submission looks clean.
   - Click **Merge pull request** (**Squash and merge** keeps `main` history concise).
3. **Browse all merged blogs in one place**:
   - Within ~1–2 minutes of merging, `Deploy Site` updates `https://ced3-han.github.io/SDL26Fall-FinalProject/blog/`.
   - Use the top navbar search (`⌘K` / search icon), **Compact View**, and **Sort A–Z** buttons on `/blog/` to browse and grade student projects systematically.
4. **Staff updates via PR**:
   - Admins can push directly to `main` (via ruleset bypass), or open a PR and apply the **`staff-update`** label so `PR Validation` skips the student file-path restriction while still running the full Jekyll build test.

---

## 3. Preparing for Official Course Submissions

Before opening the repository to students:

1. **Verify course metadata**: Course dates, instructor/TA contacts, and links from [The Science of Deep Learning (NYU CSCI-GA.3033-134)](https://pratyushasharma.github.io/teaching/science-of-deep-learning/) are populated in `_pages/about.md` and `README.md` (Final Project Blog Post Deadline: **December 15, 2026 @ 5:00 PM ET**). Update them there if the schedule changes.
2. **Handle the demo PR & demo post**:
   - Close (or merge, if you want a second live example) demo PR `#1` (`2026-12-15-group02-attention-sink`) and delete branch `demo/2026-12-15-group02-attention-sink` once you are done testing.
   - Optionally remove the `group01` demo post if you want the homepage to show only real student submissions:
     ```bash
     git rm _posts/2026-12-15-group01-demo-scaling-laws.md \
            assets/bibliography/2026-12-15-group01-demo-scaling-laws.bib
     git rm -r assets/img/2026-12-15-group01-demo-scaling-laws \
               assets/html/2026-12-15-group01-demo-scaling-laws
     git commit -m "Remove demo student post before official submissions"
     git push origin main
     ```
   - *(Keep `_posts/2026-04-27-distill-example.md` — it has `hidden: true` so it will not appear in the Projects list, while remaining linked from `/submitting/` as a formatting reference.)*

---

## 4. Troubleshooting (FAQ)

- **Q: A first-time student PR from a fork says "First-time contributors need approval to run workflows."**
  - Click **Approve and run** on the PR page. Alternatively, adjust fork workflow approval settings under **Settings → Actions → General → Fork pull request workflows from outside collaborators**.
- **Q: A student says images load locally but break (404) on the live site.**
  - They hardcoded `/assets/img/...` without the `/SDL26Fall-FinalProject` base URL. Ask them to use `{% include figure.liquid path="assets/img/<SLUG>/fig.png" class="img-fluid" %}` or `{{ '/assets/img/<SLUG>/fig.png' | relative_url }}`.
- **Q: How does a student update their blog after submitting or after merge?**
  - **Before merge**: Push new commits to the same branch on their fork; the PR and CI update automatically.
  - **After merge**: Sync their fork with upstream `main`, edit only files under their `<SLUG>` on a new branch, and open a new PR with the same `<SLUG>` title.
- **Q: How do we raise or lower the 10 MB per-file size limit?**
  - Edit `MAX_FILE_SIZE_MB` near the top of `bin/filter_paths.py`.
- **Q: How do we unpublish the website after the semester ends?**
  - Go to **Settings → Pages** and click **Unpublish site** (or switch the repository visibility to Private under **Settings → General → Danger Zone**).
