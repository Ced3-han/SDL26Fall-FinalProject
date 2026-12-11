#!/usr/bin/env python3
"""Validate a student blog submission PR against SDL26Fall-FinalProject rules.

Usage:
    python3 bin/filter_paths.py <SLUG> <changed_file_1> [<changed_file_2> ...]

Rules checked:
1. SLUG matches ^2026-\\d{2}-\\d{2}-[a-z0-9][a-z0-9-]*$ (strictly lowercase).
2. Every changed file belongs solely to <SLUG>:
   - _posts/<SLUG>.md (or .html)
   - assets/bibliography/<SLUG>.bib
   - assets/img/<SLUG>/...
   - assets/html/<SLUG>/...
3. At least one post file (_posts/<SLUG>.md or .html) exists and has valid
   Distill YAML front matter (layout, title, description, date, authors).
4. If `bibliography` is specified in front matter, it matches `<SLUG>.bib`
   and `assets/bibliography/<SLUG>.bib` exists.
5. No individual submitted file exceeds MAX_FILE_SIZE_MB (default: 10 MB).
"""

import os
import re
import sys
import yaml

SLUG_PATTERN = re.compile(r"^2026-\d{2}-\d{2}-[a-z0-9][a-z0-9-]*$")
MAX_FILE_SIZE_MB = 10


def parse_front_matter(post_path: str):
    with open(post_path, "r", encoding="utf-8") as f:
        text = f.read()
    if not text.startswith("---"):
        return None, "Post file must start with YAML front matter (`---`)."
    parts = text.split("---", 2)
    if len(parts) < 3:
        return None, "Post file YAML front matter is missing a closing `---`."
    try:
        data = yaml.safe_load(parts[1])
    except yaml.YAMLError as exc:
        return None, f"Invalid YAML front matter: {exc}"
    if not isinstance(data, dict):
        return None, "YAML front matter must parse as a key-value mapping."
    return data, None


def main() -> int:
    if len(sys.argv) < 2:
        print("Usage: python3 bin/filter_paths.py <SLUG> <changed_files...>")
        return 1

    slug = sys.argv[1].strip()
    changed_files = [f.strip() for f in sys.argv[2:] if f.strip()]
    errors = []

    if not SLUG_PATTERN.match(slug):
        errors.append(
            f"PR title / slug `{slug}` is invalid. "
            "It must be all-lowercase and match `2026-MM-DD-<nyu-netid>-short-topic` "
            "(e.g., `2026-12-15-jl17319-scaling-laws`; digits, lowercase letters, and hyphens only)."
        )

    if not changed_files:
        errors.append("No changed files detected in this Pull Request.")

    escaped_slug = re.escape(slug)
    allowed_patterns = [
        re.compile(rf"^_posts/{escaped_slug}\.(md|html)$"),
        re.compile(rf"^assets/bibliography/{escaped_slug}\.bib$"),
        re.compile(rf"^assets/img/{escaped_slug}/.+$"),
        re.compile(rf"^assets/html/{escaped_slug}/.+$"),
    ]

    disallowed = [
        path
        for path in changed_files
        if not any(pat.match(path) for pat in allowed_patterns)
    ]
    if disallowed:
        formatted = ", ".join(f"`{p}`" for p in disallowed)
        errors.append(
            "Only files belonging to your slug may be added or modified "
            f"(`_posts/{slug}.md`, `assets/bibliography/{slug}.bib`, "
            f"`assets/img/{slug}/...`, `assets/html/{slug}/...`). "
            f"Disallowed file(s): {formatted}."
        )

    # Check post file existence and front matter
    post_md = f"_posts/{slug}.md"
    post_html = f"_posts/{slug}.html"
    post_path = post_md if os.path.isfile(post_md) else (post_html if os.path.isfile(post_html) else None)

    if post_path is None:
        errors.append(
            f"Missing post file: expected `_posts/{slug}.md` (matching your PR title `{slug}`)."
        )
    else:
        fm, fm_err = parse_front_matter(post_path)
        if fm_err:
            errors.append(f"`{post_path}`: {fm_err}")
        else:
            if fm.get("layout") != "distill":
                errors.append(f"`{post_path}`: front matter `layout` must be `distill`.")
            for required_key in ("title", "description", "date", "authors"):
                if not fm.get(required_key):
                    errors.append(f"`{post_path}`: missing required front matter field `{required_key}`.")
            if fm.get("hidden") is True:
                errors.append(f"`{post_path}`: please remove `hidden: true` so your post appears on the Projects page.")

            bib_file = fm.get("bibliography")
            if bib_file:
                expected_bib = f"{slug}.bib"
                if bib_file != expected_bib:
                    errors.append(
                        f"`{post_path}`: `bibliography` is `{bib_file}`, expected `{expected_bib}`."
                    )
                bib_path = os.path.join("assets", "bibliography", str(bib_file))
                if not os.path.isfile(bib_path):
                    errors.append(
                        f"`{post_path}` references `{bib_path}`, but that file does not exist."
                    )

    # Check file sizes to prevent accidental commits of large binaries/videos
    oversized = []
    max_bytes = MAX_FILE_SIZE_MB * 1024 * 1024
    for path in changed_files:
        if os.path.isfile(path):
            size = os.path.getsize(path)
            if size > max_bytes:
                oversized.append(f"`{path}` ({size / (1024 * 1024):.1f} MB)")
    if oversized:
        errors.append(
            f"File(s) exceed the {MAX_FILE_SIZE_MB} MB per-file limit: {', '.join(oversized)}. "
            "Please compress images/media before committing."
        )

    if errors:
        print("❌ Submission validation failed:")
        for idx, err in enumerate(errors, 1):
            print(f"{idx}. {err}")
        return 1

    print(f"✅ Submission validation passed for `{slug}` ({len(changed_files)} file(s) checked).")
    return 0


if __name__ == "__main__":
    sys.exit(main())
