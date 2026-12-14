/**
 * FR/AR copy for the real-connection layer (cutover notices, real
 * announcements / structure / notifications / assistant states).
 * Kept beside the connection code so the demo translation file and
 * its QA-pinned strings stay untouched.
 */

export const connectionCopy = {
  fr: {
    notYetConnected:
      "Ce module n'est pas encore connecté à la base réelle : les données affichées sont locales à ce navigateur (démo) et ne sont pas partagées.",
    unavailable:
      "Ce module nécessite la configuration Supabase (web/.env.local) pour afficher les données réelles.",
    loginRequired:
      'Connectez-vous pour voir ce contenu : la base réelle ne le sert qu’aux comptes authentifiés.',
    loadError:
      'Impossible de charger les données réelles pour le moment. Réessayez dans un instant.',
    saveError:
      "L'enregistrement a été refusé ou a échoué. Vérifiez vos droits et réessayez.",
    retry: 'Réessayer',
    loading: 'Chargement des données réelles…',
    realBadge: 'Données réelles',
    errorTitle: 'Impossible de charger les données',
    hub: {
      eyebrow: 'Plateforme connectée',
      description:
        'Les modules de FSTSBZ Campus connectés à la base réelle : les données affichées sont celles de la faculté, saisies par les comptes autorisés. Aucune donnée officielle n’est inventée.',
      count: '{count} modules connectés',
    },
    searchDescription:
      'Recherchez dans les modules et le contenu réel que vous avez le droit de voir.',
    dashboardGreeting: 'Bonjour, voici votre espace.',
    announcements: {
      publicDescription:
        'Annonces réelles publiées pour tous par l’administration et les enseignants autorisés.',
      teacherDescription:
        'Annonces réelles destinées aux enseignants et à l’ensemble du campus.',
      adminDescription:
        'Toutes les annonces réelles : création, publication et gestion selon vos permissions.',
      emptyTitle: 'Aucune annonce réelle pour le moment',
      emptyText:
        "La base réelle démarre vide : les annonces officielles apparaîtront ici dès leur publication par l'administration.",
      createTitle: 'Nouvelle annonce',
      editTitle: "Modifier l'annonce",
      titleFr: 'Titre (français)',
      titleAr: 'Titre (arabe)',
      bodyFr: 'Texte (français)',
      bodyAr: 'Texte (arabe)',
      audience: 'Audience',
      department: 'Département (optionnel)',
      level: 'Niveau (optionnel)',
      group: 'Groupe (optionnel)',
      allDepartments: 'Tous les départements',
      allLevels: 'Tous les niveaux',
      allGroups: 'Tous les groupes',
      published: 'Publiée',
      draft: 'Brouillon',
      publishNow: 'Publier maintenant',
      saveDraft: 'Enregistrer en brouillon',
      save: 'Enregistrer',
      cancel: 'Annuler',
      edit: 'Modifier',
      delete: 'Supprimer',
      deleteConfirm: 'Supprimer définitivement cette annonce réelle ?',
      noPermission:
        "Votre compte administrateur n'a pas la permission « manage_announcements » : lecture seule.",
      validation:
        'Titre (3 à 200 caractères) et texte (3 à 10 000 caractères) requis en français et en arabe.',
    },
    structure: {
      title: 'Structure académique',
      description:
        'Départements, niveaux et groupes réels de la faculté, tels que saisis par l’administration. Aucune donnée officielle n’est inventée : la structure démarre vide.',
      departments: 'Départements',
      levels: 'Niveaux',
      groups: 'Groupes',
      emptyDepartments:
        "Aucun département réel saisi pour le moment. L'administration les ajoutera ici.",
      emptyLevels: 'Aucun niveau réel saisi pour le moment.',
      emptyGroups: 'Aucun groupe réel saisi pour le moment.',
      code: 'Code',
      nameFr: 'Nom (français)',
      nameAr: 'Nom (arabe)',
      rank: 'Ordre (rang)',
      department: 'Département',
      level: 'Niveau',
      active: 'Actif',
      inactive: 'Inactif',
      add: 'Ajouter',
      edit: 'Modifier',
      delete: 'Supprimer',
      save: 'Enregistrer',
      cancel: 'Annuler',
      deleteConfirm: 'Supprimer définitivement cet élément réel ?',
      noPermission:
        "Lecture seule : la gestion de la structure réelle requiert la permission « manage_academic_structure ».",
      validation:
        'Code et noms français/arabe requis (code département : majuscules, chiffres, - ou _).',
    },
    notifications: {
      title: 'Notifications',
      description:
        'Vos notifications réelles, liées à votre compte. Seules les vôtres sont affichées.',
      emptyTitle: 'Aucune notification',
      emptyText: 'Vous êtes à jour : aucune notification réelle pour le moment.',
      markRead: 'Marquer comme lue',
      markAllRead: 'Tout marquer comme lu',
      delete: 'Supprimer',
      unread: 'Non lue',
      open: 'Ouvrir',
    },
    assistant: {
      status: 'Fonction serveur déployée (OpenRouter gratuit) — test API réel en attente de confirmation',
      description:
        "Assistant connecté à la fonction serveur : les réponses factuelles exigent une source vérifiée, sinon l'assistant refuse d'inventer. Aucune clé n'est présente dans le navigateur.",
      placeholder: 'Posez votre question (français, arabe ou darija)…',
      send: 'Envoyer',
      sending: 'Envoi…',
      sources: 'Sources',
      modeRag: 'Réponse sourcée',
      modeGeneral: 'Aide générale',
      modeRefused: 'Refus honnête (pas de source vérifiée)',
      modeDegraded: 'Service dégradé',
      unavailable:
        "L'assistant serveur est indisponible pour le moment (secret fournisseur non confirmé ou fournisseur injoignable). Réessayez plus tard ; aucune réponse n'a été inventée.",
      loginRequired:
        "Connectez-vous pour utiliser l'assistant : les appels exigent un compte authentifié.",
      clear: 'Effacer la conversation',
      charLimit: 'caractères maximum',
    },
  },
  ar: {
    notYetConnected:
      'هذه الوحدة غير متصلة بعد بالقاعدة الحقيقية: البيانات المعروضة محلية في هذا المتصفح (تجريبية) وغير مشتركة.',
    unavailable:
      'تتطلب هذه الوحدة إعداد Supabase (web/.env.local) لعرض البيانات الحقيقية.',
    loginRequired:
      'سجّل الدخول لعرض هذا المحتوى: القاعدة الحقيقية لا تقدّمه إلا للحسابات المصدّقة.',
    loadError: 'تعذّر تحميل البيانات الحقيقية حاليًا. حاول بعد لحظات.',
    saveError: 'رُفض الحفظ أو فشل. تحقق من صلاحياتك وحاول مجددًا.',
    retry: 'إعادة المحاولة',
    loading: 'جارٍ تحميل البيانات الحقيقية…',
    realBadge: 'بيانات حقيقية',
    errorTitle: 'تعذّر تحميل البيانات',
    hub: {
      eyebrow: 'منصة متصلة',
      description:
        'وحدات FSTSBZ Campus المتصلة بالقاعدة الحقيقية: البيانات المعروضة هي بيانات الكلية التي تدخلها الحسابات المخوّلة. لا تُخترع أي بيانات رسمية.',
      count: '{count} وحدة متصلة',
    },
    searchDescription:
      'ابحث في الوحدات والمحتوى الحقيقي الذي يحق لك رؤيته.',
    dashboardGreeting: 'مرحبًا، هذه مساحتك.',
    announcements: {
      publicDescription:
        'إعلانات حقيقية منشورة للجميع من الإدارة والأساتذة المخوّلين.',
      teacherDescription:
        'إعلانات حقيقية موجهة إلى الأساتذة وإلى الحرم الجامعي كله.',
      adminDescription:
        'كل الإعلانات الحقيقية: إنشاء ونشر وتسيير حسب صلاحياتك.',
      emptyTitle: 'لا إعلانات حقيقية حاليًا',
      emptyText:
        'تبدأ القاعدة الحقيقية فارغة: ستظهر الإعلانات الرسمية هنا فور نشرها من الإدارة.',
      createTitle: 'إعلان جديد',
      editTitle: 'تعديل الإعلان',
      titleFr: 'العنوان (بالفرنسية)',
      titleAr: 'العنوان (بالعربية)',
      bodyFr: 'النص (بالفرنسية)',
      bodyAr: 'النص (بالعربية)',
      audience: 'الجمهور',
      department: 'القسم (اختياري)',
      level: 'المستوى (اختياري)',
      group: 'المجموعة (اختياري)',
      allDepartments: 'كل الأقسام',
      allLevels: 'كل المستويات',
      allGroups: 'كل المجموعات',
      published: 'منشور',
      draft: 'مسودة',
      publishNow: 'النشر الآن',
      saveDraft: 'الحفظ كمسودة',
      save: 'حفظ',
      cancel: 'إلغاء',
      edit: 'تعديل',
      delete: 'حذف',
      deleteConfirm: 'حذف هذا الإعلان الحقيقي نهائيًا؟',
      noPermission:
        'حسابك الإداري لا يملك صلاحية «manage_announcements»: القراءة فقط.',
      validation:
        'العنوان (3 إلى 200 حرف) والنص (3 إلى 10000 حرف) مطلوبان بالفرنسية والعربية.',
    },
    structure: {
      title: 'الهيكل الأكاديمي',
      description:
        'الأقسام والمستويات والمجموعات الحقيقية للكلية كما تدخلها الإدارة. لا تُخترع أي بيانات رسمية: يبدأ الهيكل فارغًا.',
      departments: 'الأقسام',
      levels: 'المستويات',
      groups: 'المجموعات',
      emptyDepartments: 'لا قسم حقيقي مدخل حاليًا. ستضيفه الإدارة هنا.',
      emptyLevels: 'لا مستوى حقيقي مدخل حاليًا.',
      emptyGroups: 'لا مجموعة حقيقية مدخلة حاليًا.',
      code: 'الرمز',
      nameFr: 'الاسم (بالفرنسية)',
      nameAr: 'الاسم (بالعربية)',
      rank: 'الترتيب',
      department: 'القسم',
      level: 'المستوى',
      active: 'نشط',
      inactive: 'غير نشط',
      add: 'إضافة',
      edit: 'تعديل',
      delete: 'حذف',
      save: 'حفظ',
      cancel: 'إلغاء',
      deleteConfirm: 'حذف هذا العنصر الحقيقي نهائيًا؟',
      noPermission:
        'القراءة فقط: إدارة الهيكل الحقيقي تتطلب صلاحية «manage_academic_structure».',
      validation:
        'الرمز والاسمان بالفرنسية والعربية مطلوبة (رمز القسم: حروف كبيرة وأرقام و- أو _).',
    },
    notifications: {
      title: 'الإشعارات',
      description: 'إشعاراتك الحقيقية المرتبطة بحسابك. تُعرض إشعاراتك فقط.',
      emptyTitle: 'لا إشعارات',
      emptyText: 'أنت على اطلاع: لا إشعارات حقيقية حاليًا.',
      markRead: 'وضع علامة كمقروء',
      markAllRead: 'وضع الكل كمقروء',
      delete: 'حذف',
      unread: 'غير مقروء',
      open: 'فتح',
    },
    assistant: {
      status: 'وظيفة الخادم منشورة (OpenRouter المجاني) — اختبار API الحقيقي بانتظار التأكيد',
      description:
        'مساعد متصل بوظيفة الخادم: الإجابات الواقعية تتطلب مصدرًا موثّقًا، وإلا يرفض المساعد الاختراع. لا مفتاح في المتصفح.',
      placeholder: 'اطرح سؤالك (بالفرنسية أو العربية أو الدارجة)…',
      send: 'إرسال',
      sending: 'جارٍ الإرسال…',
      sources: 'المصادر',
      modeRag: 'إجابة موثّقة بمصدر',
      modeGeneral: 'مساعدة عامة',
      modeRefused: 'رفض صادق (لا مصدر موثّق)',
      modeDegraded: 'خدمة متدهورة',
      unavailable:
        'مساعد الخادم غير متاح حاليًا (الوظيفة غير منشورة أو المزوّد لا يستجيب). حاول لاحقًا؛ لم تُخترع أي إجابة.',
      loginRequired: 'سجّل الدخول لاستعمال المساعد: المكالمات تتطلب حسابًا مصدّقًا.',
      clear: 'مسح المحادثة',
      charLimit: 'حرف كحد أقصى',
    },
  },
} as const

export type ConnectionCopy = (typeof connectionCopy)['fr']
