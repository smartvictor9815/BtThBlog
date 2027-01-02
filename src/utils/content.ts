import { getCollection, type CollectionEntry } from 'astro:content';

type Post = CollectionEntry<'posts'>;
export const lastEdit = ({ data }: Post) => data.updatedDate ?? data.pubDate;
export const dateText = (date: Date) => date.toISOString().slice(0, 10);

export async function catalog() {
  const allSeriesEntries = (await getCollection('series')).sort((a, b) => a.data.order - b.data.order);
  const allSeries = allSeriesEntries.filter(({ data }) => !data.protected);
  const protectedSeries = allSeriesEntries.filter(({ data }) => data.protected);

  const seriesMap = new Map(allSeriesEntries.map(s => [s.data.slug, s]));
  const isPostProtected = (post: Post) =>
    Boolean(post.data.protected || seriesMap.get(post.data.series)?.data.protected);

  const publishedEntries = await getCollection('posts', ({ data }) => !data.draft);
  const allPosts = publishedEntries
    .filter(post => !isPostProtected(post))
    .sort((a, b) => +lastEdit(b) - +lastEdit(a) || a.data.seriesOrder - b.data.seriesOrder);
  const protectedPosts = publishedEntries
    .filter(post => isPostProtected(post))
    .sort((a, b) => a.data.seriesOrder - b.data.seriesOrder);

  const postsBySeries = new Map<string, Post[]>(allSeries.map(s => [s.data.slug, []]));
  const protectedPostsBySeries = new Map<string, Post[]>(allSeriesEntries.map(s => [s.data.slug, []]));

  for (const post of allPosts) {
    const group = postsBySeries.get(post.data.series);
    if (!group) throw new Error(`${post.id}: 专辑不存在 ${post.data.series}`);
    group.push(post);
  }
  for (const post of protectedPosts) {
    const group = protectedPostsBySeries.get(post.data.series);
    if (!group) throw new Error(`${post.id}: 专辑不存在 ${post.data.series}`);
    group.push(post);
  }
  for (const group of postsBySeries.values()) {
    group.sort((a, b) => a.data.seriesOrder - b.data.seriesOrder);
  }
  for (const group of protectedPostsBySeries.values()) {
    group.sort((a, b) => a.data.seriesOrder - b.data.seriesOrder);
  }

  return {
    allSeries,
    protectedSeries,
    allPosts,
    protectedPosts,
    seriesMap,
    postsBySeries,
    protectedPostsBySeries,
  };
}

export function seriesDate(posts: Post[], fallback: string) {
  return posts.length ? dateText(new Date(Math.max(...posts.map(p => +lastEdit(p))))) : fallback;
}
