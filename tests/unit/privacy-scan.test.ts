import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { checkPolicy, scanText } from '../../scripts/scan-build.mjs';

describe('the privacy scan catches', () => {
  it.each([
    'fetch("/x")',
    'await window.fetch(u)',
    'globalThis["fetch"](u)',
    'new XMLHttpRequest',
    'new WebSocket(u)',
    'navigator.sendBeacon(u,d)',
    'new EventSource(u)',
    'new RTCPeerConnection()',
    'import("./x.js")',
    'eval("x")',
    'const a="https://example.com/a"',
    '<img src="//cdn.example.com/a.png">',
    '@import url(//fonts.example.com/css)',
    'x="https://github.com/someone/else"',
    'x="https://react.dev/errors/?data="',
  ])('%s', (code) => {
    expect(scanText(code)).not.toEqual([]);
  });
});

describe('the privacy scan accepts', () => {
  it.each([
    'addEventListener("fetch",e=>{})',
    'el.fetchPriority="high"',
    'prefetch(x)',
    '"http://www.w3.org/2000/svg"',
    'src:url(data:font/woff2;base64,WebSocketfetch(AAAA)'.replace('fetch(', 'fetch'),
  ])('%s', (code) => {
    expect(scanText(code)).toEqual([]);
  });
});

describe('the policy check', () => {
  const page = (csp: string) => `<meta http-equiv="Content-Security-Policy" content="${csp}" />`;

  it('accepts the source index.html', () => {
    expect(checkPolicy(readFileSync('index.html', 'utf8'))).toEqual([]);
  });
  it.each([
    ['missing policy', '<html></html>'],
    ['open connections', page("default-src 'self'; connect-src 'self'")],
    ['a remote host', page("default-src 'self'; connect-src 'none'; img-src https://x.com")],
    ['inline scripts', page("default-src 'self'; connect-src 'none'; script-src 'unsafe-inline'")],
    ['a script before it', `<script></script>${page("default-src 'self'; connect-src 'none'")}`],
  ])('refuses %s', (_name, html) => {
    expect(checkPolicy(html)).not.toEqual([]);
  });
});
