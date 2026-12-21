export const strings = {
  en: {
    appTitle: "Skillstopia",
    tagline: "Learn a skill, take the assessment, earn a free certificate.",
    skills: "Skills",
    paths: "Learning paths",
    assessments: "Assessments",
    start: "Start assessment",
    submit: "Submit answers",
    yourName: "Your name",
    score: "Score",
    passed: "Passed",
    failed: "Not passed yet",
    certificate: "Certificate",
    certificateCode: "Certificate code",
    verify: "Verify a certificate",
    verifyPlaceholder: "Enter a certificate code",
    valid: "This certificate is valid.",
    invalid: "No certificate matches that code.",
    language: "العربية",
    close: "Close",
    questions: "questions",
  },
  ar: {
    appTitle: "سكيلزتوبيا",
    tagline: "اتعلّم مهارة، خُد الاختبار، واحصل على شهادة مجانية.",
    skills: "المهارات",
    paths: "مسارات التعلّم",
    assessments: "الاختبارات",
    start: "ابدأ الاختبار",
    submit: "إرسال الإجابات",
    yourName: "اسمك",
    score: "النتيجة",
    passed: "ناجح",
    failed: "لم تنجح بعد",
    certificate: "الشهادة",
    certificateCode: "كود الشهادة",
    verify: "تحقّق من شهادة",
    verifyPlaceholder: "اكتب كود الشهادة",
    valid: "الشهادة صحيحة.",
    invalid: "لا توجد شهادة بهذا الكود.",
    language: "English",
    close: "إغلاق",
    questions: "أسئلة",
  },
};

export function t(locale, key) {
  return strings[locale]?.[key] ?? strings.en[key] ?? key;
}

export function missingKeys(locale) {
  const base = Object.keys(strings.en);
  const other = new Set(Object.keys(strings[locale] ?? {}));
  return base.filter((k) => !other.has(k));
}
