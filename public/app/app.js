// EYAX OS — واجهة مركز القيادة (بلا خطوة بناء)
const $ = (sel, root = document) => root.querySelector(sel);
const esc = (v) => String(v ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const store = { get: (k) => { try { return localStorage.getItem(k); } catch { return null; } }, set: (k, v) => { try { localStorage.setItem(k, v); } catch { /* تجاهل */ } } };

// ——— اللغة ———
const T = {
  ar: {
    lf_date: 'التاريخ', lf_sleep_s: 'نوم',
    life: 'حياتي', lf_health: 'الصحة', lf_family: 'العائلة', lf_cal: 'التقويم', lf_contacts: 'جهات الاتصال', lf_followers: 'المتابعون', lf_sites: 'المواقع',
    lf_add: 'إضافة', lf_empty: 'لا شيء هنا بعد.', lf_sleep: 'النوم (ساعات)', lf_bed: 'وقت النوم', lf_wake: 'الاستيقاظ', lf_workout: 'التمرين (دقيقة)', lf_wtype: 'نوع التمرين',
    lf_steps: 'الخطوات', lf_energy: 'الطاقة (0–100)', lf_weight: 'الوزن (كجم)', lf_water: 'الماء (لتر)', lf_log_today: 'سجّل اليوم', lf_avg_sleep: 'متوسط النوم', lf_commit: 'الالتزام الرياضي',
    lf_avg_steps: 'متوسط الخطوات', lf_total_workout: 'دقائق التمرين', lf_7d: 'آخر 7 أيام', lf_days: 'أيام', lf_h: 'س', lf_member: 'من', lf_place: 'المكان', lf_provider: 'الجهة',
    lf_platform: 'المنصة', lf_handle: 'الحساب', lf_count: 'عدد المتابعين', lf_phone: 'الجوال', lf_email: 'البريد', lf_relation: 'الصلة', lf_name: 'الاسم', lf_call: 'اتصال', lf_wa: 'واتساب', lf_mail: 'بريد',
    lf_content: 'محتوى', lf_event: 'فعالية', lf_program: 'برنامج', lf_task: 'مهمة', lf_kind: 'النوع', lf_total: 'إجمالي المتابعين', lf_new_count: 'تحديث العدد', lf_site_url: 'الرابط (https)', lf_check: 'افحص الآن',
    lf_up: 'يعمل', lf_down: 'متوقف', lf_never: 'لم يُفحص', lf_phone_h: 'ربط الهاتف والساعة', lf_phone_p: 'أنشئ مفتاح API بصلاحية الكتابة من «المزيد»، ثم أرسل قياساتك من اختصارات iPhone أو أي تطبيق أتمتة إلى هذا الرابط:',
    idea: 'فكرة', draft: 'مسودة', scheduled: 'مجدول', published: 'منشور', upcoming: 'القادم', past: 'السابق',
    ai: 'مركز الذكاء', ai_new: 'محادثة', ai_compare: 'مقارنة', ai_chats: 'المحادثات', ai_none: 'لا محادثات بعد. اكتب أول رسالة.',
    ai_ph: 'اكتب طلبك… (Enter للإرسال، Shift+Enter لسطر جديد)', ai_send: 'إرسال', ai_ctx: 'أرفق مهامي المفتوحة', ai_link: 'اربط بمهمة', ai_pick: 'النموذج',
    ai_ready: 'جاهز', ai_setup: 'يحتاج مفتاحاً', ai_no_ready: 'لا مزوّد جاهز بعد. اضغط على أي مزوّد في الأعلى وأضف مفتاحه؛ يُحفظ مشفّراً ولا يُعرض بعدها.',
    ai_to_task: 'مهمة جديدة', ai_attach: 'إلى ملاحظات مهمة', ai_archive: 'أرشفة', ai_multi: 'مقارنة', ai_multi_h: 'اختر من تسألهم معاً', ai_model: 'النموذج (اتركه فارغاً للافتراضي)',
    ai_key_opt: 'المفتاح (اتركه فارغاً إن لم يتغير)', ai_get_key: 'من أين أحصل على المفتاح؟', ai_ask_task: 'اشتغل عليها بالذكاء', ai_task_prompt: 'اشتغل على هذه المهمة وسلّمني الناتج جاهزاً.',
    ai_usage: 'آخر 30 يوماً', ai_replies: 'رد', ai_you: 'أنت', ai_keys_moved: 'مفاتيح كل المزوّدين ونماذجهم تُدار من مركز الذكاء.', ai_all: 'الكل',
    command: 'القيادة', tasks: 'المهام', projects: 'المشاريع', agents: 'الوكلاء', approvals: 'الموافقات', more: 'المزيد',
    links: 'الربط', spaces: 'المساحات', settings: 'الإعدادات', public_page: 'الصفحة العامة',
    hello: 'أهلاً', open: 'مفتوحة', today: 'اليوم', overdue: 'متأخرة', pending: 'بانتظار قرارك',
    now: 'الآن', nothing_now: 'لا شيء عاجل. الوارد والتالي في صفحة المهام.', feed: 'ما جرى', no_feed: 'لا أحداث بعد.',
    orbit_tag: 'المدار', orbit_help: 'كل حلقة مساحة · كل مجسّم مشروع · النقاط المضيئة وكلاؤك',
    add_task: 'مهمة جديدة… ثم Enter', add: 'إضافة', all: 'الكل', archive: 'الأرشيف', back: 'رجوع',
    inbox: 'الوارد', next: 'التالي', doing: 'جارية', waiting: 'بانتظار', done: 'منجزة', cancelled: 'ملغاة',
    empty_lane: 'فارغ', new_project: 'مشروع جديد', any_prio: 'كل الأولويات', any_due: 'كل المواعيد', this_week: 'هذا الأسبوع', clear: 'مسح', shortcuts: 'اختصارات لوحة المفاتيح', k_new: 'مهمة جديدة', k_help: 'هذه القائمة', offline_err: 'لا اتصال بالشبكة', offline_h: 'بلا اتصال', offline_since: 'تعرض آخر حالة محفوظة من', queue_n: 'بانتظار الإرسال ({n})', queued: 'حُفظت المهمة وستُرسل عند عودة الشبكة', queue_full: 'الطابور ممتلئ (100 مهمة)', queue_sent: 'أُرسلت {n} من المهام المحفوظة', queue_dropped: 'رفض الخادم مهمة محفوظة', retry: 'أعد المحاولة', back_online: 'عاد الاتصال', move_up: 'تقديم', move_down: 'تأخير', archive_it: 'أرشفة', archive_done: 'أرشفة المنتهية', archived_projects: 'المشاريع المؤرشفة', restore: 'استعادة', archived_n: 'أُرشف {n}', stats: 'الأداء', st_done7: 'أُنجز هذا الأسبوع', st_vs: 'الأسبوع السابق', st_cycle: 'مدة الإنجاز (الوسيط)', st_cycle_n: 'من {n} مهمة في 30 يوماً', st_age: 'متوسط عمر المفتوح', st_open: '{n} مهمة مفتوحة', st_stale: 'راكدة +14 يوماً', st_overdue: 'متأخرة', st_weekly: 'المنجز أسبوعياً', st_weekly_sub: 'آخر 8 أسابيع، كل عمود 7 أيام', st_spaces: 'توزيع العمل على المساحات', st_spaces_sub: 'المفتوح الآن، والمنجز في 30 يوماً', st_open_l: 'مفتوحة', st_done_l: 'منجزة', st_created: 'أُضيف', st_week_of: 'أسبوع', days: 'يوم', st_empty: 'لا بيانات كافية بعد. أنجز بعض المهام لتظهر الأرقام.', notebook: 'الدفتر', any_tag: 'كل الوسوم', tag_filter: 'تصفية بالوسم', tl_label: 'الخط الزمني للمشروع', tl_today: 'اليوم', tl_due: 'موعد المشروع', tl_undated: '{n} بلا موعد', tl_none: 'لا مهام بمواعيد بعد', notebook_hint: 'ملاحظات سريعة لهذا المشروع، يقرؤها وكلاؤك ولا يعدّلونها.', add_note: 'اكتب ملاحظة…', pin: 'تثبيت', unpin: 'إلغاء التثبيت', no_notes: 'لا ملاحظات بعد.', no_projects: 'لا مشاريع بعد. أضف أول مشروع لتراه على المدار.',
    new_agent: 'وكيل جديد', run_now: 'شغّل الآن', runs: 'السجل', edit: 'تعديل', running: 'يعمل…',
    every: 'كل', min: 'د', hr: 'س', day: 'يوم', proposes: 'يقترح وينتظر موافقتك', acts: 'ينفّذ مباشرة',
    rules: 'قواعد ثابتة', kind_ai: 'ذكاء Claude', never_ran: 'لم يعمل بعد', off: 'موقوف',
    no_ai: 'وكلاء الذكاء متوقفون: لم يُضبط مفتاح Claude في الخادم. وكيل القواعد «الراصد» يعمل.',
    no_cron: 'الجدولة الآلية غير مفعّلة بعد: الوكلاء يعملون عند الضغط على «شغّل الآن» فقط.',
    approve: 'موافق', reject: 'رفض', no_props: 'لا مقترحات بانتظارك.', p_create: 'مهمة جديدة', p_update: 'تعديل',
    title: 'العنوان', notes: 'ملاحظات', status: 'الحالة', priority: 'الأولوية', due: 'الموعد', project: 'المشروع',
    space: 'المساحة', none: '— بلا —', assignee: 'الوكيل المسؤول', save: 'حفظ', cancel: 'إلغاء', delete: 'حذف',
    confirm_delete: 'حذف نهائي؟ لا يمكن التراجع.', saved: 'تم الحفظ', deleted: 'حُذف',
    task: 'مهمة', p1: 'عاجلة', p2: 'عادية', p3: 'منخفضة', p4: 'يوماً ما',
    summary: 'وصف مختصر', visibility: 'الظهور', private: 'خاص', public: 'علني', url: 'رابط',
    idea: 'فكرة', active: 'نشط', paused: 'متوقف',
    name: 'الاسم', role: 'الدور', kind: 'النوع', mission: 'المهمة التي يؤديها', frequency: 'كل كم دقيقة',
    autonomy: 'الصلاحية', enabled: 'مفعّل', scope: 'النطاق', all_spaces: 'كل المساحات', color: 'اللون',
    links_h: 'منصاتك وأنظمتك', links_empty: 'أضف روابط منصاتك لتفتحها من هنا.', new_link: 'رابط جديد', note: 'ملاحظة',
    hooks_h: 'استقبال المهام من أي نظام', hooks_help: 'كل مفتاح يعطيك رابطاً. أي نظام يرسل إليه POST بعنوان المهمة فتدخل الوارد.',
    new_hook: 'مفتاح استقبال جديد', hook_once: 'انسخ الرابط الآن: لن يظهر مرة أخرى.', uses: 'استخدام', copy: 'نسخ', copied: 'نُسخ',
    new_space: 'مساحة جديدة', name_ar: 'الاسم بالعربية', name_en: 'الاسم بالإنجليزية',
    language: 'اللغة', password: 'كلمة المرور', cur_pass: 'الحالية', new_pass: 'الجديدة (10 أحرف فأكثر)', change: 'تغيير',
    logout: 'خروج', install: 'تثبيت التطبيق', install_ios: 'على iPhone: زر المشاركة ثم «إضافة إلى الشاشة الرئيسية».',
    login: 'دخول', login_h: 'مركز القيادة', login_p: 'أدخل كلمة المرور للمتابعة.',
    setup_h: 'الإعداد الأول', setup_p: 'أدخل مفتاح الإعداد المضبوط في الخادم واختر كلمة مرور.', setup_key: 'مفتاح الإعداد',
    owner: 'أنت', system: 'النظام', hook: 'نظام خارجي', error: 'تعذّر تنفيذ الطلب',
    repeat: 'التكرار', r_none: 'لا يتكرر', daily: 'يومياً', weekdays: 'أيام العمل', weekly: 'أسبوعياً', monthly: 'شهرياً',
    board: 'اللوحة', agenda: 'الأجندة', no_date: 'بلا موعد', tomorrow: 'غداً', nothing_due: 'لا مواعيد في الأسبوعين القادمين.',
    search: 'بحث', search_ph: 'ابحث في المهام والمشاريع والوكلاء…', no_results: 'لا نتائج',
    ask_ph: 'اطلب من مساعدك: «أضف مهمة…»، «ما المتأخر عندي؟»', ask: 'نفّذ', ask_off: 'يعمل المساعد بعد ضبط مفتاح Claude في الخادم.',
    thinking: 'يعمل على طلبك…', templates: 'من قالب', pick_template: 'اختر قالب وكيل', web: 'البحث في الويب', web_on: 'مسموح', web_off: 'ممنوع',
    reports: 'تقارير الوكلاء', no_reports: 'لا تقارير بعد. الوكلاء يكتبونها عند الحاجة.',
    out_h: 'هوكات صادرة', out_help: 'كل حدث (مهمة أُضيفت أو أُنجزت، مقترح، تقرير) يُرسل موقّعاً إلى رابطك: Make، Zapier، n8n، أو خادمك.',
    new_out: 'هوك صادر جديد', events: 'الأحداث (مثال: task.*,report.create أو * للكل)', secret_once: 'سر التوقيع (HMAC-SHA256 في الترويسة x-eyax-signature). انسخه الآن: لن يظهر مرة أخرى.',
    resume: 'تفعيل', pause: 'إيقاف', failing: 'متعثر',
    tokens_h: 'مفاتيح API', tokens_help: 'ليعمل وكيل أو نظام خارجي على المركز. القراءة فقط، أو إضافة وتعديل المهام والمشاريع. لا حذف عبر المفتاح.',
    new_token: 'مفتاح جديد', scope_read: 'قراءة فقط', scope_write: 'قراءة وكتابة', token_once: 'انسخ المفتاح الآن: لن يظهر مرة أخرى.',
    export: 'تنزيل نسخة من بياناتي', export_btn: 'تنزيل',
    wk_h: 'ملخص الأسبوع', wk_done: 'أُنجز في 7 أيام', wk_late: 'تأخّر', wk_due: 'يستحق هذا الأسبوع', wk_done_none: 'لم يُنجز شيء بعد هذا الأسبوع', wk_late_none: 'لا متأخر. ممتاز.', wk_due_none: 'لا مواعيد خلال 7 أيام', wk_offline: 'يظهر عند عودة الاتصال',
    csv: 'تصدير CSV', csv_hint: 'تنزيل المهام الظاهرة بملف يفتح في Excel وGoogle Sheets', csv_empty: 'لا مهام ظاهرة للتصدير', csv_done: 'نُزّلت {n} مهمة',
    csv_id: 'الرقم', csv_title: 'المهمة', csv_status: 'الحالة', csv_priority: 'الأولوية', csv_due: 'الموعد', csv_project: 'المشروع', csv_space: 'المساحة', csv_notes: 'ملاحظات', csv_created_at: 'أُضيفت', csv_done_at: 'أُنجزت',
    twofa: 'التحقق بخطوتين', twofa_on: 'مفعّل', twofa_off: 'غير مفعّل', enable: 'تفعيل', disable: 'إيقاف',
    twofa_pass: 'أدخل كلمة المرور للمتابعة.', twofa_scan: 'افتح تطبيق المصادقة (Google Authenticator أو غيره) وأضف هذا المفتاح، ثم أدخل الرمز المكوّن من 6 أرقام.',
    open_app: 'فتح في تطبيق المصادقة', code: 'رمز التحقق', code_or_recovery: 'رمز التحقق أو رمز استرداد',
    keys_h: 'مفاتيح الذكاء', keys_help: 'تُحفظ مشفّرة ولا تُعرض بعد حفظها. مفتاح Claude يشغّل الوكلاء والمساعد.', key_value: 'المفتاح', set: 'ضبط', replace: 'استبدال', not_set: 'غير مضبوط', soon: 'يُحفظ الآن ويُفعَّل مع دعم المزوّد',
    social: 'التواصل', soc_h: 'منصات التواصل', soc_none: 'أضف مفتاح محرّك النشر (Zernio) من «المزيد» ← ربط الأنظمة، ثم اربط حساباتك.', zernio_key: 'مفتاح محرّك النشر (Zernio)',
    soc_accounts: 'حساباتي', soc_connect: 'ربط حساب', soc_pick: 'اختر المنصة', soc_no_accounts: 'لا حسابات مربوطة بعد.', soc_compose: 'منشور جديد', caption: 'النص',
    media_url: 'رابط صورة أو فيديو (https، اختياري)', media_kind: 'نوع الوسائط', image: 'صورة', video: 'فيديو', when: 'موعد النشر (اتركه فارغاً للنشر الآن)',
    publish_now: 'انشر الآن', schedule: 'جدولة', soc_posts: 'المنشورات', soc_no_posts: 'لا منشورات بعد.', confirm_publish: 'سيُنشر هذا علناً باسمك على الحسابات المختارة. متابعة؟',
    cancel_post: 'إلغاء الجدولة', move_to: 'انقل إلى', steps: 'الخطوات', add_step: 'أضف خطوة… ثم Enter', p_social: 'منشور للنشر', pick_accounts: 'اختر الحسابات',
    st_draft: 'مسودة', st_sending: 'يُرسل', st_scheduled: 'مجدول', st_publishing: 'قيد النشر', st_published: 'منشور', st_partial: 'منشور جزئياً', st_failed: 'فشل', st_cancelled: 'ملغى', st_pending: 'بانتظار',
    whats_new: 'ما الجديد', no_news: 'لا تحديثات مسجّلة بعد.',
    systems: 'الأنظمة', sys_h: 'ربط الأنظمة', sys_help: 'مفتاح لكل نظام، يُحفظ مشفّراً. بعد الحفظ تظهر بياناته في صفحة «الأنظمة» ويقرؤها الوكلاء.',
    cf_token: 'رمز Cloudflare API', hub_key: 'مفتاح منصة نُبل وابتكار', sys_none: 'لم تربط نظاماً بعد. أضف المفاتيح من «المزيد» ← ربط الأنظمة.',
    zones: 'النطاقات', sites: 'المواقع (Pages)', workers: 'العمّال (Workers)', redeploy: 'إعادة نشر', deploy_started: 'بدأ النشر',
    confirm_deploy: 'إعادة نشر هذا الموقع الآن من فرع الإنتاج؟', hub_tasks: 'مهامي المستحقة', hub_follow: 'متابعات العملاء', hub_content: 'محتوى مجدول',
    open_n: 'مفتوحة', loading: 'جارٍ التحميل…', refresh: 'تحديث', nothing: 'لا شيء',
    g_h: 'حسابات Google', g_help: 'اربط كل حساباتك (شخصية وعمل). لكل حساب اسم ومساحة، والوكلاء يرون حسابات مساحتهم. الصلاحية: التقويم والبريد وDrive قراءةً وكتابة.',
    g_client: 'عميل OAuth', g_id: 'معرّف العميل (Client ID)', g_secret: 'سر العميل (Client secret)', g_redirect: 'رابط إعادة التوجيه المعتمد (ضعه في Google Cloud):',
    g_connect: 'ربط حساب', g_label: 'اسم الحساب عندك (مثال: شخصي، التسويق)', g_need_client: 'أدخل معرّف العميل وسرّه أولاً.', g_reconnect: 'يحتاج إعادة ربط',
    g_today: 'اليوم في Google', g_events: 'المواعيد', g_mail: 'بريد غير مقروء', g_none_events: 'لا مواعيد اليوم ولا غداً.', g_none_mail: 'لا بريد جديد.',
    g_loading: 'جارٍ جلب المواعيد والبريد…', to_task: '← مهمة', new_event: 'موعد جديد', account: 'الحساب', starts: 'البداية', ends: 'النهاية', place: 'المكان',
    p_event: 'موعد في التقويم', p_email: 'بريد للإرسال', all_day: 'طوال اليوم',
    recovery_h: 'رموز الاسترداد', recovery_p: 'احفظها في مكان آمن الآن: لن تظهر مرة أخرى. كل رمز يدخلك مرة واحدة إن فقدت جوالك.',
  },
  en: {
    command: 'Command', tasks: 'Tasks', projects: 'Projects', agents: 'Agents', approvals: 'Approvals', more: 'More',
    links: 'Connect', spaces: 'Spaces', settings: 'Settings', public_page: 'Public page',
    hello: 'Welcome', open: 'Open', today: 'Due today', overdue: 'Overdue', pending: 'Awaiting you',
    now: 'Now', nothing_now: 'Nothing urgent. Inbox and next actions live under Tasks.', feed: 'Activity', no_feed: 'No activity yet.',
    orbit_tag: 'Orbit', orbit_help: 'Each ring is a space · each solid a project · the bright points are your agents',
    add_task: 'New task… then Enter', add: 'Add', all: 'All', archive: 'Archive', back: 'Back',
    inbox: 'Inbox', next: 'Next', doing: 'Doing', waiting: 'Waiting', done: 'Done', cancelled: 'Cancelled',
    empty_lane: 'Empty', new_project: 'New project', any_prio: 'Any priority', any_due: 'Any date', this_week: 'This week', clear: 'Clear', shortcuts: 'Keyboard shortcuts', k_new: 'New task', k_help: 'This list', offline_err: 'No network connection', offline_h: 'Offline', offline_since: 'showing the last saved state from', queue_n: 'Waiting to send ({n})', queued: 'Task saved; it will be sent when you are back online', queue_full: 'The queue is full (100 tasks)', queue_sent: '{n} saved tasks sent', queue_dropped: 'The server rejected a saved task', retry: 'Retry', back_online: 'Back online', move_up: 'Move up', move_down: 'Move down', archive_it: 'Archive', archive_done: 'Archive finished', archived_projects: 'Archived projects', restore: 'Restore', archived_n: '{n} archived', stats: 'Performance', st_done7: 'Done this week', st_vs: 'previous week', st_cycle: 'Time to done (median)', st_cycle_n: 'from {n} tasks in 30 days', st_age: 'Average open age', st_open: '{n} open tasks', st_stale: 'Stale 14+ days', st_overdue: 'Overdue', st_weekly: 'Done per week', st_weekly_sub: 'Last 8 weeks, 7 days per bar', st_spaces: 'Work by space', st_spaces_sub: 'Open now, and done in 30 days', st_open_l: 'open', st_done_l: 'done', st_created: 'added', st_week_of: 'Week of', days: 'days', st_empty: 'Not enough data yet. Finish a few tasks and the numbers will appear.', notebook: 'Notebook', any_tag: 'Any tag', tag_filter: 'Filter by tag', tl_label: 'Project timeline', tl_today: 'Today', tl_due: 'Project due', tl_undated: '{n} undated', tl_none: 'No dated tasks yet', notebook_hint: 'Quick notes for this project. Your agents read them but never edit them.', add_note: 'Write a note…', pin: 'Pin', unpin: 'Unpin', no_notes: 'No notes yet.', no_projects: 'No projects yet. Add one to see it on the orbit.',
    new_agent: 'New agent', run_now: 'Run now', runs: 'Log', edit: 'Edit', running: 'Running…',
    every: 'every', min: 'm', hr: 'h', day: 'd', proposes: 'Proposes, waits for you', acts: 'Acts directly',
    rules: 'Fixed rules', kind_ai: 'Claude', never_ran: 'Has not run yet', off: 'Paused',
    no_ai: 'AI agents are paused: no Claude key is set on the server. The rules agent still runs.',
    no_cron: 'Scheduling is not enabled yet: agents only run when you press “Run now”.',
    approve: 'Approve', reject: 'Reject', no_props: 'Nothing waiting for you.', p_create: 'New task', p_update: 'Change',
    title: 'Title', notes: 'Notes', status: 'Status', priority: 'Priority', due: 'Due', project: 'Project',
    space: 'Space', none: '— none —', assignee: 'Agent in charge', save: 'Save', cancel: 'Cancel', delete: 'Delete',
    confirm_delete: 'Delete permanently? This cannot be undone.', saved: 'Saved', deleted: 'Deleted',
    task: 'Task', p1: 'Urgent', p2: 'Normal', p3: 'Low', p4: 'Someday',
    summary: 'Short summary', visibility: 'Visibility', private: 'Private', public: 'Public', url: 'Link',
    idea: 'Idea', active: 'Active', paused: 'Paused',
    name: 'Name', role: 'Role', kind: 'Type', mission: 'Mission', frequency: 'Run every (minutes)',
    autonomy: 'Autonomy', enabled: 'Enabled', scope: 'Scope', all_spaces: 'All spaces', color: 'Colour',
    links_h: 'Your platforms', links_empty: 'Add links to your platforms to open them from here.', new_link: 'New link', note: 'Note',
    hooks_h: 'Receive tasks from any system', hooks_help: 'Each key gives you a URL. Any system that POSTs a task title to it lands in the inbox.',
    new_hook: 'New inbound key', hook_once: 'Copy the URL now: it will not be shown again.', uses: 'uses', copy: 'Copy', copied: 'Copied',
    new_space: 'New space', name_ar: 'Arabic name', name_en: 'English name',
    language: 'Language', password: 'Password', cur_pass: 'Current', new_pass: 'New (10+ characters)', change: 'Change',
    logout: 'Sign out', install: 'Install app', install_ios: 'On iPhone: Share, then “Add to Home Screen”.',
    login: 'Sign in', login_h: 'Command centre', login_p: 'Enter your password to continue.',
    setup_h: 'First-time setup', setup_p: 'Enter the setup key configured on the server and choose a password.', setup_key: 'Setup key',
    owner: 'You', system: 'System', hook: 'External system', error: 'Request failed',
    repeat: 'Repeat', r_none: 'Does not repeat', daily: 'Daily', weekdays: 'Workdays', weekly: 'Weekly', monthly: 'Monthly',
    board: 'Board', agenda: 'Agenda', no_date: 'No date', tomorrow: 'Tomorrow', nothing_due: 'Nothing due in the next two weeks.',
    search: 'Search', search_ph: 'Search tasks, projects and agents…', no_results: 'No results',
    ask_ph: 'Ask your assistant: “add a task…”, “what is overdue?”', ask: 'Run', ask_off: 'The assistant works once a Claude key is set on the server.',
    thinking: 'Working on it…', templates: 'From template', pick_template: 'Pick an agent template', web: 'Web search', web_on: 'Allowed', web_off: 'Not allowed',
    reports: 'Agent reports', no_reports: 'No reports yet. Agents write them when there is something worth reading.',
    out_h: 'Outbound hooks', out_help: 'Every event (task added or done, proposal, report) is sent signed to your URL: Make, Zapier, n8n or your own server.',
    new_out: 'New outbound hook', events: 'Events (e.g. task.*,report.create or * for all)', secret_once: 'Signing secret (HMAC-SHA256 in the x-eyax-signature header). Copy it now: it will not be shown again.',
    resume: 'Enable', pause: 'Pause', failing: 'failing',
    tokens_h: 'API keys', tokens_help: 'Lets an outside agent or system work on the centre. Read only, or add and edit tasks and projects. No deleting through a key.',
    new_token: 'New key', scope_read: 'Read only', scope_write: 'Read and write', token_once: 'Copy the key now: it will not be shown again.',
    export: 'Download a copy of my data', export_btn: 'Download',
    wk_h: 'This week', wk_done: 'Done in 7 days', wk_late: 'Overdue', wk_due: 'Due this week', wk_done_none: 'Nothing finished yet this week', wk_late_none: 'Nothing overdue. Nice.', wk_due_none: 'Nothing due in the next 7 days', wk_offline: 'Shows when you are back online',
    csv: 'Export CSV', csv_hint: 'Download the visible tasks as a file for Excel and Google Sheets', csv_empty: 'No visible tasks to export', csv_done: '{n} tasks downloaded',
    csv_id: 'ID', csv_title: 'Task', csv_status: 'Status', csv_priority: 'Priority', csv_due: 'Due', csv_project: 'Project', csv_space: 'Space', csv_notes: 'Notes', csv_created_at: 'Created', csv_done_at: 'Done',
    twofa: 'Two-step verification', twofa_on: 'On', twofa_off: 'Off', enable: 'Turn on', disable: 'Turn off',
    twofa_pass: 'Enter your password to continue.', twofa_scan: 'Open your authenticator app (Google Authenticator or similar), add this key, then enter the 6-digit code.',
    open_app: 'Open in authenticator app', code: 'Verification code', code_or_recovery: 'Verification code or recovery code',
    lf_date: 'Date', lf_sleep_s: 'Sleep',
    life: 'My life', lf_health: 'Health', lf_family: 'Family', lf_cal: 'Calendar', lf_contacts: 'Contacts', lf_followers: 'Followers', lf_sites: 'Sites',
    lf_add: 'Add', lf_empty: 'Nothing here yet.', lf_sleep: 'Sleep (hours)', lf_bed: 'Bedtime', lf_wake: 'Wake time', lf_workout: 'Workout (min)', lf_wtype: 'Workout type',
    lf_steps: 'Steps', lf_energy: 'Energy (0–100)', lf_weight: 'Weight (kg)', lf_water: 'Water (L)', lf_log_today: 'Log today', lf_avg_sleep: 'Avg sleep', lf_commit: 'Workout commitment',
    lf_avg_steps: 'Avg steps', lf_total_workout: 'Workout minutes', lf_7d: 'Last 7 days', lf_days: 'days', lf_h: 'h', lf_member: 'Who', lf_place: 'Place', lf_provider: 'Provider',
    lf_platform: 'Platform', lf_handle: 'Account', lf_count: 'Followers', lf_phone: 'Phone', lf_email: 'Email', lf_relation: 'Relation', lf_name: 'Name', lf_call: 'Call', lf_wa: 'WhatsApp', lf_mail: 'Email',
    lf_content: 'Content', lf_event: 'Event', lf_program: 'Programme', lf_task: 'Task', lf_kind: 'Type', lf_total: 'Total followers', lf_new_count: 'Update count', lf_site_url: 'URL (https)', lf_check: 'Check now',
    lf_up: 'Up', lf_down: 'Down', lf_never: 'Not checked', lf_phone_h: 'Phone and watch link', lf_phone_p: 'Create a write API key in "More", then send your measurements from iPhone Shortcuts or any automation app to this URL:',
    idea: 'Idea', draft: 'Draft', scheduled: 'Scheduled', published: 'Published', upcoming: 'Upcoming', past: 'Past',
    ai: 'AI hub', ai_new: 'Chat', ai_compare: 'Compare', ai_chats: 'Conversations', ai_none: 'No conversations yet. Write your first message.',
    ai_ph: 'Write your request… (Enter to send, Shift+Enter for a new line)', ai_send: 'Send', ai_ctx: 'Attach my open tasks', ai_link: 'Link to a task', ai_pick: 'Model',
    ai_ready: 'Ready', ai_setup: 'Needs a key', ai_no_ready: 'No provider is ready yet. Tap any provider above and add its key; it is stored encrypted and never shown again.',
    ai_to_task: 'New task', ai_attach: 'To task notes', ai_archive: 'Archive', ai_multi: 'Compare', ai_multi_h: 'Choose who to ask together', ai_model: 'Model (leave empty for the default)',
    ai_key_opt: 'Key (leave empty if unchanged)', ai_get_key: 'Where do I get the key?', ai_ask_task: 'Work on it with AI', ai_task_prompt: 'Work on this task and hand me the finished result.',
    ai_usage: 'Last 30 days', ai_replies: 'replies', ai_you: 'You', ai_keys_moved: 'Keys and models for every provider are managed in the AI hub.', ai_all: 'All',
    keys_h: 'AI keys', keys_help: 'Stored encrypted and never shown again. The Claude key runs the agents and the assistant.', key_value: 'Key', set: 'Set', replace: 'Replace', not_set: 'Not set', soon: 'Saved now, used once the provider is supported',
    social: 'Social', soc_h: 'Social media', soc_none: 'Add the publishing engine key (Zernio) under More → Connect systems, then connect your accounts.', zernio_key: 'Publishing engine key (Zernio)',
    soc_accounts: 'My accounts', soc_connect: 'Connect account', soc_pick: 'Pick a platform', soc_no_accounts: 'No accounts connected yet.', soc_compose: 'New post', caption: 'Text',
    media_url: 'Image or video URL (https, optional)', media_kind: 'Media type', image: 'Image', video: 'Video', when: 'Publish time (leave empty to publish now)',
    publish_now: 'Publish now', schedule: 'Schedule', soc_posts: 'Posts', soc_no_posts: 'No posts yet.', confirm_publish: 'This will be published publicly under your name on the selected accounts. Continue?',
    cancel_post: 'Cancel schedule', move_to: 'Move to', steps: 'Steps', add_step: 'Add a step… then Enter', p_social: 'Post to publish', pick_accounts: 'Pick accounts',
    st_draft: 'Draft', st_sending: 'Sending', st_scheduled: 'Scheduled', st_publishing: 'Publishing', st_published: 'Published', st_partial: 'Partly published', st_failed: 'Failed', st_cancelled: 'Cancelled', st_pending: 'Pending',
    whats_new: 'What’s new', no_news: 'No updates logged yet.',
    systems: 'Systems', sys_h: 'Connect systems', sys_help: 'One key per system, stored encrypted. Once saved, its data shows under “Systems” and agents can read it.',
    cf_token: 'Cloudflare API token', hub_key: 'Nubl & Ebtikar platform key', sys_none: 'No system connected yet. Add keys under More → Connect systems.',
    zones: 'Domains', sites: 'Sites (Pages)', workers: 'Workers', redeploy: 'Redeploy', deploy_started: 'Deployment started',
    confirm_deploy: 'Redeploy this site now from its production branch?', hub_tasks: 'My tasks due', hub_follow: 'Lead follow-ups', hub_content: 'Scheduled content',
    open_n: 'open', loading: 'Loading…', refresh: 'Refresh', nothing: 'Nothing',
    g_h: 'Google accounts', g_help: 'Connect all your accounts (personal and work). Each gets a name and a space; agents see the accounts of their space. Access: Calendar, Gmail and Drive, read and write.',
    g_client: 'OAuth client', g_id: 'Client ID', g_secret: 'Client secret', g_redirect: 'Authorised redirect URI (add it in Google Cloud):',
    g_connect: 'Connect account', g_label: 'Your name for this account (e.g. Personal, Marketing)', g_need_client: 'Enter the client ID and secret first.', g_reconnect: 'needs reconnecting',
    g_today: 'Today in Google', g_events: 'Events', g_mail: 'Unread mail', g_none_events: 'Nothing today or tomorrow.', g_none_mail: 'No new mail.',
    g_loading: 'Fetching events and mail…', to_task: '→ task', new_event: 'New event', account: 'Account', starts: 'Starts', ends: 'Ends', place: 'Location',
    p_event: 'Calendar event', p_email: 'Email to send', all_day: 'All day',
    recovery_h: 'Recovery codes', recovery_p: 'Save them somewhere safe now: they will not be shown again. Each one signs you in once if you lose your phone.',
  },
};
let lang = store.get('ex_lang') === 'en' ? 'en' : 'ar';
const t = (k) => T[lang][k] ?? k;
function applyLang() {
  document.documentElement.lang = lang;
  document.documentElement.dir = lang === 'ar' ? 'rtl' : 'ltr';
}

const ICON = {
  command: '<circle cx="12" cy="12" r="3"/><ellipse cx="12" cy="12" rx="10" ry="4.2"/><ellipse cx="12" cy="12" rx="10" ry="4.2" transform="rotate(60 12 12)"/>',
  tasks: '<path d="M4 6h3M4 12h3M4 18h3M10 6h10M10 12h10M10 18h10"/>',
  projects: '<path d="M12 3l8 4.5v9L12 21l-8-4.5v-9z"/><path d="M12 12l8-4.5M12 12v9M12 12L4 7.5"/>',
  ai: '<path d="M12 3l1.9 5.1L19 10l-5.1 1.9L12 17l-1.9-5.1L5 10l5.1-1.9z"/><path d="M19 15.5l.8 2.2 2.2.8-2.2.8-.8 2.2-.8-2.2-2.2-.8 2.2-.8z"/>',
  life: '<path d="M12 20s-7-4.4-7-9.6A4 4 0 0 1 12 7.6a4 4 0 0 1 7 2.8c0 5.2-7 9.6-7 9.6z"/><path d="M8.5 12h2l1-2 1.5 4 1-2h1.5"/>',
  agents: '<circle cx="12" cy="8" r="3.2"/><path d="M5 20c0-3.6 3-6 7-6s7 2.4 7 6"/><path d="M19 4l1.5 1.5M5 4L3.5 5.5"/>',
  approvals: '<path d="M4 12.5l5 5L20 6.5"/>',
  stats: '<path d="M4 20h16"/><path d="M7 16v-5M12 16V6M17 16v-8"/>',
  social: '<path d="M4 5h16v11H9l-5 4z"/><path d="M8 9h8M8 12h5"/>',
  systems: '<rect x="3.5" y="4" width="17" height="6" rx="1.5"/><rect x="3.5" y="14" width="17" height="6" rx="1.5"/><path d="M7 7h.01M7 17h.01"/>',
  more: '<circle cx="5" cy="12" r="1.4"/><circle cx="12" cy="12" r="1.4"/><circle cx="19" cy="12" r="1.4"/>',
};
const icon = (n) => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${ICON[n]}</svg>`;
const MARK = '<img src="/brand/ey-logo.svg" alt="" width="19" height="34">';

// ——— الخادم ———
async function api(method, path, body) {
  let res;
  try {
    res = await fetch(`/api/${path}`, {
      method, credentials: 'same-origin',
      headers: { 'x-lang': lang, ...(body ? { 'content-type': 'application/json' } : {}) },
      body: body ? JSON.stringify(body) : undefined,
    });
  } catch {
    // انقطاع الشبكة: خطأ واضح يميّزه المتصل عن رفض الخادم
    const err = new Error(t('offline_err')); err.offline = true; throw err;
  }
  const data = await res.json().catch(() => ({}));
  if (res.status === 401 && path !== 'login') { S = null; gate(); throw new Error(data.error || '401'); }
  if (!res.ok) { const err = new Error(data.error || t('error')); err.data = data; throw err; }
  return data;
}

let S = null;                       // حالة التطبيق كما أعادها الخادم
let view = 'command';
let filterSpace = 0;
let showArchive = false;
let taskMode = store.get('ex_mode') === 'agenda' ? 'agenda' : 'board';
let scene = null;

function toast(msg, bad) {
  $('.toast')?.remove();
  const el = document.createElement('div');
  el.className = `toast${bad ? ' bad' : ''}`;
  el.textContent = msg;
  el.setAttribute('role', 'status');
  document.body.append(el);
  setTimeout(() => el.remove(), 2600);
}
const guard = (fn) => async (...a) => { try { return await fn(...a); } catch (e) { toast(e.message, true); } };

async function refresh() {
  if (weekData) weekData.at = 0; // أي تغيير قد يغيّر ما أُنجز هذا الأسبوع
  let next;
  try {
    next = await api('GET', 'state');
  } catch (e) {
    const snap = e.offline && loadSnapshot();
    if (!snap) throw e;
    offline = snap.at; S = snap.s; render(); return;
  }
  if (offline || queued().length) { offline = 0; if (await flushQueue()) next = await api('GET', 'state'); }
  offline = 0;
  if (!news) await loadNews();
  if (showArchive) next.archive = (await api('GET', 'tasks')).tasks;
  S = next;
  saveSnapshot(next);
  render();
}

// ——— بلا اتصال: آخر حالة محفوظة على الجهاز، وطابور للمهام الجديدة يُرسل عند عودة الشبكة ———
// لا تُحفظ أسماء المفاتيح ولا الهوكات ولا حسابات Google في النسخة المحلية
let offline = 0;
const SNAP_DROP = ['vault', 'tokens', 'out_hooks', 'hooks', 'google'];
function saveSnapshot(st) {
  const copy = { ...st };
  for (const k of SNAP_DROP) copy[k] = [];
  delete copy.archive;
  store.set('ex_snap', JSON.stringify({ at: Date.now(), s: copy }));
}
function loadSnapshot() {
  try { const v = JSON.parse(store.get('ex_snap') || 'null'); return v && v.s && Array.isArray(v.s.tasks) ? v : null; } catch { return null; }
}
const queued = () => { try { const q = JSON.parse(store.get('ex_queue') || '[]'); return Array.isArray(q) ? q : []; } catch { return []; } };
const setQueue = (q) => store.set('ex_queue', JSON.stringify(q.slice(0, 100)));
function enqueueTask(body) {
  const q = queued();
  if (q.length >= 100) throw new Error(t('queue_full'));
  q.push({ id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`, body, at: new Date().toISOString() });
  setQueue(q);
  toast(t('queued'));
  render();
}
// يرسل الطابور بالترتيب؛ يتوقف عند أول انقطاع، ويُسقط ما يرفضه الخادم مع تنبيه
let flushing = null;
function flushQueue() {
  // قفل: حدثان متزامنان (عودة الشبكة + تحديث) يشتركان في الإرسال نفسه فلا تتكرر مهمة
  if (!flushing) flushing = sendQueue().finally(() => { flushing = null; });
  return flushing;
}
async function sendQueue() {
  let sent = 0;
  for (const item of queued()) {
    try { await api('POST', 'tasks', item.body); sent++; } catch (e) {
      if (e.offline) break;
      toast(`${t('queue_dropped')}: ${item.body.title}`, true);
    }
    setQueue(queued().filter((x) => x.id !== item.id));
  }
  if (sent) toast(t('queue_sent').replace('{n}', sent));
  return sent;
}
function offlineBar() {
  const q = queued();
  if (!offline && !q.length) return '';
  return `<div class="offbar" role="status">${offline ? `<b>${t('offline_h')}</b> <span>${t('offline_since')} ${esc(new Date(offline).toLocaleString(lang === 'ar' ? 'ar-SA-u-ca-gregory-nu-latn' : 'en-GB', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' }))}</span>` : ''}
    ${q.length ? `<span class="q">${t('queue_n').replace('{n}', q.length)}: ${q.slice(0, 3).map((x) => esc(x.body.title)).join('، ')}${q.length > 3 ? '…' : ''}</span>` : ''}
    <button class="btn sm ghost" data-act="retry-net">${t('retry')}</button></div>`;
}
window.addEventListener('online', () => { if (S) refresh().catch(() => {}); });

// ——— مساعدات عرض ———
const day = () => new Date(Date.now() + 3 * 3600e3).toISOString().slice(0, 10);
const spaceName = (s) => (s ? (lang === 'ar' ? s.name_ar : s.name_en) : '');
const spaceOf = (id) => S.spaces.find((s) => s.id === id);
const projectOf = (id) => S.projects.find((p) => p.id === id);
const isOpen = (x) => ['inbox', 'next', 'doing', 'waiting'].includes(x.status);
const fmtDate = (d) => { if (!d) return ''; const [, m, dd] = d.split('-'); return `${dd}/${m}`; };
const ago = (iso) => {
  const mins = Math.max(0, Math.round((Date.now() - new Date(`${iso.replace(' ', 'T')}Z`).getTime()) / 60000));
  if (mins < 60) return `${mins}${t('min')}`;
  if (mins < 1440) return `${Math.round(mins / 60)}${t('hr')}`;
  return `${Math.round(mins / 1440)}${t('day')}`;
};
const everyLabel = (m) => `${t('every')} ${m < 60 ? `${m}${t('min')}` : m < 1440 ? `${Math.round(m / 60)}${t('hr')}` : `${Math.round(m / 1440)}${t('day')}`}`;
function actor(a) {
  if (a === 'owner') return t('owner');
  if (a === 'system') return t('system');
  if (a.startsWith('agent:')) return S.agents.find((x) => x.id === Number(a.slice(6)))?.name || t('agents');
  return t('hook');
}
const FEED_VERB = {
  ar: { 'task.create': 'أضاف', 'task.done': 'أنجز', 'task.update': 'عدّل', 'task.delete': 'حذف', 'task.cancelled': 'ألغى', 'task.next': 'نقل إلى التالي', 'task.doing': 'بدأ', 'task.waiting': 'علّق', 'task.inbox': 'أعاد إلى الوارد', 'project.create': 'أنشأ مشروع', 'project.delete': 'حذف مشروع', 'project.archive': 'أرشف', 'project.restore': 'استعاد مشروع', 'note.create': 'كتب ملاحظة في', 'agent.delete': 'حذف وكيل', 'agent.note': '', 'agent.error': 'خطأ:', 'system.setup': '' },
  en: { 'task.create': 'added', 'task.done': 'completed', 'task.update': 'edited', 'task.delete': 'deleted', 'task.cancelled': 'cancelled', 'task.next': 'moved to next', 'task.doing': 'started', 'task.waiting': 'parked', 'task.inbox': 'returned to inbox', 'project.create': 'created project', 'project.delete': 'deleted project', 'project.archive': 'archived', 'project.restore': 'restored project', 'note.create': 'wrote a note in', 'agent.delete': 'deleted agent', 'agent.note': '', 'agent.error': 'error:', 'system.setup': '' },
};

const LANES = ['inbox', 'next', 'doing', 'waiting'];
const steps = (x) => { try { const v = JSON.parse(x?.checklist || '[]'); return Array.isArray(v) ? v : []; } catch { return []; } };
function taskRow(x, board) {
  board = board === true;
  const late = isOpen(x) && x.due && x.due < day();
  const p = projectOf(x.project_id); const s = spaceOf(x.space_id);
  const meta = [
    p ? esc(p.title) : s ? esc(spaceName(s)) : '',
    x.due ? `<span class="num ${late ? 'late' : ''}">${fmtDate(x.due)}</span>` : '',
    x.priority === 1 ? `<span class="late">${t('p1')}</span>` : '',
    x.repeat ? `<span>↻ ${t(x.repeat)}</span>` : '',
    steps(x).length ? `<span class="num steps ${steps(x).every((y) => y.d) ? 'all' : ''}" aria-label="${t('steps')}">☑ ${steps(x).filter((y) => y.d).length}/${steps(x).length}</span>` : '',
    x.source !== 'owner' ? esc(actor(x.source)) : '',
  ].filter(Boolean).join('<span>·</span>');
  const mover = board ? `<select class="mv" data-move="${x.id}" aria-label="${t('move_to')}">${LANES.map((st) => `<option value="${st}" ${x.status === st ? 'selected' : ''}>${t(st)}</option>`).join('')}</select>` : '';
  return `<div class="task p${x.priority} ${x.status === 'done' ? 'done' : ''} ${board ? 'drag' : ''}" ${board ? `draggable="true" data-task="${x.id}"` : ''}>
    <button class="tick" data-act="tick" data-id="${x.id}" aria-label="${t('done')}"><svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3.4" stroke-linecap="round" stroke-linejoin="round"><path d="M4 12.5l5 5L20 6.5"/></svg></button>
    <button class="body" data-act="task" data-id="${x.id}"><span class="t-title">${titleHtml(x.title)}</span>${meta ? `<span class="t-meta">${meta}</span>` : ''}</button>${mover}
  </div>`;
}

// ——— الصفحات ———
const VIEWS = {
  command() {
    const open = S.tasks.filter(isOpen);
    const d = day();
    const today = open.filter((x) => x.due === d);
    const overdue = open.filter((x) => x.due && x.due < d);
    const now = open.filter((x) => x.status === 'doing' || (x.due && x.due <= d) || x.priority === 1)
      .sort((a, b) => a.priority - b.priority).slice(0, 8);
    const legend = S.spaces.map((s) => `<span><i class="dot" style="background:${esc(s.color)}"></i>${esc(spaceName(s))}</span>`).join('');
    return `<header class="head"><div><p class="eyebrow">${new Date().toLocaleDateString(lang === 'ar' ? 'ar-SA-u-ca-gregory-nu-latn' : 'en-GB', { weekday: 'long', day: 'numeric', month: 'long' })}</p>
        <h1>${t('hello')}، ${esc(S.owner?.name || '')}</h1></div>
        <button class="btn hot" data-act="new-task">+ ${t('task')}</button></header>
      <section class="orbit" aria-label="${t('orbit_tag')}"><canvas id="orbit"></canvas>
        <p class="tag eyebrow">${t('orbit_tag')}</p><div class="tip" id="tip" hidden></div>
        <div class="legend">${legend}</div></section>
      ${S.flags.ai ? `<form class="quick ask" data-form="ask"><input name="text" placeholder="${t('ask_ph')}" autocomplete="off" aria-label="${t('ask')}" enterkeyhint="send"><button class="btn hot">${t('ask')}</button></form>` : `<p class="hint">${t('ask_off')}</p>`}
      <div class="stats">
        <button class="stat" data-go="tasks"><b>${open.length}</b><span>${t('open')}</span></button>
        <button class="stat" data-go="tasks"><b>${today.length}</b><span>${t('today')}</span></button>
        <button class="stat ${overdue.length ? 'alert' : ''}" data-go="tasks"><b>${overdue.length}</b><span>${t('overdue')}</span></button>
        <button class="stat ${S.proposals.length ? 'alert' : ''}" data-go="approvals"><b>${S.proposals.length}</b><span>${t('pending')}</span></button>
      </div>
      ${weekPanel(open)}
      ${S.google.some((g) => g.status === 'ok') ? `<section class="gpanel"><div class="sec-h"><h2>${t('g_today')}</h2><button class="btn sm" data-act="new-event">+ ${t('new_event')}</button></div><div id="gtoday"><p class="hint">${t('g_loading')}</p></div></section>` : ''}
      <div class="cols"><section><div class="sec-h"><h2>${t('now')}</h2></div>
          ${now.length ? `<div class="tasks">${now.map(taskRow).join('')}</div>` : `<p class="empty">${t('nothing_now')}</p>`}</section>
        <section><div class="sec-h"><h2>${t('feed')}</h2></div>
          ${S.feed.length ? `<ul class="feed">${S.feed.slice(0, 14).map((f) => `<li><time>${ago(f.at)}</time><span><span class="who">${esc(actor(f.actor))} ${FEED_VERB[lang][f.kind] ?? ''}</span> ${esc(f.text)}</span></li>`).join('')}</ul>` : `<p class="empty">${t('no_feed')}</p>`}</section></div>`;
  },

  tasks() {
    const inSpace = (x) => (!filterSpace || x.space_id === filterSpace) && taskMatch(x);
    const chips = [`<button class="chip ${!filterSpace ? 'on' : ''}" data-space="0">${t('all')}</button>`,
      ...S.spaces.map((s) => `<button class="chip ${filterSpace === s.id ? 'on' : ''}" data-space="${s.id}">${esc(spaceName(s))}</button>`)].join('');
    const bar = filterBar();
    const head = `<header class="head"><div><h1>${showArchive ? t('archive') : t('tasks')}</h1></div>
      <div style="display:flex;gap:8px"><button class="btn ghost sm" data-act="csv" title="${t('csv_hint')}">${t('csv')}</button><button class="btn ghost sm" data-act="archive">${showArchive ? t('back') : t('archive')}</button></div></header>`;
    if (showArchive) {
      const closed = (S.archive || []).filter(inSpace);
      return `${head}<div class="chips">${chips}</div>${bar}${closed.length ? `<div class="tasks">${closed.map(taskRow).join('')}</div>` : `<p class="empty">${t('empty_lane')}</p>`}`;
    }
    const modes = `<div class="seg" role="tablist"><button class="${taskMode === 'board' ? 'on' : ''}" data-mode="board">${t('board')}</button><button class="${taskMode === 'agenda' ? 'on' : ''}" data-mode="agenda">${t('agenda')}</button></div>`;
    const quick = `<form class="quick" data-form="quick"><input name="title" placeholder="${t('add_task')}" autocomplete="off" aria-label="${t('add_task')}" enterkeyhint="done"><button class="btn hot">${t('add')}</button></form>`;
    if (taskMode === 'agenda') {
      const open = S.tasks.filter((x) => isOpen(x) && inSpace(x));
      const d0 = day(); const groups = [];
      const late = open.filter((x) => x.due && x.due < d0);
      if (late.length) groups.push([t('overdue'), late, true]);
      for (let i = 0; i < 14; i++) {
        const d = new Date(Date.now() + 3 * 3600e3 + i * 864e5).toISOString().slice(0, 10);
        const rows = open.filter((x) => x.due === d);
        if (!rows.length) continue;
        const label = i === 0 ? t('today') : i === 1 ? t('tomorrow')
          : new Date(`${d}T12:00:00Z`).toLocaleDateString(lang === 'ar' ? 'ar-SA-u-ca-gregory-nu-latn' : 'en-GB', { weekday: 'long', day: 'numeric', month: 'short' });
        groups.push([label, rows, false]);
      }
      const undated = open.filter((x) => !x.due && x.status !== 'inbox');
      const body = groups.map(([label, rows, hot]) => `<section class="lane"><header><h2 ${hot ? 'style="color:var(--bad)"' : ''}>${esc(label)}</h2><span class="num eyebrow">${rows.length}</span></header><div class="tasks">${rows.map(taskRow).join('')}</div></section>`).join('');
      return `${head}${quick}<div class="between" style="margin-bottom:14px">${modes}</div><div class="chips">${chips}</div>${bar}
        <div class="agenda">${body || `<p class="empty">${t('nothing_due')}</p>`}
        ${undated.length ? `<section class="lane"><header><h2>${t('no_date')}</h2><span class="num eyebrow">${undated.length}</span></header><div class="tasks">${undated.map(taskRow).join('')}</div></section>` : ''}</div>`;
    }
    const lanes = LANES.map((st) => {
      const rows = S.tasks.filter((x) => x.status === st && inSpace(x));
      return `<section class="lane" data-lane="${st}"><header><h2>${t(st)}</h2><span class="num eyebrow">${rows.length}</span></header>
        <div class="tasks">${rows.map((x) => taskRow(x, true)).join('') || `<p class="empty">${t('empty_lane')}</p>`}</div></section>`;
    }).join('');
    return `${head}${quick}<div class="between" style="margin-bottom:14px">${modes}</div><div class="chips">${chips}</div>${bar}<div class="board">${lanes}</div>`;
  },

  projects() {
    const live = S.projects.filter((p) => !p.archived);
    const archived = S.projects.filter((p) => p.archived);
    const finished = live.filter((p) => ['done', 'cancelled'].includes(p.status)).length;
    const cards = live.map((p, i) => {
      const pct = p.total ? Math.round((p.done / p.total) * 100) : 0;
      const s = spaceOf(p.space_id);
      return `<article class="card proj"><div class="between"><span class="eyebrow">${s ? `<i class="dot" style="background:${esc(s.color)}"></i>${esc(spaceName(s))}` : ''}</span>
          <span class="badge ${p.visibility === 'public' ? 'pub' : ''}">${t(p.visibility)}</span></div>
        <h3 style="margin-top:8px">${esc(p.title)}</h3>${p.summary ? `<p>${esc(p.summary)}</p>` : ''}
        <div class="bar"><i style="width:${pct}%"></i></div>
        <div class="between"><span class="num eyebrow">${p.done}/${p.total} · ${pct}%</span><span class="badge">${t(p.status)}</span></div>
        ${timeline(p)}
        <div class="between" style="margin-top:12px"><span class="num eyebrow">${p.due ? fmtDate(p.due) : ''}</span>
          <div style="display:flex;gap:6px;flex-wrap:wrap;justify-content:flex-end">
          <span class="ord"><button class="btn sm ghost" data-act="proj-move" data-id="${p.id}" data-dir="-1" ${i === 0 ? 'disabled' : ''} aria-label="${t('move_up')}">↑</button><button class="btn sm ghost" data-act="proj-move" data-id="${p.id}" data-dir="1" ${i === live.length - 1 ? 'disabled' : ''} aria-label="${t('move_down')}">↓</button></span>
          ${['done', 'cancelled'].includes(p.status) ? `<button class="btn sm ghost" data-act="proj-archive" data-id="${p.id}">${t('archive_it')}</button>` : ''}
          <button class="btn sm ghost" data-act="notes" data-id="${p.id}">${t('notebook')}${p.notes ? ` <b class="num">${p.notes}</b>` : ''}</button>
          <button class="btn sm" data-act="project" data-id="${p.id}">${t('edit')}</button></div></div></article>`;
    }).join('');
    const arch = archived.map((p) => `<div class="item"><div class="t"><b>${esc(p.title)}</b><small>${t(p.status)} · <span class="num">${p.done}/${p.total}</span></small></div>
      <button class="btn sm" data-act="proj-restore" data-id="${p.id}">${t('restore')}</button></div>`).join('');
    return `<header class="head"><h1>${t('projects')}</h1><div style="display:flex;gap:8px;flex-wrap:wrap">${finished ? `<button class="btn ghost sm" data-act="proj-archive-done">${t('archive_done')} <b class="num">${finished}</b></button>` : ''}<button class="btn hot" data-act="new-project">+ ${t('new_project')}</button></div></header>
      ${cards ? `<div class="grid">${cards}</div>` : `<p class="empty">${t('no_projects')}</p>`}
      ${arch ? `<details class="archived"><summary>${t('archived_projects')} <b class="num">${archived.length}</b></summary><div class="list">${arch}</div></details>` : ''}`;
  },

  agents() {
    const cards = S.agents.map((a) => {
      const s = spaceOf(a.space_id);
      const last = a.last_run_at
        ? `<div class="last"><span class="eyebrow num">${ago(a.last_run_at)} · ${esc(a.last_status || '')}</span><br>${esc(a.last_summary || '')}</div>`
        : `<div class="last" style="color:var(--mute)">${t('never_ran')}</div>`;
      return `<article class="card agent ${a.enabled ? '' : 'off'}"><div class="between"><div style="display:flex;gap:10px;align-items:center">
            <i class="pulse" style="color:${esc(a.color)};background:${esc(a.color)}"></i><h3>${esc(a.name)}</h3></div>
          <span class="badge ${a.enabled ? '' : 'hot'}">${a.enabled ? everyLabel(a.every_minutes) : t('off')}</span></div>
        ${a.role ? `<p>${esc(a.role)}</p>` : ''}
        <div style="display:flex;gap:6px;flex-wrap:wrap;margin-top:10px"><span class="badge">${t(a.kind === 'ai' ? 'kind_ai' : a.kind)}</span>
          <span class="badge ${a.autonomy === 'act' ? 'hot' : ''}">${a.autonomy === 'act' ? t('acts') : t('proposes')}</span>
          <span class="badge">${s ? esc(spaceName(s)) : t('all_spaces')}</span></div>
        ${last}<div class="actions"><button class="btn sm hot" data-act="run" data-id="${a.id}">${t('run_now')}</button>
          <button class="btn sm" data-act="agent" data-id="${a.id}">${t('edit')}</button>
          <button class="btn sm ghost" data-act="runs" data-id="${a.id}">${t('runs')}</button></div></article>`;
    }).join('');
    const reports = S.reports.map((r) => `<button class="item" data-act="report" data-id="${r.id}"><div class="t"><b>${esc(r.title)}</b><small>${esc(r.agent_name || '')} · <span class="num">${ago(r.created_at)}</span></small></div><span aria-hidden="true">‹</span></button>`).join('');
    return `<header class="head"><h1>${t('agents')}</h1><div style="display:flex;gap:8px"><button class="btn" data-act="templates">${t('templates')}</button><button class="btn hot" data-act="new-agent">+ ${t('new_agent')}</button></div></header>
      ${S.flags.ai ? '' : `<p class="note">${t('no_ai')}</p>`}${S.flags.cron ? '' : `<p class="note">${t('no_cron')}</p>`}
      <div class="grid">${cards}</div>
      <section style="margin-top:30px"><div class="sec-h"><h2>${t('reports')}</h2></div>
        <div class="list">${reports || `<p class="empty">${t('no_reports')}</p>`}</div></section>`;
  },

  approvals() {
    const rows = S.proposals.map((p) => {
      const c = p.payload;
      const gacc = S.google.find((g) => g.id === c.account_id);
      const gname = esc(gacc ? gacc.label || gacc.email : '');
      const change = p.kind === 'create_task' ? esc(c.title)
        : p.kind === 'create_event' ? `${esc(c.summary)}<br><span class="num why">${esc(String(c.start).replace('T', ' '))} ← ${esc(String(c.end).slice(11))}</span> <span class="why">· ${gname}</span>`
        : p.kind === 'social_post' ? `<div class="report" style="max-height:220px">${esc(c.caption)}</div><span class="why">${(c.account_ids || []).length} · ${c.scheduled_at ? esc(String(c.scheduled_at).replace('T', ' ')) : t('publish_now')}</span>`
        : p.kind === 'send_email' ? `${esc(c.subject)}<br><span class="why">${gname} ← <span class="num">${esc(c.to)}</span></span><div class="report" style="margin-top:8px;max-height:200px">${esc(c.body)}</div>`
        : `${esc(p.task_title || `#${c.task_id}`)} → ${[c.status && t(c.status), c.priority && t(`p${c.priority}`), c.due && fmtDate(c.due), c.notes_append && esc(c.notes_append)].filter(Boolean).join(' · ')}`;
      return `<article class="card prop"><div class="between"><span class="eyebrow">${esc(p.agent_name || '')} · ${{ create_task: t('p_create'), create_event: t('p_event'), send_email: t('p_email'), social_post: t('p_social') }[p.kind] || t('p_update')}</span>
          <span class="eyebrow num">${ago(p.created_at)}</span></div>
        <p class="what">${change}</p>${p.reason ? `<p class="why">${esc(p.reason)}</p>` : ''}
        <div style="display:flex;gap:8px"><button class="btn sm hot" data-act="approve" data-id="${p.id}">${t('approve')}</button>
          <button class="btn sm" data-act="reject" data-id="${p.id}">${t('reject')}</button></div></article>`;
    }).join('');
    return `<header class="head"><h1>${t('approvals')}</h1></header>${rows ? `<div class="list">${rows}</div>` : `<p class="empty">${t('no_props')}</p>`}`;
  },

  life() {
    const tabs = ['health', 'family', 'cal', 'contacts', 'followers', 'sites'];
    return `<header class="head"><h1>${t('life')}</h1><button class="btn hot" data-act="lf-add">+ ${t('lf_add')}</button></header>
      <div class="chips" role="tablist">${tabs.map((x) => `<button class="chip ${lifeTab === x ? 'on' : ''}" role="tab" aria-selected="${lifeTab === x}" data-act="lf-tab" data-key="${x}">${t(`lf_${x}`)}</button>`).join('')}</div>
      <div id="life"><p class="hint">${t('loading')}</p></div>`;
  },

  ai() {
    return `<header class="head"><h1>${t('ai')}</h1><div style="display:flex;gap:8px"><button class="btn" data-act="ai-new" data-key="multi">${t('ai_compare')}</button><button class="btn hot" data-act="ai-new">+ ${t('ai_new')}</button></div></header><div id="ai"><p class="hint">${t('loading')}</p></div>`;
  },

  stats() {
    return `<header class="head"><h1>${t('stats')}</h1><button class="btn sm ghost" data-act="stats-refresh">${t('refresh')}</button></header><div id="stats"><p class="hint">${t('loading')}</p></div>`;
  },

  social() {
    if (!S.vault.some((v) => v.name === 'zernio_key')) return `<header class="head"><h1>${t('soc_h')}</h1></header><p class="empty">${t('soc_none')}</p>`;
    return `<header class="head"><h1>${t('soc_h')}</h1><div style="display:flex;gap:8px"><button class="btn" data-act="soc-connect">+ ${t('soc_connect')}</button><button class="btn hot" data-act="soc-compose">+ ${t('soc_compose')}</button></div></header>
      <div id="soc"><p class="hint">${t('loading')}</p></div>`;
  },

  systems() {
    const has = (n) => S.vault.some((v) => v.name === n);
    const box = (id, title) => `<section style="margin-bottom:30px"><div class="sec-h"><h2>${title}</h2><button class="btn sm ghost" data-act="sys-refresh" data-key="${id}">${t('refresh')}</button></div><div id="sys-${id}"><p class="hint">${t('loading')}</p></div></section>`;
    return `<header class="head"><h1>${t('systems')}</h1></header>
      ${has('nubl_hub_key') ? box('hub', esc(spaceName(S.spaces[0]) || 'Nubl')) : ''}${has('cloudflare_token') ? box('cloudflare', 'Cloudflare') : ''}
      ${has('nubl_hub_key') || has('cloudflare_token') ? '' : `<p class="empty">${t('sys_none')}</p>`}`;
  },

  more() {
    const links = S.links.map((l) => `<div class="item"><div class="t"><b>${esc(l.name)}</b><small>${esc(l.note || l.url)}</small></div>
      <div style="display:flex;gap:6px"><a class="btn sm" href="${esc(l.url)}" target="_blank" rel="noopener noreferrer">↗</a>
      <button class="btn sm ghost danger" data-act="del-link" data-id="${l.id}" aria-label="${t('delete')}">✕</button></div></div>`).join('');
    const hooks = S.hooks.map((h) => `<div class="item"><div class="t"><b>${esc(h.name)}</b><small class="num">${h.uses} ${t('uses')}</small></div>
      <button class="btn sm ghost danger" data-act="del-hook" data-id="${h.id}" aria-label="${t('delete')}">✕</button></div>`).join('');
    const spaces = S.spaces.map((s, i) => `<div class="item"><div class="t"><b><i class="dot" style="background:${esc(s.color)}"></i>${esc(spaceName(s))}</b>
      <small>${t(s.visibility)}</small></div><div style="display:flex;gap:6px"><span class="ord"><button class="btn sm ghost" data-act="space-move" data-id="${s.id}" data-dir="-1" ${i === 0 ? 'disabled' : ''} aria-label="${t('move_up')}">↑</button><button class="btn sm ghost" data-act="space-move" data-id="${s.id}" data-dir="1" ${i === S.spaces.length - 1 ? 'disabled' : ''} aria-label="${t('move_down')}">↓</button></span><button class="btn sm" data-act="space" data-id="${s.id}">${t('edit')}</button></div></div>`).join('');
    return `<header class="head"><h1>${t('more')}</h1><div style="display:flex;gap:8px;flex-wrap:wrap"><button class="btn sm" data-act="news">${t('whats_new')}${newsUnread() ? ' <i class="dot" style="background:var(--hot);margin:0 6px 0 0"></i>' : ''}</button><button class="btn sm" data-act="search">${t('search')}</button><button class="btn sm" data-go="approvals">${t('approvals')}${S.proposals.length ? ` <span class="num">${S.proposals.length}</span>` : ''}</button><button class="btn sm" data-go="agents">${t('agents')}</button><button class="btn sm" data-go="stats">${t('stats')}</button><button class="btn sm ghost kb-only" data-act="shortcuts">${t('shortcuts')}</button><button class="btn sm" data-go="social">${t('soc_h')}</button><a class="btn sm" href="/" target="_blank" rel="noopener">${t('public_page')} ↗</a></div></header>
      <div class="cols"><div style="display:grid;gap:26px;align-content:start">
        <section><div class="sec-h"><h2>${t('links_h')}</h2><button class="btn sm" data-act="new-link">+ ${t('new_link')}</button></div>
          <div class="list">${links || `<p class="empty">${t('links_empty')}</p>`}</div></section>
        <section><div class="sec-h"><h2>${t('hooks_h')}</h2><button class="btn sm" data-act="new-hook">+ ${t('new_hook')}</button></div>
          <p style="color:var(--mute);font-size:13.5px;margin-bottom:10px">${t('hooks_help')}</p><div class="list">${hooks}</div></section>
        <section><div class="sec-h"><h2>${t('out_h')}</h2><button class="btn sm" data-act="new-out">+ ${t('new_out')}</button></div>
          <p style="color:var(--mute);font-size:13.5px;margin-bottom:10px">${t('out_help')}</p><div class="list">${S.out_hooks.map((h) => `<div class="item"><div class="t"><b>${esc(h.name)}</b><small>${esc(h.events)} · ${esc(new URL(h.url).hostname)}${h.last_status != null ? ` · <span class="num">${h.last_status || '—'}</span>` : ''}${h.fails ? ` · <span style="color:var(--bad)">${t('failing')}</span>` : ''}</small></div>
            <div style="display:flex;gap:6px"><button class="btn sm" data-act="toggle-out" data-id="${h.id}">${h.enabled ? t('pause') : t('resume')}</button><button class="btn sm ghost danger" data-act="del-out" data-id="${h.id}" aria-label="${t('delete')}">✕</button></div></div>`).join('')}</div></section>
        <section><div class="sec-h"><h2>${t('tokens_h')}</h2><button class="btn sm" data-act="new-token">+ ${t('new_token')}</button></div>
          <p style="color:var(--mute);font-size:13.5px;margin-bottom:10px">${t('tokens_help')}</p><div class="list">${S.tokens.map((k) => `<div class="item"><div class="t"><b>${esc(k.name)}</b><small>${t(`scope_${k.scope}`)}${k.last_used_at ? ` · <span class="num">${ago(k.last_used_at)}</span>` : ''}</small></div>
            <button class="btn sm ghost danger" data-act="del-token" data-id="${k.id}" aria-label="${t('delete')}">✕</button></div>`).join('')}</div></section>
      </div><div style="display:grid;gap:26px;align-content:start">
        <section><div class="sec-h"><h2>${t('spaces')}</h2><button class="btn sm" data-act="new-space">+ ${t('new_space')}</button></div><div class="list">${spaces}</div></section>
        <section><div class="sec-h"><h2>${t('g_h')}</h2><button class="btn sm hot" data-act="g-connect">+ ${t('g_connect')}</button></div>
          <p style="color:var(--mute);font-size:13.5px;margin-bottom:10px">${t('g_help')}</p><div class="list">
          ${S.google.map((g) => `<div class="item"><div class="t"><b>${esc(g.label || g.email)}</b><small>${esc(g.email)}${g.space_id ? ` · ${esc(spaceName(spaceOf(g.space_id)))}` : ''}${g.status !== 'ok' ? ` · <span style="color:var(--bad)">${t('g_reconnect')}</span>` : ''}</small></div>
            <div style="display:flex;gap:6px"><button class="btn sm" data-act="g-edit" data-id="${g.id}">${t('edit')}</button></div></div>`).join('')}
          <div class="item"><div class="t"><b>${t('g_client')}</b><small>${['google_client_id', 'google_client_secret'].every((n) => S.vault.some((v) => v.name === n)) ? `<span class="num">${esc(S.vault.find((v) => v.name === 'google_client_id').hint)}</span>` : t('not_set')}</small></div><button class="btn sm" data-act="g-client">${t('set')}</button></div>
          </div><p class="hint">${t('g_redirect')}</p><code class="secret" style="margin-top:6px">${esc(location.origin)}/api/google/callback</code></section>
        <section><div class="sec-h"><h2>${t('sys_h')}</h2><div style="display:flex;gap:6px"><button class="btn sm" data-go="social">${t('social')} ‹</button><button class="btn sm" data-go="systems">${t('systems')} ‹</button></div></div><p style="color:var(--mute);font-size:13.5px;margin-bottom:10px">${t('sys_help')}</p><div class="list">
          ${[['cloudflare_token', t('cf_token')], ['nubl_hub_key', t('hub_key')], ['zernio_key', t('zernio_key')]].map(([id, label]) => { const k = S.vault.find((v) => v.name === id);
            return `<div class="item"><div class="t"><b>${label}</b><small class="${k ? 'num' : ''}">${k ? esc(k.hint) : t('not_set')}</small></div>
            <div style="display:flex;gap:6px"><button class="btn sm" data-act="set-key" data-key="${id}">${k ? t('replace') : t('set')}</button>${k ? `<button class="btn sm ghost danger" data-act="del-key" data-key="${id}" aria-label="${t('delete')}">✕</button>` : ''}</div></div>`; }).join('')}</div></section>
        <section><div class="sec-h"><h2>${t('keys_h')}</h2><button class="btn sm hot" data-go="ai">${t('ai')} ‹</button></div><p style="color:var(--mute);font-size:13.5px">${t('ai_keys_moved')}</p></section>
        <section><div class="sec-h"><h2>${t('settings')}</h2></div><div class="list">
          <div class="item"><div class="t"><b>${t('language')}</b></div><button class="btn sm" data-act="lang">${lang === 'ar' ? 'English' : 'العربية'}</button></div>
          <div class="item"><div class="t"><b>${t('install')}</b><small>${t('install_ios')}</small></div><button class="btn sm" data-act="install" ${installEvent ? '' : 'hidden'}>${t('install')}</button></div>
          <div class="item"><div class="t"><b>${t('export')}</b></div><button class="btn sm" data-act="export">${t('export_btn')}</button></div>
          <div class="item"><div class="t"><b>${t('twofa')}</b><small style="color:${S.flags.totp ? 'var(--ok)' : 'var(--bad)'}">${S.flags.totp ? t('twofa_on') : t('twofa_off')}</small></div><button class="btn sm" data-act="twofa">${S.flags.totp ? t('disable') : t('enable')}</button></div>
          <div class="item"><div class="t"><b>${t('password')}</b></div><button class="btn sm" data-act="password">${t('change')}</button></div>
          <div class="item"><div class="t"><b>${t('logout')}</b></div><button class="btn sm danger" data-act="logout">${t('logout')}</button></div>
        </div></section></div></div>`;
  },
};

const NAV = ['command', 'tasks', 'projects', 'ai', 'life', 'stats', 'agents', 'approvals', 'social', 'systems', 'more'];
function navHtml(items) {
  return items.map((n) => `<button class="nav-a ${view === n ? 'on' : ''}" data-go="${n}" ${view === n ? 'aria-current="page"' : ''}>${icon(n)}<span>${t(n)}</span>${n === 'approvals' && S.proposals.length ? `<span class="count">${S.proposals.length}</span>` : ''}</button>`).join('');
}

function render() {
  if (!S) return;
  scene?.dispose(); scene = null;
  $('#root').innerHTML = `<div class="shell"><aside class="side"><a class="brand" href="/app/">${MARK}<span>EYAX</span></a>
      <nav style="display:grid;gap:2px" aria-label="main">${navHtml(NAV)}</nav><div class="grow"></div>
      <button class="nav-a" data-act="search"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" aria-hidden="true"><circle cx="11" cy="11" r="6.5"/><path d="M16 16l4.5 4.5"/></svg><span>${t('search')}</span><span class="count kbd">Ctrl K</span></button></aside>
    <main class="main" id="main">${offlineBar()}${VIEWS[view]()}</main>
    <nav class="tabbar" aria-label="main">${navHtml(['command', 'tasks', 'ai', 'life', 'more'])}</nav></div>`;
  if (view === 'command') { mountOrbit(); loadGoogle(); loadWeek(); }
  if (view === 'systems') { loadSystem('hub'); loadSystem('cloudflare'); }
  if (view === 'social') loadSocial();
  if (view === 'stats') loadStats();
  if (view === 'ai') loadAi();
  if (view === 'life') loadLife();
}



// ——— حياتي: الصحة والعائلة والتقويم وجهات الاتصال والمتابعون والمواقع ———
let lifeTab = store.get('ex_life') || 'health'; const lifeData = {};
const LF_KINDS = { health: ['health'], family: ['family'], cal: ['content', 'event', 'program'], contacts: ['contact'], followers: ['followers'] };
const LF_PLATFORMS = ['Instagram', 'TikTok', 'X', 'LinkedIn', 'YouTube', 'Snapchat', 'Facebook', 'Threads'];
const nf = (n) => Number(n).toLocaleString('en-US');
async function loadLife(force) {
  const tab = lifeTab;
  if (tab === 'sites') { if (!lifeData.sites || force) lifeData.sites = (await api('GET', 'sites')).sites; }
  else await Promise.all(LF_KINDS[tab].map(async (k) => { if (!lifeData[k] || force) lifeData[k] = (await api('GET', `life/${k}`)).records; }));
  if (tab === lifeTab) drawLife();
}
const lfBars = (rows, key, max, color) => `<div class="lf-bars">${rows.map((r) => { const v = Number(r.data[key]) || 0; return `<i title="${fmtDate(r.date)} · ${v}" style="height:${Math.max(4, Math.min(100, (v / max) * 100))}%;background:${v ? color : 'var(--line-2)'}"></i>`; }).join('')}</div>`;
function drawLife() {
  const box = $('#life'); if (!box) return;
  const none = `<p class="empty">${t('lf_empty')}</p>`;
  const row = (r, main, sub, extra = '') => `<div class="item"><button class="t lf-open" data-act="lf-edit" data-id="${r.id}" data-key="${r.kind}"><b>${main}</b><small>${sub}</small></button><div style="display:flex;gap:6px;flex:none">${extra}</div></div>`;
  if (lifeTab === 'health') {
    const rows = lifeData.health || []; const d = day();
    const last7 = Array.from({ length: 7 }, (_, i) => { const dd = new Date(Date.parse(`${d}T00:00:00Z`) - (6 - i) * 864e5).toISOString().slice(0, 10); return rows.find((r) => r.date === dd) || { date: dd, data: {} }; });
    const has = (k) => last7.filter((r) => r.data[k] != null);
    const avg = (k) => { const v = has(k); return v.length ? v.reduce((a, r) => a + Number(r.data[k]), 0) / v.length : 0; };
    const active = last7.filter((r) => Number(r.data.workout) >= 20).length;
    const totalW = last7.reduce((a, r) => a + (Number(r.data.workout) || 0), 0);
    box.innerHTML = `<p class="eyebrow" style="margin-bottom:8px">${t('lf_7d')}</p><div class="stats">
        <div class="stat"><b>${avg('sleep') ? avg('sleep').toFixed(1) : '—'}<small>${t('lf_h')}</small></b><span>${t('lf_avg_sleep')}</span>${lfBars(last7, 'sleep', 9, 'var(--sky)')}</div>
        <div class="stat"><b>${active}<small>/7</small></b><span>${t('lf_commit')}</span>${lfBars(last7, 'workout', 60, 'var(--hot)')}</div>
        <div class="stat"><b>${avg('steps') ? nf(Math.round(avg('steps'))) : '—'}</b><span>${t('lf_avg_steps')}</span>${lfBars(last7, 'steps', 10000, 'var(--ok)')}</div>
        <div class="stat"><b>${totalW}</b><span>${t('lf_total_workout')}</span>${lfBars(last7, 'energy', 100, 'var(--warn)')}</div></div>
      <div class="list" style="margin-top:18px">${rows.map((r) => row(r, `<span class="num">${fmtDate(r.date)}</span>${r.data.wtype ? ` · ${esc(r.data.wtype)}` : ''}`,
        [r.data.sleep != null && `${t('lf_sleep_s')} ${r.data.sleep}${t('lf_h')}`, r.data.workout != null && `${r.data.workout} ${t('min')}`, r.data.steps != null && `${nf(r.data.steps)} ${t('lf_steps')}`, r.data.energy != null && `⚡ ${r.data.energy}`, r.data.weight != null && `${r.data.weight} kg`].filter(Boolean).map(esc).join(' · ') || esc(r.data.notes || ''))).join('') || none}</div>
      <section class="card" style="margin-top:22px"><h2 style="font-size:15px;margin-bottom:6px">${t('lf_phone_h')}</h2><p style="color:var(--mute);font-size:13.5px">${t('lf_phone_p')}</p>
        <code class="secret" style="margin-top:8px">POST ${esc(location.origin)}/api/life/health\nAuthorization: Bearer ex_…\n{"date":"${d}","data":{"sleep":7.5,"steps":9000,"workout":40}}</code></section>`;
  } else if (lifeTab === 'family') {
    const rows = lifeData.family || [];
    box.innerHTML = `<div class="list">${rows.map((r) => row(r, `${r.status === 'done' ? '<s>' : ''}${esc(r.title)}${r.status === 'done' ? '</s>' : ''}`, [r.data.member && esc(r.data.member), r.date && `<span class="num">${fmtDate(r.date)}</span>`, r.data.notes && esc(r.data.notes.slice(0, 90))].filter(Boolean).join(' · '),
      `<button class="btn sm ${r.status === 'done' ? 'ghost' : ''}" data-act="lf-done" data-id="${r.id}" data-key="family" aria-label="${t('done')}">✓</button>`)).join('') || none}</div>`;
  } else if (lifeTab === 'cal') {
    const d = day();
    const items = [...['content', 'event', 'program'].flatMap((k) => (lifeData[k] || []).map((r) => ({ ...r, tag: t(`lf_${k}`) }))),
      ...S.tasks.filter((x) => isOpen(x) && x.due).map((x) => ({ id: x.id, kind: 'task', title: x.title, date: x.due, data: {}, tag: t('lf_task'), status: x.status }))];
    const line = (r) => `<div class="item"><button class="t lf-open" data-act="${r.kind === 'task' ? 'task' : 'lf-edit'}" data-id="${r.id}" data-key="${r.kind}"><b>${esc(r.title)}</b><small><span class="badge">${r.tag}</span> ${r.date ? `<span class="num">${fmtDate(r.date)}</span>` : ''}${r.data.platform || r.data.place || r.data.provider ? ` · ${esc(r.data.platform || r.data.place || r.data.provider)}` : ''}${r.kind === 'content' ? ` · ${t(r.status)}` : ''}</small></button></div>`;
    const up = items.filter((r) => !r.date || r.date >= d).sort((a, b) => (a.date || '9').localeCompare(b.date || '9'));
    const past = items.filter((r) => r.date && r.date < d).sort((a, b) => b.date.localeCompare(a.date)).slice(0, 30);
    box.innerHTML = `<div class="sec-h"><h2>${t('upcoming')}</h2></div><div class="list">${up.map(line).join('') || none}</div>${past.length ? `<div class="sec-h" style="margin-top:22px"><h2>${t('past')}</h2></div><div class="list" style="opacity:.7">${past.map(line).join('')}</div>` : ''}`;
  } else if (lifeTab === 'contacts') {
    const rows = [...(lifeData.contact || [])].sort((a, b) => a.title.localeCompare(b.title, 'ar'));
    const tel = (p) => String(p || '').replace(/[^\d+]/g, '');
    const wa = (p) => { let n = tel(p).replace(/^\+/, '').replace(/^00/, ''); if (/^05\d{8}$/.test(n)) n = `966${n.slice(1)}`; return n; };
    box.innerHTML = `<div class="list">${rows.map((r) => row(r, esc(r.title), [r.data.relation && esc(r.data.relation), r.data.phone && `<span class="num">${esc(r.data.phone)}</span>`, r.data.email && esc(r.data.email)].filter(Boolean).join(' · '),
      `${r.data.phone ? `<a class="btn sm" href="tel:${esc(tel(r.data.phone))}">${t('lf_call')}</a><a class="btn sm" href="https://wa.me/${esc(wa(r.data.phone))}" target="_blank" rel="noopener noreferrer">${t('lf_wa')}</a>` : ''}${r.data.email ? `<a class="btn sm" href="mailto:${esc(r.data.email)}">${t('lf_mail')}</a>` : ''}`)).join('') || none}</div>`;
  } else if (lifeTab === 'followers') {
    const rows = lifeData.followers || []; const acc = new Map();
    for (const r of [...rows].sort((a, b) => a.date.localeCompare(b.date) || a.id - b.id)) { const k = r.title.toLowerCase(); (acc.get(k) || acc.set(k, []).get(k)).push(r); }
    const cards = [...acc.values()].map((h) => { const cur = h[h.length - 1]; const prev = h[h.length - 2]; const diff = prev ? cur.data.count - prev.data.count : 0; const max = Math.max(...h.map((x) => x.data.count), 1);
      return `<article class="card"><div class="between"><span class="eyebrow">${esc(cur.data.platform || '')}</span><span class="eyebrow num">${fmtDate(cur.date)}</span></div><p style="font-weight:500;direction:ltr;text-align:start">${esc(cur.data.handle || '')}</p>
        <p class="lf-big num">${nf(cur.data.count)} ${diff ? `<small style="color:${diff > 0 ? 'var(--ok)' : 'var(--bad)'}">${diff > 0 ? '+' : ''}${nf(diff)}</small>` : ''}</p>
        <div class="lf-bars" style="height:34px">${h.slice(-14).map((x) => `<i title="${fmtDate(x.date)} · ${nf(x.data.count)}" style="height:${Math.max(6, (x.data.count / max) * 100)}%;background:var(--hot)"></i>`).join('')}</div>
        <button class="btn sm" style="margin-top:10px" data-act="lf-count" data-id="${cur.id}">${t('lf_new_count')}</button></article>`; });
    const total = [...acc.values()].reduce((a, h) => a + h[h.length - 1].data.count, 0);
    box.innerHTML = cards.length ? `<div class="stats"><div class="stat"><b>${nf(total)}</b><span>${t('lf_total')}</span></div><div class="stat"><b>${acc.size}</b><span>${t('lf_handle')}</span></div></div><div class="grid" style="margin-top:16px">${cards.join('')}</div>` : none;
  } else {
    const rows = lifeData.sites || [];
    box.innerHTML = `<div class="sec-h"><h2>${t('lf_sites')}</h2><button class="btn sm" data-act="lf-check" ${rows.length ? '' : 'disabled'}>${t('lf_check')}</button></div><div class="list">${rows.map((s) => `<div class="item"><div class="t"><b><i class="dot" style="background:${s.ok == null ? 'var(--dim)' : s.ok ? 'var(--ok)' : 'var(--bad)'}"></i>${esc(s.name)}</b><small>${s.last_at ? `${s.ok ? t('lf_up') : t('lf_down')} · <span class="num">${s.last_status || '—'} · ${s.last_ms}ms · ${ago(s.last_at)}</span>` : t('lf_never')}</small></div>
      <div style="display:flex;gap:6px"><a class="btn sm" href="${esc(s.url)}" target="_blank" rel="noopener noreferrer">↗</a><button class="btn sm ghost danger" data-act="lf-site-del" data-id="${s.id}" aria-label="${t('delete')}">✕</button></div></div>`).join('') || none}</div>`;
  }
}
const LF_FORM = {
  health: () => [{ name: 'date', label: t('lf_date'), type: 'date', required: true, half: true }, { name: 'sleep', label: t('lf_sleep'), type: 'number', half: true },
    { name: 'bed', label: t('lf_bed'), type: 'time', half: true }, { name: 'wake', label: t('lf_wake'), type: 'time', half: true },
    { name: 'workout', label: t('lf_workout'), type: 'number', half: true }, { name: 'wtype', label: t('lf_wtype'), half: true },
    { name: 'steps', label: t('lf_steps'), type: 'number', half: true }, { name: 'energy', label: t('lf_energy'), type: 'number', half: true },
    { name: 'weight', label: t('lf_weight'), type: 'number', half: true }, { name: 'water', label: t('lf_water'), type: 'number', half: true }, { name: 'notes', label: t('notes'), type: 'textarea' }],
  family: () => [{ name: 'title', label: t('title'), required: true }, { name: 'member', label: t('lf_member'), half: true }, { name: 'date', label: t('lf_date'), type: 'date', half: true }, { name: 'notes', label: t('notes'), type: 'textarea' }],
  content: () => [{ name: 'title', label: t('title'), required: true }, { name: 'platform', label: t('lf_platform'), half: true }, { name: 'date', label: t('lf_date'), type: 'date', half: true },
    { name: 'status', label: t('status'), type: 'select', options: ['idea', 'draft', 'scheduled', 'published'].map((x) => [x, t(x)]) }, { name: 'notes', label: t('notes'), type: 'textarea' }],
  event: () => [{ name: 'title', label: t('title'), required: true }, { name: 'place', label: t('lf_place'), half: true }, { name: 'date', label: t('lf_date'), type: 'date', half: true }, { name: 'notes', label: t('notes'), type: 'textarea' }],
  program: () => [{ name: 'title', label: t('title'), required: true }, { name: 'provider', label: t('lf_provider'), half: true }, { name: 'date', label: t('lf_date'), type: 'date', half: true }, { name: 'notes', label: t('notes'), type: 'textarea' }],
  contact: () => [{ name: 'title', label: t('lf_name'), required: true }, { name: 'phone', label: t('lf_phone'), type: 'tel', half: true }, { name: 'relation', label: t('lf_relation'), half: true }, { name: 'email', label: t('lf_email'), type: 'email' }, { name: 'notes', label: t('notes'), type: 'textarea' }],
  followers: () => [{ name: 'platform', label: t('lf_platform'), type: 'select', half: true, options: LF_PLATFORMS.map((x) => [x, x]) }, { name: 'handle', label: t('lf_handle'), required: true, half: true },
    { name: 'count', label: t('lf_count'), type: 'number', required: true, half: true }, { name: 'date', label: t('lf_date'), type: 'date', required: true, half: true }],
};
function lifeForm(kind, r, preset = {}) {
  const values = r ? { title: r.title, date: r.date || '', status: r.status, ...r.data } : { date: ['health', 'followers'].includes(kind) ? day() : '', ...preset };
  return sheet(t(kind === 'contact' ? 'lf_contacts' : `lf_${kind}`), LF_FORM[kind](), values, {
    async onSave(d) {
      const { title, date, status, ...data } = d;
      await api(r ? 'PUT' : 'POST', `life/${kind}${r ? `/${r.id}` : ''}`, { title, date, status, data });
      delete lifeData[kind];
    },
    onDelete: r ? async () => { await api('DELETE', `life/${kind}/${r.id}`); delete lifeData[kind]; } : null,
  });
}

// ——— مركز الذكاء: كل المزوّدين في مكان واحد ———
let aiP = null; let aiChats = []; let aiCur = null; let aiMode = 'one'; let aiSeed = null; let aiBusy = false;
const aiProv = (id) => aiP?.providers.find((p) => p.id === id);
const aiReady = () => (aiP?.providers || []).filter((p) => p.ready);
async function loadAi(force) {
  if (!aiP || force) {
    const [p, c] = await Promise.all([api('GET', 'ai/providers'), api('GET', 'ai/chats')]);
    aiP = p; aiChats = c.chats;
  }
  drawAi();
}
async function openChat(id) { aiCur = await api('GET', `ai/chats/${id}`); aiMode = aiCur.chat.provider === 'multi' ? 'multi' : 'one'; drawAi(); }
function aiMsg(m) {
  if (m.role === 'user') return `<div class="msg me"><div class="m-h">${t('ai_you')}</div><div class="m-b">${esc(m.content)}</div></div>`;
  const p = aiProv(m.provider);
  return `<div class="msg bot ${m.error ? 'err' : ''}" style="--pc:${esc(p?.color || 'var(--mute)')}"><div class="m-h"><b>${esc(p?.label || m.provider || '')}</b>${m.model ? `<span class="num">${esc(m.model)}</span>` : ''}${m.ms ? `<span class="num">${(m.ms / 1000).toFixed(1)}s</span>` : ''}</div>
    <div class="m-b">${esc(m.content)}</div>${m.error || !m.id ? '' : `<div class="m-a"><button class="btn sm ghost" data-act="ai-copy" data-id="${m.id}">${t('copy')}</button><button class="btn sm ghost" data-act="ai-to-task" data-id="${m.id}">+ ${t('ai_to_task')}</button><button class="btn sm ghost" data-act="ai-attach" data-id="${m.id}">${t('ai_attach')}</button></div>`}</div>`;
}
function drawAi() {
  const box = $('#ai'); if (!box || !aiP) return;
  const ready = aiReady();
  const use = Object.fromEntries((aiP.usage || []).map((u) => [u.provider, u]));
  const strip = `<div class="provs">${aiP.providers.map((p) => `<button class="prov ${p.ready ? 'on' : ''}" data-act="ai-prov" data-key="${p.id}" style="--pc:${esc(p.color)}"><i></i><span><b>${esc(p.label)}</b><small>${p.ready ? `<span class="num">${esc(p.model)}</span>${use[p.id] ? ` · ${use[p.id].replies} ${t('ai_replies')}` : ''}` : t('ai_setup')}</small></span></button>`).join('')}</div>`;
  const list = aiChats.map((c) => { const p = aiProv(c.provider);
    return `<button class="item ${aiCur?.chat.id === c.id ? 'cur' : ''}" data-act="ai-open" data-id="${c.id}"><div class="t"><b>${esc(c.title)}</b><small>${esc(c.provider === 'multi' ? t('ai_multi') : p?.label || c.provider)}${c.task_title ? ` · ${esc(c.task_title)}` : ''} · <span class="num">${ago(c.updated_at)}</span></small></div></button>`; }).join('');
  const multi = aiMode === 'multi';
  const picked = (() => { try { return JSON.parse(store.get('ex_ai_multi') || '[]'); } catch { return []; } })();
  const lastProv = store.get('ex_ai_prov');
  const who = aiCur && !multi ? ''
    : multi ? `<div class="chips" aria-label="${t('ai_multi_h')}">${ready.map((p) => `<label class="chip pick"><input type="checkbox" name="providers" value="${p.id}" ${!picked.length || picked.includes(p.id) ? 'checked' : ''}> ${esc(p.label)}</label>`).join('')}</div>`
      : `<select name="provider" aria-label="${t('ai_pick')}">${ready.map((p) => `<option value="${p.id}" ${p.id === lastProv ? 'selected' : ''}>${esc(p.label)}</option>`).join('')}</select>`;
  const openTasks = S.tasks.filter(isOpen);
  const extras = aiCur ? '' : `<select name="task_id" aria-label="${t('ai_link')}"><option value="">${t('ai_link')}…</option>${openTasks.slice(0, 200).map((x) => `<option value="${x.id}" ${aiSeed?.task_id === x.id ? 'selected' : ''}>${esc(x.title.slice(0, 60))}</option>`).join('')}</select>`;
  const composer = ready.length ? `<form class="composer" data-form="ai-send">${who}
      <textarea name="text" rows="3" placeholder="${t('ai_ph')}" aria-label="${t('ai_send')}" maxlength="20000" required>${esc(aiSeed?.text || '')}</textarea>
      <div class="c-foot"><div class="c-opts">${extras}<label class="tick"><input type="checkbox" name="context" ${aiCur?.chat.context || aiSeed?.task_id ? 'checked' : ''}> ${t('ai_ctx')}</label></div><button class="btn hot" ${aiBusy ? 'disabled' : ''}>${aiBusy ? t('thinking') : t('ai_send')}</button></div></form>`
    : `<p class="empty">${t('ai_no_ready')}</p>`;
  const head = aiCur ? `<div class="chat-h"><button class="btn sm ghost back" data-act="ai-new" data-key="${aiMode === 'multi' ? 'multi' : ''}" aria-label="${t('back')}">›</button><b>${esc(aiCur.chat.title)}</b><button class="btn sm ghost danger" data-act="ai-archive" data-id="${aiCur.chat.id}">${t('ai_archive')}</button></div>` : '';
  const msgs = aiCur ? aiCur.messages.map(aiMsg).join('') : (multi ? `<p class="hint">${t('ai_multi_h')}</p>` : '');
  box.innerHTML = `${strip}<div class="ai-grid ${aiCur ? 'open' : ''}"><aside><div class="sec-h"><h2>${t('ai_chats')}</h2></div><div class="list">${list || `<p class="empty">${t('ai_none')}</p>`}</div></aside>
    <section class="chat">${head}<div class="msgs" id="msgs">${msgs}</div>${composer}</section></div>`;
  const m = $('#msgs'); if (m) m.scrollTop = m.scrollHeight;
  if (aiSeed) { aiSeed = null; $('.composer textarea')?.focus(); }
}
async function aiSubmit(form) {
  const d = new FormData(form);
  const text = String(d.get('text') || '').trim();
  if (!text || aiBusy) return;
  const providers = d.getAll('providers');
  const body = { text, context: d.get('context') === 'on', providers };
  if (aiMode === 'multi') { if (!providers.length) return toast(t('ai_multi_h'), true); store.set('ex_ai_multi', JSON.stringify(providers)); }
  aiBusy = true;
  const pending = aiMode === 'multi' ? providers : [aiCur ? aiCur.chat.provider : d.get('provider')];
  $('#msgs')?.insertAdjacentHTML('beforeend', aiMsg({ role: 'user', content: text }) + pending.map((id) => `<div class="msg bot wait" style="--pc:${esc(aiProv(id)?.color || '')}"><div class="m-h"><b>${esc(aiProv(id)?.label || '')}</b></div><div class="m-b">${t('thinking')}</div></div>`).join(''));
  const m = $('#msgs'); if (m) m.scrollTop = m.scrollHeight;
  const btn = $('button.hot', form); btn.disabled = true; btn.textContent = t('thinking'); form.text.value = '';
  try {
    let id = aiCur?.chat.id;
    if (id) await api('POST', `ai/chats/${id}/send`, body);
    else {
      if (aiMode !== 'multi') store.set('ex_ai_prov', d.get('provider'));
      id = (await api('POST', 'ai/chats', { ...body, provider: aiMode === 'multi' ? 'multi' : d.get('provider'), title: text, task_id: d.get('task_id') || undefined })).id;
    }
    aiChats = (await api('GET', 'ai/chats')).chats;
    aiBusy = false;
    await openChat(id);
  } catch (e) { aiBusy = false; form.text.value = text; drawAi(); throw e; }
}

// ملخص الأسبوع في القيادة: أُنجز (من الخادم)، تأخر، ويستحق خلال 7 أيام (من المهام المفتوحة)
let weekData = null;
function weekPanel(open) {
  const d0 = day();
  const end = new Date(Date.now() + 3 * 3600e3 + 6 * 864e5).toISOString().slice(0, 10);
  const byPrio = (a, b) => a.priority - b.priority || String(a.due).localeCompare(String(b.due));
  const late = open.filter((x) => x.due && x.due < d0).sort((a, b) => String(a.due).localeCompare(String(b.due)));
  const due = open.filter((x) => x.due && x.due >= d0 && x.due <= end).sort(byPrio);
  const li = (x, tag) => `<li><button class="wk-t" data-act="task" data-id="${x.id}">${esc(x.title)}</button>${tag ? `<small>${tag}</small>` : ''}</li>`;
  const short = (v) => new Date(`${v}T12:00:00Z`).toLocaleDateString(lang === 'ar' ? 'ar-SA-u-ca-gregory-nu-latn' : 'en-GB', { day: 'numeric', month: 'short' });
  const col = (cls, title, n, body, empty) => `<div class="wk-c ${cls}"><div class="wk-h"><span class="eyebrow">${title}</span><b class="num">${n}</b></div>${n ? `<ul>${body}</ul>` : `<p class="empty">${empty}</p>`}</div>`;
  return `<section class="week" aria-label="${t('wk_h')}"><div class="sec-h"><h2>${t('wk_h')}</h2><button class="btn sm ghost" data-go="stats">${t('stats')}</button></div>
    <div class="wk">
      <div id="wk-done">${weekDoneCol()}</div>
      ${col('late', t('wk_late'), late.length, late.slice(0, 5).map((x) => li(x, short(x.due))).join(''), t('wk_late_none'))}
      ${col('due', t('wk_due'), due.length, due.slice(0, 5).map((x) => li(x, x.due === d0 ? t('today') : short(x.due))).join(''), t('wk_due_none'))}
    </div></section>`;
}
function weekDoneCol() {
  const body = weekData ? weekData.done.map((x) => `<li><span class="wk-t">${esc(x.title)}</span></li>`).join('') : '';
  const n = weekData ? weekData.done_n : '…';
  const empty = weekData ? t('wk_done_none') : t('loading');
  return `<div class="wk-c done"><div class="wk-h"><span class="eyebrow">${t('wk_done')}</span><b class="num">${n}</b></div>${weekData && weekData.done_n ? `<ul>${body}</ul>${weekData.done_n > weekData.done.length ? `<small class="wk-more">+${weekData.done_n - weekData.done.length}</small>` : ''}` : `<p class="empty">${empty}</p>`}</div>`;
}
async function loadWeek() {
  if (!$('#wk-done')) return;
  if (!weekData || Date.now() - weekData.at > 60000) {
    try { weekData = { at: Date.now(), ...(await api('GET', 'week')) }; } catch { if ($('#wk-done') && !weekData) $('#wk-done').innerHTML = `<div class="wk-c done"><div class="wk-h"><span class="eyebrow">${t('wk_done')}</span><b class="num">—</b></div><p class="empty">${t('wk_offline')}</p></div>`; return; }
  }
  if ($('#wk-done')) $('#wk-done').innerHTML = weekDoneCol();
}

// لوحة الأداء: رسوم SVG بسيطة بلا مكتبات
let statsData = null;
async function loadStats(force) {
  const box = $('#stats');
  if (!box) return;
  try {
    if (force || !statsData || Date.now() - statsData.at > 60000) statsData = { at: Date.now(), ...(await api('GET', 'stats')) };
  } catch (e) { box.innerHTML = `<p class="note">${esc(e.message)}</p>`; return; }
  if (!$('#stats')) return;
  const d = statsData;
  const n = (v) => (v === null || v === undefined ? '—' : String(v));
  const delta = d.done_7 - d.done_prev_7;
  const tile = (label, value, sub, warn) => `<div class="tile"><span class="eyebrow">${label}</span><b class="num ${warn ? 'warn' : ''}">${value}</b>${sub ? `<small>${sub}</small>` : ''}</div>`;
  const tiles = `<div class="tiles">
    ${tile(t('st_done7'), n(d.done_7), `${delta > 0 ? '▲' : delta < 0 ? '▼' : '='} ${Math.abs(delta)} · ${t('st_vs')} <span class="num">${d.done_prev_7}</span>`)}
    ${tile(t('st_cycle'), d.cycle_days.median === null ? '—' : `${d.cycle_days.median} <small>${t('days')}</small>`, t('st_cycle_n').replace('{n}', d.cycle_days.n))}
    ${tile(t('st_age'), d.open.avg_age === null ? '—' : `${d.open.avg_age} <small>${t('days')}</small>`, t('st_open').replace('{n}', d.open.count))}
    ${tile(t('st_stale'), n(d.open.stale_14), '', d.open.stale_14 > 0)}
    ${tile(t('st_overdue'), n(d.open.overdue), '', d.open.overdue > 0)}
  </div>`;
  // أعمدة المنجز أسبوعياً: سلسلة واحدة، خط أساس واحد
  const W = 560; const H = 180; const pad = { t: 18, b: 26, x: 8 };
  const max = Math.max(1, ...d.weeks.map((w) => w.done));
  const slot = (W - pad.x * 2) / d.weeks.length; const bw = Math.min(40, slot * 0.56);
  const y = (v) => H - pad.b - (v / max) * (H - pad.t - pad.b);
  const fmt = (iso) => new Date(`${iso}T00:00:00Z`).toLocaleDateString(lang === 'ar' ? 'ar-SA-u-ca-gregory-nu-latn' : 'en-GB', { day: 'numeric', month: 'short', timeZone: 'UTC' });
  const bars = d.weeks.map((w, i) => {
    const x = pad.x + slot * i + (slot - bw) / 2; const top = y(w.done); const h = H - pad.b - top;
    const last = i === d.weeks.length - 1;
    return `<g class="bar ${last ? 'now' : ''}" tabindex="0"><title>${t('st_week_of')} ${fmt(w.start)}: ${w.done} ${t('st_done_l')} · ${w.created} ${t('st_created')}</title>
      <rect class="hit" x="${pad.x + slot * i}" y="${pad.t}" width="${slot}" height="${H - pad.t - pad.b}"/>
      ${w.done ? `<path d="M${x},${H - pad.b} v${-(h - 4)} q0,-4 4,-4 h${bw - 8} q4,0 4,4 v${h - 4} z"/>` : ''}
      ${w.done && (last || w.done === max) ? `<text x="${x + bw / 2}" y="${top - 6}" text-anchor="middle" class="num">${w.done}</text>` : ''}
      ${i % 2 === d.weeks.length % 2 || last ? `<text x="${x + bw / 2}" y="${H - 8}" text-anchor="middle" class="ax">${fmt(w.start)}</text>` : ''}</g>`;
  }).join('');
  const weekly = `<section class="card chart"><h3>${t('st_weekly')}</h3><p class="hint">${t('st_weekly_sub')}</p>
    <svg viewBox="0 0 ${W} ${H}" role="img" aria-label="${t('st_weekly')}"><line x1="${pad.x}" x2="${W - pad.x}" y1="${H - pad.b}" y2="${H - pad.b}" class="base"/>${bars}</svg>
    <table class="sr"><caption>${t('st_weekly')}</caption><tr><th>${t('st_week_of')}</th><th>${t('st_done_l')}</th><th>${t('st_created')}</th></tr>${d.weeks.map((w) => `<tr><td>${w.start}</td><td>${w.done}</td><td>${w.created}</td></tr>`).join('')}</table></section>`;
  // توزيع المساحات: أشرطة أفقية بلون المساحة، والاسم والعدد نصاً
  const smax = Math.max(1, ...d.spaces.map((s) => s.open));
  const rows = d.spaces.map((s) => `<div class="srow" title="${esc(spaceName(s))}: ${s.open} ${t('st_open_l')} · ${s.done_30} ${t('st_done_l')}">
      <span class="nm"><i class="dot" style="background:${esc(s.color)}"></i>${esc(spaceName(s))}</span>
      <span class="track"><i style="width:${(s.open / smax) * 100}%;background:${esc(s.color)}"></i></span>
      <span class="num v">${s.open} <small>${t('st_open_l')}</small></span><span class="num v dim">${s.done_30} <small>${t('st_done_l')}</small></span></div>`).join('');
  const spaces = `<section class="card chart"><h3>${t('st_spaces')}</h3><p class="hint">${t('st_spaces_sub')}</p>${rows || `<p class="empty">${t('st_empty')}</p>`}</section>`;
  const empty = !d.weeks.some((w) => w.done || w.created) && !d.open.count;
  $('#stats').innerHTML = empty ? `<p class="empty">${t('st_empty')}</p>` : `${tiles}<div class="charts">${weekly}${spaces}</div>`;
}

async function moveIn(kind, list, id, dir) {
  const ids = list.map((x) => x.id);
  const i = ids.indexOf(id); const j = i + dir;
  if (i < 0 || j < 0 || j >= ids.length) return;
  [ids[i], ids[j]] = [ids[j], ids[i]];
  const all = kind === 'spaces' ? S.spaces : S.projects;
  ids.forEach((x, k) => { const o = all.find((y) => y.id === x); if (o) o.sort = k + 1; });
  all.sort((a, b) => (a.archived || 0) - (b.archived || 0) || ids.indexOf(a.id) - ids.indexOf(b.id));
  render();
  $(`[data-act="${kind === 'spaces' ? 'space-move' : 'proj-move'}"][data-id="${id}"][data-dir="${dir}"]:not([disabled])`)?.focus();
  try { await api('POST', `${kind}/order`, { ids }); } catch (e) { await refresh(); throw e; }
}

let soc = null;
const stColor = (st) => ({ published: 'var(--ok)', scheduled: 'var(--sky)', failed: 'var(--bad)', partial: 'var(--warn)', cancelled: 'var(--dim)' }[st] || 'var(--warn)');
async function loadSocial(force) {
  if (!$('#soc')) return;
  try {
    if (force || !soc || Date.now() - soc.at > 60000) soc = { at: Date.now(), ...(await api('GET', 'social/overview')) };
  } catch (e) { if ($('#soc')) $('#soc').innerHTML = `<p class="note">${esc(e.message)}</p>`; return; }
  const box = $('#soc');
  if (!box) return;
  const accs = soc.accounts.map((a) => `<div class="item"><div class="t"><b><i class="dot" style="background:${a.active && !a.reconnect ? 'var(--ok)' : 'var(--hot)'}"></i>${esc(a.name || a.username || a.platform)}</b><small>${esc(a.platform)}${a.username ? ` · <span class="num">@${esc(a.username)}</span>` : ''}${a.reconnect ? ` · <span style="color:var(--bad)">${t('g_reconnect')}</span>` : ''}</small></div>
    <button class="btn sm ghost danger" data-act="soc-disconnect" data-key="${esc(a.id)}" aria-label="${t('delete')}">✕</button></div>`).join('');
  const posts = soc.posts.map((p) => `<article class="card"><div class="between"><span class="badge" style="color:${stColor(p.status)}">${t(`st_${p.status}`)}</span><span class="eyebrow num">${p.scheduled_at ? esc(new Date(p.scheduled_at).toLocaleString(lang === 'ar' ? 'ar-SA-u-ca-gregory-nu-latn' : 'en-GB', { timeZone: 'Asia/Riyadh', day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })) : ago(p.created_at)}</span></div>
    <p style="margin:10px 0;white-space:pre-wrap;overflow-wrap:anywhere">${esc((p.caption || '').slice(0, 280))}</p>
    <div style="display:flex;gap:6px;flex-wrap:wrap">${p.targets.map((x) => { const r = p.results.find((y) => y.platform === x.platform); return r?.url ? `<a class="badge pub" href="${esc(r.url)}" target="_blank" rel="noopener noreferrer">${esc(x.platform)} ↗</a>` : `<span class="badge">${esc(x.platform)}</span>`; }).join('')}</div>
    ${p.error ? `<p class="note" style="margin:10px 0 0">${esc(p.error)}</p>` : ''}
    <div class="actions" style="display:flex;gap:6px;margin-top:12px">${p.provider_post_id ? `<button class="btn sm" data-act="soc-refresh" data-id="${p.id}">${t('refresh')}</button>` : ''}${p.status === 'scheduled' ? `<button class="btn sm danger" data-act="soc-cancel" data-id="${p.id}">${t('cancel_post')}</button>` : ''}</div></article>`).join('');
  box.innerHTML = `<div class="cols"><section><div class="sec-h"><h2>${t('soc_posts')}</h2></div><div class="list">${posts || `<p class="empty">${t('soc_no_posts')}</p>`}</div></section>
    <section><div class="sec-h"><h2>${t('soc_accounts')}</h2></div><div class="list">${accs || `<p class="empty">${t('soc_no_accounts')}</p>`}</div></section></div>`;
}

const sysCache = {};
const stageColor = (st) => (st === 'success' ? 'var(--ok)' : st === 'failure' ? 'var(--bad)' : 'var(--warn)');
const SYS = {
  hub(d) {
    const rows = (list, fn) => list.map(fn).join('') || `<p class="empty">${t('nothing')}</p>`;
    return `<div class="stats" style="grid-template-columns:repeat(3,minmax(0,1fr));margin-top:0"><div class="stat"><b>${d.tasks_open}</b><span>${t('open_n')}</span></div><div class="stat"><b>${d.followups.length}</b><span>${t('hub_follow')}</span></div><div class="stat"><b>${d.content.length}</b><span>${t('hub_content')}</span></div></div>
      <div class="cols"><div><p class="eyebrow" style="margin-bottom:8px">${t('hub_tasks')}</p><div class="list">${rows(d.tasks, (x) => `<a class="item" href="${esc(x.link)}" target="_blank" rel="noopener noreferrer"><div class="t"><b>${esc(x.title)}</b><small>${[x.number, x.client, x.status].filter(Boolean).map(esc).join(' · ')}</small></div><span class="num eyebrow ${x.due && x.due < d.today ? 'late' : ''}" ${x.due && x.due < d.today ? 'style="color:var(--bad)"' : ''}>${x.due ? fmtDate(x.due) : ''}</span></a>`)}</div></div>
      <div><p class="eyebrow" style="margin-bottom:8px">${t('hub_follow')}</p><div class="list">${rows(d.followups, (x) => `<div class="item"><div class="t"><b>${esc(x.name)}</b><small>${[x.company, x.status].filter(Boolean).map(esc).join(' · ')}</small></div><span class="num eyebrow">${x.due ? fmtDate(x.due) : ''}</span></div>`)}</div>
        <p class="eyebrow" style="margin:18px 0 8px">${t('hub_content')}</p><div class="list">${rows(d.content, (x) => `<div class="item"><div class="t"><b>${esc(x.title || x.platform)}</b><small>${[x.client, x.platform, x.status].filter(Boolean).map(esc).join(' · ')}</small></div><span class="num eyebrow">${x.date ? fmtDate(x.date) : ''}</span></div>`)}</div></div></div>`;
  },
  cloudflare(d) {
    const err = (x) => `<p class="note">${esc(x.error)}</p>`;
    const sites = d.pages.error ? err(d.pages) : d.pages.map((p) => `<div class="item"><div class="t"><b><i class="dot" style="background:${p.last ? stageColor(p.last.status) : 'var(--dim)'}"></i>${esc(p.domains[0] || p.name)}</b><small>${esc(p.name)}${p.last ? ` · <span class="num">${ago(p.last.at.replace('T', ' ').slice(0, 19))}</span> · ${esc(p.last.status || '')}${p.last.commit ? ` · ${esc(p.last.commit)}` : ''}` : ''}</small></div>${p.git ? `<button class="btn sm" data-act="cf-deploy" data-key="${esc(p.name)}">${t('redeploy')}</button>` : ''}</div>`).join('');
    const zones = d.zones.error ? err(d.zones) : d.zones.map((z) => `<div class="item"><div class="t"><b><i class="dot" style="background:${z.status === 'active' ? 'var(--ok)' : 'var(--warn)'}"></i><span class="num">${esc(z.name)}</span></b></div><span class="eyebrow">${esc(z.status)}</span></div>`).join('');
    const workers = d.workers.error ? err(d.workers) : d.workers.map((w) => `<div class="item"><div class="t"><b class="num">${esc(w.name)}</b></div></div>`).join('');
    return `<div class="cols"><div><p class="eyebrow" style="margin-bottom:8px">${t('sites')}</p><div class="list">${sites}</div></div>
      <div><p class="eyebrow" style="margin-bottom:8px">${t('zones')}</p><div class="list">${zones}</div><p class="eyebrow" style="margin:18px 0 8px">${t('workers')}</p><div class="list">${workers}</div></div></div>`;
  },
};
async function loadSystem(id, force) {
  if (!$(`#sys-${id}`)) return;
  try {
    if (force || !sysCache[id] || Date.now() - sysCache[id].at > 120000) sysCache[id] = { at: Date.now(), data: await api('GET', `systems/${id}`) };
    if ($(`#sys-${id}`)) $(`#sys-${id}`).innerHTML = SYS[id](sysCache[id].data);
  } catch (e) { if ($(`#sys-${id}`)) $(`#sys-${id}`).innerHTML = `<p class="note">${esc(e.message)}</p>`; }
}

let gCache = null;
const hhmm = (iso) => (iso && iso.length > 10 ? iso.slice(11, 16) : t('all_day'));
async function loadGoogle() {
  if (!$('#gtoday')) return;
  try {
    if (!gCache || Date.now() - gCache.at > 120000) gCache = { at: Date.now(), ...(await api('GET', 'google/today')) };
  } catch (e) { if ($('#gtoday')) $('#gtoday').innerHTML = `<p class="note">${esc(e.message)}</p>`; return; }
  const box = $('#gtoday');
  if (!box) return;
  const d0 = day();
  const ev = gCache.events.map((e) => `<a class="item" href="${esc(e.link || '#')}" target="_blank" rel="noopener noreferrer"><div class="t"><b>${esc(e.summary)}</b><small>${esc(e.account)}${e.location ? ` · ${esc(e.location)}` : ''}</small></div><span class="num eyebrow">${String(e.start).slice(0, 10) === d0 ? '' : `${fmtDate(String(e.start).slice(0, 10))} `}${esc(hhmm(e.start))}</span></a>`).join('');
  const ml = gCache.mail.map((m, i) => `<div class="item"><a class="t" href="${esc(m.link)}" target="_blank" rel="noopener noreferrer" style="text-decoration:none"><b>${esc(m.subject)}</b><small>${esc(m.from.replace(/<.*>/, '').trim() || m.from)} · ${esc(m.account)}</small></a><button class="btn sm" data-act="mail-task" data-id="${i + 1}">${t('to_task')}</button></div>`).join('');
  box.innerHTML = `${gCache.errors.map((x) => `<p class="note">${esc(x.account)}: ${esc(x.error)}</p>`).join('')}<div class="cols"><div><p class="eyebrow" style="margin-bottom:8px">${t('g_events')}</p><div class="list">${ev || `<p class="empty">${t('g_none_events')}</p>`}</div></div>
    <div><p class="eyebrow" style="margin-bottom:8px">${t('g_mail')}</p><div class="list">${ml || `<p class="empty">${t('g_none_mail')}</p>`}</div></div></div>`;
}

async function mountOrbit() {
  const canvas = $('#orbit');
  if (!canvas) return;
  try {
    const { mountScene } = await import('/vendor/scene.js');
    if (!$('#orbit') || view !== 'command') return;
    const projects = S.projects.filter((p) => !p.archived).map((p) => ({ ...p, open: p.total - p.done }));
    const tip = $('#tip');
    scene = mountScene(canvas, { spaces: S.spaces, projects, agents: orbitAgents() }, {
      onHover(p, x, y, a) {
        if (!p && !a) { tip.hidden = true; return; }
        tip.hidden = false;
        tip.textContent = a ? `${a.name} · ${a.running ? t('running') : a.last_run_at ? ago(a.last_run_at) : t('never_ran')}` : `${p.title} · ${p.open}`;
        tip.style.left = `${x}px`; tip.style.top = `${y}px`;
      },
      onPick(p) { projectForm(projectOf(p.id)); },
      onPickAgent(a) { tip.hidden = true; ACT.runs(a.id); },
    });
  } catch { /* بلا WebGL: تبقى اللوحة بلا مجسّم */ }
}

// الوكلاء على المدار: يومض من شُغّل منذ آخر مرة رأيناه، وينبض من يعمل الآن
// فلترة المهام بالأولوية والموعد، تُحفظ على الجهاز
let filterPrio = Number(store.get('ex_fp')) || 0;
let filterDue = ['overdue', 'today', 'week', 'none'].includes(store.get('ex_fd')) ? store.get('ex_fd') : '';
// الوسوم: كل كلمة تبدأ بـ# في عنوان المهمة (عربية أو إنجليزية)، بلا تمييز لحالة الأحرف
const TAG_RE = /#([\p{L}\p{N}_]+)/gu;
const tagsOf = (title) => [...new Set([...String(title || '').matchAll(TAG_RE)].map((m) => m[1].toLowerCase()))];
let filterTag = store.get('ex_ft') || '';
function allTags() {
  const n = new Map();
  for (const x of [...S.tasks, ...(S.archive || [])]) for (const g of tagsOf(x.title)) n.set(g, (n.get(g) || 0) + 1);
  return [...n].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]));
}
// العنوان مع الوسوم قابلة للضغط (تصفّي بالوسم بدل فتح المهمة)
const titleHtml = (title) => esc(title).replace(/#([\p{L}\p{N}_]+)/gu, (m, g) => `<span class="tag ${filterTag === g.toLowerCase() ? 'on' : ''}" data-tag="${g.toLowerCase()}">#${g}</span>`);
function taskMatch(x) {
  if (filterTag && !tagsOf(x.title).includes(filterTag)) return false;
  if (filterPrio && x.priority !== filterPrio) return false;
  if (!filterDue) return true;
  const d0 = day();
  const week = new Date(Date.now() + 3 * 3600e3 + 7 * 864e5).toISOString().slice(0, 10);
  if (filterDue === 'none') return !x.due;
  if (!x.due) return false;
  if (filterDue === 'overdue') return x.due < d0;
  if (filterDue === 'today') return x.due === d0;
  return x.due >= d0 && x.due <= week;
}
function filterBar() {
  const opt = (v, cur, label) => `<option value="${v}" ${String(cur) === String(v) ? 'selected' : ''}>${esc(label)}</option>`;
  const active = filterPrio || filterDue || filterTag;
  const tags = allTags();
  if (filterTag && !tags.some(([g]) => g === filterTag)) tags.unshift([filterTag, 0]);
  const tagSel = tags.length ? `<select data-filter="tag" aria-label="${t('tag_filter')}" class="${filterTag ? 'on' : ''}">${opt('', filterTag, t('any_tag'))}${tags.map(([g, n]) => opt(g, filterTag, `#${g}${n ? ` (${n})` : ''}`)).join('')}</select>` : '';
  return `<div class="filters"><select data-filter="prio" aria-label="${t('priority')}" class="${filterPrio ? 'on' : ''}">${opt(0, filterPrio, t('any_prio'))}${[1, 2, 3, 4].map((p) => opt(p, filterPrio, t(`p${p}`))).join('')}</select>
    <select data-filter="due" aria-label="${t('due')}" class="${filterDue ? 'on' : ''}">${opt('', filterDue, t('any_due'))}${opt('overdue', filterDue, t('overdue'))}${opt('today', filterDue, t('today'))}${opt('week', filterDue, t('this_week'))}${opt('none', filterDue, t('no_date'))}</select>${tagSel}
    ${active ? `<button class="chip" data-act="clear-filters">✕ ${t('clear')}</button>` : ''}</div>`;
}
// تصدير المهام الظاهرة (بعد المساحة والفلاتر) إلى CSV يفتح في Excel وGoogle Sheets
function tasksCsv(rows) {
  const cell = (v) => {
    let s = v == null ? '' : String(v);
    if (/^[=+\-@\t\r]/.test(s)) s = `'${s}`; // يمنع تنفيذ الصيغ عند الفتح
    return /[",\n\r]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
  };
  const head = ['id', 'title', 'status', 'priority', 'due', 'project', 'space', 'notes', 'created_at', 'done_at'].map((k) => t(`csv_${k}`));
  const lines = rows.map((x) => {
    const p = projectOf(x.project_id); const s = spaceOf(x.space_id);
    return [x.id, x.title, t(x.status), t(`p${x.priority}`), x.due || '', p ? p.name : '', s ? spaceName(s) : '', x.notes || '', x.created_at || '', x.done_at || ''];
  });
  return '\ufeff' + [head, ...lines].map((r) => r.map(cell).join(',')).join('\r\n') + '\r\n';
}
function exportCsv() {
  const ok = (x) => (!filterSpace || x.space_id === filterSpace) && taskMatch(x);
  const rows = (showArchive ? (S.archive || []) : S.tasks).filter(ok);
  if (!rows.length) return toast(t('csv_empty'));
  const a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob([tasksCsv(rows)], { type: 'text/csv;charset=utf-8' }));
  a.download = `eyax-${showArchive ? 'archive' : 'tasks'}-${day()}.csv`;
  document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 2000);
  toast(t('csv_done').replace('{n}', rows.length));
}
document.addEventListener('change', (e) => {
  const f = e.target.dataset?.filter;
  if (!f) return;
  if (f === 'prio') { filterPrio = Number(e.target.value) || 0; store.set('ex_fp', String(filterPrio)); }
  if (f === 'due') { filterDue = e.target.value; store.set('ex_fd', filterDue); }
  if (f === 'tag') { filterTag = e.target.value; store.set('ex_ft', filterTag); }
  render();
});

const seenRuns = new Map();
function orbitAgents() {
  const first = seenRuns.size === 0;
  return S.agents.map((a) => {
    const prev = seenRuns.get(a.id);
    seenRuns.set(a.id, a.last_run_at || '');
    return { ...a, running: a.last_status === 'running', flash: !first && prev !== undefined && (a.last_run_at || '') !== prev };
  });
}
// متابعة هادئة كل 45 ثانية ما دامت القيادة ظاهرة: تحدّث المدار وحده (لا تمسّ ما يُكتب في الصفحة)
// ليظهر تشغيل الوكلاء المجدول ومضةً على المدار
async function pollOrbit() {
  if (!S || view !== 'command' || document.hidden || !scene) return;
  const next = await api('GET', 'state');
  const sig = (st) => st.agents.map((a) => `${a.id}:${a.last_run_at || ''}:${a.last_status || ''}`).join('|');
  if (sig(next) === sig(S)) return;
  S = { ...S, agents: next.agents, projects: next.projects, spaces: next.spaces, proposals: next.proposals, feed: next.feed };
  scene?.update({ spaces: S.spaces, projects: S.projects.filter((p) => !p.archived).map((p) => ({ ...p, open: p.total - p.done })), agents: orbitAgents() });
}
setInterval(() => { pollOrbit().catch(() => {}); }, 45000);

// ——— النماذج ———
function sheet(title, fields, values, { onSave, onDelete, saveLabel } = {}) {
  const scrim = document.createElement('div');
  scrim.className = 'scrim';
  const input = (f) => {
    const v = values?.[f.name] ?? f.value ?? '';
    if (f.type === 'select') {
      return `<select name="${f.name}">${f.options.map(([val, label]) => `<option value="${esc(val)}" ${String(v) === String(val) ? 'selected' : ''}>${esc(label)}</option>`).join('')}</select>`;
    }
    if (f.type === 'textarea') return `<textarea name="${f.name}" ${f.required ? 'required' : ''}>${esc(v)}</textarea>`;
    return `<input name="${f.name}" type="${f.type || 'text'}" value="${esc(v)}" ${f.required ? 'required' : ''} ${f.min ? `min="${f.min}"` : ''} ${f.type === 'number' ? 'step="any" min="0" inputmode="decimal"' : ''} ${f.minlength ? `minlength="${f.minlength}"` : ''} ${f.auto ? `autocomplete="${f.auto}"` : ''}>`;
  };
  const rows = [];
  for (let i = 0; i < fields.length; i++) {
    const f = fields[i];
    const one = (x) => `<label class="field"><span>${esc(x.label)}</span>${input(x)}</label>`;
    if (f.half && fields[i + 1]?.half) { rows.push(`<div class="row2">${one(f)}${one(fields[i + 1])}</div>`); i++; } else rows.push(one(f));
  }
  scrim.innerHTML = `<form class="sheet" role="dialog" aria-modal="true" aria-label="${esc(title)}"><h2>${esc(title)}</h2>${rows.join('')}
    <div class="foot"><div>${onDelete ? `<button type="button" class="btn ghost danger" data-x="del">${t('delete')}</button>` : ''}</div>
    <div style="display:flex;gap:8px"><button type="button" class="btn ghost" data-x="close">${onSave ? t('cancel') : t('back')}</button>
    ${onSave ? `<button class="btn hot">${saveLabel || t('save')}</button>` : ''}</div></div></form>`;
  const close = () => { scrim.remove(); document.removeEventListener('keydown', onKey); };
  const onKey = (e) => { if (e.key === 'Escape') close(); };
  document.addEventListener('keydown', onKey);
  scrim.addEventListener('click', (e) => { if (e.target === scrim || e.target.dataset.x === 'close') close(); });
  $('[data-x="del"]', scrim)?.addEventListener('click', guard(async () => {
    if (!confirm(t('confirm_delete'))) return;
    await onDelete(); close(); toast(t('deleted')); await refresh();
  }));
  $('form', scrim).addEventListener('submit', guard(async (e) => {
    e.preventDefault();
    if (!onSave) return close();
    const data = Object.fromEntries(new FormData(e.target));
    const keep = await onSave(data, scrim);
    if (keep === 'keep') return;
    close(); toast(t('saved')); await refresh();
  }));
  document.body.append(scrim);
  $('input,textarea,select', scrim)?.focus();
  return scrim;
}

const opt = (list, label, none = true) => [...(none ? [['', t('none')]] : []), ...list.map((x) => [x.id, label(x)])];
const spaceOpts = () => opt(S.spaces, spaceName);

function taskForm(x) {
  const list = steps(x).map((y) => ({ ...y }));
  const s = sheet(x ? t('edit') : t('task'), [
    { name: 'title', label: t('title'), required: true },
    { name: 'status', label: t('status'), type: 'select', half: true, options: ['inbox', 'next', 'doing', 'waiting', 'done', 'cancelled'].map((s) => [s, t(s)]) },
    { name: 'priority', label: t('priority'), type: 'select', half: true, options: [1, 2, 3, 4].map((p) => [p, t(`p${p}`)]) },
    { name: 'due', label: t('due'), type: 'date', half: true },
    { name: 'project_id', label: t('project'), type: 'select', half: true, options: opt(S.projects.filter((p) => (!p.archived && !['done', 'cancelled'].includes(p.status)) || p.id === x?.project_id), (p) => p.title) },
    { name: 'space_id', label: t('space'), type: 'select', half: true, options: spaceOpts() },
    { name: 'agent_id', label: t('assignee'), type: 'select', half: true, options: opt(S.agents, (a) => a.name) },
    { name: 'repeat', label: t('repeat'), type: 'select', options: [['', t('r_none')], ...['daily', 'weekdays', 'weekly', 'monthly'].map((r) => [r, t(r)])] },
    { name: 'notes', label: t('notes'), type: 'textarea' },
  ], x || { status: 'inbox', priority: 2, space_id: filterSpace || '' }, {
    onSave: async (d, scrim) => {
      delete d.step; d.checklist = list;
      if (x) return api('PUT', `tasks/${x.id}`, d);
      try { return await api('POST', 'tasks', d); } catch (err) {
        if (!err.offline) throw err;
        scrim.remove(); enqueueTask(d); return 'keep';
      }
    },
    onDelete: x ? () => api('DELETE', `tasks/${x.id}`) : null,
  });
  // الخطوات: تُشطب وتُضاف وتُحذف هنا، وتُحفظ مع المهمة
  const box = document.createElement('div');
  box.className = 'field checklist';
  const draw = () => {
    const done = list.filter((y) => y.d).length;
    box.innerHTML = `<span>${t('steps')}${list.length ? ` <b class="num">${done}/${list.length}</b>` : ''}</span>
      ${list.length ? `<div class="bar" role="progressbar" aria-valuemin="0" aria-valuemax="${list.length}" aria-valuenow="${done}"><i style="width:${Math.round((done / list.length) * 100)}%"></i></div>` : ''}
      <ul>${list.map((y, i) => `<li class="${y.d ? 'done' : ''}"><label><input type="checkbox" data-i="${i}" ${y.d ? 'checked' : ''}> <span>${esc(y.t)}</span></label><button type="button" class="btn sm ghost danger" data-rm="${i}" aria-label="${t('delete')}">✕</button></li>`).join('')}</ul>
      ${list.length < 30 ? `<div class="add"><input name="step" placeholder="${t('add_step')}" autocomplete="off" aria-label="${t('add_step')}" enterkeyhint="enter" maxlength="200"><button type="button" class="btn sm" data-add>+</button></div>` : ''}`;
  };
  const add = () => { const inp = $('input[name=step]', box); const v = inp?.value.trim(); if (!v) return; list.push({ t: v.slice(0, 200), d: 0 }); draw(); $('input[name=step]', box)?.focus(); };
  box.addEventListener('change', (e) => { const i = e.target.dataset?.i; if (i !== undefined) { list[i].d = e.target.checked ? 1 : 0; draw(); } });
  box.addEventListener('click', (e) => {
    const rm = e.target.closest('[data-rm]'); if (rm) { list.splice(Number(rm.dataset.rm), 1); draw(); return; }
    if (e.target.closest('[data-add]')) add();
  });
  box.addEventListener('keydown', (e) => { if (e.key === 'Enter' && e.target.name === 'step') { e.preventDefault(); add(); } });
  draw();
  $('.field', s).after(box);
  if (x && isOpen(x)) $('.foot', s).insertAdjacentHTML('beforebegin', `<button type="button" class="btn sm" data-act="ai-task" data-id="${x.id}" style="justify-self:start">${icon('ai')} ${t('ai_ask_task')}</button>`);
  return s;
}

function projectForm(x) {
  sheet(x ? t('edit') : t('new_project'), [
    { name: 'title', label: t('title'), required: true },
    { name: 'summary', label: t('summary'), type: 'textarea' },
    { name: 'space_id', label: t('space'), type: 'select', half: true, options: spaceOpts() },
    { name: 'status', label: t('status'), type: 'select', half: true, options: ['idea', 'active', 'paused', 'done', 'cancelled'].map((s) => [s, t(s)]) },
    { name: 'visibility', label: t('visibility'), type: 'select', half: true, options: [['private', t('private')], ['public', t('public')]] },
    { name: 'due', label: t('due'), type: 'date', half: true },
    { name: 'url', label: t('url'), type: 'url' },
  ], x || { status: 'active', visibility: 'private' }, {
    onSave: (d) => (x ? api('PUT', `projects/${x.id}`, d) : api('POST', 'projects', d)),
    onDelete: x ? () => api('DELETE', `projects/${x.id}`) : null,
  });
}

// الخط الزمني للمشروع: مهامه بمواعيدها على شريط من أقدم موعد إلى أبعده، مع اليوم وموعد المشروع
const dnum = (d) => Date.parse(`${d}T00:00:00Z`) / 864e5;
function timeline(p) {
  const rows = S.tasks.filter((x) => x.project_id === p.id && x.status !== 'cancelled');
  const dated = rows.filter((x) => x.due).sort((a, b) => a.due.localeCompare(b.due));
  const undated = rows.length - dated.length;
  if (!dated.length) return rows.length ? `<p class="tl-none">${t('tl_none')}${undated ? ` · ${t('tl_undated').replace('{n}', undated)}` : ''}</p>` : '';
  const now = day();
  const pts = [now, dated[0].due, dated[dated.length - 1].due, p.due].filter(Boolean).map(dnum);
  let lo = Math.min(...pts); let hi = Math.max(...pts);
  if (hi - lo < 6) { const pad = (6 - (hi - lo)) / 2; lo -= pad; hi += pad; }
  const pos = (d) => (((dnum(d) - lo) / (hi - lo)) * 92 + 4).toFixed(2);
  const lane = {};
  const dots = dated.map((x) => {
    const k = x.due; const n = lane[k] = (lane[k] || 0) + 1;
    const cls = x.status === 'done' ? 'done' : x.due < now ? 'late' : x.status === 'doing' ? 'doing' : '';
    const tip = `${x.title} · ${fmtDate(x.due)} · ${t(x.status)}`;
    return `<button class="tl-d ${cls}" data-act="task" data-id="${x.id}" style="inset-inline-start:${pos(x.due)}%;--k:${Math.min(n - 1, 2)}" title="${esc(tip)}" aria-label="${esc(tip)}"></button>`;
  }).join('');
  const mark = (d, cls, label) => `<i class="tl-m ${cls}" style="inset-inline-start:${pos(d)}%" title="${esc(`${label} · ${fmtDate(d)}`)}"></i>`;
  return `<div class="tl" role="group" aria-label="${t('tl_label')}"><div class="tl-track">${mark(now, 'now', t('tl_today'))}${p.due ? mark(p.due, 'due', t('tl_due')) : ''}${dots}</div>
    <div class="tl-ax"><span>${fmtDate(dated[0].due < now ? dated[0].due : now)}</span>${undated ? `<span>${t('tl_undated').replace('{n}', undated)}</span>` : ''}<span>${fmtDate([dated[dated.length - 1].due, p.due || ''].sort().pop())}</span></div></div>`;
}

// دفتر المشروع: ملاحظات سريعة تُضاف وتُعدّل وتُثبّت هنا
function notebook(p) {
  if (!p) return;
  const s = sheet(`${t('notebook')} · ${p.title}`, [], {}, {});
  const box = document.createElement('div');
  box.className = 'notebook';
  let list = [];
  let editing = null;
  const draw = () => {
    box.innerHTML = `<p class="hint">${t('notebook_hint')}</p>
      <div class="add"><textarea name="note" rows="3" maxlength="4000" placeholder="${t('add_note')}" aria-label="${t('add_note')}"></textarea><button type="button" class="btn hot sm" data-nadd>${t('save')}</button></div>
      ${list.length ? `<ul>${list.map((n) => `<li class="${n.pinned ? 'pinned' : ''}">${editing === n.id
        ? `<textarea data-ned="${n.id}" rows="4" maxlength="4000">${esc(n.body)}</textarea><div class="acts"><button type="button" class="btn sm hot" data-nsave="${n.id}">${t('save')}</button><button type="button" class="btn sm ghost" data-ncancel>${t('cancel')}</button></div>`
        : `<p>${esc(n.body)}</p><div class="acts"><span class="eyebrow num">${n.pinned ? '📌 ' : ''}${ago(n.updated_at)}</span><span style="display:flex;gap:4px">
            <button type="button" class="btn sm ghost" data-npin="${n.id}">${n.pinned ? t('unpin') : t('pin')}</button>
            <button type="button" class="btn sm ghost" data-nedit="${n.id}">${t('edit')}</button>
            <button type="button" class="btn sm ghost danger" data-ndel="${n.id}" aria-label="${t('delete')}">✕</button></span></div>`}</li>`).join('')}</ul>`
      : `<p class="empty">${t('no_notes')}</p>`}`;
  };
  const load = async () => { list = (await api('GET', `notes?project_id=${p.id}`)).notes; draw(); };
  const changed = async () => { await load(); refresh().catch(() => {}); };
  box.addEventListener('click', guard(async (e) => {
    const b = e.target.closest('button'); if (!b) return;
    const d = b.dataset;
    if ('nadd' in d) { const v = $('textarea[name=note]', box).value.trim(); if (!v) return; await api('POST', 'notes', { project_id: p.id, body: v }); await changed(); $('textarea[name=note]', box)?.focus(); }
    else if (d.npin) { const n = list.find((x) => x.id === Number(d.npin)); await api('PUT', `notes/${n.id}`, { pinned: n.pinned ? 0 : 1 }); await changed(); }
    else if (d.nedit) { editing = Number(d.nedit); draw(); $(`[data-ned="${editing}"]`, box)?.focus(); }
    else if ('ncancel' in d) { editing = null; draw(); }
    else if (d.nsave) { const v = $(`[data-ned="${d.nsave}"]`, box).value.trim(); if (!v) return; await api('PUT', `notes/${d.nsave}`, { body: v }); editing = null; await changed(); }
    else if (d.ndel) { if (!confirm(t('confirm_delete'))) return; await api('DELETE', `notes/${d.ndel}`); await changed(); }
  }));
  box.addEventListener('keydown', (e) => { if (e.key === 'Enter' && (e.ctrlKey || e.metaKey) && e.target.name === 'note') { e.preventDefault(); $('[data-nadd]', box).click(); } });
  $('h2', s).after(box);
  draw(); load().catch((err) => toast(err.message));
}

const TEMPLATES = [
  { name: 'مخطِّط اليوم', role: 'يكتب خطة يومك كل صباح', every_minutes: 1440, color: '#F2B84B',
    mission: 'اكتب لي موجز الصباح في تقرير: أهم ثلاث مهام لليوم بترتيب التنفيذ ولماذا، ما تأخر، وما يستحق في الأيام الثلاثة القادمة. إن كان الوارد مزدحماً فاقترح ما يُنقل إلى «التالي».' },
  { name: 'مراجِع الأسبوع', role: 'مراجعة أسبوعية شاملة', every_minutes: 10080, color: '#7AA2FF',
    mission: 'اكتب المراجعة الأسبوعية في تقرير: ما أُنجز، ما تعثّر ولماذا يبدو متعثراً، المشاريع التي بلا مهمة تالية، وثلاث أولويات مقترحة للأسبوع القادم.' },
  { name: 'حارس المشاريع', role: 'لا مشروع بلا خطوة تالية', every_minutes: 720, color: '#3DDC97',
    mission: 'افحص كل مشروع نشط. إن لم تكن له مهمة في «التالي» أو «جارية» فاقترح خطوة تالية محددة. نبّهني لأي مشروع اقترب موعده ومهامه المفتوحة كثيرة.' },
  { name: 'فارز الوارد', role: 'يحوّل الوارد إلى مهام واضحة', every_minutes: 180, color: '#FF5A36',
    mission: 'راجع الوارد فقط. لكل مهمة غامضة اقترح صياغة تبدأ بفعل، وأولوية، وموعداً إن كان واضحاً من النص. لا تلمس ما هو خارج الوارد.' },
  { name: 'راصد السوق', role: 'يتابع ما يستجد في مجالي', every_minutes: 1440, color: '#C58BFF', web: 1,
    mission: 'ابحث في الويب عن أهم ما استجد خلال اليوم في التسويق الرقمي وصناعة الإعلان في السعودية والخليج، واكتب تقريراً موجزاً بالمصادر. إن وجدت فرصة تستحق تحركاً فاقترحها مهمة.' },
];

function agentForm(x) {
  sheet(x?.id ? t('edit') : t('new_agent'), [
    { name: 'name', label: t('name'), required: true, half: true },
    { name: 'role', label: t('role'), half: true },
    { name: 'kind', label: t('kind'), type: 'select', half: true, options: [['ai', t('kind_ai')], ['rules', t('rules')]] },
    { name: 'space_id', label: t('scope'), type: 'select', half: true, options: [['', t('all_spaces')], ...S.spaces.map((s) => [s.id, spaceName(s)])] },
    { name: 'mission', label: t('mission'), type: 'textarea' },
    { name: 'every_minutes', label: t('frequency'), type: 'number', min: 15, half: true },
    { name: 'autonomy', label: t('autonomy'), type: 'select', half: true, options: [['propose', t('proposes')], ['act', t('acts')]] },
    { name: 'enabled', label: t('enabled'), type: 'select', half: true, options: [[1, t('enabled')], [0, t('off')]] },
    { name: 'web', label: t('web'), type: 'select', half: true, options: [[0, t('web_off')], [1, t('web_on')]] },
    { name: 'color', label: t('color'), type: 'color' },
  ], { kind: 'ai', every_minutes: 360, autonomy: 'propose', enabled: 1, web: 0, color: '#7AA2FF', ...(x || {}) }, {
    onSave: (d) => { d.enabled = d.enabled === '1'; d.web = d.web === '1'; return x?.id ? api('PUT', `agents/${x.id}`, d) : api('POST', 'agents', d); },
    onDelete: x?.id ? () => api('DELETE', `agents/${x.id}`) : null,
  });
}

function spaceForm(x) {
  sheet(x ? t('edit') : t('new_space'), [
    { name: 'name_ar', label: t('name_ar'), half: true }, { name: 'name_en', label: t('name_en'), half: true },
    { name: 'visibility', label: t('visibility'), type: 'select', half: true, options: [['private', t('private')], ['public', t('public')]] },
    { name: 'color', label: t('color'), type: 'color', half: true },
  ], x || { visibility: 'private', color: '#17C3B2' }, {
    onSave: (d) => (x ? api('PUT', `spaces/${x.id}`, d) : api('POST', 'spaces', d)),
    onDelete: x ? () => api('DELETE', `spaces/${x.id}`) : null,
  });
}

// يعرض قيمة سرية مرة واحدة داخل النافذة المفتوحة
function once(scrim, title, note, value) {
  $('form', scrim).innerHTML = `<h2>${esc(title)}</h2><p class="note">${esc(note)}</p><code class="secret">${esc(value)}</code>
    <div class="foot"><span></span><div style="display:flex;gap:8px"><button type="button" class="btn" id="cp">${t('copy')}</button><button type="button" class="btn hot" data-x="close">${t('save')}</button></div></div>`;
  $('#cp', scrim).onclick = () => navigator.clipboard?.writeText(value).then(() => toast(t('copied')));
  scrim.addEventListener('click', (e) => { if (e.target.dataset.x === 'close') refresh(); });
}

function palette() {
  if ($('.palette')) return;
  const scrim = document.createElement('div');
  scrim.className = 'scrim palette';
  scrim.innerHTML = `<div class="sheet" role="dialog" aria-modal="true" aria-label="${t('search')}"><input type="search" placeholder="${t('search_ph')}" aria-label="${t('search')}" autocomplete="off"><div class="list" id="hits"></div></div>`;
  const input = $('input', scrim); const hits = $('#hits', scrim);
  const close = () => { scrim.remove(); document.removeEventListener('keydown', onKey); };
  const onKey = (e) => { if (e.key === 'Escape') close(); };
  const draw = () => {
    const q = input.value.trim().toLowerCase();
    const has = (v) => String(v || '').toLowerCase().includes(q);
    const rows = !q ? [] : [
      ...S.tasks.filter((x) => has(x.title) || has(x.notes)).map((x) => ['task', x.id, x.title, t(x.status)]),
      ...S.projects.filter((x) => has(x.title) || has(x.summary)).map((x) => ['project', x.id, x.title, t('projects')]),
      ...S.agents.filter((x) => has(x.name) || has(x.role)).map((x) => ['agent', x.id, x.name, t('agents')]),
      ...S.reports.filter((x) => has(x.title)).map((x) => ['report', x.id, x.title, t('reports')]),
    ].slice(0, 12);
    hits.innerHTML = rows.map(([act, id, title, kind]) => `<button class="item" data-act="${act}" data-id="${id}"><div class="t"><b>${esc(title)}</b><small>${esc(kind)}</small></div></button>`).join('') || (q ? `<p class="empty">${t('no_results')}</p>` : '');
  };
  input.addEventListener('input', draw);
  input.addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); $('.item', hits)?.click(); } });
  scrim.addEventListener('click', (e) => { if (e.target === scrim || e.target.closest('[data-act]')) close(); });
  document.addEventListener('keydown', onKey);
  document.body.append(scrim);
  input.focus();
}
document.addEventListener('keydown', (e) => {
  if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k' && S) { e.preventDefault(); palette(); }
});

// اختصارات لوحة المفاتيح: n مهمة جديدة، / بحث، ? قائمة الاختصارات، g ثم حرف للتنقل.
// لا تعمل أثناء الكتابة في حقل ولا ونافذة مفتوحة، وتقبل الحرف العربي المقابل على لوحة المفاتيح نفسها
const GO_KEYS = { l: 'life', i: 'ai', c: 'command', t: 'tasks', p: 'projects', s: 'stats', a: 'agents', r: 'approvals', o: 'social', y: 'systems', m: 'more' };
const AR_KEYS = { 'م': 'l', 'ه': 'i', 'ى': 'n', 'ل': 'g', 'ؤ': 'c', 'ف': 't', 'ح': 'p', 'س': 's', 'ش': 'a', 'ق': 'r', 'خ': 'o', 'غ': 'y', 'ة': 'm', '؟': '?' };
let gPending = 0;
function goTo(v) { view = v; showArchive = false; history.replaceState(null, '', `#${v}`); render(); window.scrollTo(0, 0); }
function shortcutsHelp() {
  const rows = [['n', t('k_new')], ['/', t('search')], ['?', t('k_help')],
    ...Object.entries(GO_KEYS).map(([k, v]) => [`g ${k}`, t(v)])];
  const s = sheet(t('shortcuts'), [], {}, {});
  $('h2', s).insertAdjacentHTML('afterend', `<dl class="keys">${rows.map(([k, l]) => `<div><dt>${k.split(' ').map((x) => `<kbd>${esc(x)}</kbd>`).join(' ')}</dt><dd>${esc(l)}</dd></div>`).join('')}</dl>`);
}
document.addEventListener('keydown', (e) => {
  if (!S || e.ctrlKey || e.metaKey || e.altKey || e.repeat) return;
  const el = e.target;
  if (el.closest?.('input, textarea, select, [contenteditable="true"]') || $('.scrim')) { gPending = 0; return; }
  const k = AR_KEYS[e.key] || e.key.toLowerCase();
  if (gPending && Date.now() - gPending < 1500) {
    gPending = 0;
    if (GO_KEYS[k]) { e.preventDefault(); goTo(GO_KEYS[k]); }
    return;
  }
  gPending = 0;
  if (k === 'g') { gPending = Date.now(); return; }
  if (k === 'n') { e.preventDefault(); taskForm(); return; }
  if (k === '/') { e.preventDefault(); palette(); return; }
  if (k === '?') { e.preventDefault(); shortcutsHelp(); }
});

// سجل التحديثات: ملف ثابت يُنشر مع كل إصدار
let news = null;
async function loadNews() {
  if (news) return news;
  try {
    const res = await fetch('/app/changelog.json', { cache: 'no-cache' });
    const list = res.ok ? await res.json() : [];
    news = Array.isArray(list) ? list.filter((n) => n && /^\d{4}-\d{2}-\d{2}$/.test(n.date)) : [];
  } catch { news = []; }
  return news;
}
const newsUnread = () => Boolean(news && news.length > Number(store.get('ex_news') || 0));

let installEvent = null;
window.addEventListener('beforeinstallprompt', (e) => { e.preventDefault(); installEvent = e; if (view === 'more') render(); });

// ——— الأحداث ———
const ACT = {
  'new-task': () => taskForm(),
  task: (id) => taskForm([...S.tasks, ...(S.archive || [])].find((x) => x.id === id)),
  async tick(id) {
    const x = [...S.tasks, ...(S.archive || [])].find((y) => y.id === id);
    await api('PUT', `tasks/${id}`, { status: x.status === 'done' ? 'next' : 'done' });
    await refresh();
  },
  async archive() {
    showArchive = !showArchive;
    if (showArchive) S.archive = (await api('GET', 'tasks')).tasks;
    render();
  },
  'new-project': () => projectForm(),
  project: (id) => projectForm(projectOf(id)),
  notes: (id) => notebook(projectOf(id)),
  'new-agent': () => agentForm(),
  agent: (id) => agentForm(S.agents.find((a) => a.id === id)),
  async run(id, btn) {
    btn.disabled = true; btn.textContent = t('running');
    const r = await api('POST', `agents/${id}/run`).finally(() => { btn.disabled = false; });
    toast(r.summary || r.error || r.status, r.status === 'error');
    await refresh();
  },
  async runs(id) {
    const { runs } = await api('GET', `agents/${id}/runs`);
    const s = sheet(t('runs'), [], {}, {});
    $('h2', s).insertAdjacentHTML('afterend', runs.length
      ? `<ul class="feed">${runs.map((r) => `<li><time>${ago(r.started_at)}</time><span><span class="who">${esc(r.status)} · ${esc(r.trigger)}${r.tokens_out ? ` · <span class="num">${r.tokens_in + r.tokens_out}</span> tok` : ''}</span><br>${esc(r.summary || r.error || '')}</span></li>`).join('')}</ul>`
      : `<p class="empty">${t('never_ran')}</p>`);
  },
  async approve(id) { await api('POST', `proposals/${id}/approve`); toast(t('saved')); await refresh(); },
  async reject(id) { await api('POST', `proposals/${id}/reject`); await refresh(); },
  'new-link': () => sheet(t('new_link'), [
    { name: 'name', label: t('name'), required: true }, { name: 'url', label: t('url'), type: 'url', required: true }, { name: 'note', label: t('note') },
  ], {}, { onSave: (d) => api('POST', 'links', d) }),
  async 'del-link'(id) { if (confirm(t('confirm_delete'))) { await api('DELETE', `links/${id}`); await refresh(); } },
  'new-hook': () => sheet(t('new_hook'), [
    { name: 'name', label: t('name'), required: true }, { name: 'space_id', label: t('space'), type: 'select', options: spaceOpts() },
  ], {}, {
    async onSave(d, scrim) {
      const r = await api('POST', 'hooks', d);
      $('form', scrim).innerHTML = `<h2>${t('new_hook')}</h2><p class="note">${t('hook_once')}</p><code class="secret">${esc(r.url)}</code>
        <code class="secret">curl -X POST '${esc(r.url)}' -H 'content-type: application/json' -d '{"title":"…"}'</code>
        <div class="foot"><span></span><div style="display:flex;gap:8px"><button type="button" class="btn" id="cp">${t('copy')}</button><button type="button" class="btn hot" data-x="close">${t('save')}</button></div></div>`;
      $('#cp', scrim).onclick = () => navigator.clipboard?.writeText(r.url).then(() => toast(t('copied')));
      scrim.addEventListener('click', (e) => { if (e.target.dataset.x === 'close') refresh(); });
      return 'keep';
    },
  }),
  async 'del-hook'(id) { if (confirm(t('confirm_delete'))) { await api('DELETE', `hooks/${id}`); await refresh(); } },
  templates() {
    const s = sheet(t('pick_template'), [], {}, {});
    $('h2', s).insertAdjacentHTML('afterend', `<div class="list">${TEMPLATES.map((tp, i) => `<button type="button" class="item" data-tpl="${i}"><div class="t"><b><i class="dot" style="background:${tp.color}"></i>${esc(tp.name)}</b><small>${esc(tp.role)} · ${everyLabel(tp.every_minutes)}${tp.web ? ` · ${t('web')}` : ''}</small></div><span aria-hidden="true">+</span></button>`).join('')}</div>`);
    s.addEventListener('click', (e) => {
      const b = e.target.closest('[data-tpl]');
      if (!b) return;
      s.remove(); agentForm({ ...TEMPLATES[Number(b.dataset.tpl)] });
    });
  },
  async report(id) {
    const { report } = await api('GET', `reports/${id}`);
    const s = sheet(report.title, [], {}, { onDelete: () => api('DELETE', `reports/${id}`) });
    $('h2', s).insertAdjacentHTML('afterend', `<div class="report">${esc(report.body)}</div>`);
  },
  search: () => palette(),
  'new-out': () => sheet(t('new_out'), [
    { name: 'name', label: t('name'), required: true }, { name: 'url', label: t('url'), type: 'url', required: true },
    { name: 'events', label: t('events'), value: '*' },
  ], {}, {
    async onSave(d, scrim) {
      const r = await api('POST', 'outhooks', d);
      once(scrim, t('new_out'), t('secret_once'), r.secret);
      return 'keep';
    },
  }),
  async 'toggle-out'(id) { const h = S.out_hooks.find((x) => x.id === id); await api('PUT', `outhooks/${id}`, { enabled: !h.enabled }); await refresh(); },
  async 'del-out'(id) { if (confirm(t('confirm_delete'))) { await api('DELETE', `outhooks/${id}`); await refresh(); } },
  'new-token': () => sheet(t('new_token'), [
    { name: 'name', label: t('name'), required: true },
    { name: 'scope', label: t('autonomy'), type: 'select', options: [['read', t('scope_read')], ['write', t('scope_write')]] },
  ], {}, {
    async onSave(d, scrim) {
      const r = await api('POST', 'tokens', d);
      once(scrim, t('new_token'), t('token_once'), r.token);
      return 'keep';
    },
  }),
  async 'del-token'(id) { if (confirm(t('confirm_delete'))) { await api('DELETE', `tokens/${id}`); await refresh(); } },
  async export() {
    const res = await fetch('/api/export', { credentials: 'same-origin' });
    if (!res.ok) throw new Error(t('error'));
    const a = document.createElement('a');
    a.href = URL.createObjectURL(await res.blob());
    a.download = `eyax-os-${day()}.json`;
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 2000);
  },
  'new-space': () => spaceForm(),
  space: (id) => spaceForm(spaceOf(id)),
  lang() { lang = lang === 'ar' ? 'en' : 'ar'; store.set('ex_lang', lang); applyLang(); render(); },
  async install() { await installEvent?.prompt(); installEvent = null; render(); },
  password: () => sheet(t('password'), [
    { name: 'current', label: t('cur_pass'), type: 'password', required: true, auto: 'current-password' },
    { name: 'next', label: t('new_pass'), type: 'password', required: true, minlength: 10, auto: 'new-password' },
  ], {}, { onSave: (d) => api('POST', 'password', d), saveLabel: t('change') }),
  'g-client': () => sheet(t('g_client'), [
    { name: 'id', label: t('g_id'), required: true, auto: 'off' },
    { name: 'secret', label: t('g_secret'), type: 'password', required: true, auto: 'off' },
  ], {}, { async onSave(d) { await api('POST', 'vault', { name: 'google_client_id', value: d.id }); await api('POST', 'vault', { name: 'google_client_secret', value: d.secret }); } }),
  'g-connect'() {
    if (!['google_client_id', 'google_client_secret'].every((n) => S.vault.some((v) => v.name === n))) { toast(t('g_need_client'), true); return ACT['g-client'](); }
    return sheet(t('g_connect'), [
      { name: 'label', label: t('g_label'), required: true }, { name: 'space', label: t('space'), type: 'select', options: spaceOpts() },
    ], {}, { saveLabel: t('g_connect'), onSave(d) { location.href = `/api/google/connect?label=${encodeURIComponent(d.label)}&space=${encodeURIComponent(d.space)}`; return 'keep'; } });
  },
  'g-edit'(id) {
    const g = S.google.find((x) => x.id === id);
    sheet(g.email, [
      { name: 'label', label: t('g_label') }, { name: 'space_id', label: t('space'), type: 'select', options: spaceOpts() },
    ], g, { onSave: (d) => api('PUT', `google/${id}`, d), onDelete: () => api('DELETE', `google/${id}`) });
  },
  'new-event'() {
    const ok = S.google.filter((g) => g.status === 'ok');
    const base = new Date(Date.now() + 3 * 3600e3 + 3600e3); base.setUTCMinutes(0, 0, 0);
    const iso = (d) => d.toISOString().slice(0, 16);
    sheet(t('new_event'), [
      { name: 'summary', label: t('title'), required: true },
      { name: 'account_id', label: t('account'), type: 'select', options: ok.map((g) => [g.id, g.label || g.email]) },
      { name: 'start', label: t('starts'), type: 'datetime-local', required: true, half: true }, { name: 'end', label: t('ends'), type: 'datetime-local', required: true, half: true },
      { name: 'location', label: t('place') }, { name: 'description', label: t('notes'), type: 'textarea' },
    ], { start: iso(base), end: iso(new Date(base.getTime() + 3600e3)) }, { async onSave(d) { await api('POST', 'google/event', d); gCache = null; } });
  },
  async 'mail-task'(n) {
    const m = gCache?.mail[n - 1];
    if (!m) return;
    await api('POST', 'tasks', { title: m.subject, notes: `${m.from}\n${m.link}`, status: 'inbox' });
    toast(t('saved')); await refresh();
  },
  async news() {
    const s = sheet(t('whats_new'), [], {}, {});
    const list = await loadNews();
    store.set('ex_news', String(list.length));
    $('h2', s).insertAdjacentHTML('afterend', list.length
      ? `<ul class="feed">${list.map((n) => `<li><time>${esc(fmtDate(n.date))}</time><span>${esc(n[lang] || n.ar)}</span></li>`).join('')}</ul>`
      : `<p class="empty">${t('no_news')}</p>`);
  },
  'soc-connect'() {
    const s = sheet(t('soc_pick'), [], {}, {});
    $('h2', s).insertAdjacentHTML('afterend', `<div class="list">${(soc?.platforms || []).map((p) => `<button type="button" class="item" data-plat="${esc(p)}"><div class="t"><b>${esc(p)}</b></div><span aria-hidden="true">‹</span></button>`).join('')}</div>`);
    s.addEventListener('click', guard(async (e) => {
      const b = e.target.closest('[data-plat]');
      if (!b) return;
      const r = await api('GET', `social/connect?platform=${encodeURIComponent(b.dataset.plat)}`);
      location.href = r.url;
    }));
  },
  'soc-compose'() {
    const ok = (soc?.accounts || []).filter((a) => a.active && !a.reconnect);
    if (!ok.length) return toast(t('soc_no_accounts'), true);
    const s = sheet(t('soc_compose'), [
      { name: 'caption', label: t('caption'), type: 'textarea' },
      { name: 'url', label: t('media_url'), type: 'url', half: true }, { name: 'kind', label: t('media_kind'), type: 'select', half: true, options: [['image', t('image')], ['video', t('video')]] },
      { name: 'scheduled_at', label: t('when'), type: 'datetime-local' },
    ], {}, {
      saveLabel: t('publish_now'),
      async onSave(d, scrim) {
        const ids = [...scrim.querySelectorAll('input[name=acc]:checked')].map((x) => x.value);
        if (!confirm(t('confirm_publish'))) return 'keep';
        await api('POST', 'social/posts', { caption: d.caption, account_ids: ids, media: d.url ? [{ url: d.url, type: d.kind }] : [], scheduled_at: d.scheduled_at || undefined });
        soc = null;
      },
    });
    $('h2', s).insertAdjacentHTML('afterend', `<fieldset class="field" style="border:0;padding:0;margin:0"><span>${t('pick_accounts')}</span><div class="chips" style="flex-wrap:wrap;margin:0">${ok.map((a) => `<label class="chip pick"><input type="checkbox" name="acc" value="${esc(a.id)}"> ${esc(a.platform)}${a.username ? ` · @${esc(a.username)}` : ''}</label>`).join('')}</div></fieldset>`);
    const when = $('input[name=scheduled_at]', s); const btn = $('.sheet .btn.hot', s);
    when.addEventListener('input', () => { btn.textContent = when.value ? t('schedule') : t('publish_now'); });
  },
  // الترتيب: تبديل مع الجار ثم حفظ الترتيب كاملاً، مع تحديث فوري للواجهة
  async 'proj-move'(id, el) { await moveIn('projects', S.projects.filter((p) => !p.archived), id, Number(el.dataset.dir)); },
  async 'space-move'(id, el) { await moveIn('spaces', S.spaces, id, Number(el.dataset.dir)); },
  async 'proj-archive'(id) { await api('POST', `projects/${id}/archive`, { archived: 1 }); toast(t('archived_n').replace('{n}', 1)); await refresh(); },
  async 'proj-restore'(id) { await api('POST', `projects/${id}/archive`, { archived: 0 }); await refresh(); },
  async 'proj-archive-done'() { const r = await api('POST', 'projects/archive-done'); toast(t('archived_n').replace('{n}', r.archived)); await refresh(); },
  async 'stats-refresh'() { await loadStats(true); },
  async 'soc-refresh'(id) { await api('POST', `social/posts/${id}/refresh`); await loadSocial(true); },
  async 'soc-cancel'(id) { if (confirm(t('confirm_delete'))) { await api('POST', `social/posts/${id}/cancel`); await loadSocial(true); } },
  async 'soc-disconnect'(_, el) { if (confirm(t('confirm_delete'))) { await api('DELETE', `social/accounts/${encodeURIComponent(el.dataset.key)}`); await loadSocial(true); } },
  'sys-refresh': (_, el) => loadSystem(el.dataset.key, true),
  async 'cf-deploy'(_, el) {
    if (!confirm(t('confirm_deploy'))) return;
    el.disabled = true;
    await api('POST', 'systems/cloudflare/deploy', { project: el.dataset.key });
    toast(t('deploy_started')); setTimeout(() => loadSystem('cloudflare', true), 4000);
  },
  'set-key': (_, el) => sheet(`${t('keys_h')} · ${el.dataset.key}`, [
    { name: 'value', label: t('key_value'), type: 'password', required: true, auto: 'off' },
  ], {}, { onSave: (d) => api('POST', 'vault', { name: el.dataset.key, value: d.value }) }),
  async 'del-key'(_, el) { if (confirm(t('confirm_delete'))) { await api('DELETE', `vault/${el.dataset.key}`); await refresh(); } },
  twofa() {
    if (S.flags.totp) {
      return sheet(t('twofa'), [
        { name: 'password', label: t('password'), type: 'password', required: true, auto: 'current-password' },
        { name: 'code', label: t('code_or_recovery'), required: true, auto: 'one-time-code' },
      ], {}, { onSave: (d) => api('POST', '2fa/disable', d), saveLabel: t('disable') });
    }
    return sheet(t('twofa'), [
      { name: 'password', label: t('twofa_pass'), type: 'password', required: true, auto: 'current-password' },
    ], {}, {
      saveLabel: t('enable'),
      async onSave(d, scrim) {
        const r = await api('POST', '2fa/start', d);
        const form = $('form', scrim);
        form.innerHTML = `<h2>${t('twofa')}</h2><p style="color:var(--mute);font-size:14px">${t('twofa_scan')}</p>
          <code class="secret">${esc(r.secret.match(/.{1,4}/g).join(' '))}</code>
          <a class="btn" href="${esc(r.uri)}">${t('open_app')}</a>
          <label class="field"><span>${t('code')}</span><input name="code" inputmode="numeric" autocomplete="one-time-code" maxlength="6" required></label>
          <div class="foot"><span></span><div style="display:flex;gap:8px"><button type="button" class="btn ghost" data-x="close">${t('cancel')}</button><button type="button" class="btn hot" id="verify">${t('enable')}</button></div></div>`;
        $('#verify', scrim).onclick = guard(async () => {
          const done = await api('POST', '2fa/enable', { code: $('input[name=code]', scrim).value });
          form.innerHTML = `<h2>${t('recovery_h')}</h2><p class="note">${t('recovery_p')}</p>
            <code class="secret">${done.recovery.map(esc).join('\n')}</code>
            <div class="foot"><span></span><div style="display:flex;gap:8px"><button type="button" class="btn" id="cp">${t('copy')}</button><button type="button" class="btn hot" data-x="close">${t('save')}</button></div></div>`;
          $('#cp', scrim).onclick = () => navigator.clipboard?.writeText(done.recovery.join('\n')).then(() => toast(t('copied')));
          scrim.addEventListener('click', (e) => { if (e.target.dataset.x === 'close') refresh(); });
        });
        $('input[name=code]', scrim).focus();
        return 'keep';
      },
    });
  },
  async logout() { await api('POST', 'logout'); store.set('ex_snap', ''); weekData = null; S = null; gate(); },
  'lf-tab'(_, el) { lifeTab = el.dataset.key; store.set('ex_life', lifeTab); render(); },
  'lf-add'() {
    if (lifeTab === 'sites') return sheet(t('lf_sites'), [{ name: 'name', label: t('lf_name') }, { name: 'url', label: t('lf_site_url'), type: 'url', required: true, value: 'https://' }], {}, { async onSave(d) { await api('POST', 'sites', d); delete lifeData.sites; } });
    if (lifeTab !== 'cal') return lifeForm(LF_KINDS[lifeTab][0]);
    const s = sheet(t('lf_cal'), [{ name: 'kind', label: t('lf_kind'), type: 'select', options: ['content', 'event', 'program'].map((k) => [k, t(`lf_${k}`)]) }], {}, { saveLabel: t('lf_add'), onSave(d) { s.remove(); lifeForm(d.kind); return 'keep'; } });
    return s;
  },
  'lf-edit'(id, el) { const r = (lifeData[el.dataset.key] || []).find((x) => x.id === id); if (r) lifeForm(r.kind, r); },
  async 'lf-done'(id, el) { const r = lifeData[el.dataset.key].find((x) => x.id === id); await api('PUT', `life/${r.kind}/${id}`, { status: r.status === 'done' ? 'open' : 'done' }); await loadLife(true); },
  'lf-count'(id) { const r = lifeData.followers.find((x) => x.id === id); lifeForm('followers', null, { platform: r.data.platform, handle: r.data.handle, date: day() }); },
  async 'lf-check'(_, el) { el.disabled = true; el.textContent = t('thinking'); lifeData.sites = (await api('POST', 'sites/check')).sites; drawLife(); },
  async 'lf-site-del'(id) { if (confirm(t('confirm_delete'))) { await api('DELETE', `sites/${id}`); await loadLife(true); } },
  'ai-new'(_, el) { aiCur = null; aiMode = el?.dataset.key === 'multi' ? 'multi' : 'one'; if (view !== 'ai') goTo('ai'); else drawAi(); $('.composer textarea')?.focus(); },
  'ai-open': (id) => openChat(id),
  async 'ai-archive'(id) { if (!confirm(t('ai_archive') + '؟')) return; await api('DELETE', `ai/chats/${id}`); aiCur = null; await loadAi(true); },
  'ai-copy'(id) { const m = aiCur?.messages.find((x) => x.id === id); if (m) navigator.clipboard?.writeText(m.content).then(() => toast(t('copied'))); },
  'ai-to-task'(id) {
    const m = aiCur?.messages.find((x) => x.id === id); if (!m) return;
    const s = taskForm(); const first = m.content.split('\n').find((l) => l.trim()) || '';
    $('input[name=title]', s).value = first.replace(/^[#*\-\s]+/, '').slice(0, 120); $('textarea[name=notes]', s).value = m.content.slice(0, 3900);
  },
  'ai-attach': (id) => sheet(t('ai_attach'), [
    { name: 'task_id', label: t('task'), type: 'select', options: S.tasks.filter(isOpen).map((x) => [x.id, x.title.slice(0, 80)]) },
  ], { task_id: aiCur?.chat.task_id || '' }, { onSave: (d) => api('POST', `ai/messages/${id}/to-task`, d) }),
  'ai-task'(id) { const x = S.tasks.find((y) => y.id === id); document.querySelector('.scrim')?.remove(); aiCur = null; aiMode = 'one'; aiSeed = { task_id: id, text: `${t('ai_task_prompt')}\n${x?.title || ''}` }; goTo('ai'); },
  'ai-prov'(_, el) {
    const p = aiProv(el.dataset.key); if (!p) return;
    const s = sheet(`${p.label} · ${p.maker}`, [
      { name: 'value', label: t('ai_key_opt'), type: 'password', auto: 'off' },
      { name: 'model', label: t('ai_model'), value: p.model === p.default_model ? '' : p.model },
    ], {}, { async onSave(d) {
      if (d.value) await api('POST', 'vault', { name: p.id, value: d.value });
      await api('PUT', `ai/providers/${p.id}`, { model: d.model || '' }); aiP = null;
    }, onDelete: p.ready ? async () => { await api('DELETE', `vault/${p.id}`); aiP = null; } : null });
    $('.foot', s).insertAdjacentHTML('beforebegin', `<p class="hint"><a href="${esc(p.keys)}" target="_blank" rel="noopener noreferrer">${t('ai_get_key')} ↗</a> · <span class="num">${esc(p.default_model)}</span></p>`);
    const inp = $('input[name=model]', s); inp.setAttribute('list', 'ai-models'); inp.setAttribute('dir', 'ltr'); inp.placeholder = p.default_model;
    if (p.ready) api('GET', `ai/providers/${p.id}/models`).then((r) => inp.insertAdjacentHTML('afterend', `<datalist id="ai-models">${r.models.map((m) => `<option value="${esc(m)}">`).join('')}</datalist>`)).catch(() => {});
  },
  shortcuts: () => shortcutsHelp(),
  csv: () => exportCsv(),
  'clear-filters'() { filterPrio = 0; filterDue = ''; filterTag = ''; store.set('ex_fp', '0'); store.set('ex_fd', ''); store.set('ex_ft', ''); render(); },
  async 'retry-net'() { await refresh(); if (!offline) toast(t('back_online')); },
};

document.addEventListener('click', guard(async (e) => {
  const go = e.target.closest('[data-go]');
  if (go) { goTo(go.dataset.go); return; }
  const mode = e.target.closest('[data-mode]');
  if (mode) { taskMode = mode.dataset.mode; store.set('ex_mode', taskMode); render(); return; }
  const tg = e.target.closest('[data-tag]');
  if (tg) { e.stopPropagation(); filterTag = filterTag === tg.dataset.tag ? '' : tg.dataset.tag; store.set('ex_ft', filterTag); if (view !== 'tasks') goTo('tasks'); else render(); return; }
  const chip = e.target.closest('[data-space]');
  if (chip) { filterSpace = Number(chip.dataset.space); render(); return; }
  const el = e.target.closest('[data-act]');
  if (el && ACT[el.dataset.act]) await ACT[el.dataset.act](Number(el.dataset.id) || 0, el);
}));
// نقل مهمة بين أعمدة اللوحة: بالسحب والإفلات على الحاسب، وبقائمة صغيرة على الجوال
async function moveTask(id, status) {
  const x = S.tasks.find((y) => y.id === id);
  if (!x || !LANES.includes(status) || x.status === status) return;
  const was = x.status;
  x.status = status; render();
  try { await api('PUT', `tasks/${id}`, { status }); await refresh(); } catch (e) { x.status = was; render(); throw e; }
}
let dragId = 0;
const clearDrop = () => document.querySelectorAll('.lane.drop').forEach((l) => l.classList.remove('drop'));
document.addEventListener('dragstart', (e) => {
  const el = e.target.closest?.('[data-task]');
  if (!el) return;
  dragId = Number(el.dataset.task); el.classList.add('dragging');
  e.dataTransfer.effectAllowed = 'move'; e.dataTransfer.setData('text/plain', String(dragId));
});
document.addEventListener('dragend', (e) => { dragId = 0; e.target.closest?.('[data-task]')?.classList.remove('dragging'); clearDrop(); });
document.addEventListener('dragover', (e) => {
  const lane = dragId && e.target.closest?.('[data-lane]');
  if (!lane) return;
  e.preventDefault(); e.dataTransfer.dropEffect = 'move';
  if (!lane.classList.contains('drop')) { clearDrop(); lane.classList.add('drop'); }
});
document.addEventListener('drop', guard(async (e) => {
  const lane = dragId && e.target.closest?.('[data-lane]');
  if (!lane) return;
  e.preventDefault(); const id = dragId; dragId = 0; clearDrop();
  await moveTask(id, lane.dataset.lane);
}));
document.addEventListener('change', guard(async (e) => {
  const sel = e.target.closest?.('[data-move]');
  if (sel) await moveTask(Number(sel.dataset.move), sel.value);
}));
document.addEventListener('submit', guard(async (e) => {
  if (e.target.dataset.form === 'ai-send') { e.preventDefault(); await aiSubmit(e.target); return; }
  if (e.target.dataset.form === 'ask') {
    e.preventDefault();
    const text = e.target.text.value.trim();
    if (!text) return;
    const btn = $('button', e.target);
    btn.disabled = true; btn.textContent = t('thinking');
    try {
      const r = await api('POST', 'ask', { text });
      await refresh();
      const s = sheet(t('ask'), [], {}, {});
      $('h2', s).insertAdjacentHTML('afterend', `<p class="eyebrow">${esc(text)}</p><div class="report">${esc(r.summary || r.error || r.status)}</div>`);
    } finally { btn.disabled = false; btn.textContent = t('ask'); }
    return;
  }
  if (e.target.dataset.form !== 'quick') return;
  e.preventDefault();
  const title = e.target.title.value.trim();
  if (!title) return;
  const body = { title, space_id: filterSpace || undefined };
  try { await api('POST', 'tasks', body); await refresh(); } catch (err) {
    if (!err.offline) throw err;
    enqueueTask(body);
  }
  $('.quick input')?.focus();
}));

document.addEventListener('keydown', (e) => {
  if (e.key === 'Enter' && !e.shiftKey && !e.isComposing && e.target.matches?.('.composer textarea') && matchMedia('(pointer:fine)').matches) { e.preventDefault(); e.target.form.requestSubmit(); }
});

// ——— الدخول والإعداد ———
async function gate() {
  let st = await fetch('/api/status').then((r) => r.json()).catch(() => null);
  if (!st && loadSnapshot()) return refresh();
  st = st || { setup: true, authed: false };
  if (st.authed) return refresh();
  const first = !st.setup;
  $('#root').innerHTML = `<div class="gate"><form><a class="brand" href="/">${MARK}<span>EYAX</span></a>
    <div><h1>${first ? t('setup_h') : t('login_h')}</h1><p style="margin-top:6px">${first ? t('setup_p') : t('login_p')}</p></div>
    ${first ? `<label class="field"><span>${t('setup_key')}</span><input name="key" type="password" required autocomplete="off"></label>
      <label class="field"><span>${t('name')}</span><input name="name" value="Eyad" autocomplete="name"></label>` : ''}
    <label class="field"><span>${first ? t('new_pass') : t('password')}</span><input name="password" type="password" required ${first ? 'minlength="10"' : ''} autocomplete="${first ? 'new-password' : 'current-password'}"></label>
    <label class="field" id="code-field" hidden><span>${t('code_or_recovery')}</span><input name="code" autocomplete="one-time-code" inputmode="text"></label>
    <button class="btn hot">${first ? t('save') : t('login')}</button>
    <button type="button" class="btn ghost sm" data-act="lang">${lang === 'ar' ? 'English' : 'العربية'}</button></form></div>`;
  $('.gate form').addEventListener('submit', guard(async (e) => {
    e.preventDefault();
    try {
      await api('POST', first ? 'setup' : 'login', Object.fromEntries(new FormData(e.target)));
    } catch (err) {
      if (err.data?.need_code) { $('#code-field').hidden = false; $('#code-field input').focus(); }
      throw err;
    }
    await refresh();
  }));
  $('.gate [data-act="lang"]').addEventListener('click', (e) => { e.stopPropagation(); lang = lang === 'ar' ? 'en' : 'ar'; store.set('ex_lang', lang); applyLang(); gate(); });
  $('.gate input')?.focus();
}

applyLang();
if (NAV.includes(location.hash.slice(1))) view = location.hash.slice(1);
const gMsg = new URLSearchParams(location.search).get('g');
if (gMsg) { history.replaceState(null, '', `/app/${location.hash}`); setTimeout(() => toast(gMsg.slice(0, 160)), 600); }
gate();
document.addEventListener('visibilitychange', () => { if (!document.hidden && S && !$('.scrim')) refresh().catch(() => {}); });
if ('serviceWorker' in navigator) navigator.serviceWorker.register('/sw.js').catch(() => {});
