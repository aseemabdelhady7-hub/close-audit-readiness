import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import react from '@vitejs/plugin-react';
import { defineConfig, type Plugin } from 'vite';
import { thirdPartyNotices } from './scripts/notices.mjs';
import { writeServiceWorker } from './scripts/service-worker.mjs';

const { version } = JSON.parse(readFileSync('package.json', 'utf8')) as { version: string };
const digest = (algorithm: string, data: string | Buffer) =>
  createHash(algorithm).update(data).digest('base64');

/** The dev server needs inline scripts and a socket. Builds always keep the policy in index.html. */
function devWithoutCsp(): Plugin {
  return {
    name: 'dev-without-csp',
    apply: 'serve',
    transformIndexHtml: (html, context) =>
      context.server ? html.replace(/<meta\s+http-equiv="Content-Security-Policy"[\s\S]*?\/>/, '') : html,
  };
}

function siteFiles(outDir: string): Plugin {
  return {
    name: 'site-files',
    apply: 'build',
    generateBundle() {
      this.emitFile({ type: 'asset', fileName: 'THIRD-PARTY-NOTICES.txt', source: thirdPartyNotices() });
    },
    closeBundle: () => writeServiceWorker(outDir, version),
  };
}
/**
 * One HTML file that opens straight from disk. Browsers refuse module scripts on file://, so the code
 * is a classic inline script, and the policy allows exactly that script and stylesheet by hash.
 */
function singleFile(fileName: string): Plugin {
  return {
    name: 'single-file',
    apply: 'build',
    enforce: 'post',
    generateBundle(_, bundle) {
      let js = '';
      let css = '';
      for (const [name, item] of Object.entries(bundle)) {
        if (item.type === 'chunk') js += item.code;
        else if (name.endsWith('.css')) css += String(item.source);
        delete bundle[name];
      }
      // The HTML parser would end the script early, or read it differently, at these sequences.
      js = js.replaceAll('\r\n', '\n').replace(/<\/script/gi, '<\\/script').replaceAll('<!--', '\\x3C!--');
      css = css.replaceAll('\r\n', '\n');
      const csp = [
        "default-src 'none'",
        "connect-src 'none'",
        `script-src 'sha256-${digest('sha256', js)}'`,
        `style-src 'sha256-${digest('sha256', css)}'`,
        'worker-src blob:',
        'font-src data:',
        'img-src data:',
        "base-uri 'none'",
        "form-action 'none'",
      ].join('; ');
      const icon = Buffer.from(readFileSync('public/icon.svg')).toString('base64');
      const html = readFileSync('index.html', 'utf8')
        .replaceAll('\r\n', '\n')
        .replace(/(http-equiv="Content-Security-Policy"\s+content=)"[^"]*"/, (_m, start: string) => `${start}"${csp}"`)
        .replace('./icon.svg', () => `data:image/svg+xml;base64,${icon}`)
        .replace(/\s*<link rel="manifest"[^>]*>/, '')
        .replace('</head>', () => `<style>${css}</style>\n  </head>`)
        .replace(/<script type="module"[^>]*><\/script>/, () => `<script>${js}</script>`);
      this.emitFile({ type: 'asset', fileName, source: html });
    },
  };
}

export default defineConfig(({ mode }) => {
  const offline = mode === 'offline';
  const outDir = offline ? 'dist-offline' : 'dist';
  return {
    base: './',
    publicDir: offline ? false : 'public',
    plugins: [
      react(),
      devWithoutCsp(),
      offline ? singleFile('Finance-Talks-Close-Audit.html') : siteFiles(outDir),
    ],
    define: {
      __APP_VERSION__: JSON.stringify(version),
      __SINGLE_FILE__: JSON.stringify(offline),
    },
    build: {
      outDir,
      emptyOutDir: true,
      target: 'es2022',
      // The preload polyfill contains a fetch() call; every supported browser has native support.
      modulePreload: { polyfill: false },
      ...(offline && {
        assetsInlineLimit: Number.MAX_SAFE_INTEGER,
        cssCodeSplit: false,
        rollupOptions: { input: 'src/main.tsx', output: { format: 'iife' as const } },
      }),
    },
  };
});
