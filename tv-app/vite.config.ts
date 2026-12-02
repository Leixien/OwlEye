import { defineConfig } from 'vite';

// Chromium 53 has no ES modules (Chrome 61+). Build a single classic script:
// iife output, no modulepreload polyfill, and turn Vite's
// <script type="module" crossorigin> into a plain deferred script. crossorigin is
// dropped everywhere: from file:// a CORS-mode request for a local file can fail.
export default defineConfig({
  base: './', // the packaged app is loaded from file://
  build: {
    target: 'chrome53',
    modulePreload: false,
    cssCodeSplit: false,
    rolldownOptions: { output: { format: 'iife' } },
  },
  plugins: [
    {
      name: 'owleye-classic-script',
      apply: 'build',
      transformIndexHtml: {
        order: 'post',
        handler: (html) =>
          html.replace(/<script type="module"/g, '<script defer').replace(/ crossorigin/g, ''),
      },
    },
  ],
});
