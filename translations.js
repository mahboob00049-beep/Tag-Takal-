"use strict";
(() => {
  const dictionaries = {
    ps: {
      "Home & Vehicle Services":"د کور او موټر خدمتونه",
      "Need a repair? Tell us what happened and request a local professional.":"ترمیم ته اړتیا لرئ؟ ستونزه ولیکئ او د سیمې له مسلکي کس څخه مرسته وغواړئ.",
      "Electrician":"برېښناکار","Electric fault":"د برېښنا ستونزه",
      "Plumber":"نلدوان","Water / pipe fault":"د اوبو یا پایپ ستونزه",
      "Mechanic":"مستري","Vehicle problem":"د موټر ستونزه",
      "Other help":"نورې مرستې","Any local service":"هر ډول سیمه‌ییز خدمت",
      "Request a professional":"له مسلکي کس څخه مرسته وغواړئ",
      "What is the problem?":"ستونزه څه ده؟","Describe the fault in simple words":"ستونزه په ساده ټکو بیان کړئ",
      "Your location":"ستاسو ځای","Village, street or nearby landmark":"کلی، کوڅه یا نږدې نښه",
      "Send service request":"د خدمت غوښتنه ولېږئ",
      "Your request goes to TAG TAKAL for coordination. A professional is not confirmed until availability is checked.":"ستاسو غوښتنه د همغږۍ لپاره ټګ تکل ته ځي. د شتون له تایید مخکې مسلکي کس مقرر نه ګڼل کېږي.",
      "My service requests":"زما د خدمت غوښتنې","Log in to view your requests.":"د خپلو غوښتنو لیدلو لپاره لاګ اِن شئ.",
      "Your details are ready. Log in or create an account to send this request.":"ستاسو معلومات چمتو دي. د غوښتنې لېږلو لپاره لاګ اِن شئ یا حساب جوړ کړئ.",
      "Please complete all fields.":"مهرباني وکړئ ټولې خانې ډکې کړئ.",
      "Sending your request…":"ستاسو غوښتنه لېږل کېږي…",
      "Your request has been sent. TAG TAKAL will coordinate with you.":"ستاسو غوښتنه ولېږل شوه. ټګ تکل به له تاسو سره همغږي وکړي.",
      "No service requests yet.":"تر اوسه د خدمت غوښتنه نشته.",
      "Local service requests":"د سیمه‌ییزو خدمتونو غوښتنې",
      "Update request":"غوښتنه تازه کړئ",
      "Problem:":"ستونزه:","Location:":"ځای:","Current status:":"اوسنی حالت:",
      "pending":"تر انتظار لاندې","assigned":"مقرر شوی","in_progress":"تر کار لاندې","completed":"بشپړ شوی","cancelled":"لغوه شوی",

      "Choose language":"ژبه وټاکئ","YOUR LOCAL CONNECTION":"ستاسو سیمه‌ییزه اړیکه",
      "Move around. Send anything. Shop local.":"تګ راتګ وکړئ، هر څه ولېږئ، له سیمه‌ییزو دوکانونو پیرود وکړئ.",
      "One connected platform for transportation, deliveries, businesses, shopping and everyday services.":"د ترانسپورټ، لېږد، کاروبارونو، پېرودلو او ورځنیو خدمتونو لپاره یو ګډ پلیټفارم.",
      "First launch: Wari":"لومړی پړاو: واړي","Create an account or log in":"حساب جوړ کړئ یا ننوځئ",
      "Create an account or log in to make requests, join as a rider, or manage a business.":"د غوښتنو ثبتولو، د موټرچلوونکي په توګه د ګډون یا د کاروبار د سمبالولو لپاره حساب جوړ کړئ یا ننوځئ.",
      "Full name":"بشپړ نوم","Mobile number or email":"د موبایل شمېره یا برېښنالیک","Password (minimum 8 characters)":"پټنوم (لږ تر لږه ۸ توري)","Verification code":"د تایید کوډ",
      "New password":"نوی پټنوم","Confirm new password":"نوی پټنوم بیا ولیکئ","Create account":"حساب جوړول","Log in":"ننوتل","Verify code":"کوډ تاییدول",
      "Forgot password?":"پټنوم مو هېر شوی؟","Save new password":"نوی پټنوم خوندي کړئ","Log out":"وتل",
      "You can explore the portals without logging in. Log in to submit requests.":"تاسو له ننوتلو پرته برخې کتلای شئ. د غوښتنې ثبتولو لپاره ننوځئ.",
      "Your TAG TAKAL account is active.":"ستاسو د ټګ تکل حساب فعال دی.",
      "Customer":"پېرودونکی","Rider":"موټرچلوونکی","Seller / Business":"پلورونکی / کاروبار","Admin":"مدیر",
      "What do you need?":"څه ته اړتیا لرئ؟","Ride":"سفر","Motorcycle or taxi transport":"په موټرسایکل یا ټکسي تګ راتګ",
      "Delivery":"لېږد","Send a parcel or item":"بسته یا توکی ولېږئ","Local shops":"سیمه‌ییز دوکانونه","Request items from a shop":"له دوکانه توکي وغواړئ",
      "Make a request":"غوښتنه ثبت کړئ","Your name":"ستاسو نوم","Mobile number":"د موبایل شمېره","Pickup / current location":"د پورته کېدو / اوسني ځای پته",
      "Destination / delivery address":"منزل / د لېږد پته","Extra details (optional)":"نور معلومات (اختیاري)","Submit request":"غوښتنه ولېږئ",
      "This is a request only. Confirm the fare, availability and rider details before proceeding. No online payment is collected in this pilot.":"دا یوازې غوښتنه ده. له تګ مخکې کرایه، شتون او د موټرچلوونکي معلومات تایید کړئ. په دې لومړني پړاو کې انلاین پیسې نه اخیستل کېږي.",
      "My requests":"زما غوښتنې","Log in to view your requests.":"د خپلو غوښتنو د لیدلو لپاره ننوځئ.","No requests yet.":"تر اوسه هېڅ غوښتنه نشته.",
      "Explore the marketplace":"بازار وګورئ","Discover products, businesses and services.":"توکي، کاروبارونه او خدمتونه ومومئ.",
      "Search listings":"په اعلانونو کې لټون","Search products, shops or services":"توکي، دوکانونه یا خدمتونه ولټوئ",
      "Category":"کټګوري","All categories":"ټولې کټګورۍ","General retail":"عمومي پرچون","Food & restaurants":"خواړه او رستورانتونه","Groceries":"خوراکي توکي","Spare parts":"پرزې","Vehicles":"موټرونه","Property":"ملکیت","Professional services":"مسلکي خدمتونه",
      "Marketplace listings will appear here.":"د بازار اعلانونه به دلته ښکاره شي.","My marketplace orders":"زما د بازار فرمایشونه","Log in to view your orders.":"د فرمایشونو د لیدلو لپاره ننوځئ.",
      "Rider portal":"د موټرچلوونکو برخه","Register your interest to join the TAG TAKAL network. Both motorcycles and taxis are supported.":"د ټګ تکل له شبکې سره د یوځای کېدو لپاره نوم‌لیکنه وکړئ. موټرسایکل او ټکسي دواړه منل کېږي.",
      "Rider registration":"د موټرچلوونکي نوم‌لیکنه","Operating area":"د فعالیت سیمه","Wari":"واړي","Dir City":"دیر ښار","Timergara":"تیمرګره","Other":"بل ځای",
      "Vehicle type":"د موټر ډول","Motorcycle":"موټرسایکل","Taxi":"ټکسي","Availability":"شتون","Available":"شته","Unavailable":"نه شته","Register interest":"د ګډون غوښتنه ثبت کړئ",
      "Do not submit CNIC images, licence photos or sensitive documents through this form.":"د دې فورم له لارې د شناختي کارډ، لایسنس انځورونه یا حساس اسناد مه لېږئ.",
      "My rider application":"زما د موټرچلوونکي غوښتنلیک","Log in to view your rider application.":"د خپل غوښتنلیک د لیدلو لپاره ننوځئ.","No rider applications yet.":"تر اوسه د موټرچلوونکي غوښتنلیک نشته.",
      "Available requests":"شته غوښتنې","Only approved riders can view and accept pending requests.":"یوازې منظور شوي موټرچلوونکي پاتې غوښتنې لیدل او منلای شي.",
      "Rider approval is required before requests become available.":"د غوښتنو د لیدلو لپاره د موټرچلوونکي منظوري اړینه ده.",
      "My active journeys":"زما روان سفرونه","Location sharing starts only when you press the button and grant browser permission. You can stop it at any time.":"ستاسو ځای یوازې هغه وخت شریکېږي چې تڼۍ کېکاږئ او براوزر اجازه ورکړئ. هر وخت یې بندولای شئ.",
      "No active journey.":"اوسنی فعال سفر نشته.","Seller & Business Portal":"د پلورونکي او کاروبار برخه",
      "Register a business, create a digital shopfront and receive customer orders.":"خپل کاروبار ثبت کړئ، ډیجیټل دوکان جوړ کړئ او د پېرودونکو فرمایشونه ترلاسه کړئ.",
      "Register your business":"خپل کاروبار ثبت کړئ","My businesses":"زما کاروبارونه","Create a listing":"نوی اعلان جوړ کړئ","My listings":"زما اعلانونه","Customer orders":"د پېرودونکو فرمایشونه",
      "Your listings will appear here.":"ستاسو اعلانونه به دلته ښکاره شي.","Your Journey. Your Local Connection.":"ستاسو سفر. ستاسو سیمه‌ییزه اړیکه.",
      "Independent launch platform. Availability depends on local participating riders and businesses.":"خپلواک پلیټفارم. خدمتونه د سیمه‌ییزو موټرچلوونکو او کاروبارونو په ګډون پورې تړلي دي.",
      "Administrator access is restricted. Log in with an authorized administrator account to manage requests and approvals. Other portals remain available.":"د مدیر لاسرسی محدود دی. د غوښتنو او منظوریو د سمبالولو لپاره د مدیر له مجاز حساب څخه ننوځئ. نورې برخې فعالې دي.",
      "Bookings":"غوښتنې","Riders":"موټرچلوونکي","Booking requests":"د سفر غوښتنې","Rider registrations":"د موټرچلوونکو نوم‌لیکنې",
      "Business approval requests":"د کاروبار د منظورۍ غوښتنې","Marketplace listing approvals":"د بازار د اعلانونو منظوري","Marketplace orders":"د بازار فرمایشونه",
      "No approved listings yet.":"تر اوسه منظور شوي اعلانونه نشته.","No active listings yet.":"تر اوسه فعال اعلانونه نشته."
    },
    ur: {
      "Home & Vehicle Services":"گھر اور گاڑی کی خدمات",
      "Need a repair? Tell us what happened and request a local professional.":"مرمت کی ضرورت ہے؟ مسئلہ بتائیں اور مقامی ماہر سے مدد طلب کریں۔",
      "Electrician":"الیکٹریشن","Electric fault":"بجلی کی خرابی",
      "Plumber":"پلمبر","Water / pipe fault":"پانی یا پائپ کی خرابی",
      "Mechanic":"مکینک","Vehicle problem":"گاڑی کا مسئلہ",
      "Other help":"دیگر مدد","Any local service":"کوئی بھی مقامی خدمت",
      "Request a professional":"ماہر سے مدد طلب کریں",
      "What is the problem?":"مسئلہ کیا ہے؟","Describe the fault in simple words":"مسئلہ آسان الفاظ میں لکھیں",
      "Your location":"آپ کا مقام","Village, street or nearby landmark":"گاؤں، گلی یا قریبی نشانی",
      "Send service request":"سروس کی درخواست بھیجیں",
      "Your request goes to TAG TAKAL for coordination. A professional is not confirmed until availability is checked.":"آپ کی درخواست رابطہ کاری کے لیے ٹیگ تکل کو بھیجی جائے گی۔ دستیابی کی تصدیق تک کسی ماہر کی بکنگ یقینی نہیں۔",
      "My service requests":"میری سروس درخواستیں","Log in to view your requests.":"اپنی درخواستیں دیکھنے کے لیے لاگ اِن کریں۔",
      "Your details are ready. Log in or create an account to send this request.":"آپ کی تفصیلات تیار ہیں۔ درخواست بھیجنے کے لیے لاگ اِن کریں یا اکاؤنٹ بنائیں۔",
      "Please complete all fields.":"براہِ کرم تمام خانے پُر کریں۔",
      "Sending your request…":"آپ کی درخواست بھیجی جا رہی ہے…",
      "Your request has been sent. TAG TAKAL will coordinate with you.":"آپ کی درخواست بھیج دی گئی ہے۔ ٹیگ تکل آپ سے رابطہ کرے گا۔",
      "No service requests yet.":"ابھی کوئی سروس درخواست نہیں۔",
      "Local service requests":"مقامی سروس درخواستیں",
      "Update request":"درخواست اپ ڈیٹ کریں",
      "Problem:":"مسئلہ:","Location:":"مقام:","Current status:":"موجودہ حیثیت:",
      "pending":"زیرِ التوا","assigned":"مقرر","in_progress":"کام جاری","completed":"مکمل","cancelled":"منسوخ",

      "Choose language":"زبان منتخب کریں","YOUR LOCAL CONNECTION":"آپ کا مقامی رابطہ",
      "Move around. Send anything. Shop local.":"سفر کریں، کچھ بھی بھیجیں، مقامی خریداری کریں۔",
      "One connected platform for transportation, deliveries, businesses, shopping and everyday services.":"آمدورفت، ترسیل، کاروبار، خریداری اور روزمرہ خدمات کے لیے ایک مربوط پلیٹ فارم۔",
      "First launch: Wari":"ابتدائی آغاز: واری","Create an account or log in":"اکاؤنٹ بنائیں یا لاگ اِن کریں",
      "Create an account or log in to make requests, join as a rider, or manage a business.":"درخواست دینے، رائیڈر کے طور پر شامل ہونے یا کاروبار چلانے کے لیے اکاؤنٹ بنائیں یا لاگ اِن کریں۔",
      "Full name":"پورا نام","Mobile number or email":"موبائل نمبر یا ای میل","Password (minimum 8 characters)":"پاس ورڈ (کم از کم 8 حروف)","Verification code":"تصدیقی کوڈ",
      "New password":"نیا پاس ورڈ","Confirm new password":"نئے پاس ورڈ کی تصدیق کریں","Create account":"اکاؤنٹ بنائیں","Log in":"لاگ اِن","Verify code":"کوڈ کی تصدیق کریں",
      "Forgot password?":"پاس ورڈ بھول گئے؟","Save new password":"نیا پاس ورڈ محفوظ کریں","Log out":"لاگ آؤٹ",
      "You can explore the portals without logging in. Log in to submit requests.":"آپ لاگ اِن کیے بغیر حصے دیکھ سکتے ہیں۔ درخواست دینے کے لیے لاگ اِن کریں۔",
      "Your TAG TAKAL account is active.":"آپ کا ٹیگ تکل اکاؤنٹ فعال ہے۔",
      "Customer":"صارف","Rider":"رائیڈر","Seller / Business":"فروخت کنندہ / کاروبار","Admin":"منتظم",
      "What do you need?":"آپ کو کیا چاہیے؟","Ride":"سواری","Motorcycle or taxi transport":"موٹر سائیکل یا ٹیکسی کی سواری",
      "Delivery":"ترسیل","Send a parcel or item":"پارسل یا چیز بھیجیں","Local shops":"مقامی دکانیں","Request items from a shop":"دکان سے اشیا منگوائیں",
      "Make a request":"درخواست دیں","Your name":"آپ کا نام","Mobile number":"موبائل نمبر","Pickup / current location":"پک اَپ / موجودہ مقام",
      "Destination / delivery address":"منزل / ترسیل کا پتہ","Extra details (optional)":"اضافی تفصیلات (اختیاری)","Submit request":"درخواست جمع کریں",
      "This is a request only. Confirm the fare, availability and rider details before proceeding. No online payment is collected in this pilot.":"یہ صرف درخواست ہے۔ آگے بڑھنے سے پہلے کرایہ، دستیابی اور رائیڈر کی تفصیلات کی تصدیق کریں۔ اس ابتدائی مرحلے میں آن لائن ادائیگی نہیں لی جاتی۔",
      "My requests":"میری درخواستیں","Log in to view your requests.":"اپنی درخواستیں دیکھنے کے لیے لاگ اِن کریں۔","No requests yet.":"ابھی کوئی درخواست نہیں۔",
      "Explore the marketplace":"مارکیٹ دیکھیں","Discover products, businesses and services.":"مصنوعات، کاروبار اور خدمات تلاش کریں۔",
      "Search listings":"اشتہارات تلاش کریں","Search products, shops or services":"مصنوعات، دکانیں یا خدمات تلاش کریں",
      "Category":"قسم","All categories":"تمام اقسام","General retail":"عمومی ریٹیل","Food & restaurants":"کھانا اور ریسٹورنٹس","Groceries":"گروسری","Spare parts":"اسپیئر پارٹس","Vehicles":"گاڑیاں","Property":"جائیداد","Professional services":"پیشہ ورانہ خدمات",
      "Marketplace listings will appear here.":"مارکیٹ کے اشتہارات یہاں نظر آئیں گے۔","My marketplace orders":"میرے مارکیٹ آرڈرز","Log in to view your orders.":"اپنے آرڈرز دیکھنے کے لیے لاگ اِن کریں۔",
      "Rider portal":"رائیڈر پورٹل","Register your interest to join the TAG TAKAL network. Both motorcycles and taxis are supported.":"ٹیگ تکل نیٹ ورک میں شامل ہونے کے لیے اپنی دلچسپی درج کریں۔ موٹر سائیکل اور ٹیکسی دونوں دستیاب ہیں۔",
      "Rider registration":"رائیڈر رجسٹریشن","Operating area":"آپریشن کا علاقہ","Wari":"واری","Dir City":"دیر شہر","Timergara":"تیمرگرہ","Other":"دیگر",
      "Vehicle type":"گاڑی کی قسم","Motorcycle":"موٹر سائیکل","Taxi":"ٹیکسی","Availability":"دستیابی","Available":"دستیاب","Unavailable":"غیر دستیاب","Register interest":"شمولیت کی درخواست دیں",
      "Do not submit CNIC images, licence photos or sensitive documents through this form.":"اس فارم کے ذریعے شناختی کارڈ، لائسنس کی تصاویر یا حساس دستاویزات جمع نہ کریں۔",
      "My rider application":"میری رائیڈر درخواست","Log in to view your rider application.":"اپنی رائیڈر درخواست دیکھنے کے لیے لاگ اِن کریں۔","No rider applications yet.":"ابھی کوئی رائیڈر درخواست نہیں۔",
      "Available requests":"دستیاب درخواستیں","Only approved riders can view and accept pending requests.":"صرف منظور شدہ رائیڈرز زیرِ التوا درخواستیں دیکھ اور قبول کر سکتے ہیں۔",
      "Rider approval is required before requests become available.":"درخواستیں دیکھنے کے لیے رائیڈر کی منظوری ضروری ہے۔",
      "My active journeys":"میرے جاری سفر","Location sharing starts only when you press the button and grant browser permission. You can stop it at any time.":"لوکیشن شیئرنگ صرف بٹن دبانے اور براؤزر کی اجازت دینے کے بعد شروع ہوگی۔ آپ اسے کسی بھی وقت روک سکتے ہیں۔",
      "No active journey.":"کوئی فعال سفر نہیں۔","Seller & Business Portal":"فروخت کنندہ اور کاروباری پورٹل",
      "Register a business, create a digital shopfront and receive customer orders.":"اپنا کاروبار رجسٹر کریں، ڈیجیٹل دکان بنائیں اور صارفین کے آرڈرز وصول کریں۔",
      "Register your business":"اپنا کاروبار رجسٹر کریں","My businesses":"میرے کاروبار","Create a listing":"اشتہار بنائیں","My listings":"میرے اشتہارات","Customer orders":"صارفین کے آرڈرز",
      "Your listings will appear here.":"آپ کے اشتہارات یہاں نظر آئیں گے۔","Your Journey. Your Local Connection.":"آپ کا سفر۔ آپ کا مقامی رابطہ۔",
      "Independent launch platform. Availability depends on local participating riders and businesses.":"آزاد لانچ پلیٹ فارم۔ دستیابی مقامی رائیڈرز اور کاروباروں کی شرکت پر منحصر ہے۔",
      "Administrator access is restricted. Log in with an authorized administrator account to manage requests and approvals. Other portals remain available.":"منتظم کی رسائی محدود ہے۔ درخواستوں اور منظوریوں کے انتظام کے لیے مجاز منتظم اکاؤنٹ سے لاگ اِن کریں۔ دیگر پورٹل دستیاب ہیں۔",
      "Bookings":"بکنگز","Riders":"رائیڈرز","Booking requests":"سواری کی درخواستیں","Rider registrations":"رائیڈر رجسٹریشنز",
      "Business approval requests":"کاروباری منظوری کی درخواستیں","Marketplace listing approvals":"مارکیٹ اشتہارات کی منظوری","Marketplace orders":"مارکیٹ آرڈرز",
      "No approved listings yet.":"ابھی کوئی منظور شدہ اشتہار نہیں۔","No active listings yet.":"ابھی کوئی فعال اشتہار نہیں۔"
    }
  };

  let language = "en";
  const original = new WeakMap();
  const textNodes = () => {
    const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
    const nodes = [];
    while (walker.nextNode()) nodes.push(walker.currentNode);
    return nodes;
  };
  function translateNode(node) {
    const parent = node.parentElement;
    if (!parent || ["SCRIPT","STYLE","TEXTAREA"].includes(parent.tagName)) return;
    const raw = node.nodeValue;
    const trimmed = raw.trim();
    if (!trimmed) return;
    if (!original.has(node)) original.set(node, trimmed);
    const source = original.get(node);
    const translated = dictionaries[language]?.[source];
    const next = translated
      ? raw.replace(trimmed, translated)
      : language === "en" ? raw.replace(trimmed, source) : raw;
    // Avoid writing identical text: the MutationObserver watches characterData.
    if (node.nodeValue !== next) node.nodeValue = next;
  }
  function applyLanguage(next) {
    language = dictionaries[next] ? next : "en";
    document.documentElement.lang = language;
    document.documentElement.dir = language === "en" ? "ltr" : "rtl";
    textNodes().forEach(translateNode);
    document.querySelectorAll("[placeholder]").forEach(el => {
      if (!el.dataset.originalPlaceholder) el.dataset.originalPlaceholder = el.placeholder;
      el.placeholder = language === "en" ? el.dataset.originalPlaceholder :
        (dictionaries[language]?.[el.dataset.originalPlaceholder] || el.dataset.originalPlaceholder);
    });
    document.title = language === "en" ? "TAG TAKAL — Your Journey. Your Local Connection." :
      (language === "ur" ? "ٹیگ تکل — آپ کا سفر، آپ کا مقامی رابطہ" : "ټګ تکل — ستاسو سفر، ستاسو سیمه‌ییزه اړیکه");
    try { localStorage.setItem("tag-takal-language", language); } catch (_) {}
    const picker = document.getElementById("language");
    if (picker && picker.value !== language) picker.value = language;
  }
  document.addEventListener("DOMContentLoaded", () => {
    const picker = document.getElementById("language");
    let saved = "en";
    try { saved = localStorage.getItem("tag-takal-language") || "en"; } catch (_) {}
    if (picker) {
      picker.addEventListener("change", () => applyLanguage(picker.value));
      picker.value = saved;
    }
    applyLanguage(saved);
    const observer = new MutationObserver(records => {
      for (const record of records) {
        if (record.type === "characterData") translateNode(record.target);
        record.addedNodes?.forEach(node => {
          if (node.nodeType === Node.TEXT_NODE) translateNode(node);
          else if (node.nodeType === Node.ELEMENT_NODE) {
            const walker = document.createTreeWalker(node, NodeFilter.SHOW_TEXT);
            while (walker.nextNode()) translateNode(walker.currentNode);
          }
        });
      }
    });
    observer.observe(document.body, {subtree:true,childList:true,characterData:true});
  });
})();