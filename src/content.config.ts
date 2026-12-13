import { defineCollection } from 'astro:content';
import { file, glob } from 'astro/loaders';
import { z } from 'astro/zod';

const text = z.object({ en: z.string().min(1), vi: z.string().min(1) });
const month = z.string().regex(/^\d{4}-(0[1-9]|1[0-2])$/, 'Use "YYYY-MM"');

const projects = defineCollection({
  loader: glob({ pattern: '*.yaml', base: './src/data/projects' }),
  schema: z
    .object({
      draft: z.boolean(),
      caseStudy: z.boolean(),
      company: z.string(),
      title: text,
      client: text,
      start: month,
      end: month.nullable(), // null = ongoing
      teamSize: z.number().int().positive(),
      summary: text,
      highlights: z
        .array(
          text.extend({
            why: text.optional(), // shown on the case study page only
            confirmed: z.boolean().default(true), // false = suggestion, only visible in `npm run dev`
            cv: z.boolean().default(true), // false = case study page only, keeps the CV at two pages
            nodes: z.array(z.string()).optional(), // blocks to light up, ids from src/data/systems.ts
          }),
        )
        .min(1),
      stack: z.array(z.string()).min(1),
    })
    // Placeholder text must never reach an employer.
    .refine((p) => p.draft || !JSON.stringify(p).includes('[MẪU]'), {
      message: 'This project still contains [MẪU] placeholder text, so it must stay "draft: true".',
    }),
});

const companies = defineCollection({
  loader: file('./src/data/companies.yaml'),
  schema: z.object({
    name: z.string(),
    role: text,
    start: month,
    end: month.nullable(),
  }),
});

const profile = defineCollection({
  loader: file('./src/data/profile.yaml'),
  schema: z.object({
    name: z.string(),
    headline: text,
    location: text,
    email: z.email(),
    linkedin: z.url(),
    github: z.url(),
    website: z.url(),
    intro: text, // website hero
    summary: text, // CV
    skills: z.array(z.object({ group: text, items: z.array(z.string()) })),
    education: z.array(z.object({ school: text, major: text, start: month, end: month })),
    languages: z.array(z.object({ name: text, level: text })),
  }),
});

export const collections = { projects, companies, profile };
