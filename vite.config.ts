import { defineConfig } from 'vite';
import { readFileSync } from 'node:fs';
import { viteSingleFile } from 'vite-plugin-singlefile';
export default defineConfig({
  plugins: [
    viteSingleFile(),
    {
      name: 'embedded-notices',
      transformIndexHtml(html) {
        return html.replace(
          '</body>',
          '<script type="text/plain" id="licenses">' +
            readFileSync('THIRD_PARTY.txt', 'utf8') +
            '</script></body>',
        );
      },
    },
  ],
  build: { target: 'es2022' },
});
