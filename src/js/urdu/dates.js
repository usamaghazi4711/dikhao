var MONTHS_UR = [
    "جنوری",
    "فروری",
    "مارچ",
    "اپریل",
    "مئی",
    "جون",
    "جولائی",
    "اگست",
    "ستمبر",
    "اکتوبر",
    "نومبر",
    "دسمبر",
  ],
  DAYS_UR = ["اتوار", "پیر", "منگل", "بدھ", "جمعرات", "جمعہ", "ہفتہ"],
  HIJRI_MONTHS = [
    "محرم",
    "صفر",
    "ربیع الاول",
    "ربیع الثانی",
    "جمادی الاول",
    "جمادی الثانی",
    "رجب",
    "شعبان",
    "رمضان",
    "شوال",
    "ذوالقعدہ",
    "ذوالحجہ",
  ];
function urduDate(e = new Date()) {
  return `${DAYS_UR[e.getDay()]}، ${e.getDate()} ${MONTHS_UR[e.getMonth()]} ${e.getFullYear()}`;
}
function englishDate(e = new Date()) {
  return e.toLocaleDateString("en-GB", {
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
  });
}
function hijriDate(e = new Date()) {
  try {
    let t = new Intl.DateTimeFormat("en-u-ca-islamic-umalqura-nu-latn", {
        day: "numeric",
        month: "numeric",
        year: "numeric",
      }).formatToParts(e),
      n = (s) => parseInt((t.find((c) => c.type === s) || {}).value, 10),
      a = n("day"),
      i = n("month"),
      o = n("year");
    return !a || !i || !o ? null : `${a} ${HIJRI_MONTHS[i - 1]} ${o} ہجری`;
  } catch {
    return null;
  }
}
var SYMBOLS = [
  ["ﷺ", "صلی اللہ علیہ وسلم"],
  ["ؐ", "چھوٹا ص"],
  ["ؓ", "رضی اللہ عنہ"],
  ["ؒ", "رحمۃ اللہ علیہ"],
  ["ؑ", "علیہ السلام"],
  ["ﷻ", "جل جلالہ"],
  ["﷽", "بسم اللہ"],
  ["۝", "آیت کا نشان"],
  ["۞", "رُبع"],
  ["﴾", "قوس"],
  ["﴿", "قوس"],
  ["،", "سکتہ"],
  ["۔", "ختمہ"],
  ["؟", "سوالیہ"],
  ["؛", "وقفہ"],
  ["٪", "فیصد"],
  ["«", "واوین"],
  ["»", "واوین"],
  ["₨", "روپیہ"],
  ["✓", "درست"],
  ["✗", "غلط"],
  ["★", "ستارہ"],
  ["●", "نقطہ"],
  ["◆", "ہیرا"],
  ["→", "تیر"],
  ["←", "تیر"],
  ["↑", "تیر"],
  ["↓", "تیر"],
];

export { SYMBOLS, englishDate, hijriDate, urduDate };
