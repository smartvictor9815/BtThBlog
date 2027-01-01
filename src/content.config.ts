import { defineCollection, z } from 'astro:content';
import { glob } from 'astro/loaders';

const series = defineCollection({
  loader: glob({ pattern: '**/*.json', base: './src/content/series' }),
  schema: z.object({
    slug: z.string(),
    title: z.string(),
    subtitle: z.string(),
    description: z.string(),
    badge: z.string().default('专题专辑'),
    status: z.enum(['连载中', '已完结', '持续更新']).default('持续更新'),
    accent: z.enum(['sky', 'emerald', 'indigo', 'amber']).default('sky'),
    tags: z.array(z.string()).default([]),
    order: z.number().default(1),
    updatedAt: z.string(),
  }),
});

const posts = defineCollection({
  loader: glob({ pattern: '**/*.{md,mdx}', base: './src/content/posts' }),
  schema: z.object({
    title: z.string(),
    subtitle: z.string().optional(),
    description: z.string(),
    series: z.string(),
    seriesOrder: z.number().default(1),
    pubDate: z.coerce.date(),
    updatedDate: z.coerce.date().optional(),
    readingTime: z.string().default('10 分钟'),
    estimatedDuration: z.string().optional(),
    appliesTo: z.string().optional(),
    difficulty: z.enum(['零基础友好', '进阶实战', '专题研究']).default('零基础友好'),
    tags: z.array(z.string()).default([]),
    draft: z.boolean().default(false),
  }),
});

export const collections = { series, posts };
