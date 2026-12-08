# 学生博客提交指南（SDL26Fall Final Project）

本课程期末大作业以 **科学博客（Blog Post）** 形式提交，采用 **ICLR 2026 Blogposts**（Distill / `al-folio`）官方模板。所有通过检查并合并的博客都会自动汇总展示在课程官网上，方便老师、助教和同学浏览。

- **课程仓库**：`https://github.com/Ced3-han/SDL26Fall-FinalProject`
- **课程网站**：`https://Ced3-han.github.io/SDL26Fall-FinalProject/`
- **格式参考范例**：
  - 课程模拟提交范例：`_posts/2026-12-15-group01-demo-scaling-laws.md`
  - ICLR 2026 官方排版参考：`_posts/2026-04-27-distill-example.md`

---

## 第一步：确定你的唯一 `<SLUG>`（非常重要！）

每个小组/同学必须使用**全小写、仅包含数字/小写字母/短横线 `-`** 的唯一标识符 `<SLUG>`：

```text
2026-MM-DD-groupXX-short-topic
```

- 正确示例：`2026-12-15-group01-demo-scaling-laws`
- 错误示例：`2026-12-15-Group01_Scaling`（包含大写字母或下划线，会被 CI 拒绝）

### 允许新增/修改的文件清单

自动化检查**只允许**你改动以下 4 个路径中属于你自己 `<SLUG>` 的文件：

| 用途 | 路径规则 | 是否必需 |
|---|---|---|
| 博客正文（Markdown） | `_posts/<SLUG>.md` | **必需** |
| 参考文献（BibTeX） | `assets/bibliography/<SLUG>.bib` | 有引用时必需 |
| 静态图片（PNG/JPG/SVG 等） | `assets/img/<SLUG>/...` | 可选 |
| 交互式 HTML 图表 | `assets/html/<SLUG>/...` | 可选 |

> **严禁修改** `_config.yml`、`_pages/`、`_layouts/`、`.github/` 或其他同学的文件，否则 PR 校验会自动失败。单个文件大小上限为 **10 MB**（请提前压缩图片/动图）。

---

## 第二步：Fork 并克隆仓库

1. 打开课程仓库页面，点击右上角 **Fork** 到你自己的 GitHub 账号下。
2. 克隆你自己的 Fork 到本地，并新建一个提交分支：
   ```bash
   git clone https://github.com/<你的GitHub用户名>/SDL26Fall-FinalProject.git
   cd SDL26Fall-FinalProject
   git checkout -b submit/2026-12-15-groupXX-short-topic
   ```

---

## 第三步：按 ICLR 2026 模板撰写博客

最快的方法是直接复制范例文件并改名为你的 `<SLUG>`：

```bash
cp _posts/2026-12-15-group01-demo-scaling-laws.md _posts/2026-12-15-groupXX-short-topic.md
cp assets/bibliography/2026-12-15-group01-demo-scaling-laws.bib assets/bibliography/2026-12-15-groupXX-short-topic.bib
mkdir -p assets/img/2026-12-15-groupXX-short-topic
```

### 1. Front Matter（文件开头 YAML 头部，必填）

```yaml
---
layout: distill
title: "Your Project Title"
description: 用 2–3 句纯文本概括你的项目内容（不要在 description 里写 LaTeX 公式或超链接）。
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
      name: SDL26Fall, Group XX
  - name: Teammate Name
    affiliations:
      name: SDL26Fall, Group XX

bibliography: 2026-12-15-groupXX-short-topic.bib

toc:
  - name: Introduction
  - name: Method
  - name: Experiments
  - name: Conclusion
---
```

> **注意**：
> - `toc` 里的章节名必须与正文中的二级/三级标题（`## ...` / `### ...`）一致，才能正确跳转。
> - 不要添加 `hidden: true`（否则文章不会显示在首页列表里）。
> - 如果文章不需要参考文献，直接删除 `bibliography:` 这一行即可；如果保留这一行，文件名必须严格为 `<SLUG>.bib` 且文件真实存在。

### 2. 常用排版语法速查

- **数学公式（MathJax 3）**：行内公式和独立公式都用 `$$ ... $$` 包裹：
  - 行内：`$$ L(N, D) = E + A N^{-\alpha} + B D^{-\beta} $$`
  - 独立成段：上下各空一行写 `$$ ... $$`。
- **插入图片（必须用 `figure.liquid`，避免上线后图片 404）**：
  ```liquid
  {% include figure.liquid path="assets/img/2026-12-15-groupXX-short-topic/fig1.png" class="img-fluid rounded z-depth-1" caption="Figure 1: Your figure caption." %}
  ```
- **插入交互式 HTML 图表（如 Plotly 导出的 HTML）**：
  将文件放到 `assets/html/<SLUG>/plot.html`，正文中写：
  ```html
  <div class="l-page">
    <iframe
      src="{{ '/assets/html/2026-12-15-groupXX-short-topic/plot.html' | relative_url }}"
      frameborder="0"
      scrolling="no"
      height="450px"
      width="100%"
    ></iframe>
  </div>
  ```
- **引用文献**：先在 `assets/bibliography/<SLUG>.bib` 中添加 BibTeX 条目，正文中写：
  ```html
  <d-cite key="kaplan2020scaling,hoffmann2022chinchilla"></d-cite>
  ```
- **侧边注脚**：
  ```html
  <d-footnote>这里写补充说明，鼠标悬停或移动端点击即可展开。</d-footnote>
  ```
- **代码块**：使用标准 Markdown 代码块 ```` ```python ... ``` ````。

---

## 第四步：本地校验与预览

### 1. 运行一键路径与格式校验脚本（无需 Docker，强烈推荐！）

```bash
bash bin/check_local.sh 2026-12-15-groupXX-short-topic
```

看到 `✅ Submission validation passed` 再继续提交。

### 2. 本地渲染预览（推荐安装 Docker Desktop）

在仓库根目录执行：

```bash
docker compose up
```

首次运行会自动拉取官方镜像（约 1–2 分钟），看到 `Server address: http://0.0.0.0:8080/SDL26Fall-FinalProject/` 后，在浏览器打开：

`http://localhost:8080/SDL26Fall-FinalProject/blog/`

点击你的文章，检查公式、图片、引用、目录、交互图表是否全部正常显示。

> **如果电脑没装 Docker**：至少先跑上面的 `bash bin/check_local.sh <SLUG>`，然后直接提 PR，GitHub Actions 会自动在云端帮你跑完整 Jekyll 编译并反馈结果；你也可以在自己 Fork 仓库的 **Settings → Pages** 启用 Pages 预览渲染效果。

---

## 第五步：提交 Pull Request（PR）

1. 将你的改动提交并推送到你自己的 Fork：
   ```bash
   git add _posts/2026-12-15-groupXX-short-topic.md \
           assets/bibliography/2026-12-15-groupXX-short-topic.bib \
           assets/img/2026-12-15-groupXX-short-topic/
   git commit -m "Add blog post: 2026-12-15-groupXX-short-topic"
   git push -u origin submit/2026-12-15-groupXX-short-topic
   ```
2. 打开你自己的 Fork 页面，点击 **Contribute → Open pull request**（目标仓库为课程主仓库 `Ced3-han/SDL26Fall-FinalProject`，目标分支为 `main`）。
3. **关键：把 PR 的标题（Title）严格填写为你的 `<SLUG>`**，例如：
   ```text
   2026-12-15-groupXX-short-topic
   ```
4. 按 PR 模板勾选自查项，点击 **Create pull request**。
5. 等待 1–2 分钟查看 PR 下方的 **PR Validation** 检查结果与机器人评论：
   - **绿色 ✅**：提交成功！等待助教审核并合并后，你的博客就会自动上线到课程网站。
   - **红色 ❌**：查看评论区或 **Checks → Validate submission & test Jekyll build** 的报错提示，在本地修改后重新 `git commit && git push` 到同一个分支，检查会自动重跑，无需重新开 PR。

---

## 常见报错速查

| 报错信息 | 原因 | 解决方法 |
|---|---|---|
| `PR title / slug ... is invalid` | PR 标题格式不对，或含大写/空格/下划线 | 直接在 GitHub PR 页面右上角点 **Edit**，把 PR 标题改为全小写 `2026-MM-DD-groupXX-short-topic` |
| `Disallowed file(s): ...` | 改动了允许路径之外的文件（如 `_config.yml` 或 `.DS_Store`） | 用 `git checkout main -- <误改文件>` 或 `git rm <多余文件>` 还原并重新 push |
| `references assets/bibliography/... but that file does not exist` | Front Matter 写了 `bibliography:` 但对应 `.bib` 文件名不匹配或未提交 | 确保 `.bib` 文件路径与 `<SLUG>.bib` 完全一致，或删除该字段 |
| `exceed the 10 MB per-file limit` | 单张图片/动图/视频超过 10 MB | 压缩图片（如转成合理分辨率 PNG/JPG/WebP），重新 commit & push |
| `Jekyll Build Failed` | Markdown 中的 Liquid 语法（如 `{` `{` 误写）或 YAML 缩进有误 | 检查报错日志里的行号；如果正文代码里含 `{{` 或 `{%`，用 `{% raw %}...{% endraw %}` 包裹 |
