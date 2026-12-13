import { defineConfig } from 'astro/config';

export default defineConfig({
  site: 'https://thinhvn96.github.io',
  devToolbar: { enabled: false },
  i18n: { locales: ['en', 'vi'], defaultLocale: 'en' },
});
