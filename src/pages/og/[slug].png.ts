import { createRequire } from 'node:module';
import { readFile, mkdir, writeFile } from 'node:fs/promises';
import { decompress } from 'wawoff2';
import { Resvg } from '@resvg/resvg-js';
import type { APIRoute } from 'astro';
import { catalog } from '../../utils/content';
import { SITE } from '../../config/site';

const require = createRequire(import.meta.url);
const fonts = Promise.all(['chinese-simplified', 'latin'].map(async subset => {
  const path = require.resolve(`@fontsource/noto-sans-sc/files/noto-sans-sc-${subset}-700-normal.woff2`);
  const file = '.astro/noto-' + subset + '.ttf';
  await mkdir('.astro', { recursive: true });
  await writeFile(file, await decompress(await readFile(path)));
  return file;
}));

export async function getStaticPaths() {
  const { allSeries, allPosts } = await catalog();
  return [
    ...allSeries.map(({ data }) => ({
      params: { slug: data.slug }, props: { label: data.badge, title: data.title },
    })),
    ...allPosts.map(({ id, data }) => ({
      params: { slug: id }, props: { label: `第 ${data.seriesOrder} 篇`, title: data.title },
    })),
  ];
}

const escape = (s: string) => s.replaceAll('&', '&amp;').replaceAll('<', '&lt;');
function wrap(title: string) {
  const lines = [''];
  let width = 0;
  for (const word of title.match(/[a-zA-Z0-9]+|./gu) ?? []) {
    const units = word.length * (/^[ -~]/.test(word) ? 0.63 : 1);
    if (width + units > 12) {
      lines.push('');
      width = 0;
    }
    lines[lines.length - 1] += word;
    width += units;
  }
  if (lines.length > 4) lines[3] = lines[3].slice(0, -1) + '…';
  return lines.slice(0, 4);
}

export const GET: APIRoute = async ({ props }) => {
  const lines = wrap(props.title);
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="630">
    <rect width="1200" height="630" fill="#e7f2f6"/>
    <g fill="#0369a1" transform="translate(905 315) rotate(-12)">
      <rect x="-96" y="-168" width="310" height="376" rx="22" opacity=".22"/>
      <rect x="-130" y="-192" width="310" height="376" rx="22" opacity=".52"/>
      <rect x="-164" y="-216" width="310" height="376" rx="22"/>
      <path d="M-112 -152H94 M-112 -116H30 M-112 98H-50" stroke="#fafaf8" stroke-width="12"/>
      <path d="M42 -216h52v102l-26 -20 -26 20z" fill="#ff876d"/>
    </g>
    <g font-family="Noto Sans SC" font-weight="700">
      <text x="64" y="100" fill="#0369a1" font-size="34">${escape(props.label)}</text>
      ${lines.map((line, i) => `<text x="60" y="${328 + (i - (lines.length - 1)/2)*80}" font-size="50" fill="#16181d">${escape(line.trim())}</text>`).join('')}
      <text x="64" y="560" fill="#444955" font-size="32">${escape(SITE.title)}</text>
    </g>
  </svg>`;
  const image = new Resvg(svg, { font: { fontFiles: await fonts, loadSystemFonts: false } });
  return new Response(new Uint8Array(image.render().asPng()), { headers: { 'Content-Type': 'image/png' } });
};
