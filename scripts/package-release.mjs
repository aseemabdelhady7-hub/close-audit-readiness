/** Packs the offline build into release/*.zip and writes its SHA-256. Run after "npm run build". */
import { createHash } from 'node:crypto';
import { mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { zipSync } from 'fflate';
import { thirdPartyNotices } from './notices.mjs';

const { version } = JSON.parse(readFileSync('package.json', 'utf8'));
const name = `Finance-Talks-Close-Audit-v${version}`;
const HTML = 'Finance-Talks-Close-Audit.html';
const text = (/** @type {string} */ value) => new TextEncoder().encode(value.replace(/\r?\n/g, '\r\n'));

const readme = `Finance Talks - Close & Audit Readiness ${version}

بالعربي
1. فك الضغط عن الملف كله.
2. افتح ${HTML} بمتصفح Chrome أو Edge أو Safari. لا يحتاج إنترنت ولا تثبيت.
3. البيانات المحفوظة هنا منفصلة عن نسخة الموقع. انقلها بالنسخة الاحتياطية المشفّرة.
4. إذا نقلت الملف أو غيّرت المتصفح فقد لا تظهر بياناتك. صدّر نسخة احتياطية أولًا.
أداة مساعدة تحليلية. نتائجها ليست رأي مراجعة ولا استشارة مهنية.

English
1. Unpack the whole zip.
2. Open ${HTML} in Chrome, Edge or Safari. No internet or installation needed.
3. Data saved here is separate from the website copy. Move it with an encrypted backup.
4. After moving the file or changing browser your data may not appear. Export a backup first.
An analytical aid. Its results are not an audit opinion or professional advice.
`;

// A fixed date keeps the zip, and so its checksum, identical for identical content.
const mtime = new Date(2026, 0, 1);
const zip = zipSync(
  {
    [name]: {
      [HTML]: readFileSync(`dist-offline/${HTML}`),
      'README.txt': new Uint8Array([0xef, 0xbb, 0xbf, ...text(readme)]),
      'LICENSE.txt': text(readFileSync('LICENSE', 'utf8')),
      'NOTICE.txt': text(readFileSync('NOTICE', 'utf8')),
      'THIRD-PARTY-NOTICES.txt': text(thirdPartyNotices()),
    },
  },
  { mtime, level: 9 },
);

rmSync('release', { recursive: true, force: true });
mkdirSync('release');
writeFileSync(`release/${name}.zip`, zip);
const sum = createHash('sha256').update(zip).digest('hex');
writeFileSync('release/SHA256SUMS.txt', `${sum}  ${name}.zip\n`);
console.log(`${sum}  release/${name}.zip (${Math.round(zip.length / 1024)} KB)`);
