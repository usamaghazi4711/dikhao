function normalizeDigits(e) {
  return String(e)
    .replace(/[۰-۹]/g, (t) => String(t.charCodeAt(0) - 1776))
    .replace(/[٠-٩]/g, (t) => String(t.charCodeAt(0) - 1632));
}
var PHONETIC_KEYS = {
    q: "ق",
    w: "و",
    e: "ع",
    r: "ر",
    t: "ت",
    y: "ے",
    u: "ء",
    i: "ی",
    o: "ہ",
    p: "پ",
    a: "ا",
    s: "س",
    d: "د",
    f: "ف",
    g: "گ",
    h: "ح",
    j: "ج",
    k: "ک",
    l: "ل",
    z: "ز",
    x: "ش",
    c: "چ",
    v: "ط",
    b: "ب",
    n: "ن",
    m: "م",
    Q: "ْ",
    W: "ّ",
    E: "ٰ",
    R: "ڑ",
    T: "ٹ",
    Y: "َ",
    U: "ئ",
    I: "ِ",
    O: "ۃ",
    P: "ُ",
    A: "آ",
    S: "ص",
    D: "ڈ",
    F: "ً",
    G: "غ",
    H: "ھ",
    J: "ض",
    K: "خ",
    Z: "ذ",
    X: "ژ",
    C: "ث",
    V: "ظ",
    N: "ں",
    ",": "،",
    ".": "۔",
    ";": "؛",
    "?": "؟",
    "%": "٪",
  },
  KEY_GUIDE = [
    ["a", "ا"],
    ["A", "آ"],
    ["b", "ب"],
    ["p", "پ"],
    ["t", "ت"],
    ["T", "ٹ"],
    ["C", "ث"],
    ["j", "ج"],
    ["c", "چ"],
    ["h", "ح"],
    ["K", "خ"],
    ["d", "د"],
    ["D", "ڈ"],
    ["Z", "ذ"],
    ["r", "ر"],
    ["R", "ڑ"],
    ["z", "ز"],
    ["X", "ژ"],
    ["s", "س"],
    ["x", "ش"],
    ["S", "ص"],
    ["J", "ض"],
    ["v", "ط"],
    ["V", "ظ"],
    ["e", "ع"],
    ["G", "غ"],
    ["f", "ف"],
    ["q", "ق"],
    ["k", "ک"],
    ["g", "گ"],
    ["l", "ل"],
    ["m", "م"],
    ["n", "ن"],
    ["N", "ں"],
    ["w", "و"],
    ["o", "ہ"],
    ["H", "ھ"],
    ["u", "ء"],
    ["i", "ی"],
    ["y", "ے"],
    ["U", "ئ"],
    ["O", "ۃ"],
    ["Y", "زبر"],
    ["I", "زیر"],
    ["P", "پیش"],
    ["W", "شد"],
    [",", "،"],
    [".", "۔"],
    ["?", "؟"],
  ],
  DICTIONARY_TEXT = `
salam سلام|salaam سلام|assalam السلام|alaikum علیکم|walaikum وعلیکم|assalamualaikum السلام علیکم|aap آپ|ap آپ|tum تم|main میں|mein میں|mai میں|hum ہم|wo وہ|woh وہ|ye یہ|yeh یہ|is اس|us اس|iss اس|uss اس|in ان|un ان|inn ان|unn ان
hai ہے|hain ہیں|he ہے|hay ہے|tha تھا|thi تھی|thay تھے|the تھے|ho ہو|hon ہوں|hoon ہوں|hun ہوں|hua ہوا|hui ہوئی|hue ہوئے|huay ہوئے|hoga ہوگا|hogi ہوگی|honge ہوں گے|hota ہوتا|hoti ہوتی|hote ہوتے|hona ہونا
ka کا|ki کی|ke کے|ko کو|se سے|ne نے|par پر|pe پر|per پر|tak تک|liye لیے|liay لیے|lie لیے|sath ساتھ|saath ساتھ|aur اور|or اور|ya یا|lekin لیکن|magar مگر|kyun کیوں|kyon کیوں|kyunke کیونکہ|kyunki کیونکہ|agar اگر|to تو|toh تو|bhi بھی|hi ہی|nahi نہیں|nahin نہیں|na نہ|mat مت
kya کیا|kia کیا|kaun کون|kon کون|kab کب|kahan کہاں|kaise کیسے|kesay کیسے|kaisa کیسا|kitna کتنا|kitne کتنے|kitni کتنی|jab جب|tab تب|ab اب|abhi ابھی|phir پھر|fir پھر|yahan یہاں|wahan وہاں|idhar ادھر|udhar ادھر|sab سب|kuch کچھ|kuchh کچھ|koi کوئی|har ہر
bohat بہت|bahut بہت|buhat بہت|bht بہت|zyada زیادہ|ziada زیادہ|kam کم|thora تھوڑا|thoda تھوڑا|acha اچھا|accha اچھا|achha اچھا|achi اچھی|achhi اچھی|achay اچھے|achhe اچھے|bura برا|bara بڑا|bada بڑا|bari بڑی|baray بڑے|bare بڑے|chota چھوٹا|choti چھوٹی|chote چھوٹے|naya نیا|nayi نئی|nai نئی|naye نئے|purana پرانا|sahi صحیح|galat غلط|ghalat غلط|theek ٹھیک|thik ٹھیک
mera میرا|meri میری|mere میرے|tera تیرا|teri تیری|tere تیرے|hamara ہمارا|hamari ہماری|hamare ہمارے|tumhara تمہارا|tumhari تمہاری|tumhare تمہارے|apna اپنا|apni اپنی|apne اپنے|iska اس کا|uska اس کا|inka ان کا|unka ان کا|iski اس کی|uski اس کی|unki ان کی|inki ان کی
karna کرنا|karo کرو|karein کریں|karen کریں|kar کر|kiya کیا|karta کرتا|karti کرتی|karte کرتے|karenge کریں گے|jana جانا|jao جاؤ|jayen جائیں|jaen جائیں|gaya گیا|gayi گئی|gai گئی|gaye گئے|aana آنا|ana آنا|aao آؤ|aaye آئے|aye آئے|aya آیا|aaya آیا|aayi آئی|ayi آئی
dena دینا|do دو|diya دیا|dia دیا|dein دیں|den دیں|lena لینا|lo لو|liya لیا|lia لیا|dekho دیکھو|dekhna دیکھنا|dekhen دیکھیں|dekhain دیکھیں|dekha دیکھا|suno سنو|sunna سننا|suna سنا|parho پڑھو|parhna پڑھنا|padho پڑھو|padhna پڑھنا|parha پڑھا|likho لکھو|likhna لکھنا|likha لکھا|likhen لکھیں
bolo بولو|bolna بولنا|bola بولا|samjho سمجھو|samajh سمجھ|samjhna سمجھنا|samjha سمجھا|sochna سوچنا|socho سوچو|chalo چلو|chalna چلنا|chala چلا|ruko رکو|baitho بیٹھو|khana کھانا|peena پینا|pina پینا|pani پانی|paani پانی|sakta سکتا|sakti سکتی|sakte سکتے|chahiye چاہیے|chahye چاہیے|chahta چاہتا|chahti چاہتی|chahte چاہتے
raha رہا|rahi رہی|rahe رہے|rehna رہنا|milna ملنا|mila ملا|mil مل|banana بنانا|banaya بنایا|bana بنا|banao بناؤ|batana بتانا|batao بتاؤ|bataya بتایا|sikhna سیکھنا|seekhna سیکھنا|seekho سیکھو|sikhana سکھانا|padhana پڑھانا|parhana پڑھانا|poochna پوچھنا|pochna پوچھنا|poocho پوچھو
sawal سوال|sawaal سوال|jawab جواب|jawaab جواب|sawalat سوالات|shukriya شکریہ|shukria شکریہ|meherbani مہربانی|maaf معاف|maafi معافی|khuda خدا|allah اللہ|bismillah بسم اللہ|inshallah ان شاء اللہ|inshaallah ان شاء اللہ|mashallah ماشاء اللہ|mashaallah ماشاء اللہ|alhamdulillah الحمد للہ|subhanallah سبحان اللہ|jazakallah جزاک اللہ|ameen آمین|amin آمین
nabi نبی|rasool رسول|rasul رسول|quran قرآن|hadees حدیث|hadith حدیث|namaz نماز|roza روزہ|zakat زکوٰۃ|hajj حج|masjid مسجد|imam امام|jumma جمعہ|juma جمعہ|jummah جمعہ|bayan بیان|dua دعا|deen دین|islam اسلام|musalman مسلمان|iman ایمان|eman ایمان|ramzan رمضان|eid عید|sunnat سنت|sunnah سنت|ummat امت|sahaba صحابہ|sahabi صحابی
ayat آیت|surah سورۃ|surat سورت|sura سورۃ|tafseer تفسیر|tarjuma ترجمہ|tarjama ترجمہ|ilm علم|aalim عالم|alim عالم|madrasa مدرسہ|madrassa مدرسہ|ustad استاد|ustaad استاد|ustani استانی|seerat سیرت|akhlaq اخلاق|ibadat عبادت|jannat جنت|taqwa تقویٰ|hafiz حافظ
pakistan پاکستان|pakistani پاکستانی|urdu اردو|english انگریزی|angrezi انگریزی|lahore لاہور|karachi کراچی|islamabad اسلام آباد|rawalpindi راولپنڈی|peshawar پشاور|quetta کوئٹہ|multan ملتان|faisalabad فیصل آباد|punjab پنجاب|sindh سندھ|balochistan بلوچستان|quaid قائد|azam اعظم|iqbal اقبال|jinnah جناح|qaum قوم|mulk ملک|watan وطن|azadi آزادی|hukumat حکومت|awam عوام|tareekh تاریخ|tarikh تاریخ
school اسکول|class کلاس|kitab کتاب|kitaab کتاب|kitabein کتابیں|kitaben کتابیں|sabaq سبق|sabak سبق|imtihan امتحان|imtihaan امتحان|test ٹیسٹ|talib طالب|talba طلبہ|taleem تعلیم|talim تعلیم|bachay بچے|bache بچے|bacha بچہ|bachcha بچہ|bachi بچی|bachon بچوں|bacho بچو|parhai پڑھائی|padhai پڑھائی|mazmoon مضمون|mazmun مضمون
science سائنس|riyazi ریاضی|hisab حساب|jughrafia جغرافیہ|computer کمپیوٹر|mobile موبائل|internet انٹرنیٹ|slide سلائیڈ|presentation پریزنٹیشن|pesh پیش|peshkash پیشکش|dikhao دکھاؤ|mashq مشق|safha صفحہ|hissa حصہ|baab باب|unwan عنوان|unwaan عنوان|fehrist فہرست|khulasa خلاصہ|misal مثال|misaal مثال|maslan مثلاً|yani یعنی|yaani یعنی
din دن|raat رات|rat رات|subah صبح|subha صبح|shaam شام|sham شام|dopahar دوپہر|aaj آج|aj آج|kal کل|parson پرسوں|waqt وقت|saal سال|sal سال|mahina مہینہ|hafta ہفتہ|ghanta گھنٹہ|minute منٹ|pehla پہلا|pehle پہلے|pehli پہلی|dusra دوسرا|doosra دوسرا|dusri دوسری|doosri دوسری|teesra تیسرا|tisra تیسرا|akhir آخر|aakhir آخر|akhri آخری|aakhri آخری|shuru شروع|khatam ختم
ek ایک|aik ایک|teen تین|char چار|chaar چار|paanch پانچ|panch پانچ|chhe چھ|che چھ|saat سات|aath آٹھ|nau نو|das دس|sau سو|hazar ہزار|hazaar ہزار|lakh لاکھ|crore کروڑ|karor کروڑ
ghar گھر|dost دوست|dosto دوستو|doston دوستوں|bhai بھائی|behan بہن|bahan بہن|ammi امی|abbu ابو|ami امی|abu ابو|maa ماں|baap باپ|beta بیٹا|beti بیٹی|log لوگ|logon لوگوں|logo لوگو|insan انسان|insaan انسان|aadmi آدمی|admi آدمی|aurat عورت|larka لڑکا|larki لڑکی|ladka لڑکا|ladki لڑکی|dunya دنیا|duniya دنیا|zindagi زندگی
dil دل|pyar پیار|mohabbat محبت|khushi خوشی|khush خوش|gham غم|dukh دکھ|sukoon سکون|aman امن|sach سچ|jhoot جھوٹ|izzat عزت|adab ادب|tameez تمیز|kaam کام|naukri نوکری|karobar کاروبار|karobaar کاروبار|dukan دکان|dukaan دکان|qeemat قیمت|keemat قیمت|rupay روپے|rupaye روپے|rupees روپے|paisa پیسہ|paise پیسے|sasta سستا|mehnga مہنگا|mehenga مہنگا|khareed خرید|bechna بیچنا|faida فائدہ|nuqsan نقصان|nuksan نقصان|menu مینو
shadi شادی|shaadi شادی|walima ولیمہ|mehndi مہندی|baraat بارات|barat بارات|dawat دعوت|mubarak مبارک|mubarakbad مبارکباد|aamdeed آمدید|amdeed آمدید|chai چائے|roti روٹی|chawal چاول|gosht گوشت|sabzi سبزی|phal پھل|doodh دودھ|sehat صحت|mareez مریض|doctor ڈاکٹر|dawa دوا
khoobsurat خوبصورت|khubsurat خوبصورت|khobsurat خوبصورت|zaroorat ضرورت|zarurat ضرورت|mutabiq مطابق|tamam تمام|saray سارے|sare سارے|sari ساری|sara سارا|pura پورا|poora پورا|puri پوری|aadha آدھا|adha آدھا|mukammal مکمل|saaf صاف|safai صفائی|hifazat حفاظت|jamat جماعت|jamaat جماعت|darja درجہ|number نمبر|nisab نصاب|kaghaz کاغذ|qalam قلم|takhti تختی|board بورڈ|jawabat جوابات|durust درست|haqeeqat حقیقت|tasveer تصویر|tasweer تصویر|naqsha نقشہ|rang رنگ|hara ہرا|sabz سبز|safed سفید|laal لال|surkh سرخ|neela نیلا|peela پیلا|kala کالا|kaala کالا
darakht درخت|paudha پودا|phool پھول|zameen زمین|aasman آسمان|asman آسمان|suraj سورج|sooraj سورج|chand چاند|sitara ستارہ|sitare ستارے|hawa ہوا|aag آگ|mitti مٹی|samandar سمندر|darya دریا|pahar پہاڑ|shehar شہر|sheher شہر|gaon گاؤں|gaaon گاؤں|sarak سڑک|sadak سڑک|gari گاڑی|gaari گاڑی|janwar جانور|parinda پرندہ|machli مچھلی|khidmat خدمت|ehsas احساس|ehsaas احساس|fikr فکر|khayal خیال|khyal خیال|soch سوچ|irada ارادہ|taraqqi ترقی|tarakki ترقی|maeeshat معیشت|siyasat سیاست|qanoon قانون|haq حق|huqooq حقوق|farz فرض|faraiz فرائض|zimmedari ذمہ داری|zimmedar ذمہ دار
mulazim ملازم|idara ادارہ|company کمپنی|daftar دفتر|report رپورٹ|mansooba منصوبہ|hadaf ہدف|nataij نتائج|faisla فیصلہ|mashwara مشورہ|ijlas اجلاس|meeting میٹنگ|gahak گاہک|maal مال|saman سامان|samaan سامان|discount ڈسکاؤنٹ|offer آفر|mazedar مزیدار|lazeez لذیذ|biryani بریانی|karahi کڑاہی|nihari نہاری|haleem حلیم|samosa سموسہ|pakora پکوڑا|lassi لسی|mithai مٹھائی|cake کیک|khwab خواب|khuwab خواب|khwahish خواہش|sehatmand صحت مند|kahani کہانی|kahaniyan کہانیاں|nazm نظم|ghazal غزل|shayar شاعر|shair شاعر|mazhab مذہب|tehzeeb تہذیب|saqafat ثقافت|zuban زبان|zaban زبان|lafz لفظ|alfaz الفاظ|jumla جملہ|harf حرف|huroof حروف
tahreer تحریر|poocha پوچھا|pucha پوچھا|puchna پوچھنا|wala والا|wali والی|wale والے|walay والے|walon والوں|walo والو|deta دیتا|deti دیتی|dete دیتے|dega دے گا|degi دے گی|denge دیں گے|leta لیتا|leti لیتی|lete لیتے|lega لے گا|legi لے گی|lenge لیں گے|doon دوں|loon لوں|aankh آنکھ|aankhen آنکھیں|bhookh بھوک|sukh سکھ|khilona کھلونا|khilone کھلونے|ghoomna گھومنا|ghoda گھوڑا|ghora گھوڑا|ghee گھی|ghaas گھاس|ghabrana گھبرانا|ghante گھنٹے|thanda ٹھنڈا|thandi ٹھنڈی|jaan جان|makaan مکان|makan مکان|junoon جنون|yaqeen یقین|yakeen یقین|behtareen بہترین|behtar بہتر|sutoon ستون|akhbar اخبار|mukhtalif مختلف|sakht سخت|takht تخت|tehreer تحریر|taqreer تقریر|takreer تقریر|mozu موضوع|mauzoo موضوع|maloomat معلومات|malumat معلومات|tafseel تفصیل|wazahat وضاحت|tareef تعریف|ahmiyat اہمیت|fawaid فوائد|nuqsanat نقصانات|wajah وجہ|wajuhat وجوہات|asar اثر|asraat اثرات|tajurba تجربہ|tajruba تجربہ|haan ہاں|han ہاں|ji جی|jee جی|bas بس|sirf صرف|zaroor ضرور|zarur ضرور|zaroori ضروری|mumkin ممکن|asaan آسان|aasan آسان|mushkil مشکل|khas خاص|khaas خاص|aam عام|naam نام|nam نام|kaha کہا|kehna کہنا|keh کہہ|kahte کہتے|kehte کہتے|bat بات|baat بات|baatein باتیں|baaten باتیں|cheez چیز|chiz چیز|cheezen چیزیں|tarah طرح|tareeqa طریقہ|tariqa طریقہ|maqsad مقصد|nateeja نتیجہ|natija نتیجہ
ahem اہم|aham اہم|khud خود|baad بعد|qareeb قریب|door دور|dur دور|andar اندر|bahar باہر|upar اوپر|oopar اوپر|neeche نیچے|niche نیچے|aage آگے|agay آگے|peeche پیچھے|piche پیچھے|saamne سامنے|samne سامنے|beech بیچ|darmiyan درمیان|masla مسئلہ|masail مسائل|hal حل|koshish کوشش|mehnat محنت|kamyabi کامیابی|kamiyabi کامیابی|kamyab کامیاب|umeed امید|sabr صبر|shukar شکر|shukr شکر
`,
  DICTIONARY = new Map();
for (let e of DICTIONARY_TEXT.trim().split(`
`))
  for (let t of e.split("|")) {
    let n = t.indexOf(" ");
    n > 0 && DICTIONARY.set(t.slice(0, n).trim(), t.slice(n + 1).trim());
  }
var DIGRAPHS = {
    kh: "خ",
    gh: "غ",
    sh: "ش",
    ch: "چ",
    zh: "ژ",
    th: "تھ",
    ph: "پھ",
    bh: "بھ",
    dh: "دھ",
    jh: "جھ",
    rh: "ڑھ",
  },
  CONSONANTS = {
    b: "ب",
    p: "پ",
    t: "ت",
    j: "ج",
    c: "ک",
    d: "د",
    r: "ر",
    z: "ز",
    s: "س",
    f: "ف",
    q: "ق",
    k: "ک",
    g: "گ",
    l: "ل",
    m: "م",
    n: "ن",
    w: "و",
    v: "و",
    y: "ی",
    h: "ہ",
    x: "کس",
  },
  RETROFLEX = {
    T: "ٹ",
    D: "ڈ",
    R: "ڑ",
  },
  NASAL_VOWELS = new Set(["ai", "ei", "ay", "ey", "e", "o", "au"]);
function tokenizeRoman(e) {
  let t = [],
    n = 0;
  for (; n < e.length;) {
    let a = e[n],
      i = a.toLowerCase();
    if ("aeiou".includes(i)) {
      let s = n;
      for (; s < e.length && "aeiou".includes(e[s].toLowerCase());) s++;
      (t.push({
        v: e.slice(n, s).toLowerCase(),
      }),
        (n = s));
      continue;
    }
    if (RETROFLEX[a]) {
      let s = RETROFLEX[a];
      (e[n + 1] === "h" && ((s += "ھ"), n++),
        t.push({
          c: s,
        }),
        n++);
      continue;
    }
    let o = e.slice(n, n + 2).toLowerCase();
    if (e.slice(n, n + 3).toLowerCase() === "chh") {
      (t.push({
        c: "چھ",
      }),
        (n += 3));
      continue;
    }
    if (DIGRAPHS[o]) {
      (t.push({
        c: DIGRAPHS[o],
      }),
        (n += 2));
      continue;
    }
    if (CONSONANTS[i]) {
      if (t.length && t[t.length - 1].raw === i) {
        n++;
        continue;
      }
      (t.push({
        c: CONSONANTS[i],
        raw: i,
      }),
        n++);
      continue;
    }
    (t.push({
      c: a,
    }),
      n++);
  }
  return t;
}
var VOWEL_START = {
    a: "ا",
    aa: "آ",
    i: "ا",
    ee: "ای",
    ii: "ای",
    e: "ای",
    ai: "ای",
    ay: "اے",
    ae: "اے",
    u: "ا",
    oo: "او",
    o: "او",
    au: "او",
    ou: "او",
  },
  VOWEL_MID = {
    a: "",
    aa: "ا",
    i: "",
    ee: "ی",
    ii: "ی",
    e: "ی",
    ai: "ی",
    ay: "ی",
    ae: "ی",
    ei: "ی",
    ey: "ی",
    u: "",
    oo: "و",
    o: "و",
    au: "و",
    ou: "و",
    ia: "یا",
    ua: "وا",
    ui: "وئی",
    ue: "وئے",
    ao: "اؤ",
    io: "یو",
    ea: "یا",
    oa: "وا",
  },
  VOWEL_END = {
    a: "ا",
    aa: "ا",
    i: "ی",
    ee: "ی",
    ii: "ی",
    e: "ے",
    ai: "ے",
    ay: "ے",
    ae: "ے",
    ei: "ے",
    ey: "ے",
    o: "و",
    oo: "و",
    u: "و",
    au: "و",
    ou: "و",
    ia: "یا",
    ua: "وا",
    ui: "وئی",
    ue: "وئے",
    ao: "اؤ",
    io: "یو",
    eo: "یو",
    oi: "وئی",
  };
function spellRoman(e) {
  let t = tokenizeRoman(e),
    n = t.map((o, s) => (o.v ? s : -1)).filter((o) => o >= 0),
    a = n[n.length - 1],
    i = "";
  return (
    t.forEach((o, s) => {
      var d, u, h;
      if (o.c) {
        let f = s === t.length - 1,
          p = t[s - 1];
        if (f && o.c === "ن" && p && p.v && NASAL_VOWELS.has(p.v) && t.length > 2) {
          i += "ں";
          return;
        }
        i += o.c;
        return;
      }
      let c = o.v;
      if (s === 0) {
        i += (d = VOWEL_START[c]) != null ? d : "ا" + (VOWEL_MID[c] || "");
        return;
      }
      if (s === t.length - 1) {
        i += (u = VOWEL_END[c]) != null ? u : VOWEL_MID[c] || "";
        return;
      }
      if (c === "a" && s === a && s === t.length - 2 && n.length >= 2) {
        i += "ا";
        return;
      }
      i += (h = VOWEL_MID[c]) != null ? h : "";
    }),
    i
  );
}
var VERB_STEMS_TEXT =
    "kar کر|ho ہو|ja جا|jaa جا|aa آ|kha کھا|parh پڑھ|padh پڑھ|likh لکھ|dekh دیکھ|sun سن|bol بول|samajh سمجھ|samjh سمجھ|soch سوچ|chal چل|ruk رک|baith بیٹھ|uth اٹھ|khel کھیل|khul کھل|khol کھول|mil مل|rakh رکھ|sikh سیکھ|seekh سیکھ|sikha سکھا|bana بنا|bata بتا|padha پڑھا|parha پڑھا|dikha دکھا|sak سک|chah چاہ|reh رہ|rah رہ|keh کہ|kah کہ|pooch پوچھ|puch پوچھ|bech بیچ|khareed خرید|jeet جیت|haar ہار|bhool بھول|bhej بھیج|bula بلا|jaan جان|maan مان|pahunch پہنچ|pohanch پہنچ|nikal نکل|nikaal نکال|daal ڈال|utar اتر|gir گر|gira گرا|toot ٹوٹ|tor توڑ|jor جوڑ|ban بن|bach بچ|dhoond ڈھونڈ|pakar پکڑ|pakad پکڑ|bhaag بھاگ|daur دوڑ|saja سجا|sun سن|suna سنا|samjha سمجھا|lag لگ|laga لگا|jal جل|jala جلا|parhe پڑھے",
  VERB_STEMS = new Map(VERB_STEMS_TEXT.split("|").map((e) => e.split(" "))),
  VERB_ENDINGS = [
    ["enge", "یں گے"],
    ["ainge", "یں گے"],
    ["unga", "وں گا"],
    ["ungi", "وں گی"],
    ["egi", "ے گی"],
    ["ega", "ے گا"],
    ["oge", "و گے"],
    ["ogi", "و گی"],
    ["ein", "یں"],
    ["oon", "وں"],
    ["iye", "یے"],
    ["na", "نا"],
    ["ne", "نے"],
    ["ni", "نی"],
    ["ta", "تا"],
    ["te", "تے"],
    ["ti", "تی"],
    ["en", "یں"],
    ["o", "و"],
    ["a", "ا"],
    ["i", "ی"],
    ["e", "ے"],
  ],
  VERB_ENDINGS_AFTER_VOWEL = [
    ["yenge", "ئیں گے"],
    ["yega", "ئے گا"],
    ["yegi", "ئے گی"],
    ["enge", "ئیں گے"],
    ["unga", "ؤں گا"],
    ["ungi", "ؤں گی"],
    ["ega", "ئے گا"],
    ["egi", "ئے گی"],
    ["oge", "ؤ گے"],
    ["ogi", "ؤ گی"],
    ["ein", "ئیں"],
    ["yen", "ئیں"],
    ["oon", "ؤں"],
    ["na", "نا"],
    ["ne", "نے"],
    ["ni", "نی"],
    ["ta", "تا"],
    ["te", "تے"],
    ["ti", "تی"],
    ["ya", "یا"],
    ["yi", "ئی"],
    ["ye", "ئے"],
    ["en", "ئیں"],
    ["o", "ؤ"],
    ["e", "ئے"],
  ];
function conjugate(e) {
  for (let t = Math.min(5, e.length - 2); t >= 1; t--) {
    let n = e.slice(0, -t),
      a = e.slice(-t),
      i = VERB_STEMS.get(n);
    if (!i) continue;
    let s = (/[اوآ]$/.test(i) ? VERB_ENDINGS_AFTER_VOWEL : VERB_ENDINGS).find(([c]) => c === a);
    if (s) return i + s[1];
  }
  return null;
}
function romanToUrdu(e) {
  if (!e || !/[a-zA-Z]/.test(e)) return e;
  let t = e.toLowerCase();
  if (DICTIONARY.has(t)) return DICTIONARY.get(t);
  if (VERB_STEMS.has(t)) return VERB_STEMS.get(t);
  let n = conjugate(t);
  if (n) return n;
  for (let [a, i] of [
    ["on", "وں"],
    ["ein", "یں"],
    ["en", "یں"],
  ])
    if (t.length > a.length + 2 && t.endsWith(a)) {
      let o = t.slice(0, -a.length);
      if (DICTIONARY.has(o)) return DICTIONARY.get(o).replace(/[ہا]$/, "") + i;
    }
  return spellRoman(e);
}

export { KEY_GUIDE, PHONETIC_KEYS, normalizeDigits, romanToUrdu };
