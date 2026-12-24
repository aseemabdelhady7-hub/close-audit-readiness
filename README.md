<div dir="rtl">

# Finance Talks — جاهزية الإقفال والتدقيق

أداة مجانية مفتوحة المصدر تساعد المحاسبين والمراجعين على تجهيز الإقفال والتدقيق من ميزان المراجعة، داخل المتصفح بالكامل.

**[افتح الأداة](https://aseemabdelhady7-hub.github.io/close-audit-readiness/)** · **[نزّل النسخة المحلية](https://github.com/aseemabdelhady7-hub/close-audit-readiness/releases)** · [English](#english)

> **نسخة تحت التطوير (0.x).** الموجود الآن هو الأساس: الخصوصية والتشفير وملفات العمل. رفع الميزان يأتي في 0.2.

## الفكرة

ميزان مراجعة واحد يغذّي التقارير والتحليل والمراجعة، وكل رقم يفتح السطور التي جاء منها.

| النسخة | المحتوى | الحالة |
|---|---|---|
| 0.1 | الخصوصية، الحفظ المشفّر، النسخ الاحتياطي، العربية والإنجليزية | موجود |
| 0.2 | رفع Excel وCSV، القالب، البيانات التجريبية، التصنيف | مخطط |
| 0.3 | التسويات، القوائم المالية، تجميع الفروع | مخطط |
| 0.4 | النسب، الموازنة، الأهمية النسبية، اختبارات المراجعة، الملاحظات | مخطط |
| 1.0 | التقارير وحزمتا الإقفال والمراجعة | مخطط |

## الخصوصية

- لا خادم ولا حساب ولا تتبع. الملفات تُقرأ وتُعالج على جهازك.
- سياسة `Content-Security-Policy` في الصفحة تمنع كودها من أي اتصال (`connect-src 'none'`).
- الحفظ اختياري ومشفّر بكلمة سرك (AES-GCM 256، والمفتاح مشتق بـ PBKDF2-SHA-256 بعدد 600,000 دورة).
- كل نسخة تمر باختبار آلي يفحص الكود ويراقب طلبات المتصفح قبل النشر.

**تأكد بنفسك:** اقطع الإنترنت بعد أول فتح وأعد تحميل الصفحة، أو افتح F12 ثم Network وراقب.

**للعلم:** الموقع مستضاف على GitHub Pages، وGitHub يرى عنوان IP لمن يفتح الصفحة كأي موقع، ولا يرى ملفاتك.

## التشغيل

**من الموقع:** افتح الرابط أعلاه. بعد أول مرة يعمل بدون إنترنت.

**من جهازك:** نزّل ملف zip من صفحة الإصدارات، وفك الضغط، وافتح `Finance-Talks-Close-Audit.html`. للتأكد من سلامة الملف قارن بصمته بالموجود في `SHA256SUMS.txt`:

</div>

```powershell
Get-FileHash .\Finance-Talks-Close-Audit-v0.1.0.zip -Algorithm SHA256
```

<div dir="rtl">

## الحدود

- **الأداة مساعدة تحليلية. نتائجها ليست رأي مراجعة ولا استشارة محاسبية أو ضريبية أو زكوية أو قانونية.**
- نسيان كلمة السر يعني ضياع البيانات. لا توجد طريقة لاستعادتها.
- المتصفح قد يمسح بيانات المواقع، وSafari قد يمسحها بعد نحو 7 أيام بدون استخدام. احتفظ بنسخة احتياطية.
- التشفير لا يحمي جهازًا مخترقًا، ولا من إضافات المتصفح التي تقرأ الصفحات.

## الملاحظات

افتح [ملاحظة جديدة](https://github.com/aseemabdelhady7-hub/close-audit-readiness/issues/new?template=feedback.yml). **الصفحة علنية: لا ترفع أي بيانات أو ملفات حقيقية.**

</div>

---

## English

**Finance Talks — Close & Audit Readiness** is a free, open-source tool that helps accountants and auditors prepare the close and the audit from a trial balance, entirely inside the browser.

**[Open the tool](https://aseemabdelhady7-hub.github.io/close-audit-readiness/)** · **[Download the offline copy](https://github.com/aseemabdelhady7-hub/close-audit-readiness/releases)**

> **Under development (0.x).** What exists today is the foundation: privacy, encryption and workspaces. Trial balance upload arrives in 0.2.

### Idea

One trial balance feeds reporting, analysis and audit work, and every figure opens the lines it came from. The table above shows what each version adds.

### Privacy

- No server, account or tracking. Files are read and processed on your device.
- The page's `Content-Security-Policy` stops its code from connecting anywhere (`connect-src 'none'`).
- Saving is optional and encrypted with your password (AES-GCM 256, key derived with PBKDF2-SHA-256, 600,000 iterations).
- Every version passes an automated test that scans the code and watches the browser's requests before release.

**Check it yourself:** disconnect after the first visit and reload, or open F12, then Network, and watch.

**Note:** the site is hosted on GitHub Pages. GitHub sees the IP address of anyone opening the page, as any host does, but not your files.

### Running it

- **Website:** open the link above. It works offline after the first visit.
- **From your device:** download the zip from Releases, unpack it and open `Finance-Talks-Close-Audit.html`. Compare the file's SHA-256 with `SHA256SUMS.txt`.

### Limits

- **An analytical aid. Its results are not an audit opinion, nor accounting, tax, zakat or legal advice.**
- Forgetting the password means losing the data. There is no recovery.
- Browsers can clear site data, and Safari may do so after about 7 days without use. Keep a backup.
- Encryption does not protect a compromised device, or against browser extensions that read pages.

### Development

Node 22 or newer.

```sh
npm ci
npm run dev            # local server
npm test               # unit tests
npm run build          # dist/ (website) and dist-offline/ (single file)
npm run test:privacy   # scan the build for anything that could connect
npx playwright install chromium webkit
npm run test:e2e       # browser tests against the build
npm run package        # release/*.zip and its SHA-256
```

### License

[Apache-2.0](LICENSE). Created by Aseem Abdelhady. The license does not cover the "Finance Talks" name; see [NOTICE](NOTICE).
