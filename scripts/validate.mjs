import { existsSync, readFileSync, readdirSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { parse as yaml } from 'yaml';
import { parse as html } from 'parse5';

const files = (root, pattern) => readdirSync(root, { recursive: true })
  .filter(name => pattern.test(name)).map(name => join(root, name));
const read = path => readFileSync(path, 'utf8');
function error(path, message) {
  console.error(path, message);
  process.exitCode = 1;
}

function checkPosts() {
  const posts = new Map();
  const chapters = new Set();
  const albums = new Set();
  for (const file of files('src/content/series', /\.json$/)) {
    const { slug } = JSON.parse(read(file));
    if (albums.has(slug)) error(file, '专辑 slug 重复');
    albums.add(slug);
  }
  for (const file of files('src/content/posts', /\.mdx?$/)) {
    const [, front, body] = read(file).replaceAll('\r\n', '\n').match(/^---\n([\s\S]*?)\n---\n([\s\S]*)$/) ?? [];
    if (!front) { error(file, '缺少 frontmatter'); continue; }
    const data = yaml(front);
    if (data.draft) continue;
    if (/<FaqGrid\b/.test(body) && data.faq?.length !== 4) error(file, 'FAQ 应包含四个问题');
    if (data.testedAt && !data.testedEnvironment) error(file, '请填写实测环境');
    if (body.includes('share.cgi') && (!body.includes('https://support.broadcom.com') && /vmware/.test(file) ||
        /parallels/.test(file) || !/限速|高峰/.test(body) || /http:\/\/[^\s]*share\.cgi/.test(body)))
      error(file, '检查 NAS 的 HTTPS、官方渠道及高峰回退说明');
    const id = file.slice('src/content/posts/'.length).replace(/\.mdx?$/, '');
    const chapter = data.series + '/' + data.seriesOrder;
    if (!albums.has(data.series)) error(file, '找不到专辑');
    if (chapters.has(chapter)) error(file, '章节重复 ' + chapter);
    if (posts.has(id) || albums.has(id)) error(file, '封面路径冲突 ' + id);
    chapters.add(chapter);
    posts.set(id, { file, body, data });
    if (Date.parse(data.updatedDate) < Date.parse(data.pubDate)) error(file, '更新日期早于发布日期');
    if (!/<StepBadge label="官方链接" tone="indigo"\s*\/>\s*## 官方参考链接\s+[\s\S]*https:\/\//.test(body) ||
        body.split(/^## /m).at(-1).split('\n')[0].trim() !== '官方参考链接') error(file, '请以官方参考链接收尾');
    if (/http:\/\/(?!127\.0\.0\.1|localhost)/.test(body)) console.warn(file, '请人工确认 HTTP 链接');
    if (/(?:href=["']|\]\()\/posts\//.test(body)) error(file, '请使用 PostLink');
    if (/^```(?:sh|bash|shell|powershell|cmd|zsh)\b|\x60(?:ipconfig|Set-ExecutionPolicy|OOBE\\|start ms-cxh:)/im.test(body))
      error(file, '请使用 CommandBox');
    for (const [, src] of body.matchAll(/src=["'](\/images\/[^"'?]+)/g)) {
      if (!existsSync(join('public', src))) error(file, '截图不存在 ' + src);
    }
  }
  for (const { file, body, data } of posts.values()) {
    for (const [, prefix, id] of body.matchAll(/([^\n<>]*)<PostLink\s+slug=["']([^"']+)["']/g)) {
      const target = posts.get(id);
      if (!target) { error(file, '找不到已发布文章 ' + id); continue; }
      const number = [...prefix.matchAll(/第\s*(\d+)\s*篇/g)].at(-1)?.[1];
      if (number && target.data.series === data.series && +number !== target.data.seriesOrder)
        error(file, '篇号与目标不符 ' + id);
    }
  }
  console.log('已检查专辑', albums.size, '已发布文章', posts.size);
}

function checkOutput() {
  const base = '/' + (process.env.BASE_PATH || '').split('/').filter(Boolean).join('/');
  const prefix = base === '/' ? base : base + '/';
  const origin = new URL(process.env.SITE_URL || 'https://btthblog.pages.dev').origin;
  const pages = files('dist', /\.html$/);
  const images = new Set();
  const anchors = [];
  const pageIds = new Map();
  for (const file of pages) {
    const ids = new Set();
    pageIds.set(file, ids);
    const route = origin + prefix + file.slice(5).replace(/index\.html$/, '');
    const meta = new Map();
    const schemas = [];
    let screenshots = 0;
    function visit(node) {
      const attrs = Object.fromEntries((node.attrs ?? []).map(a => [a.name, a.value]));
      if (attrs.id && ids.has(attrs.id)) error(file, '重复 ID ' + attrs.id);
      if (attrs.id) ids.add(attrs.id);
      const key = attrs.rel === 'canonical' ? 'canonical' : attrs.property || attrs.name;
      if (key && (key === 'canonical' || key.startsWith('og:') || key === 'description')) {
        if (meta.has(key)) error(file, '重复标签 ' + key);
        meta.set(key, attrs.href ?? attrs.content);
      }
      if (attrs.type === 'application/ld+json') {
        try { schemas.push(...[JSON.parse(node.childNodes[0].value)].flat()); }
        catch { error(file, 'JSON-LD 解析失败'); }
      }
      if (attrs.rel === 'canonical' && !attrs.href.startsWith(origin + prefix)) error(file, 'canonical 域名或路径异常');
      const image = attrs.property === 'og:image' ? attrs.content : undefined;
      if (image && !image.startsWith(origin + prefix)) error(file, '分享图片域名或路径异常');
      for (const ref of [attrs.href, attrs.src, image]) {
        if (!ref) continue;
        const url = new URL(ref, route);
        if (url.origin !== origin) continue;
        const path = decodeURIComponent(url.pathname);
        const target = join('dist', path.slice(prefix.length));
        if (url.hash) anchors.push({ file, target: path.endsWith('/') ? join(target, 'index.html') : target,
          id: decodeURIComponent(url.hash.slice(1)) });
        if (!path.startsWith(prefix) || !existsSync(target) ||
            (statSync(target).isDirectory() && !existsSync(join(target, 'index.html')))) error(file, '无效链接 ' + ref);
        if (path.startsWith(prefix + 'images/')) {
          images.add(path);
          if (node.tagName === 'img') {
            if (!attrs.alt?.trim() || !path.endsWith('.webp')) error(file, '截图缺少说明或未使用 WebP ' + path);
            if (++screenshots === 1 && attrs.loading !== 'eager') error(file, '首张截图应优先加载');
          }
          if (node.tagName === 'img' && !(attrs.width && attrs.height)) error(file, '缺少图片尺寸 ' + path);
        }
      }
      for (const child of node.childNodes ?? []) visit(child);
    }
    visit(html(read(file)));
    if (file !== 'dist/404.html') {
      for (const key of ['canonical', 'og:image', 'og:url', 'og:title', 'og:description', 'description']) {
        if (!meta.get(key)) error(file, '缺少 ' + key);
      }
      for (const key of ['canonical', 'og:url']) {
        if (meta.get(key) !== route) error(file, key + ' 与实际路径不符 ' + route);
      }
      if (file.startsWith('dist/posts/')) {
        for (const type of ['Article', 'BreadcrumbList']) {
          if (!schemas.some(s => s?.['@type'] === type)) error(file, '缺少 ' + type);
        }
      }
    }
  }
  for (const { file, target, id } of anchors) {
    if (!pageIds.get(target)?.has(id)) error(file, '找不到锚点 ' + target + '#' + id);
  }
  if (!pages.length || !read('dist/robots.txt').includes(origin + prefix + 'sitemap-index.xml')) error('dist', '站点地图配置异常');
  for (const path of ['rss.xml', 'sitemap-index.xml', 'sitemap-0.xml']) {
    if (!read('dist/' + path).includes(origin + prefix)) error(path, '站点地址异常');
  }

  // 验证 protected: true 的受保护专辑与文章在静态产物中零明文与零索引泄露
  const protectedSeriesSlugs = new Set();
  for (const file of files('src/content/series', /\.json$/)) {
    const data = JSON.parse(read(file));
    if (!data.protected) continue;
    protectedSeriesSlugs.add(data.slug);
    const publicPages = [
      'dist/index.html',
      'dist/series/index.html',
      'dist/topics/index.html',
      'dist/troubleshooting/index.html',
      'dist/rss.xml',
      'dist/sitemap-index.xml',
      'dist/sitemap-0.xml',
    ].filter(p => existsSync(p));
    for (const out of [...pages, 'dist/rss.xml', 'dist/sitemap-index.xml', 'dist/sitemap-0.xml']) {
      if (!existsSync(out)) continue;
      if (read(out).includes(data.title)) error(out, '受保护专辑标题明文泄露: ' + data.slug);
    }
    for (const out of publicPages) {
      if (read(out).includes(`/series/${data.slug}/`)) {
        error(out, '受保护专辑路径泄露到公开页面或索引: ' + data.slug);
      }
    }
    const builtSeriesHtml = read(join('dist/series', data.slug, 'index.html'));
    if (!builtSeriesHtml.includes('noindex') || !builtSeriesHtml.includes('id="encrypted-series"')) {
      error(file, '受保护专辑缺少 noindex 或加密载荷');
    }
  }

  for (const file of files('src/content/posts', /\.mdx?$/)) {
    const [, front] = read(file).replaceAll('\r\n', '\n').match(/^---\n([\s\S]*?)\n---/) ?? [];
    if (!front) continue;
    const data = yaml(front);
    if (data.draft) continue;
    const isProtected = Boolean(data.protected || protectedSeriesSlugs.has(data.series));
    if (!isProtected) continue;
    const slug = file.slice('src/content/posts/'.length).replace(/\.mdx?$/, '');
    const leakTargets = [...pages, 'dist/rss.xml', 'dist/sitemap-index.xml', 'dist/sitemap-0.xml'];
    for (const out of leakTargets) {
      if (!existsSync(out)) continue;
      const content = read(out);
      if (content.includes(data.title)) error(out, '受保护文章标题明文泄露: ' + slug);
      if ((out.endsWith('.xml') || !out.includes(`posts/${slug}/`)) && content.includes(`/posts/${slug}/`)) {
        error(out, '受保护文章路径泄露到公开索引或页面: ' + slug);
      }
    }
    const builtHtml = read(join('dist/posts', slug, 'index.html'));
    if (!builtHtml.includes('noindex') || !builtHtml.includes('id="encrypted-article"')) {
      error(file, '受保护文章缺少 noindex 或加密载荷');
    }
  }

  console.log('已检查页面', pages.length, '教程截图', images.size);
}

if (process.argv.includes('--dist')) checkOutput();
else checkPosts();
