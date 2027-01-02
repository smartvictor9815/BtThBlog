import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import comparisonTables from './scripts/comparison-tables.mjs';
import { defineConfig } from 'astro/config';
import sitemap from '@astrojs/sitemap';
import mdx from '@astrojs/mdx';
import tailwindcss from '@tailwindcss/vite';

// 预览部署也指向固定的正式域名。
const site = process.env.SITE_URL || 'https://btthblog.pages.dev';
const base = process.env.BASE_PATH || '/';

// 自动识别 protected: true 的受保护专辑，从 sitemap 中剔除
const protectedSeriesSlugs = new Set(
  readdirSync('src/content/series', { recursive: true })
    .filter((name) => /\.json$/.test(String(name)))
    .map((name) => JSON.parse(readFileSync(join('src/content/series', String(name)), 'utf8')))
    .filter((data) => data.protected === true)
    .map((data) => String(data.slug))
);

// 自动识别 protected: true 或归属受保护专辑的文章，从 sitemap 中剔除
const protectedSlugs = new Set(
  readdirSync('src/content/posts', { recursive: true })
    .filter((name) => /\.mdx?$/.test(String(name)))
    .filter((name) => {
      const text = readFileSync(join('src/content/posts', String(name)), 'utf8');
      const front = text.match(/^---\r?\n([\s\S]*?)\r?\n---/)?.[1] ?? '';
      if (/^\s*protected:\s*true\s*$/m.test(front)) return true;
      const seriesMatch = front.match(/^\s*series:\s*['"]?([^'"\n]+)['"]?\s*$/m);
      return Boolean(seriesMatch && protectedSeriesSlugs.has(seriesMatch[1].trim()));
    })
    .map((name) => String(name).replace(/\.mdx?$/, ''))
);

export default defineConfig({
  site,
  base,
  output: 'static',
  integrations: [
    mdx(),
    sitemap({
      filter: (page) => {
        for (const slug of protectedSeriesSlugs) {
          if (page.includes(`/series/${slug}/`)) return false;
        }
        for (const slug of protectedSlugs) {
          if (page.includes(`/posts/${slug}/`)) return false;
        }
        return true;
      },
    }),
  ],
  vite: {
    plugins: [tailwindcss()],
  },
  markdown: {
    rehypePlugins: [comparisonTables],
    shikiConfig: {
      themes: {
        light: 'github-light',
        dark: 'github-dark',
      },
    },
  },
});
