import { QUICK_FILLS } from "./config";

export type ChipLanguage = "en" | "es" | "fr" | "ar" | "zh" | "so" | "ti" | "pa";

/**
 * Quick-reply chips per language, in the same order as the English set. The label is also the text sent.
 * Numbers (37.5, 2) stay as ASCII digits so the server's temperature parsing still works.
 *
 * NOTE: every non-English bank below is machine-written and has NOT been checked by a native speaker
 * or clinician. Have it reviewed before showing it to real patients.
 */
const BANKS: Record<ChipLanguage, readonly string[]> = {
  en: QUICK_FILLS,
  es: [
    "¿Puedo ducharme con mis puntos?",
    "Mi temperatura es 37.5, tomé Tylenol hace 2 horas y mi dolor está empeorando",
    "Tengo dolor en el pecho y me falta el aire",
  ],
  fr: [
    "Est-ce que je peux me doucher avec mes points de suture ?",
    "Ma température est de 37.5, j'ai pris du Tylenol il y a 2 heures et ma douleur s'aggrave",
    "J'ai une douleur à la poitrine et je suis essoufflée",
  ],
  ar: [
    "هل يمكنني الاستحمام مع الغرز؟",
    "حرارتي 37.5، تناولت تايلينول قبل 2 ساعة والألم يزداد سوءًا",
    "أعاني من ألم في الصدر وضيق في التنفس",
  ],
  zh: [
    "我有缝线，可以洗澡吗？",
    "我的体温是37.5，我2小时前吃了泰诺，疼痛越来越严重",
    "我胸痛，呼吸困难",
  ],
  so: [
    "Ma qubeysan karaa anigoo tolmo leh?",
    "Heerkulkaygu waa 37.5, waxaan qaatay Tylenol 2 saac ka hor, xanuunkuna wuu sii kordhayaa",
    "Laabta ayaa i xanuunaysa, neeftuna way i qabatay",
  ],
  ti: [
    "ምስ ስፌተይ ክሕጸብ ይኽእልዶ?",
    "ሙቐት ሰብነተይ 37.5 እዩ፣ ቅድሚ 2 ሰዓት Tylenol ወሲደ፣ ቃንዛይ ድማ እናበኣሰ እዩ",
    "ናይ ኣፍልቢ ቃንዛን ሕጽረት ትንፋስን ኣለኒ",
  ],
  pa: [
    "ਕੀ ਮੈਂ ਟਾਂਕਿਆਂ ਨਾਲ ਨਹਾ ਸਕਦੀ ਹਾਂ?",
    "ਮੇਰਾ ਤਾਪਮਾਨ 37.5 ਹੈ, ਮੈਂ 2 ਘੰਟੇ ਪਹਿਲਾਂ ਟਾਇਲੇਨੋਲ ਲਈ ਸੀ ਅਤੇ ਮੇਰਾ ਦਰਦ ਵੱਧ ਰਿਹਾ ਹੈ",
    "ਮੈਨੂੰ ਛਾਤੀ ਵਿੱਚ ਦਰਦ ਹੈ ਅਤੇ ਸਾਹ ਲੈਣ ਵਿੱਚ ਤਕਲੀਫ਼ ਹੈ",
  ],
};

/** Server `language_pref` values (names or codes) mapped to a chip bank. */
const ALIASES: Record<string, ChipLanguage> = {
  en: "en", english: "en",
  es: "es", spanish: "es", "español": "es",
  fr: "fr", french: "fr", "français": "fr",
  ar: "ar", arabic: "ar",
  zh: "zh", mandarin: "zh", chinese: "zh",
  so: "so", somali: "so",
  ti: "ti", tigrinya: "ti",
  pa: "pa", punjabi: "pa",
};

/**
 * The language the patient chose in the chat, from the server's `language_pref`.
 * Anything else ("not set", missing, an unsupported language) falls back to English.
 */
export function chipLanguage(languagePref: unknown): ChipLanguage {
  if (typeof languagePref !== "string") return "en";
  return ALIASES[languagePref.trim().toLowerCase()] ?? "en";
}

export function quickFillsFor(languagePref: unknown): readonly string[] {
  return BANKS[chipLanguage(languagePref)];
}
