# 助教操作手册（SDL26Fall-FinalProject）

本手册面向课程助教与老师，涵盖：**一次性建站上线 → 演练模拟学生提交 → 日常审核与合并 PR → 常见问题排查**。

整个仓库基于 [ICLR 2026 Blogposts](https://github.com/iclr-blogposts/2026)（Jekyll + `al-folio` Distill 模板）裁剪定制，学生通过 **Fork + Pull Request** 提交博客，助教合并后自动合站发布到一个统一网页里逐篇浏览。

---

## 一、一次性初始化：创建公开仓库并上线网站

当前本地目录已经准备好完整的模板、CI 工作流和一份已合并的模拟学生提交（`group01`）。

### 1. 在 GitHub 上创建公开仓库 `SDL26Fall-FinalProject`

- 打开 [github.com/new](https://github.com/new)：
  - **Repository name**：`SDL26Fall-FinalProject`
  - **Visibility**：选择 **Public**（免费版 GitHub Pages 需要公开仓库）
  - **不要**勾选 Initialize with README / `.gitignore` / License（保持空仓库）
- （可选）如果你想用命令行创建，可先重新登录 `gh`：
  ```bash
  gh auth login -h github.com
  gh repo create SDL26Fall-FinalProject --public --source=. --remote=origin --push
  ```

### 2. 推送本地准备好的 `main` 分支

如果在网页建好了空仓库，在本地项目根目录执行：

```bash
git remote add origin https://github.com/Ced3-han/SDL26Fall-FinalProject.git
git push -u origin main
```

> **如果仓库不在 `Ced3-han` 账号下**（例如建在课程 Organization `SDL-Course` 下）：
> 修改 `_config.yml` 第 21 行 `url: https://<你的账号或组织名>.github.io`，同时把 `_pages/about.md`、`_pages/submitting.md`、`README.md` 中的仓库链接替换为新地址，再提交推送即可。

### 3. 开启 GitHub Actions 写权限与 GitHub Pages

1. 进入仓库 **Settings → Actions → General**：
   - 在 **Workflow permissions** 下选择 **Read and write permissions** → 点击 **Save**。
   - （这样 `Deploy Site` 才能自动推送到 `gh-pages` 分支，`Comment PR Validation Result` 才能自动在学生 PR 下留言。）
2. 进入仓库 **Actions** 标签页：
   - 推送 `main` 后，`Deploy Site` 工作流会自动触发（约 2–3 分钟）。如果没自动跑，点左侧 **Deploy Site → Run workflow → Run workflow** 手动触发一次。
   - 等待 `Deploy Site` 变绿后，仓库会自动生成一个 `gh-pages` 分支。
3. 进入仓库 **Settings → Pages**：
   - **Source**：选择 `Deploy from a branch`
   - **Branch**：选择 `gh-pages`，目录选 `/ (root)` → 点击 **Save**。
4. 等待约 1 分钟，访问：
   `https://Ced3-han.github.io/SDL26Fall-FinalProject/`
   首页会自动跳转到 `/blog/`，此时你已经可以看到模拟学生 `group01` 的博客文章（支持公式、静态图、交互式滑块图、BibTeX 引用、侧边注脚、代码块、Mermaid 图）。

### 4. （强烈推荐）开启 `main` 分支保护

进入仓库 **Settings → Rules → Rulesets**（或 **Branches → Add classic branch protection rule**）：
- 目标分支：`main`
- 勾选 **Require a pull request before merging**（或允许管理员 bypass）
- 勾选 **Require status checks to pass before merging**，选中 `Validate submission & test Jekyll build`

这样可以防止误合入编译失败或改坏公共配置的学生 PR。

---

## 二、亲自演练一次完整的“学生提 PR → 自动检查 → 助教合并”流程

本地额外准备了一条未合并的模拟学生分支 `demo/2026-12-15-group02-attention-sink`，你可以用它测试整套 PR 自动化是否生效：

```bash
# 1. 把模拟学生 2 号组的分支推到 GitHub
git push -u origin demo/2026-12-15-group02-attention-sink
```

2. 打开 GitHub 仓库页面，点击 **Compare & pull request**，目标分支选 `main`：
   - **把 PR 标题（Title）精确改为**：`2026-12-15-group02-attention-sink`
   - 点击 **Create pull request**。
3. 观察自动检查：
   - **Actions** 会自动运行 `PR Validation`（路径检查 + YAML Front Matter 校验 + 文件大小检查 + Jekyll 全站编译 + 验证生成的文章 HTML）。
   - 约 2 分钟后检查变绿，机器人会在 PR 评论区贴出 `✅ PR validation and Jekyll build passed!` 以及合并后的预期网址。
   - *(反向测试：你也可以故意把 PR 标题改成大写，或者改动 `_config.yml`，可以看到 CI 立刻变红并自动留言指出具体错因。)*
4. 点击 **Merge pull request** → 等 `Deploy Site` 跑完（约 2 分钟）→ 刷新网站首页，就能看到 `group01` 和 `group02` 两篇博客并排显示！

---

## 三、正式开课前：清理 Demo 文章 & 填写课程信息

正式开放给学生提交前，建议做两件事：

1. **填写课程日期与联系信息**：编辑 `_pages/about.md`，将 `[TBD]` 替换为真实截止日期与助教联系方式。
2. **（可选）删除模拟学生文章**：
   如果你想保留 `group01` 作为公开范例，可以留着；如果希望首页只放真实学生作业，执行：
   ```bash
   git rm _posts/2026-12-15-group01-demo-scaling-laws.md \
          assets/bibliography/2026-12-15-group01-demo-scaling-laws.bib
   git rm -r assets/img/2026-12-15-group01-demo-scaling-laws \
             assets/html/2026-12-15-group01-demo-scaling-laws
   git commit -m "Remove demo student post before course submissions"
   git push origin main
   ```
   *(官方隐藏范例 `_posts/2026-04-27-distill-example.md` 带了 `hidden: true`，不会出现在首页列表里，但网页 `/submitting/` 里的范例链接会用到它，建议保留。)*

---

## 四、日常审核与查看学生提交（核心工作流）

把 [docs/STUDENT_GUIDE.md](STUDENT_GUIDE.md) 发给学生后，助教日常只需要在 GitHub 的 **Pull Requests** 页面操作：

1. **看状态图标**：
   - **红色 ❌**：不用人工排查，机器人已经在 PR 下评论了具体错误（常见原因：PR 标题没写对、改了不该改的文件、图片超过 10 MB、Liquid/BibTeX 语法报错）。让学生改完重新 `git push` 即可自动重跑。
   - **绿色 ✅**：说明文件隔离、Front Matter 和整站 Jekyll 编译全部通过。
2. **检查内容后点击 Merge**：
   - 在 PR 的 **Files changed** 标签快速扫一眼新增文件是否合理。
   - 点击 **Merge pull request**（推荐 **Squash and merge**，提交历史最干净）。
3. **自动上线 & 挨个浏览**：
   - 每次 Merge 到 `main` 后，`Deploy Site` 会自动重新构建并更新网站。
   - 打开 `https://Ced3-han.github.io/SDL26Fall-FinalProject/blog/`：
     - 网站顶部自带 **搜索框**（可按标题、关键词、作者搜索）。
     - 列表顶部有 **Compact View（紧凑视图）** 和 **Sort A–Z（按标题排序）** 按钮，方便老师和助教挨个点进去批改。
4. **助教自己通过 PR 修改公共配置（`_config.yml`、`_pages/` 等）**：
   - 直接推 `main` 不会触发学生路径检查；如果通过 PR 修改，只需给该 PR 打上 **`staff-update`** 标签（Label），`PR Validation` 就会跳过学生文件路径限制，但仍会帮你跑一遍 Jekyll 编译检查。

---

## 五、常见问题排查（FAQ）

- **Q1：学生从 Fork 提 PR 时，GitHub Actions 显示 "First-time contributors need approval to run workflows"？**
  - 这是 GitHub 对公开仓库首次贡献者的默认安全策略。助教在 PR 页面点一下 **Approve and run** 即可。如果想让所有学生 PR 自动运行无需每次点批准，可在 **Settings → Actions → General → Fork pull request workflows from outside collaborators** 调整策略（仅对可信课程仓库建议调整）。
- **Q2：学生说本地预览图片正常，但合到网站后图片裂了？**
  - 99% 是因为学生用了绝对路径 `![](/assets/img/...)` 而没有带 `baseurl`（`/SDL26Fall-FinalProject`）。提醒学生使用模板写法：
    `{% include figure.liquid path="assets/img/<SLUG>/fig1.png" class="img-fluid" %}` 或 `{{ '/assets/img/<SLUG>/fig1.png' | relative_url }}`。
- **Q3：学生想在提交 PR 前修改博客怎么办？**
  - 合并前：学生直接往自己 Fork 的同一分支 `git push`，PR 会自动更新并重新触发 CI 检查。
  - 合并后：学生同步上游 `main` 后，新建分支修改自己 `<SLUG>` 下的文件，再次提 PR（标题仍为同一个 `<SLUG>`）即可。
- **Q4：有学生误传了超大视频导致仓库变大？**
  - `bin/filter_paths.py` 已默认限制单文件不超过 **10 MB**（可在脚本顶部的 `MAX_FILE_SIZE_MB` 调整）。视频建议压缩为轻量 MP4 或嵌入外链/托管链接。
- **Q5：课程结束后不想公开展示怎么办？**
  - 可以直接在 **Settings → Pages** 点 **Unpublish site** 下线网页，或在 **Settings → General → Danger Zone** 把仓库转为 Private（下线 Pages）。
