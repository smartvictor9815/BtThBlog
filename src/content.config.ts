import { defineCollection, z } from 'astro:content';
import { glob } from 'astro/loaders';

const series = defineCollection({
  loader: glob({ pattern: '**/*.json', base: './src/content/series' }),
  schema: z.object({
    slug: z.string(),
    title: z.string(),
    subtitle: z.string(),
    description: z.string(),
    cover: z.string().optional(),
    badge: z.string().default('专题专辑'),
    status: z.enum(['连载中', '已完结', '持续更新']).default('持续更新'),
    accent: z.enum(['sky', 'emerald', 'indigo', 'amber']).default('sky'),
    tags: z.array(z.string()).default([]),
    order: z.number().default(1),
    updatedAt: z.string(),
    protected: z.boolean().default(false),
    publicTitle: z.string().optional(),
    publicDescription: z.string().optional(),
  }),
});

const posts = defineCollection({
  loader: glob({ pattern: '**/*.{md,mdx}', base: './src/content/posts' }),
  schema: z.object({
    title: z.string(),
    subtitle: z.string().optional(),
    description: z.string(),
    series: z.string(),
    goal: z.string().optional(),
    tool: z.string().optional(),
    testedAt: z.coerce.date().optional(),
    testedEnvironment: z.record(z.string()).optional(),
    faq: z.array(z.object({
      q: z.string(), target: z.string(),
      reason: z.string().optional(), solution: z.string().optional(),
      bullets: z.array(z.string()).optional(),
      accent: z.enum(['rose', 'sky', 'amber', 'emerald']),
    })).length(4).optional(),
    seriesOrder: z.number().int().positive(),
    pubDate: z.coerce.date(),
    updatedDate: z.coerce.date().optional(),
    readingTime: z.string().default('10 分钟'),
    estimatedDuration: z.string().optional(),
    appliesTo: z.string().optional(),
    difficulty: z.enum(['零基础友好', '进阶实战', '专题研究']).default('零基础友好'),
    tags: z.array(z.string()).default([]),
    draft: z.boolean().default(false),
    protected: z.boolean().default(false),
    publicTitle: z.string().optional(),
    publicDescription: z.string().optional(),
  }),
});

export const collections = { series, posts };
