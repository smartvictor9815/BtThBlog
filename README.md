# 坂田探花 · 专辑志（BtThBlog）

以**「专辑（Series）」**为核心组织方式的个人实战教程与效率指南博客，基于 **Astro 5 + MDX + Tailwind CSS v4** 构建，输出纯静态页面（`dist/`），支持一键部署到 Cloudflare Pages、GitHub Pages、Vercel 或自建 NAS Nginx。

## 快速开始

```bash
# 安装依赖
pnpm install

# 本地开发预览（默认 http://localhost:4321）
pnpm dev

# 类型与模板检查
pnpm check

# 构建纯静态产物到 dist/
pnpm build

# 本地预览生产构建结果
pnpm preview
```

## 目录结构

```text
src/
├── content.config.ts          # 专辑与文章 Content Collections Schema
├── content/
│   ├── series/                # 专辑配置（每个专辑 1 个 JSON 文件）
│   │   └── macos-vm-guide.json
│   └── posts/                 # 图文指南（每篇文章 1 个 MDX / MD 文件）
│       └── macos-install-win11-vmware-fusion-26h2.mdx
├── components/                # 教程专用组件（CopyBox / StepBadge / Callout / Figure / InfoCards / FaqGrid）
├── layouts/                   # 全站布局与文章双栏阅读布局（含目录、进度条、灯箱）
├── pages/                     # 首页、专辑广场、专辑详情、文章详情路由
└── styles/global.css          # 浅色/深色主题与正文排版样式
public/
└── images/                    # 教程实拍截图（按文章目录归档）
```

## 如何新增专辑与文章

### 1. 新增一个专辑
在 `src/content/series/` 下新建 `<专辑slug>.json`：

```json
{
  "slug": "my-new-series",
  "title": "新专辑名称",
  "subtitle": "一句话定位说明",
  "description": "详细介绍这个专辑解决什么问题、适合谁看。",
  "badge": "专辑 02",
  "status": "连载中",
  "accent": "emerald",
  "tags": ["标签1", "标签2"],
  "order": 2,
  "updatedAt": "2027-01-01"
}
```

### 2. 在专辑下新增一篇指南
在 `src/content/posts/` 下新建 `.mdx` 文件，在 frontmatter 中将 `series` 指向对应专辑的 `slug`，并设置 `seriesOrder` 排序即可自动出现在首页、专辑目录与上一篇/下一篇导航中。

文章内可直接复用以下组件：
- `<CopyBox />`：一键复制链接 / 密码 / 命令卡片
- `<StepBadge label="步骤 01" />`：步骤分隔徽章
- `<Callout type="info|success|warning|danger" title="...">`：高亮提示与避坑预警
- `<Figure src="/images/..." alt="..." caption="..." />`：带点击放大灯箱的实拍图
- `<InfoCards />` / `<FaqGrid />`：三栏速览卡与两栏排错问答网格

## 部署到 Cloudflare Pages（推荐）

本项目已内置 `public/_headers`（安全头 + 静态资源缓存）并默认使用 `https://btthblog.pages.dev`（可用 `SITE_URL` 覆盖） 生成完整 HTTPS 的 `og:image` 与 `canonical`。支持两种上线方式：

### 方式 A：连接 GitHub 自动部署（推荐，后续 `git push` 自动更新）
1. 在 GitHub 新建仓库并将本项目推送上去。
2. 登录 [Cloudflare Dashboard](https://dash.cloudflare.com/) → **Workers & Pages** → **Create** → **Pages** → **Connect to Git**。
3. 填写构建配置：
   - **Framework preset**：`Astro`
   - **Build command**：`pnpm validate`
   - **Build output directory**：`dist`
   - **Environment variables（环境变量）**：添加 `NODE_VERSION = 22`（如果绑定了自定义域名，再加一条 `SITE_URL = https://你的域名`）
4. 点击 **Save and Deploy**，约 1 分钟即可获得免费全球 HTTPS 域名（`*.pages.dev`），并可在 Custom domains 中免费绑定自己的域名。

### 方式 B：终端一键直传（无需建 GitHub 仓库）
在项目根目录运行：
```bash
pnpm deploy:cf
```
首次运行会自动打开浏览器登录 Cloudflare 账号，授权后直接构建并将 `dist/` 上传到 Cloudflare Pages 返回公网 HTTPS 链接。

## 其他纯静态部署方式

运行 `pnpm build` 后，将生成的 `dist/` 目录直接部署到任意静态托管服务：

- **Vercel**：连接 Git 仓库，构建命令填 `pnpm build`，输出目录填 `dist`。
- **自建 NAS / Nginx**：直接将 `dist/` 目录内容拷贝到 Web 站点根目录即可。
- **GitHub Pages（子路径部署）**：如仓库名为 `BtThBlog`，构建时指定环境变量：
  ```bash
  SITE_URL="https://<你的用户名>.github.io" BASE_PATH="/BtThBlog/" pnpm build
  ```

## 发布前验证

使用 Node.js 22.13+ 和 pnpm 11，运行 `pnpm install --frozen-lockfile` 后执行 `pnpm validate`。该命令依次检查已发布文章、执行 Astro 类型检查、构建站点并校验页面中的站内路径、目录锚点、图片尺寸及 SEO 地址。GitHub Actions 在推送和 PR 时额外验证子路径构建，不负责部署。

- 文章修改后填写 `updatedDate`，最近更新、专辑日期和结构化数据会随之更新。没有文章的专辑使用 `updatedAt`。
- 文章及专辑使用不同的 slug。构建会生成 `/og/<slug>.png`。专辑 JSON 可用 `cover` 指向该图。中文字体仅在构建时使用。
- 站点提供 `/rss.xml` 与 `/sitemap-index.xml`。即使设置了 `CF_PAGES_URL`，默认正式域名仍为 `https://btthblog.pages.dev`。
- 自动检查只识别常规 MDX 写法与紧邻 PostLink 的篇号。外链内容、版本限制、价格、截图内容及文字中的篇号仍需人工复核。
- 阅读时自动在当前浏览器记录所在章节。再次打开文章时可点击“继续阅读”，不会覆盖分享链接的章节定位。


## 教程与排查入口

- 文章的 `goal` 和 `tool` 决定首页的需求入口。标签用于主题索引和文末的相关阅读。
- 每个安装步骤用唯一的 `<StepBadge label="步骤 01" />` 紧接二级标题。目录随滚动高亮，前后导航按二级标题顺序跳转。
- 在 frontmatter 的 `faq` 中维护四个问题，每项包含 `q`、`accent`、`target` 及解法。将 `target` 填为相应 StepBadge 的完整 label，在文末放置 `<FaqGrid items={frontmatter.faq} />`。问题排查页会自动收录。
- 只有经过实测才填写 `testedAt` 和 `testedEnvironment`（设备、系统与软件版本的键值对）。软件更新后需重新确认适用范围。
- 初次运行浏览器检查先执行 `pnpm exec playwright install chromium`，再运行 `pnpm validate && pnpm test:browser`。可通过 `CHROMIUM_PATH` 使用本地 Chromium。
- 构建后可运行 `pnpm check:links` 检查官方页面。GitHub Actions 每周一执行一次，404/410 标记失败，超时、登录及访问限制需人工复核。NAS 不在自动巡检范围内。
