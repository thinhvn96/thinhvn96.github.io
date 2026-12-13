import { getCollection, getEntry } from 'astro:content';

export type Lang = 'en' | 'vi';

export const ui = {
  en: {
    summary: 'Summary', experience: 'Experience', skills: 'Skills', education: 'Education',
    languages: 'Languages', present: 'Present', team: (n: number) => `Team of ${n}.`, tech: 'Tech',
    pdf: 'Download PDF', html: 'Download HTML', back: 'Back to portfolio', other: 'Tiếng Việt',
  },
  vi: {
    summary: 'Tóm tắt', experience: 'Kinh nghiệm làm việc', skills: 'Kỹ năng', education: 'Học vấn',
    languages: 'Ngoại ngữ', present: 'Hiện tại', team: (n: number) => `Đội ${n} người.`, tech: 'Công nghệ',
    pdf: 'Tải PDF', html: 'Tải HTML', back: 'Về portfolio', other: 'English',
  },
} as const;

const fmt = (m: string) => m.split('-').reverse().join('/');
export const period = (start: string, end: string | null, lang: Lang) =>
  `${fmt(start)} – ${end ? fmt(end) : ui[lang].present}`;

/** Single source for the website and the CV. Drafts are only visible in `npm run dev`. */
export async function loadCv() {
  const profile = (await getEntry('profile', 'main'))!.data;
  const companies = await getCollection('companies');
  const projects = (await getCollection('projects')).filter((p) => import.meta.env.DEV || !p.data.draft);

  for (const p of projects)
    if (!companies.some((c) => c.id === p.data.company))
      throw new Error(`${p.id}: unknown company "${p.data.company}"`);

  const jobs = companies
    .sort((a, b) => b.data.start.localeCompare(a.data.start))
    .map((c) => ({
      ...c.data,
      projects: projects
        .filter((p) => p.data.company === c.id)
        .sort((a, b) => b.data.start.localeCompare(a.data.start))
        .map((p) => ({
          id: p.id,
          ...p.data,
          highlights: p.data.highlights.filter((h) => import.meta.env.DEV || h.confirmed),
        })),
    }));
  return { profile, jobs };
}
