import rss from '@astrojs/rss';
import type { APIRoute } from 'astro';
import { catalog } from '../utils/content';
import { withBase } from '../utils/url';
import { SITE } from '../config/site';

export const GET: APIRoute = async ({ site }) => {
  const { allPosts } = await catalog();
  return rss({
    title: SITE.title,
    description: SITE.bio,
    site: new URL(withBase('/'), site),
    customData: '<language>zh-CN</language>',
    items: allPosts.map(({ id, data }) => ({
      title: data.title, description: data.description, pubDate: data.pubDate,
      link: new URL(withBase(`posts/${id}/`), site).href,
    })),
  });
};
