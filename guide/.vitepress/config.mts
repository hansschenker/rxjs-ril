import { defineConfig } from 'vitepress';
export default defineConfig({
  title: 'RxJS RIL',
  description: 'From reactive intention to verified computation',
  base: '/rxjs-ril/',
  cleanUrls: true,
  ignoreDeadLinks: [/\/playground\/?$/],
  themeConfig: {
    nav: [{ text: 'Playground', link: '/playground/', target: '_self' }, { text: 'Architecture', link: '/architecture' }, { text: 'Evidence', link: '/verification' }],
    sidebar: [
      { text: 'RIL-06', items: [{ text: 'Getting started', link: '/' }, { text: 'Construction path', link: '/architecture' }, { text: 'Verification and scope', link: '/verification' }] }
    ],
    socialLinks: [{ icon: 'github', link: 'https://github.com/hansschenker/rxjs-ril' }],
    footer: { message: 'RxJS from First Principles · Reactive Intention Language', copyright: 'Hans Schenker with OpenAI ChatGPT' }
  }
});
