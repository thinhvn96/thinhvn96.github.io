// Turns the built /cv pages into PDF and self-contained HTML files.
//   node scripts/export-cv.mjs            -> dist/downloads/  (public)
//   node scripts/export-cv.mjs --private  -> private/output/  (adds the phone number)
import { existsSync } from 'node:fs';
import { mkdir, readFile, readdir, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import puppeteer from 'puppeteer-core';
import { parse } from 'yaml';

const MAX_PAGES = 2;
const root = join(import.meta.dirname, '..');
const dist = join(root, 'dist');
const isPrivate = process.argv.includes('--private');
const out = isPrivate ? join(root, 'private/output') : join(dist, 'downloads');

let phone;
if (isPrivate) {
  const path = join(root, 'private/contact.yaml');
  phone = existsSync(path) && parse(await readFile(path, 'utf8'))?.phone;
  if (!phone) throw new Error('Create private/contact.yaml with a line like:  phone: "+84 ..."');
}

const chrome = [process.env.CHROME_PATH, '/usr/bin/google-chrome', '/usr/bin/chromium',
  '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome'].find((p) => p && existsSync(p));
if (!chrome) throw new Error('Chrome not found. Set CHROME_PATH.');

// Safety net: sample projects must not be in anything we publish.
for (const f of await readdir(dist, { recursive: true }))
  if (f.endsWith('.html') && (await readFile(join(dist, f), 'utf8')).includes('[MẪU]'))
    throw new Error(`Placeholder text [MẪU] found in dist/${f}`);

async function replaceAsync(text, regex, fn) {
  const parts = await Promise.all([...text.matchAll(regex)].map((m) => fn(...m)));
  return text.replace(regex, () => parts.shift());
}

/** Inline stylesheets and fonts so the file opens offline. */
async function standalone(html) {
  html = await replaceAsync(html, /<link rel="stylesheet" href="([^"]+)"[^>]*>/g,
    async (_, href) => `<style>${await readFile(join(dist, href), 'utf8')}</style>`);
  html = await replaceAsync(html, /url\(["']?(\/[^)"']+\.woff2)["']?\)/g,
    async (_, href) => `url(data:font/woff2;base64,${await readFile(join(dist, href), 'base64')})`);
  html = html.replace(/<nav [^>]*data-screen-only[\s\S]*?<\/nav>/, '');
  if (phone) html = html.replace('<ul class="contact">', () => `<ul class="contact"><li>${phone}</li>`);
  if (/(?:src|href)="\/|url\(["']?\//.test(html)) throw new Error('Standalone CV still depends on external files');
  return html;
}

await mkdir(out, { recursive: true });
const browser = await puppeteer.launch({ executablePath: chrome, args: process.env.CI ? ['--no-sandbox'] : [] });
try {
  for (const [lang, page] of [['en', 'cv/index.html'], ['vi', 'vi/cv/index.html']]) {
    const html = await standalone(await readFile(join(dist, page), 'utf8'));
    const base = join(out, `Vu-Ngoc-Thinh-CV-${lang}`);
    await writeFile(`${base}.html`, html);

    const tab = await browser.newPage();
    await tab.setContent(html, { waitUntil: 'load' });
    await tab.evaluate(() => document.fonts.ready.then(() => {}));
    const pdf = await tab.pdf({ path: `${base}.pdf`, preferCSSPageSize: true, tagged: true });
    const pages = Buffer.from(pdf).toString('latin1').match(/\/Type\s*\/Page\b/g)?.length;
    if (!pages || pages > MAX_PAGES) throw new Error(`${lang} CV has ${pages} pages, the limit is ${MAX_PAGES}`);
    console.log(`${base}.{html,pdf}  ${pages} pages`);
    await tab.close();
  }
} finally {
  await browser.close();
}
