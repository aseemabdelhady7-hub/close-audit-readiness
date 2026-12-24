/**
 * Privacy gate. Reads the built files and fails if they could connect anywhere.
 * Run after a build: node scripts/scan-build.mjs
 */
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';

const FORBIDDEN = [
  ['fetch', /(?<![\w$])fetch\s*(?:\?\.)?\(|(?:window|self|globalThis)(?:\.|\[["'`])fetch/],
  ['XMLHttpRequest', /XMLHttpRequest/],
  ['WebSocket', /WebSocket/],
  ['EventSource', /EventSource/],
  ['sendBeacon', /sendBeacon/],
  ['WebRTC', /RTCPeerConnection/],
  ['WebTransport', /WebTransport/],
  ['importScripts', /importScripts/],
  ['remote import()', /(?<![\w$.])import\s*\(/],
  ['eval', /(?<![\w$.])eval\s*\(|new Function\s*\(/],
];

/** Text that looks like an address but is never requested by the page on its own. */
const ALLOWED_URLS = [
  // XML namespace names required by SVG and MathML.
  /^http:\/\/www\.w3\.org\/(2000\/svg|1998\/Math\/MathML|1999\/xlink|XML\/1998\/namespace)$/,
  // Text inside React's error messages.
  /^https:\/\/react\.dev\/errors\/$/,
  // Links on the About page. They open in a new tab, on click only.
  /^https:\/\/github\.com\/aseemabdelhady7-hub\/close-audit-readiness$/,
];

export function scanText(text) {
  // Fonts are inlined as base64, where any letter sequence can occur by chance.
  const code = text.replace(/data:[\w/+.-]+;base64,[A-Za-z0-9+/=]+/g, 'data:inlined');
  const problems = [];
  for (const [name, pattern] of FORBIDDEN) if (pattern.test(code)) problems.push(name);
  for (const [url] of code.matchAll(/\b(?:https?|wss?|ftp):\/\/[^\s"'`<>)\\]+/gi)) {
    if (!ALLOWED_URLS.some((allowed) => allowed.test(url))) problems.push(`address ${url}`);
  }
  // Protocol-relative addresses inside quotes, attributes or url().
  for (const [match] of code.matchAll(/["'`(=]\/\/[a-z0-9-]+(?:\.[a-z0-9-]+)+/gi)) {
    problems.push(`address ${match.slice(1)}`);
  }
  return problems;
}

export function checkPolicy(html) {
  const csp = /http-equiv="Content-Security-Policy"\s+content="([^"]+)"/.exec(html)?.[1];
  if (!csp) return ['no Content-Security-Policy'];
  const rules = new Map(csp.split(';').map((rule) => {
    const [name, ...values] = rule.trim().split(/\s+/);
    return [name, values];
  }));
  const problems = [];
  if (rules.get('connect-src')?.join(' ') !== "'none'") problems.push("connect-src is not 'none'");
  if (!["'self'", "'none'"].includes(rules.get('default-src')?.join(' ') ?? '')) {
    problems.push("default-src is not 'self' or 'none'");
  }
  for (const [name, values] of rules) {
    for (const value of values) {
      const local = /^('self'|'none'|'sha256-[A-Za-z0-9+/=]+')$/.test(value);
      const inPage =
        (value === 'data:' && ['img-src', 'font-src'].includes(name)) ||
        (value === 'blob:' && name === 'worker-src');
      if (!local && !inPage) problems.push(`${name} allows ${value}`);
    }
  }
  const beforePolicy = html.slice(0, html.indexOf('http-equiv="Content-Security-Policy"'));
  if (/<(script|link|style|img)\b/i.test(beforePolicy)) problems.push('content before the policy');
  return problems;
}

export function scanDirectory(dir) {
  const files = readdirSync(dir, { recursive: true, withFileTypes: true }).filter((e) => e.isFile());
  if (!files.some((f) => f.name.endsWith('.html'))) return [`${dir}: no HTML file, was it built?`];
  return files.flatMap((file) => {
    const path = join(file.parentPath, file.name);
    if (/\.(woff2|png|txt)$/.test(file.name)) return [];
    const text = readFileSync(path, 'utf8');
    const problems = [...scanText(text), ...(file.name.endsWith('.html') ? checkPolicy(text) : [])];
    return problems.map((problem) => `${path}: ${problem}`);
  });
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? '').href) {
  const problems = ['dist', 'dist-offline'].flatMap((dir) =>
    existsSync(dir) ? scanDirectory(dir) : [`${dir}: not built`],
  );
  if (problems.length > 0) {
    console.error(`Privacy scan FAILED\n${problems.join('\n')}`);
    process.exit(1);
  }
  console.log('Privacy scan passed: no network calls, no external addresses, policy intact.');
}
