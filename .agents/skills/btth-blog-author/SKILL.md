---
name: btth-blog-author
description: >-
  End-to-end authoring, screenshot optimization, verification, and publishing
  runbook for creating new tutorial posts or albums in BtThBlog (坂田探花 · 专辑志),
  including converting PPTX guides to MDX and deploying via GitHub + Cloudflare Pages.
  Use when the user asks to write a new blog post, start a new album/series,
  convert a PPTX/PDF into a guide, or publish updates to btthblog.pages.dev.
---

# BtThBlog Authoring & Publishing Workflow

Follow these steps whenever adding a new album, writing a new guide, or updating content in `/Users/victor/MyApp/BtThBlog`.

## 1. Plan Album & Chapter Placement
- **New album**: Add `src/content/series/<slug>.json` following `src/content.config.ts` (`slug`, `title`, `subtitle`, `description`, `badge`, `status`, `accent`, `tags`, `order`, `updatedAt`).
- **New post**: Add `src/content/posts/<slug>.mdx` referencing `series` and `seriesOrder`. If inserting before existing posts, renumber `seriesOrder` and grep all `第 0X 篇` references across sibling posts to keep them aligned.

## 2. Research Official Facts & Community Pitfalls
- Verify official download URLs, version numbers, licensing/pricing, and architecture requirements via web search.
- Search Xiaohongshu, Douyin, and Chinese technical forums for the top installation errors and embed each troubleshooting `<Callout />` + `<CommandBox />` inside the exact step where the error occurs.

## 3. Prepare & Optimize Visual Assets
- **From PPTX**: Extract `ppt/media/image*.png` mapped via `ppt/slides/_rels/slide*.xml.rels`.
- **From official docs/KB**: Fetch only clean, watermark-free official screenshots and credit the official source in the `<Figure />` caption.
- **Optimize**: Convert PNG/JPEG assets to WebP (`quality: 86`) in `public/images/<post-slug>/` using local `sharp` (`node_modules/.pnpm/sharp@*/node_modules/sharp`).
- **Inspect**: Visually verify every image with `read_file` before embedding; set `eager` on the first `<Figure />` of each post.

## 4. Author MDX Using Standard Components
Structure every tutorial with consistent components from `src/components/`:
- `<InfoCards />` — 3-column summary at the top
- `<StepBadge />` + `##` headings — picked up automatically by desktop/mobile TOC
- `<CopyBox />` — official download links / copyable credentials
- `<CommandBox />` — one-click copyable CLI/CMD commands
- `<Callout type="info|success|warning|danger" />` — inline pitfall & warning boxes
- `<Figure />` — captioned lightbox screenshots
- `<FaqGrid />` — concise 4-item quick index near the end
- `<PostLink slug="..." />` — all cross-post links
- End cleanly with `<StepBadge label="官方链接" tone="indigo" />` + `## 官方参考链接` (no meta source-audit block).

## 5. Verify Locally
Run full validation before committing:
```bash
pnpm check && pnpm build
```
- Confirm `0 errors`, `0 warnings`, and zero missing `/images/...` paths.
- For visual/mobile verification on the same Wi-Fi, run `pnpm dev --host 0.0.0.0 --port 4321`.

## 6. Commit & Auto-Deploy
```bash
git add .
git commit -m "feat: add <concise description>"
git push origin main
```
Cloudflare Pages automatically builds (`pnpm build` → `dist/`) and publishes to `https://btthblog.pages.dev/` with `CF_PAGES_URL` injected for canonical and `og:image` tags.
