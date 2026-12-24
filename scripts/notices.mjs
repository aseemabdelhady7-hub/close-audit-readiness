import { readdirSync, readFileSync } from 'node:fs';

/** Code and fonts that end up inside the build. Build-only tools are not distributed. */
const BUNDLED = ['react', 'react-dom', 'scheduler', '@fontsource/ibm-plex-sans-arabic'];

export function thirdPartyNotices() {
  const parts = BUNDLED.map((name) => {
    const dir = `node_modules/${name}`;
    const { version, license } = JSON.parse(readFileSync(`${dir}/package.json`, 'utf8'));
    const file = readdirSync(dir).find((f) => /^licen[cs]e/i.test(f));
    if (!file) throw new Error(`${name} has no license file`);
    return `${name} ${version} (${license})\n\n${readFileSync(`${dir}/${file}`, 'utf8').trim()}\n`;
  });
  const intro = 'Finance Talks - Close & Audit Readiness includes the following third-party work.\n';
  return [intro, ...parts].join(`\n${'-'.repeat(80)}\n\n`).replaceAll('\r\n', '\n');
}
