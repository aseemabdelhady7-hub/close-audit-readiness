/** Every visible string, Arabic first. The type makes a missing translation a build error. */
type Text = { ar: string; en: string };

const define = <K extends string>(strings: Record<K, Text>) => strings;

export const strings = define({
  // Shell
  'app.name': { ar: 'Finance Talks', en: 'Finance Talks' },
  'app.tagline': { ar: 'جاهزية الإقفال والتدقيق', en: 'Close & Audit Readiness' },
  'app.skip': { ar: 'انتقل إلى المحتوى', en: 'Skip to content' },
  'app.disclaimer': {
    ar: 'أداة مساعدة تحليلية. نتائجها ليست رأي مراجعة ولا استشارة مهنية.',
    en: 'An analytical aid. Its results are not an audit opinion or professional advice.',
  },
  'app.preview': { ar: 'نسخة تحت التطوير', en: 'Under development' },
  'app.loading': { ar: 'جارٍ الفتح…', en: 'Opening…' },
  'nav.label': { ar: 'أقسام الأداة', en: 'Sections' },
  'nav.home': { ar: 'ملفات العمل', en: 'Workspaces' },
  'nav.settings': { ar: 'الإعدادات والحفظ', en: 'Settings & storage' },
  'nav.privacy': { ar: 'الخصوصية', en: 'Privacy' },
  'nav.about': { ar: 'عن الأداة', en: 'About' },
  'nav.language': { ar: 'English', en: 'العربية' },
  'state.memory': { ar: 'غير محفوظ', en: 'Not saved' },
  'state.saving': { ar: 'جارٍ الحفظ…', en: 'Saving…' },
  'state.saved': { ar: 'محفوظ ومشفّر', en: 'Saved, encrypted' },
  'state.failed': { ar: 'تعذّر الحفظ', en: 'Save failed' },
  'state.locked': { ar: 'مقفل', en: 'Locked' },
  'state.lock': { ar: 'قفل', en: 'Lock' },
  'update.ready': { ar: 'نسخة أحدث جاهزة.', en: 'A newer version is ready.' },
  'update.apply': { ar: 'حدّث الآن', en: 'Update now' },
  'update.unsaved': {
    ar: 'احفظ عملك أولًا، ثم حدّث.',
    en: 'Save your work first, then update.',
  },

  // Common
  'common.cancel': { ar: 'إلغاء', en: 'Cancel' },
  'common.save': { ar: 'حفظ', en: 'Save' },
  'common.saveChanges': { ar: 'حفظ التعديلات', en: 'Save changes' },
  'common.working': { ar: 'جارٍ التنفيذ…', en: 'Working…' },
  'common.retry': { ar: 'أعد المحاولة', en: 'Try again' },

  // Welcome
  'welcome.title': {
    ar: 'راجع ميزانك قبل ما يراجعه غيرك',
    en: 'Check your trial balance before someone else does',
  },
  'welcome.body': {
    ar: 'أداة لتجهيز الإقفال والتدقيق من ميزان المراجعة. كل شيء يحدث داخل متصفحك، ولا يُرسل أي رقم إلى أي مكان.',
    en: 'A tool for preparing the close and the audit from a trial balance. Everything happens inside your browser, and no figure is sent anywhere.',
  },
  'welcome.start': { ar: 'أنشئ ملف عمل', en: 'Create a workspace' },
  'welcome.restore': { ar: 'استعد نسخة احتياطية', en: 'Restore a backup' },
  'welcome.nextTitle': { ar: 'في النسخة 0.2', en: 'Coming in version 0.2' },
  'welcome.nextBody': {
    ar: 'رفع الميزان من Excel وCSV، وقالب جاهز، وبيانات تجريبية لشركة وهمية. النسخة الحالية تجهّز الأساس: الخصوصية والتشفير وملف العمل.',
    en: 'Trial balance upload from Excel and CSV, a ready template, and demo data for a fictional company. This version lays the foundation: privacy, encryption and the workspace.',
  },
  'welcome.fact1': { ar: 'لا خادم ولا حساب', en: 'No server, no account' },
  'welcome.fact2': { ar: 'يعمل بدون إنترنت', en: 'Works offline' },
  'welcome.fact3': { ar: 'مفتوح المصدر', en: 'Open source' },
  'welcome.how': { ar: 'كيف أتأكد بنفسي؟', en: 'How can I check this myself?' },

  // Workspaces
  'ws.listTitle': { ar: 'ملفات العمل', en: 'Workspaces' },
  'ws.new': { ar: 'ملف عمل جديد', en: 'New workspace' },
  'ws.edit': { ar: 'تعديل', en: 'Edit' },
  'ws.delete': { ar: 'حذف', en: 'Delete' },
  'ws.deleteTitle': { ar: 'حذف «{name}»؟', en: 'Delete “{name}”?' },
  'ws.deleteBody': {
    ar: 'سيُحذف ملف العمل من هذا الجهاز نهائيًا. لا يمكن التراجع إلا من نسخة احتياطية.',
    en: 'The workspace is permanently removed from this device. Only a backup can bring it back.',
  },
  'ws.deleteConfirm': { ar: 'احذف ملف العمل', en: 'Delete workspace' },
  'ws.name': { ar: 'اسم الشركة أو ملف العمل', en: 'Company or workspace name' },
  'ws.currency': { ar: 'العملة', en: 'Currency' },
  'ws.fiscalStart': { ar: 'أول شهر في السنة المالية', en: 'First month of the financial year' },
  'ws.entities': { ar: 'الفروع', en: 'Branches' },
  'ws.entitiesHelp': {
    ar: 'شركة بدون فروع؟ اترك فرعًا واحدًا.',
    en: 'No branches? Keep a single one.',
  },
  'ws.entityCode': { ar: 'كود الفرع', en: 'Branch code' },
  'ws.entityName': { ar: 'اسم الفرع', en: 'Branch name' },
  'ws.entityAdd': { ar: 'أضف فرعًا', en: 'Add a branch' },
  'ws.entityRemove': { ar: 'احذف الفرع {name}', en: 'Remove branch {name}' },
  'ws.entityDefault': { ar: 'المركز الرئيسي', en: 'Head office' },
  'ws.entityCount': { ar: 'عدد الفروع: {count}', en: 'Branches: {count}' },
  'ws.yearStarts': { ar: 'السنة المالية تبدأ في {month}', en: 'Financial year starts in {month}' },
  'ws.create': { ar: 'أنشئ ملف العمل', en: 'Create workspace' },
  'ws.problem.name-missing': { ar: 'اكتب اسم ملف العمل.', en: 'Enter a workspace name.' },
  'ws.problem.entity-missing': { ar: 'أضف فرعًا واحدًا على الأقل.', en: 'Add at least one branch.' },
  'ws.problem.entity-incomplete': {
    ar: 'اكتب الكود والاسم لكل فرع.',
    en: 'Enter a code and a name for every branch.',
  },
  'ws.problem.entity-duplicate': {
    ar: 'كود الفرع مكرر. اجعل لكل فرع كودًا مختلفًا.',
    en: 'Two branches share a code. Give each one its own.',
  },

  // Memory-only notice
  'memory.title': { ar: 'عملك غير محفوظ', en: 'Your work is not saved' },
  'memory.body': {
    ar: 'هو الآن في ذاكرة هذه الصفحة فقط، وسيضيع إذا أغلقتها. احفظه مشفّرًا بكلمة سر.',
    en: 'It lives only in this page’s memory and is lost when you close it. Save it encrypted with a password.',
  },
  'memory.action': { ar: 'احفظ بكلمة سر', en: 'Save with a password' },
  'failed.body': {
    ar: 'تعذّر الحفظ على هذا الجهاز. أبقِ الصفحة مفتوحة، وتأكد من وجود مساحة كافية، ثم أعد المحاولة.',
    en: 'Saving to this device failed. Keep the page open, check that there is free space, then try again.',
  },

  // Password
  'pw.title': { ar: 'احفظ عملك بكلمة سر', en: 'Save your work with a password' },
  'pw.new': { ar: 'كلمة السر', en: 'Password' },
  'pw.newHelp': {
    ar: '10 أحرف على الأقل. جملة من عدة كلمات أسهل في التذكر وأصعب في التخمين.',
    en: 'At least 10 characters. A phrase of several words is easier to remember and harder to guess.',
  },
  'pw.repeat': { ar: 'أعد كتابة كلمة السر', en: 'Repeat the password' },
  'pw.warnTitle': {
    ar: 'نسيان كلمة السر يعني ضياع البيانات',
    en: 'Forgetting the password means losing the data',
  },
  'pw.warnBody': {
    ar: 'لا توجد نسخة من كلمة السر عند أي أحد، ولا طريقة لاستعادتها. احفظها في مكان آمن.',
    en: 'Nobody holds a copy of it and there is no way to recover it. Keep it somewhere safe.',
  },
  'pw.ack': {
    ar: 'أفهم أن نسيان كلمة السر يعني ضياع بياناتي نهائيًا',
    en: 'I understand that forgetting the password means losing my data for good',
  },
  'pw.mismatch': { ar: 'كلمتا السر غير متطابقتين.', en: 'The two passwords do not match.' },
  'pw.show': { ar: 'أظهر كلمة السر', en: 'Show password' },
  'pw.save': { ar: 'شفّر واحفظ', en: 'Encrypt and save' },
  'pw.current': { ar: 'كلمة السر الحالية', en: 'Current password' },
  'pw.next': { ar: 'كلمة السر الجديدة', en: 'New password' },
  'pw.change': { ar: 'غيّر كلمة السر', en: 'Change password' },
  'pw.changed': { ar: 'تغيّرت كلمة السر.', en: 'Password changed.' },
  'pw.changeNote': {
    ar: 'النسخ الاحتياطية القديمة تظل بكلمة السر القديمة. صدّر نسخة جديدة بعد التغيير.',
    en: 'Older backups keep the old password. Export a new one after the change.',
  },

  // Lock screen
  'lock.title': { ar: 'افتح ملفاتك', en: 'Unlock your files' },
  'lock.idle': {
    ar: 'أُقفلت الأداة بعد فترة خمول.',
    en: 'The tool locked itself after a period of inactivity.',
  },
  'lock.other-tab': {
    ar: 'حُفظت تعديلات من نافذة أخرى. افتح الملفات هنا من جديد لترى آخر نسخة.',
    en: 'Changes were saved from another tab. Unlock again here to see the latest version.',
  },
  'lock.open': { ar: 'فتح', en: 'Unlock' },
  'lock.forgot': { ar: 'نسيت كلمة السر؟', en: 'Forgot the password?' },
  'lock.forgotBody': {
    ar: 'لا يمكن استعادتها. إذا كانت لديك نسخة احتياطية تعرف كلمة سرها فاستعدها، أو امسح البيانات وابدأ من جديد.',
    en: 'It cannot be recovered. Restore a backup whose password you know, or erase the data and start again.',
  },

  // Settings
  'set.title': { ar: 'الإعدادات والحفظ', en: 'Settings & storage' },
  'set.display': { ar: 'العرض', en: 'Display' },
  'set.language': { ar: 'اللغة', en: 'Language' },
  'set.theme': { ar: 'المظهر', en: 'Appearance' },
  'set.theme.system': { ar: 'مثل الجهاز', en: 'Match device' },
  'set.theme.light': { ar: 'فاتح', en: 'Light' },
  'set.theme.dark': { ar: 'داكن', en: 'Dark' },
  'set.autoLock': { ar: 'القفل بعد الخمول', en: 'Lock after inactivity' },
  'set.minutes': { ar: '{count} دقيقة', en: '{count} minutes' },
  // Arabic uses another plural from 3 to 10.
  'set.minutesFew': { ar: '{count} دقائق', en: '{count} minutes' },
  'set.autoLockNote': {
    ar: 'يعمل بعد الحفظ بكلمة سر. قبلها لا يوجد ما يُفتح به العمل من جديد.',
    en: 'Applies once your work is saved with a password. Before that there is nothing to unlock it with.',
  },
  'set.password': { ar: 'كلمة السر', en: 'Password' },
  'set.noVault': {
    ar: 'لم تحفظ شيئًا على هذا الجهاز بعد.',
    en: 'Nothing is saved on this device yet.',
  },
  'set.backup': { ar: 'النسخ الاحتياطي', en: 'Backup' },
  'set.backupBody': {
    ar: 'ملف واحد مشفّر بكلمة السر نفسها. المتصفح قد يمسح بيانات المواقع، وSafari قد يمسحها بعد نحو 7 أيام بدون استخدام، فاحتفظ بنسخة خارج المتصفح.',
    en: 'A single file encrypted with the same password. Browsers can clear site data, and Safari may do so after about 7 days without use, so keep a copy outside the browser.',
  },
  'set.export': { ar: 'صدّر نسخة احتياطية', en: 'Export a backup' },
  'set.exported': { ar: 'نزلت النسخة الاحتياطية المشفّرة.', en: 'Encrypted backup downloaded.' },
  'set.import': { ar: 'استعد نسخة احتياطية', en: 'Restore a backup' },
  'set.erase': { ar: 'مسح البيانات', en: 'Erase data' },
  'set.eraseBody': {
    ar: 'يمسح كل ملفات العمل والإعدادات من هذا المتصفح. النسخ الاحتياطية التي نزّلتها تبقى عندك.',
    en: 'Removes every workspace and setting from this browser. Backups you downloaded stay with you.',
  },
  'set.eraseAction': { ar: 'امسح كل بياناتي', en: 'Erase all my data' },
  'set.eraseTitle': { ar: 'مسح كل البيانات؟', en: 'Erase all data?' },
  'set.eraseConfirm': {
    ar: 'لا يمكن التراجع عن هذه الخطوة. اكتب «{word}» للتأكيد.',
    en: 'This cannot be undone. Type “{word}” to confirm.',
  },
  'set.eraseWord': { ar: 'امسح', en: 'erase' },
  'set.erased': { ar: 'مُسحت كل البيانات من هذا المتصفح.', en: 'All data was erased from this browser.' },

  // Restore
  'restore.title': { ar: 'استعادة نسخة احتياطية', en: 'Restore a backup' },
  'restore.file': { ar: 'ملف النسخة الاحتياطية (‎.ftcar)', en: 'Backup file (.ftcar)' },
  'restore.password': { ar: 'كلمة سر النسخة', en: 'Backup password' },
  'restore.replace': {
    ar: 'ستحل النسخة محل كل الموجود الآن على هذا الجهاز.',
    en: 'The backup replaces everything currently on this device.',
  },
  'restore.replaceAck': {
    ar: 'أوافق على استبدال البيانات الحالية',
    en: 'I agree to replace the current data',
  },
  'restore.action': { ar: 'استعد النسخة', en: 'Restore backup' },
  'restore.done': { ar: 'استُعيدت النسخة الاحتياطية.', en: 'Backup restored.' },

  // Errors
  'error.wrong-password': {
    ar: 'كلمة السر غير صحيحة. تأكد من لغة لوحة المفاتيح وحالة الأحرف.',
    en: 'That password is not correct. Check the keyboard language and Caps Lock.',
  },
  'error.weak-password': {
    ar: 'كلمة السر أقصر من 10 أحرف.',
    en: 'The password is shorter than 10 characters.',
  },
  'error.corrupt': {
    ar: 'البيانات المحفوظة تالفة ولا يمكن فتحها. استعد آخر نسخة احتياطية.',
    en: 'The saved data is damaged and cannot be opened. Restore your latest backup.',
  },
  'error.bad-backup': {
    ar: 'هذا ليس ملف نسخة احتياطية سليمًا من هذه الأداة. لم يتغير شيء.',
    en: 'This is not an intact backup from this tool. Nothing was changed.',
  },
  'error.conflict': {
    ar: 'توجد بيانات أحدث محفوظة من نافذة أخرى. أعد تحميل الصفحة لفتحها.',
    en: 'Newer data was saved from another tab. Reload the page to open it.',
  },
  'error.locked': { ar: 'الأداة مقفلة. افتحها بكلمة السر أولًا.', en: 'The tool is locked. Unlock it first.' },
  'error.storage': {
    ar: 'المتصفح منع الوصول إلى التخزين. جرّب نافذة عادية بدل الخاصة، وتأكد من وجود مساحة كافية.',
    en: 'The browser blocked storage. Use a normal window instead of a private one, and check for free space.',
  },

  // Privacy
  'priv.title': { ar: 'بياناتك لا تغادر جهازك', en: 'Your data does not leave your device' },
  'priv.lead': {
    ar: 'الأداة صفحة تعمل داخل متصفحك. لا يوجد خادم يستقبل ملفاتك، ولا حساب، ولا تتبع.',
    en: 'The tool is a page that runs inside your browser. There is no server receiving your files, no account and no tracking.',
  },
  'priv.howTitle': { ar: 'كيف تُمنع البيانات من الخروج', en: 'How data is kept in' },
  'priv.how1': {
    ar: 'الصفحة تأمر المتصفح برفض أي اتصال من كودها (\u2066Content-Security-Policy: connect-src \'none\'\u2069).',
    en: 'The page tells the browser to refuse any connection made by its code (Content-Security-Policy: connect-src \'none\').',
  },
  'priv.how2': {
    ar: 'الخطوط والمكتبات كلها داخل الأداة. لا شيء يُحمّل من موقع آخر.',
    en: 'Fonts and libraries are all inside the tool. Nothing loads from another site.',
  },
  'priv.how3': {
    ar: 'الحفظ اختياري، وعلى جهازك، ومشفّر بكلمة سرك (AES-GCM 256). المحفوظ بدون تشفير هو اللغة والمظهر ومدة القفل فقط.',
    en: 'Saving is optional, stays on your device and is encrypted with your password (AES-GCM 256). Only the language, appearance and lock time are stored unencrypted.',
  },
  'priv.how4': {
    ar: 'اختبار آلي يفحص كل نسخة قبل نشرها، ويوقف النشر إذا وجد كودًا يتصل بالخارج.',
    en: 'An automated test checks every version before release and stops it if any code connects outside.',
  },
  'priv.checkTitle': { ar: 'تأكد بنفسك', en: 'Check it yourself' },
  'priv.checkA': { ar: 'اقطع الإنترنت', en: 'Go offline' },
  'priv.checkABody': {
    ar: 'افتح الأداة مرة واحدة، ثم اقطع الإنترنت وأعد تحميل الصفحة. ستعمل كما هي.',
    en: 'Open the tool once, then disconnect and reload the page. It works the same.',
  },
  'priv.checkB': { ar: 'راقب الشبكة', en: 'Watch the network' },
  'priv.checkBBody': {
    ar: 'اضغط F12 وافتح تبويب Network، ثم استخدم الأداة. لن ترى إلا ملفات الأداة نفسها، ولا طلب واحد يحمل بياناتك.',
    en: 'Press F12 and open the Network tab, then use the tool. You will see only the tool’s own files, and no request carrying your data.',
  },
  'priv.checkC': { ar: 'نزّل النسخة المحلية', en: 'Use the offline copy' },
  'priv.checkCBody': {
    ar: 'في صفحة الإصدارات ملف zip فيه الأداة كاملة، ومعه بصمة SHA-256 للتأكد من سلامته. فكّه وافتح ملف HTML من جهازك.',
    en: 'The releases page has a zip with the whole tool and a SHA-256 checksum to verify it. Unpack it and open the HTML file from your device.',
  },
  'priv.limitsTitle': { ar: 'ما يجب أن تعرفه', en: 'What you should know' },
  'priv.limit1': {
    ar: 'الموقع مستضاف على GitHub Pages، وGitHub يرى عنوان IP لمن يفتح الصفحة كأي موقع. لا يرى ملفاتك ولا ما تفعله داخل الأداة.',
    en: 'The site is hosted on GitHub Pages, and GitHub sees the IP address of anyone opening the page, as any host does. It does not see your files or what you do in the tool.',
  },
  'priv.limit2': {
    ar: 'إضافات المتصفح التي منحتها صلاحية قراءة الصفحات تستطيع قراءة هذه الصفحة أيضًا. للبيانات الحساسة استخدم ملفًا شخصيًا في المتصفح بدون إضافات.',
    en: 'Browser extensions you allowed to read pages can read this one too. For sensitive data use a browser profile without extensions.',
  },
  'priv.limit3': {
    ar: 'التشفير يحمي الملفات المحفوظة. لا يحمي جهازًا مخترقًا، ولا شاشة مفتوحة أمام غيرك.',
    en: 'Encryption protects saved files. It does not protect a compromised device or a screen left open.',
  },
  'priv.limit4': {
    ar: 'روابط GitHub في صفحة «عن الأداة» تفتح موقعًا خارجيًا في نافذة جديدة، ولا تحمل أي بيانات من عملك.',
    en: 'The GitHub links on the About page open an external site in a new tab and carry no data from your work.',
  },

  // About
  'about.title': { ar: 'عن الأداة', en: 'About' },
  'about.body': {
    ar: 'أداة مجانية مفتوحة المصدر تساعد المحاسبين والمراجعين على تجهيز الإقفال والتدقيق من ميزان المراجعة.',
    en: 'A free, open-source tool that helps accountants and auditors prepare the close and the audit from a trial balance.',
  },
  'about.author': { ar: 'إعداد', en: 'Created by' },
  'about.authorName': { ar: 'عاصم عبدالهادي', en: 'Aseem Abdelhady' },
  'about.version': { ar: 'رقم النسخة', en: 'Version' },
  'about.license': { ar: 'الرخصة', en: 'License' },
  'about.source': { ar: 'الكود المصدري', en: 'Source code' },
  'about.releases': { ar: 'الإصدارات والنسخة المحلية', en: 'Releases and offline copy' },
  'about.thirdParty': { ar: 'رخص المكتبات والخطوط', en: 'Library and font licenses' },
  'about.disclaimerTitle': { ar: 'إخلاء مسؤولية', en: 'Disclaimer' },
  'about.disclaimer': {
    ar: 'هذه أداة مساعدة تحليلية. نتائجها ليست رأي مراجعة، ولا استشارة محاسبية أو ضريبية أو زكوية أو قانونية، ولا تغني عن حكم مهني مختص. راجع كل رقم مع مصدره قبل الاعتماد عليه.',
    en: 'This is an analytical aid. Its results are not an audit opinion, nor accounting, tax, zakat or legal advice, and do not replace professional judgement. Check every figure against its source before relying on it.',
  },
  'about.feedbackTitle': { ar: 'ملاحظات ومشاكل', en: 'Feedback and problems' },
  'about.feedbackWarn': {
    ar: 'الملاحظات علنية على GitHub ويراها الجميع. لا ترفع ملفات حقيقية ولا أرقامًا أو أسماء من شركتك. صف المشكلة بمثال وهمي.',
    en: 'Feedback on GitHub is public and visible to everyone. Do not attach real files, or figures and names from your company. Describe the problem with a made-up example.',
  },
  'about.feedback': { ar: 'اكتب ملاحظة على GitHub', en: 'Write feedback on GitHub' },
  'about.feedbackNote': {
    ar: 'يفتح نموذجًا فارغًا في نافذة جديدة، ويحتاج حسابًا على GitHub. الأداة لا ترسل معه شيئًا.',
    en: 'Opens a blank form in a new tab and needs a GitHub account. The tool sends nothing with it.',
  },
  'about.opens': { ar: '(يفتح في نافذة جديدة)', en: '(opens in a new tab)' },
});

export type StringKey = keyof typeof strings;
