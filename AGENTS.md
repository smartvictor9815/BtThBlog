---
description: Editorial guardrails, UI/component invariants, and deployment conventions for BtThBlog (坂田探花 · 专辑志).
---

# BtThBlog Project Rules

## Brand & Identity
- Site name: `坂田探花 · 专辑志` (`BtThBlog`), live at `https://btthblog.pages.dev/`.
- Author Xiaohongshu config lives centrally in `src/config/site.ts` (`@坂田探花`, ID `11417256190`). Do not hardcode social links elsewhere.
- Apple Silicon chip coverage defaults to `M1–M5 全系` unless a specific chip restriction exists.

## Content & Editorial Guardrails
1. **Official-first accuracy**: Verify all vendor download URLs, pricing, edition limits, and OS compatibility before publishing. Never claim custom/pre-injected drivers or unverified features.
2. **Embed pitfalls inline**: Research real-world Chinese community pitfalls (Xiaohongshu, Douyin, technical forums) and embed each error + fix directly inside the installation step where it occurs. Keep the bottom FAQ concise (4-item quick index).
3. **Clean article endings**: End posts with `<StepBadge label="官方链接" tone="indigo" />` and `## 官方参考链接`. Do **not** add a `本指南信息源与核对说明` or meta-audit section.
4. **Download & compliance policy**:
   - Paid commercial software guides (e.g. Parallels Desktop) must only provide official channels (no private NAS links). Include an official pricing/edition table and an objective piracy/crack security warning section (never provide crack tools, scripts, or bypass steps).
   - Free software guides that include optional NAS mirror links must pair them with official links and note concurrency fallback.
5. **Cross-reference integrity**: Whenever inserting or reordering posts (`seriesOrder`), audit and update all chapter number references across every post in the same album.
6. **Every guide needs real visuals ("有图有真相")**: Always accompany every tutorial post with real, watermark-free official screenshots or local captures (sourced from official vendor pages, official GitHub repositories, or App Store listings). Never publish text-only guides.

## Component & Media Invariants
- **Internal links**: Always use `<PostLink slug="..." />` inside MDX; never hardcode `/posts/...`.
- **Commands**: Always wrap shell/CMD/PowerShell commands in `<CommandBox />` so users can copy with one click.
- **Clipboard**: Always use the global `window.__btthCopyText(text)` helper defined in `src/layouts/BaseLayout.astro` (handles both HTTPS and LAN HTTP).
- **Images**: Convert all screenshots to WebP (`quality: 86`) under `public/images/<post-slug>/`, visually inspect every image before embedding, and call out any UI-version difference in the caption.
- **UI polish**: Preserve the warm paper (`#fafaf8`) + deep ink + cobalt accent (`#0369a1`) + Xiaohongshu vermilion (`#D9381E`) palette. Do not use English eyebrow kickers above Chinese headings, emojis as UI icons (use 1.75px SVG), or one-sided accent bars on rounded boxes.

## Build, Preview & Deployment Conventions
- Package manager: `pnpm` v11+ (`allowBuilds` is configured in `pnpm-workspace.yaml`, not `package.json`).
- Mobile LAN preview: run `pnpm dev --host 0.0.0.0 --port 4321`.
- Verification gate before commit: run `pnpm check && pnpm build` and verify zero broken `/images/...` refs and zero errors.
- Git & Cloudflare Pages: **NEVER run `git push` unless the user explicitly asks to push or publish**. When explicitly asked, push via HTTPS (`origin` → `https://github.com/smartvictor9815/BtThBlog.git`, SSH port 22 times out on this network) to `main` for automatic Cloudflare Pages deployment.
