interface IconName {
  readonly name: string;
  readonly keywords: string;
}

/** The names of the general icons in the other languages, by id. English is in general-icons.ts. */
export const ICON_NAMES: Readonly<
  Record<string, { readonly fr: IconName; readonly ar: IconName } | undefined>
> = {
  globe: {
    fr: { name: "Site web", keywords: "internet site navigateur" },
    ar: { name: "موقع", keywords: "إنترنت ويب متصفح" },
  },
  mail: {
    fr: { name: "E-mail", keywords: "messagerie courrier mail" },
    ar: { name: "بريد", keywords: "بريد إلكتروني إيميل رسائل" },
  },
  "message-circle": {
    fr: { name: "Discussion", keywords: "message chat" },
    ar: { name: "محادثة", keywords: "رسالة دردشة شات" },
  },
  users: {
    fr: { name: "Communauté", keywords: "social réseau personnes forum" },
    ar: { name: "مجتمع", keywords: "تواصل أشخاص منتدى" },
  },
  briefcase: {
    fr: { name: "Travail", keywords: "emploi bureau entreprise" },
    ar: { name: "العمل", keywords: "وظيفة مكتب شغل" },
  },
  "building-2": {
    fr: { name: "Entreprise", keywords: "société bureau" },
    ar: { name: "شركة", keywords: "مكتب مؤسسة" },
  },
  landmark: {
    fr: { name: "Banque", keywords: "argent finance administration" },
    ar: { name: "بنك", keywords: "مال مصرف إدارة" },
  },
  "credit-card": {
    fr: { name: "Carte bancaire", keywords: "banque argent paiement" },
    ar: { name: "بطاقة بنكية", keywords: "دفع مال بنك" },
  },
  wallet: {
    fr: { name: "Portefeuille", keywords: "argent crypto" },
    ar: { name: "محفظة", keywords: "مال نقود" },
  },
  bitcoin: {
    fr: { name: "Crypto", keywords: "bitcoin argent" },
    ar: { name: "عملات رقمية", keywords: "بيتكوين مال" },
  },
  receipt: {
    fr: { name: "Factures", keywords: "impôts taxe reçu" },
    ar: { name: "فواتير", keywords: "ضريبة وصل" },
  },
  "shopping-cart": {
    fr: { name: "Achats", keywords: "boutique magasin courses" },
    ar: { name: "تسوق", keywords: "متجر سوق شراء" },
  },
  "shopping-bag": {
    fr: { name: "Boutique", keywords: "magasin achats vêtements" },
    ar: { name: "متجر", keywords: "تسوق ملابس شراء" },
  },
  package: {
    fr: { name: "Livraison", keywords: "colis poste" },
    ar: { name: "توصيل", keywords: "طرد بريد شحن" },
  },
  truck: {
    fr: { name: "Transport", keywords: "livraison camion" },
    ar: { name: "نقل", keywords: "شاحنة توصيل" },
  },
  house: {
    fr: { name: "Maison", keywords: "logement loyer" },
    ar: { name: "منزل", keywords: "بيت دار إيجار" },
  },
  wifi: {
    fr: { name: "Wi-Fi", keywords: "routeur internet réseau box" },
    ar: { name: "واي فاي", keywords: "إنترنت شبكة راوتر ويفي" },
  },
  phone: {
    fr: { name: "Téléphone", keywords: "télécom mobile" },
    ar: { name: "هاتف", keywords: "اتصالات تلفون" },
  },
  smartphone: {
    fr: { name: "Mobile", keywords: "téléphone portable application" },
    ar: { name: "جوال", keywords: "هاتف محمول تطبيق" },
  },
  laptop: {
    fr: { name: "Ordinateur", keywords: "portable pc" },
    ar: { name: "حاسوب", keywords: "كمبيوتر محمول" },
  },
  monitor: {
    fr: { name: "Écran", keywords: "ordinateur pc" },
    ar: { name: "شاشة", keywords: "حاسوب كمبيوتر" },
  },
  server: {
    fr: { name: "Serveur", keywords: "hébergement" },
    ar: { name: "خادم", keywords: "استضافة سيرفر" },
  },
  database: {
    fr: { name: "Base de données", keywords: "données" },
    ar: { name: "قاعدة بيانات", keywords: "بيانات" },
  },
  cloud: {
    fr: { name: "Cloud", keywords: "stockage nuage" },
    ar: { name: "سحابة", keywords: "تخزين" },
  },
  "hard-drive": {
    fr: { name: "Stockage", keywords: "disque sauvegarde" },
    ar: { name: "تخزين", keywords: "قرص نسخة احتياطية" },
  },
  terminal: {
    fr: { name: "Terminal", keywords: "ligne de commande" },
    ar: { name: "طرفية", keywords: "أوامر لينكس" },
  },
  code: {
    fr: { name: "Code", keywords: "développeur programmation" },
    ar: { name: "برمجة", keywords: "كود مطور" },
  },
  bug: {
    fr: { name: "Tests", keywords: "bogue développeur" },
    ar: { name: "اختبار", keywords: "خلل مطور" },
  },
  "key-round": {
    fr: { name: "Clé", keywords: "mot de passe licence" },
    ar: { name: "مفتاح", keywords: "كلمة مرور ترخيص" },
  },
  lock: {
    fr: { name: "Cadenas", keywords: "sécurité privé" },
    ar: { name: "قفل", keywords: "أمان خاص" },
  },
  shield: {
    fr: { name: "Protection", keywords: "sécurité vpn antivirus" },
    ar: { name: "حماية", keywords: "أمان درع" },
  },
  "user-round": {
    fr: { name: "Personnel", keywords: "compte profil" },
    ar: { name: "شخصي", keywords: "حساب ملف" },
  },
  "id-card": {
    fr: { name: "Identité", keywords: "carte passeport cin" },
    ar: { name: "هوية", keywords: "بطاقة وطنية جواز سفر" },
  },
  fingerprint: {
    fr: { name: "Biométrie", keywords: "empreinte identité" },
    ar: { name: "بصمة", keywords: "هوية أمان" },
  },
  "file-text": {
    fr: { name: "Documents", keywords: "fichier papier" },
    ar: { name: "وثائق", keywords: "ملف ورق مستند" },
  },
  folder: {
    fr: { name: "Fichiers", keywords: "dossier" },
    ar: { name: "ملفات", keywords: "مجلد" },
  },
  "book-open": {
    fr: { name: "Lecture", keywords: "livre bibliothèque" },
    ar: { name: "قراءة", keywords: "كتاب مكتبة" },
  },
  "graduation-cap": {
    fr: { name: "École", keywords: "université études éducation" },
    ar: { name: "مدرسة", keywords: "جامعة دراسة تعليم" },
  },
  newspaper: {
    fr: { name: "Actualités", keywords: "presse journal" },
    ar: { name: "أخبار", keywords: "جريدة صحافة" },
  },
  calendar: {
    fr: { name: "Calendrier", keywords: "date agenda" },
    ar: { name: "تقويم", keywords: "تاريخ مواعيد" },
  },
  camera: {
    fr: { name: "Photos", keywords: "appareil images" },
    ar: { name: "كاميرا", keywords: "صور تصوير" },
  },
  image: {
    fr: { name: "Images", keywords: "photo" },
    ar: { name: "صور", keywords: "صورة" },
  },
  music: {
    fr: { name: "Musique", keywords: "audio chansons" },
    ar: { name: "موسيقى", keywords: "أغاني صوت" },
  },
  film: {
    fr: { name: "Films", keywords: "cinéma vidéo" },
    ar: { name: "أفلام", keywords: "سينما فيديو" },
  },
  tv: {
    fr: { name: "Télévision", keywords: "séries" },
    ar: { name: "تلفزيون", keywords: "مسلسلات" },
  },
  "gamepad-2": {
    fr: { name: "Jeux", keywords: "console" },
    ar: { name: "ألعاب", keywords: "لعبة" },
  },
  dumbbell: {
    fr: { name: "Sport", keywords: "salle fitness" },
    ar: { name: "رياضة", keywords: "نادي لياقة" },
  },
  trophy: {
    fr: { name: "Trophée", keywords: "sport football" },
    ar: { name: "كأس", keywords: "رياضة كرة القدم" },
  },
  "heart-pulse": {
    fr: { name: "Santé", keywords: "médecin hôpital assurance" },
    ar: { name: "صحة", keywords: "طبيب مستشفى تأمين" },
  },
  pill: {
    fr: { name: "Pharmacie", keywords: "santé médicament" },
    ar: { name: "صيدلية", keywords: "دواء صحة" },
  },
  umbrella: {
    fr: { name: "Assurance", keywords: "protection" },
    ar: { name: "تأمين", keywords: "حماية" },
  },
  car: {
    fr: { name: "Voiture", keywords: "auto conduite" },
    ar: { name: "سيارة", keywords: "سياقة" },
  },
  bus: {
    fr: { name: "Bus", keywords: "voyage transport" },
    ar: { name: "حافلة", keywords: "سفر نقل" },
  },
  "train-front": {
    fr: { name: "Train", keywords: "voyage transport" },
    ar: { name: "قطار", keywords: "سفر نقل" },
  },
  plane: {
    fr: { name: "Vols", keywords: "avion voyage aéroport" },
    ar: { name: "طيران", keywords: "طائرة سفر مطار" },
  },
  "bed-double": {
    fr: { name: "Hôtel", keywords: "voyage réservation" },
    ar: { name: "فندق", keywords: "سفر حجز" },
  },
  "map-pin": {
    fr: { name: "Lieux", keywords: "carte voyage" },
    ar: { name: "أماكن", keywords: "خريطة موقع سفر" },
  },
  utensils: {
    fr: { name: "Restaurant", keywords: "nourriture manger" },
    ar: { name: "مطعم", keywords: "أكل طعام" },
  },
  coffee: {
    fr: { name: "Café", keywords: "boisson" },
    ar: { name: "قهوة", keywords: "مقهى" },
  },
  baby: {
    fr: { name: "Famille", keywords: "enfants bébé" },
    ar: { name: "عائلة", keywords: "أطفال رضيع" },
  },
  "paw-print": {
    fr: { name: "Animaux", keywords: "chat chien" },
    ar: { name: "حيوانات", keywords: "قط كلب" },
  },
  gift: {
    fr: { name: "Cadeaux", keywords: "fidélité" },
    ar: { name: "هدايا", keywords: "هدية" },
  },
  heart: {
    fr: { name: "Préféré", keywords: "amour" },
    ar: { name: "مفضل", keywords: "حب قلب" },
  },
  sparkles: {
    fr: { name: "IA", keywords: "intelligence artificielle" },
    ar: { name: "ذكاء اصطناعي", keywords: "" },
  },
  bot: {
    fr: { name: "Robot", keywords: "ia assistant" },
    ar: { name: "روبوت", keywords: "ذكاء اصطناعي" },
  },
  printer: {
    fr: { name: "Imprimante", keywords: "bureau scanner" },
    ar: { name: "طابعة", keywords: "مكتب" },
  },
  plug: {
    fr: { name: "Électricité", keywords: "énergie eau" },
    ar: { name: "كهرباء", keywords: "طاقة ماء" },
  },
  settings: {
    fr: { name: "Réglages", keywords: "administration outils" },
    ar: { name: "إعدادات", keywords: "أدوات إدارة" },
  },
  star: {
    fr: { name: "Étoile", keywords: "favori" },
    ar: { name: "نجمة", keywords: "مفضل" },
  },
};
