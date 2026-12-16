/* Modified by Zeyluna AI contributors in 2026. Extended and adapted for Zeyluna AI, based on an original component. Original copyright and licence notices are retained; see LICENSE, NOTICE and THIRD-PARTY-NOTICES.md. */
export const AR_MESSAGES: Record<string, string> = {
  // Menus
  "About {name}": "حول {name}",
  "Check for Updates…": "التحقق من وجود تحديثات…",
  "Computer Access…": "الوصول إلى الحاسوب…",
  "Revoke Local Computer Access": "إبطال الوصول إلى الحاسوب المحلي",
  "Change Zeyluna AI Server…": "تغيير خادم Zeyluna AI…",
  "Switch Server": "تبديل الخادم",
  "Open Server in New Window": "فتح الخادم في نافذة جديدة",
  "Add Server…": "إضافة خادم…",
  "Hide {name}": "إخفاء {name}",
  "Hide Others": "إخفاء الآخرين",
  "Show All": "إظهار الكل",
  "Quick Ask": "سؤال سريع",
  "Open Zeyluna AI": "فتح Zeyluna AI",
  "Recent Bots": "البوتات الأخيرة",
  "{name}, unread": "{name}، غير مقروءة",
  "1 unread chat": "محادثة واحدة غير مقروءة",
  "{count} unread chats": "محادثات غير مقروءة: {count}",
  "Quit {name}": "إنهاء {name}",
  "Quit and Stop Bots": "إنهاء وإيقاف البوتات",
  File: "ملف",
  Exit: "خروج",
  Quit: "إنهاء",
  Edit: "تحرير",
  Undo: "تراجع",
  Redo: "إعادة",
  Cut: "قص",
  Copy: "نسخ",
  "Copy Link Address": "نسخ عنوان الرابط",
  Paste: "لصق",
  "Paste and Match Style": "لصق ومطابقة النمط",
  Delete: "حذف",
  "Select All": "تحديد الكل",
  Speech: "الكلام",
  "Start Speaking": "بدء القراءة",
  "Stop Speaking": "إيقاف القراءة",
  View: "عرض",
  "Actual Size": "الحجم الفعلي",
  "Zoom In": "تكبير",
  "Zoom Out": "تصغير",
  "Toggle Full Screen": "ملء الشاشة",
  Window: "نافذة",
  Minimize: "تصغير إلى الشريط",
  Zoom: "تكبير/تصغير",
  Close: "إغلاق",
  "Close Window": "إغلاق النافذة",
  "Bring All to Front": "إحضار الكل إلى المقدمة",

  // Updates
  "Checking for Updates…": "جارٍ التحقق من وجود تحديثات…",
  "Downloading Update…": "جارٍ تنزيل التحديث…",
  "Restart to Update…": "إعادة التشغيل للتحديث…",
  "Downloading Zeyluna AI {version}…": "جارٍ تنزيل Zeyluna AI {version}…",
  "Zeyluna AI {version} is ready to install.": "Zeyluna AI {version} جاهز للتثبيت.",
  Restart: "إعادة التشغيل",
  Later: "لاحقًا",
  "Could not install the update.": "تعذّر تثبيت التحديث.",
  "Could not check for updates.": "تعذّر التحقق من وجود تحديثات.",
  "Zeyluna AI is up to date.": "Zeyluna AI محدَّث.",
  "Version {version}": "الإصدار {version}",
  "Automatic updates are turned off for this install.": "التحديثات التلقائية متوقفة لهذا التثبيت.",
  "Automatic updates only run in an installed build.":
    "لا تعمل التحديثات التلقائية إلا في نسخة مثبّتة.",
  "No desktop releases are published for this build yet.":
    "لم يُنشر أي إصدار لسطح المكتب لهذه النسخة بعد.",
  "Move Zeyluna AI to Applications to install updates.":
    "انقل Zeyluna AI إلى Applications لتثبيت التحديثات.",
  "Free up disk space to install updates.": "حرّر مساحة على القرص لتثبيت التحديثات.",
  "This update could not be verified. Reinstall Zeyluna AI from a trusted download.":
    "تعذّر التحقق من هذا التحديث. أعد تثبيت Zeyluna AI من مصدر تنزيل موثوق.",
  "The update could not be completed. Try again later.": "تعذّر إكمال التحديث. حاول مرة أخرى لاحقًا.",
  "Could not reach the update server.": "تعذّر الوصول إلى خادم التحديثات.",

  // Computer access
  "Allow local computer access?": "هل تسمح بالوصول إلى الحاسوب المحلي؟",
  "Allow bots to use this computer?": "هل تسمح للبوتات باستخدام هذا الحاسوب؟",
  "Let a bot browse through this computer?": "هل تسمح لبوت بتصفح الويب عبر هذا الكمبيوتر؟",
  "Approved sites": "المواقع المسموح بها",
  Cancel: "إلغاء",
  Allow: "سماح",
  "Bots on {host} can run commands, read and change files, and launch apps with your account’s permissions. You can revoke access in Settings.":
    "يمكن للبوتات على {host} تشغيل الأوامر وقراءة الملفات وتغييرها وفتح التطبيقات بصلاحيات حسابك. يمكنك إبطال الوصول من الإعدادات.",
  "Bots on this local instance can run commands, read and change files, and launch apps with your account’s permissions. You can turn it off in Settings.":
    "يمكن للبوتات على هذا المثيل المحلي تشغيل الأوامر وقراءة الملفات وتغييرها وفتح التطبيقات بصلاحيات حسابك. يمكنك إيقافه من الإعدادات.",
  "Local computer access requires an app-managed local instance.":
    "يتطلب الوصول إلى الحاسوب المحلي مثيلًا محليًا يديره التطبيق.",
  "Local server is unavailable": "الخادم المحلي غير متاح",

  // Browser sign-in
  "A sign-in attempt is already active. Cancel it and retry.":
    "توجد محاولة تسجيل دخول نشطة بالفعل. ألغِها وأعد المحاولة.",
  "Could not open browser sign-in. Close other sign-in attempts and retry.":
    "تعذّر فتح تسجيل الدخول عبر المتصفح. أغلق محاولات تسجيل الدخول الأخرى وأعد المحاولة.",
  "Sign-in callback rejected. Return to Zeyluna AI to retry.":
    "رُفض رد تسجيل الدخول. عُد إلى Zeyluna AI لإعادة المحاولة.",
  "You can close this tab and return to Zeyluna AI.":
    "يمكنك إغلاق علامة التبويب هذه والعودة إلى Zeyluna AI.",

  // Setup window
  "Set up Zeyluna AI": "إعداد Zeyluna AI",
  "Quit Zeyluna AI": "إنهاء Zeyluna AI",
  "Welcome to Zeyluna AI": "مرحبًا بك في Zeyluna AI",
  "Choose where Zeyluna AI runs.": "اختر مكان تشغيل Zeyluna AI.",
  Instance: "المثيل",
  "This computer": "هذا الحاسوب",
  "Existing instance": "مثيل موجود",
  "Technical details": "التفاصيل التقنية",
  "Setup progress": "تقدّم الإعداد",
  "Server address": "عنوان الخادم",
  Headers: "الترويسات",
  "Name: value": "الاسم: القيمة",
  "Check connection": "التحقق من الاتصال",
  Continue: "متابعة",
  Retry: "إعادة المحاولة",
  "Getting ready…": "جارٍ التجهيز…",
  "Downloading Zeyluna AI…": "جارٍ تنزيل Zeyluna AI…",
  "Starting Zeyluna AI…": "جارٍ تشغيل Zeyluna AI…",
  "Almost ready…": "على وشك الانتهاء…",
  "Zeyluna AI is ready.": "Zeyluna AI جاهز.",
  "{size} downloaded": "تم تنزيل {size}",
  "{done} of {total}": "{done} من {total}",
  "Connecting…": "جارٍ الاتصال…",
  "Checking…": "جارٍ التحقق…",
  "Zeyluna AI answered at {url}.": "استجاب Zeyluna AI على {url}.",
  "Enter a server address first.": "أدخل عنوان خادم أولًا.",
  "Could not save that address.": "تعذّر حفظ هذا العنوان.",
  "Could not save that address. Try again.": "تعذّر حفظ هذا العنوان. حاول مرة أخرى.",
  "Could not follow the local stack. Try again.": "تعذّرت متابعة المكدس المحلي. حاول مرة أخرى.",
  "Could not start the local stack. Try again.": "تعذّر تشغيل المكدس المحلي. حاول مرة أخرى.",
  "Could not run the connection check. Try again.": "تعذّر إجراء التحقق من الاتصال. حاول مرة أخرى.",
  "Setup bridge unavailable.": "جسر الإعداد غير متاح.",
  "Setup could not start. Quit Zeyluna AI and try again.":
    "تعذّر بدء الإعداد. أنهِ Zeyluna AI وحاول مرة أخرى.",

  // Connecting to a server
  "Enter a server address.": "أدخل عنوان خادم.",
  "Enter a valid http:// or https:// address.": "أدخل عنوان http:// أو https:// صالحًا.",
  "Enter a valid server address. Public servers require HTTPS; a new local instance must use localhost.":
    "أدخل عنوان خادم صالحًا. تتطلب الخوادم العامة HTTPS؛ ويجب أن يستخدم المثيل المحلي الجديد localhost.",
  "Invalid custom headers": "ترويسات مخصصة غير صالحة",
  "That address redirects elsewhere. Enter the final Zeyluna AI server address.":
    "يعيد هذا العنوان التوجيه إلى مكان آخر. أدخل العنوان النهائي لخادم Zeyluna AI.",
  "That address did not respond like a Zeyluna AI server.":
    "لم يستجب هذا العنوان كخادم Zeyluna AI.",
  "The server answered with HTTP {status}.": "استجاب الخادم بالرمز HTTP {status}.",
  "Timed out reaching that address.": "انتهت المهلة أثناء الوصول إلى هذا العنوان.",
  "Nothing is listening at that address yet.": "لا توجد خدمة تستمع على هذا العنوان بعد.",
  "That host could not be found.": "تعذّر العثور على هذا المضيف.",
  "The server's HTTPS certificate was rejected.": "رُفضت شهادة HTTPS الخاصة بالخادم.",
  "Could not reach that address.": "تعذّر الوصول إلى هذا العنوان.",
  "A connection attempt is already running.": "توجد محاولة اتصال قيد التشغيل بالفعل.",
  "Could not open that server. {detail}": "تعذّر فتح هذا الخادم. {detail}",
  "Could not reconnect to the saved server. {detail}":
    "تعذّرت إعادة الاتصال بالخادم المحفوظ. {detail}",
  "The server page did not become ready.": "لم تصبح صفحة الخادم جاهزة.",
  "Page failed to load.": "فشل تحميل الصفحة.",
  "Renderer stopped ({reason}).": "توقف العارض ({reason}).",
  "Renderer stopped after load.": "توقف العارض بعد التحميل.",
  "Could not open that server. Renderer stopped.": "تعذّر فتح هذا الخادم. توقف العارض.",
  "Could not open that server. Renderer stopped. The previous instance was restored for the next launch.":
    "تعذّر فتح هذا الخادم. توقف العارض. تمت استعادة المثيل السابق للتشغيل التالي.",
  "Could not open that server. The previous instance was left unchanged.":
    "تعذّر فتح هذا الخادم. بقي المثيل السابق دون تغيير.",
  "Could not save setup. The previous instance was restored.":
    "تعذّر حفظ الإعداد. تمت استعادة المثيل السابق.",
  "Connected, but could not save setup for the next launch. Try Continue again.":
    "تم الاتصال، لكن تعذّر حفظ الإعداد للتشغيل التالي. جرّب «متابعة» مرة أخرى.",
  "The app-managed Zeyluna AI services are not ready. Retry setup.":
    "خدمات Zeyluna AI التي يديرها التطبيق ليست جاهزة. أعد محاولة الإعداد.",

  // Docker
  "Docker is installed, but Docker Compose is missing. Install Docker Desktop or the docker-compose-plugin.":
    "Docker مثبّت، لكن Docker Compose غير موجود. ثبّت Docker Desktop أو docker-compose-plugin.",
  "Could not check Docker Compose. Check the output below, then retry.":
    "تعذّر التحقق من Docker Compose. راجع المخرجات أدناه، ثم أعد المحاولة.",
  "This user cannot access Docker. Add it to the docker group (sudo usermod -aG docker $USER), then sign out and back in.":
    "لا يستطيع هذا المستخدم الوصول إلى Docker. أضفه إلى مجموعة docker (sudo usermod -aG docker $USER)، ثم سجّل الخروج وسجّل الدخول مجددًا.",
  "The start was interrupted. Retry to continue.": "انقطع التشغيل. أعد المحاولة للمتابعة.",
  "Images for {tag} are not published yet. Try again in a few minutes.":
    "لم تُنشر صور {tag} بعد. حاول مرة أخرى بعد بضع دقائق.",
  "Could not bind a local port after retrying. Retry to choose another port.":
    "تعذّر ربط منفذ محلي بعد إعادة المحاولة. أعد المحاولة لاختيار منفذ آخر.",
  "Docker has no free network address pools. Remove unused Docker networks or expand Docker’s address pools, then retry.":
    "لا توجد لدى Docker مجموعات عناوين شبكة متاحة. أزل شبكات Docker غير المستخدمة أو وسّع مجموعات عناوين Docker، ثم أعد المحاولة.",
  "Could not reach the image registry. Check the internet connection, then retry.":
    "تعذّر الوصول إلى سجل الصور. تحقق من الاتصال بالإنترنت، ثم أعد المحاولة.",
  "Docker stopped answering. Start Docker, then retry.":
    "توقف Docker عن الاستجابة. شغّل Docker، ثم أعد المحاولة.",
  "Docker Compose is missing. Install Docker Desktop or the docker-compose-plugin, then retry.":
    "Docker Compose غير موجود. ثبّت Docker Desktop أو docker-compose-plugin، ثم أعد المحاولة.",
  "Downloading Zeyluna AI images failed. Check the output below, then retry.":
    "فشل تنزيل صور Zeyluna AI. راجع المخرجات أدناه، ثم أعد المحاولة.",
  "Zeyluna AI services did not start. Check the output below, then retry.":
    "لم تبدأ خدمات Zeyluna AI. راجع المخرجات أدناه، ثم أعد المحاولة.",
  "The stack started but the web app did not answer. Retry, and check the output below.":
    "بدأ المكدس لكن تطبيق الويب لم يستجب. أعد المحاولة وراجع المخرجات أدناه.",
  "Check that the desktop stack’s .env file is readable and no larger than 4 MiB, then retry.":
    "تأكد من إمكانية قراءة ملف ‎.env‎ للمكدس المحلي لتطبيق سطح المكتب ومن أن حجمه لا يتجاوز 4 MiB، ثم أعد المحاولة.",
  "Could not prepare the local stack. Retry.": "تعذّر تجهيز المكدس المحلي. أعد المحاولة.",
  "Could not stop the local stack. Check that Docker is running, then try again.":
    "تعذّر إيقاف المكدس المحلي. تأكد من أن Docker قيد التشغيل، ثم حاول مرة أخرى.",
  "Settings…": "الإعدادات…",
  "New…": "جديد…",
  Go: "انتقال",
  Back: "رجوع",
  Forward: "تقدّم",
  "Next Bot": "البوت التالي",
  "Previous Bot": "البوت السابق",
  "Command Menu…": "قائمة الأوامر…",
  "Toggle Sidebar": "إظهار/إخفاء الشريط الجانبي",
  "Find…": "بحث…",
  "Search Bots…": "البحث في البوتات…",
  "The window closed before the app loaded.": "أُغلقت النافذة قبل تحميل التطبيق.",
  "New Group Chat": "محادثة جماعية جديدة",
  "Connect Apps…": "ربط التطبيقات…",
  "Chat Details": "تفاصيل المحادثة",
  Help: "مساعدة",
  "Keyboard Shortcuts": "اختصارات لوحة المفاتيح",
  "Downloading Zeyluna AI failed. Check the internet connection, then retry.":
    "فشل تنزيل Zeyluna AI. تحقق من الاتصال بالإنترنت، ثم أعد المحاولة.",
  "Could not move your data from Docker. Check the output below, then retry.":
    "تعذّر نقل بياناتك من Docker. راجع المخرجات أدناه، ثم أعد المحاولة.",
  "The computer runtime already running is too old. Update or quit it, then retry.":
    "بيئة تشغيل الحاسوب العاملة حاليًا قديمة جدًا. حدّثها أو أنهِها، ثم أعد المحاولة.",
  "Your Zeyluna AI data is in a different computer runtime. Quit the one running, then retry.":
    "بيانات Zeyluna AI موجودة في بيئة تشغيل حاسوب أخرى. أنهِ البيئة العاملة، ثم أعد المحاولة.",
  "Run Zeyluna AI without Docker?": "هل تريد تشغيل Zeyluna AI دون Docker؟",
  "Your bots and data move over. Docker is stopped, not removed.":
    "تُنقل بوتاتك وبياناتك. يُوقَف Docker ولا يُزال.",
  Move: "نقل",
  "Keep Docker": "الإبقاء على Docker",
  "Nothing to install.": "لا يوجد ما يلزم تثبيته.",
  "Your data stays on this computer.": "تبقى بياناتك على هذا الحاسوب.",
  "Connect to a server you or your team already run.": "اتصل بخادم تشغّله أنت أو فريقك بالفعل.",
  "Zeyluna AI needs Docker Desktop to run on this computer.":
    "يحتاج Zeyluna AI إلى Docker Desktop للعمل على هذا الحاسوب.",
  "Zeyluna AI needs Docker to run on this computer.":
    "يحتاج Zeyluna AI إلى Docker للعمل على هذا الحاسوب.",
  "Docker Desktop is a free app that runs Zeyluna AI in the background. Install it and open it once.":
    "Docker Desktop تطبيق مجاني يشغّل Zeyluna AI في الخلفية. ثبّته وافتحه مرة واحدة.",
  "Install Docker Engine and start it.": "ثبّت Docker Engine وشغّله.",
  "Download Docker Desktop": "تنزيل Docker Desktop",
  "Install Docker": "تثبيت Docker",
  "Docker is installed but not running. Open it to continue.":
    "Docker مثبّت لكنه لا يعمل. افتحه للمتابعة.",
  "Starting {app}…": "جارٍ تشغيل {app}…",
  "Docker is installed but not running. Start the Docker service to continue.":
    "Docker مثبّت لكنه لا يعمل. شغّل خدمة Docker للمتابعة.",
  "Zeyluna AI stopped unexpectedly.": "توقف Zeyluna AI بشكل غير متوقع.",
  Reload: "إعادة التحميل",
  "Mac app control": "التحكم في تطبيقات Mac",
  "Set up Mac app control": "إعداد التحكم في تطبيقات Mac",
  "Commands already work. To use apps, allow Accessibility and Screen Recording for Zeyluna AI in System Settings, then restart Zeyluna AI.":
    "الأوامر تعمل بالفعل. لاستخدام التطبيقات، اسمح لـ Zeyluna AI بإمكانية الوصول وتسجيل الشاشة من إعدادات النظام، ثم أعد تشغيل Zeyluna AI.",
  "Open System Settings": "فتح إعدادات النظام",
  "Restart Zeyluna AI": "إعادة تشغيل Zeyluna AI",
  "Not Now": "ليس الآن",
  "Restart Zeyluna AI to finish setup": "أعد تشغيل Zeyluna AI لإنهاء الإعداد",
  // Page apps
  "Keep on Top": "إبقاء في المقدمة",
  "Open in Zeyluna AI": "فتح في Zeyluna AI",
  "Uninstall…": "إزالة التثبيت…",
  "Uninstall {name}?": "هل تريد إزالة تثبيت {name}؟",
  Uninstall: "إزالة التثبيت",
  "Allow {name} to ask its bot?": "هل تسمح لـ {name} بسؤال البوت التابع له؟",
  "Allow {name} to show notifications?": "هل تسمح لـ {name} بعرض الإشعارات؟",
  "{name} was removed.": "تمت إزالة {name}.",
  "Move to Trash": "نقل إلى سلة المهملات",
};
