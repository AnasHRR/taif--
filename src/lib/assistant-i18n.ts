import type { AssistantErrorCode, AssistantLanguage } from "@/lib/ai/contract";

export interface AssistantDictionary {
  title: string;
  subtitle: string;
  online: string;
  clear: string;
  close: string;
  send: string;
  placeholder: string;
  privacy: string;
  welcome: string;
  suggestions: string[];
  typing: string;
  addToLibrary: string;
  inLibrary: string;
  details: string;
  available: string;
  unavailable: string;
  retry: string;
  languageLabel: string;
  errorPrefix: string;
}

const dictionaries: Record<Exclude<AssistantLanguage, "auto">, AssistantDictionary> = {
  ar: {
    title: "مساعد طيف",
    subtitle: "دليلك الذكي بين رفوف المكتبة",
    online: "متصل الآن",
    clear: "محادثة جديدة",
    close: "إغلاق المساعد",
    send: "إرسال",
    placeholder: "اسأل عن كتاب، مؤلف، أو اطلب اقتراحاً…",
    privacy: "الأسعار والتوفر من كتالوج طيف المحدّث. المساعد قد يخطئ أحياناً.",
    welcome: "مرحباً، أنا مساعد طيف. أخبرني بما تحب قراءته وسأختار لك كتباً من رفوفنا الحقيقية.",
    suggestions: [
      "اقترح لي رواية مشوقة",
      "ما الكتب الأقل من 100 درهم؟",
      "أريد كتاباً في تطوير الذات",
    ],
    typing: "يكتب…",
    addToLibrary: "أضف إلى مكتبتي",
    inLibrary: "في مكتبتك",
    details: "التفاصيل",
    available: "متوفر",
    unavailable: "غير متوفر",
    retry: "إعادة المحاولة",
    languageLabel: "لغة المساعد",
    errorPrefix: "تعذّر إكمال الطلب",
  },
  darija: {
    title: "مساعد طيف",
    subtitle: "الدليل الذكي ديالك فالمكتبة",
    online: "متصل دابا",
    clear: "محادثة جديدة",
    close: "سد المساعد",
    send: "صيفط",
    placeholder: "سول على كتاب، مؤلف، ولا طلب اقتراح…",
    privacy: "الأثمنة والتوفر من كتالوج طيف. المساعد يقدر يغلط شي مرات.",
    welcome: "أهلا، أنا مساعد طيف. گول ليا شنو كيعجبك تقرا وغنختار ليك كتب من الرفوف ديالنا.",
    suggestions: [
      "بغيت شي رواية مشوقة",
      "شنو كاين تحت 100 درهم؟",
      "بغيت كتاب فالتنمية الذاتية",
    ],
    typing: "كيكتب…",
    addToLibrary: "زيد للمكتبة ديالي",
    inLibrary: "فالمكتبة ديالك",
    details: "التفاصيل",
    available: "متوفر",
    unavailable: "ماكاينش",
    retry: "عاود المحاولة",
    languageLabel: "لغة المساعد",
    errorPrefix: "ما قدرناش نكملو الطلب",
  },
  fr: {
    title: "Assistant Taif",
    subtitle: "Votre guide intelligent dans la librairie",
    online: "En ligne",
    clear: "Nouvelle conversation",
    close: "Fermer l'assistant",
    send: "Envoyer",
    placeholder: "Posez une question sur un livre, un auteur, ou demandez une recommandation…",
    privacy: "Prix et disponibilité issus du catalogue Taif. L'assistant peut se tromper.",
    welcome: "Bonjour, je suis l'assistant Taif. Dites-moi ce que vous aimez lire et je choisirai des livres de notre catalogue.",
    suggestions: [
      "Conseillez-moi un roman captivant",
      "Quels livres coûtent moins de 100 DH ?",
      "Un livre de développement personnel",
    ],
    typing: "Écrit…",
    addToLibrary: "Ajouter à ma bibliothèque",
    inLibrary: "Dans votre bibliothèque",
    details: "Détails",
    available: "Disponible",
    unavailable: "Épuisé",
    retry: "Réessayer",
    languageLabel: "Langue de l'assistant",
    errorPrefix: "Impossible de terminer la demande",
  },
  en: {
    title: "Taif Assistant",
    subtitle: "Your smart guide through the bookstore",
    online: "Online",
    clear: "New chat",
    close: "Close assistant",
    send: "Send",
    placeholder: "Ask about a book, an author, or request a recommendation…",
    privacy: "Prices and availability come from the Taif catalogue. The assistant can make mistakes.",
    welcome: "Hello, I'm the Taif assistant. Tell me what you enjoy reading and I'll choose books from our real shelves.",
    suggestions: [
      "Recommend a gripping novel",
      "Which books are under 100 DH?",
      "I want a self-development book",
    ],
    typing: "Typing…",
    addToLibrary: "Add to My Library",
    inLibrary: "In your library",
    details: "Details",
    available: "Available",
    unavailable: "Unavailable",
    retry: "Try again",
    languageLabel: "Assistant language",
    errorPrefix: "Couldn't complete the request",
  },
};

const errorMessages: Record<Exclude<AssistantLanguage, "auto">, Record<AssistantErrorCode, string>> = {
  ar: {
    invalid_request: "لم أفهم الطلب. جرّب إعادة صياغته.",
    payload_too_large: "الرسالة طويلة جداً. اختصرها قليلاً.",
    rate_limited: "وصلت للحد الأقصى من الرسائل مؤقتاً. انتظر قليلاً ثم أعد المحاولة.",
    not_configured: "المساعد غير مفعّل على هذا الموقع حالياً. جرّب لاحقاً أو تواصل معنا عبر واتساب.",
    forbidden: "تعذّر قبول الطلب من هذا المتصفح.",
    unsupported_media: "تعذّر إرسال الطلب بهذه الصيغة.",
    upstream_error: "تعطّل الاتصال بالمساعد. أعد المحاولة بعد لحظات.",
  },
  darija: {
    invalid_request: "ما فهمتش الطلب. عاود صياغتو.",
    payload_too_large: "الرسالة طويلة بزاف. قصرها شوية.",
    rate_limited: "وصلتي للحد الأقصى ديال الرسائل مؤقتاً. تسنى شوية وعاود.",
    not_configured: "المساعد مامفعّلش فهاد الموقع دابا. عاود من بعد ولا تواصل معنا عبر واتساب.",
    forbidden: "ما قدرناش نقبلو الطلب من هاد المتصفح.",
    unsupported_media: "ما قدرناش نصيفطو الطلب بهاد الصيغة.",
    upstream_error: "تقطع الاتصال بالمساعد. عاود المحاولة من بعد.",
  },
  fr: {
    invalid_request: "Je n'ai pas compris la demande. Reformulez-la.",
    payload_too_large: "Le message est trop long. Raccourcissez-le.",
    rate_limited: "Limite de messages atteinte temporairement. Réessayez dans un instant.",
    not_configured: "Le service d'assistant n'est pas activé sur ce site.",
    forbidden: "La demande a été refusée depuis ce navigateur.",
    unsupported_media: "Le format de la demande n'est pas pris en charge.",
    upstream_error: "La connexion à l'assistant a échoué. Réessayez dans un instant.",
  },
  en: {
    invalid_request: "I didn't understand that. Please rephrase it.",
    payload_too_large: "Your message is too long. Please shorten it.",
    rate_limited: "You've reached the temporary message limit. Try again shortly.",
    not_configured: "The assistant service isn't enabled on this site yet.",
    forbidden: "The request was refused from this browser.",
    unsupported_media: "That request format isn't supported.",
    upstream_error: "The assistant connection failed. Please try again in a moment.",
  },
};

/** لغة واجهة المساعد — «تلقائي» يظهر بالعربية ويترك الرد للنموذج */
export function uiLanguage(language: AssistantLanguage): Exclude<AssistantLanguage, "auto"> {
  return language === "auto" ? "ar" : language;
}

export function getAssistantDictionary(language: AssistantLanguage): AssistantDictionary {
  return dictionaries[uiLanguage(language)];
}

export function getAssistantErrorMessage(
  language: AssistantLanguage,
  code: AssistantErrorCode | "network",
): string {
  if (code === "network") {
    return uiLanguage(language) === "ar"
      ? "تعذّر الاتصال بالخادم. تحقّق من اتصالك وأعد المحاولة."
      : uiLanguage(language) === "fr"
        ? "Connexion au serveur impossible. Vérifiez votre réseau et réessayez."
        : uiLanguage(language) === "en"
          ? "Couldn't reach the server. Check your connection and try again."
          : "تعذّر الاتصال بالخادم. تحقّق من اتصالك وعاود المحاولة.";
  }
  return errorMessages[uiLanguage(language)][code];
}
