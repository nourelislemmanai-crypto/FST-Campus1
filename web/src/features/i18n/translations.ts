export type Language = 'fr' | 'ar'

export interface FeatureCopy {
  title: string
  description: string
  tag: string
}

export interface RoleCopy {
  title: string
  description: string
  points: string[]
}

export interface ProjectItemCopy {
  title: string
  description: string
}

import { authTranslations, type AuthTranslation } from './authTranslations'

export interface Translation {
  auth: AuthTranslation
  meta: {
    title: string
    description: string
  }
  a11y: {
    skipToContent: string
    mainNav: string
    mobileNav: string
    openMenu: string
    closeMenu: string
    languageSelector: string
    switchToFrench: string
    switchToArabic: string
  }
  nav: {
    home: string
    services: string
    roles: string
    account: string
    languages: string
    project: string
    cta: string
  }
  brand: {
    name: string
    faculty: string
    stage: string
  }
  hero: {
    eyebrow: string
    title: string
    description: string
    imageAlt: string
    primaryCta: string
    secondaryCta: string
    panelBadge: string
    panelTitle: string
    panelItems: Array<{ label: string; value: string }>
    panelNoteTitle: string
    panelNote: string
  }
  features: {
    eyebrow: string
    title: string
    description: string
    badge: string
    extra: string
    items: FeatureCopy[]
  }
  roles: {
    eyebrow: string
    title: string
    description: string
    badge: string
    items: RoleCopy[]
  }
  languages: {
    eyebrow: string
    title: string
    description: string
    frenchTitle: string
    frenchText: string
    arabicTitle: string
    arabicText: string
    note: string
    hint: string
  }
  project: {
    eyebrow: string
    title: string
    description: string
    items: ProjectItemCopy[]
    ctaTitle: string
    ctaDescription: string
    primaryCta: string
    secondaryCta: string
  }
  footer: {
    tagline: string
    navigationTitle: string
    projectTitle: string
    stack: string[]
    stageTitle: string
    stage: string
    note: string
    copyright: string
  }
  config: {
    eyebrow: string
    title: string
    missingText: string
    secretText: string
    note: string
    demoNotice: string
    demoLink: string
    reload: string
  }
  notFound: {
    eyebrow: string
    title: string
    description: string
    back: string
  }
}

export const translations: Record<Language, Translation> = {
  fr: {
    auth: authTranslations.fr,
    meta: {
      title: 'FST Campus — Plateforme universitaire de la FST Sidi Bouzid',
      description:
        'FST Campus réunit ressources académiques, examens, emploi du temps, résultats et services étudiants dans une plateforme bilingue et sécurisée.',
    },
    a11y: {
      skipToContent: 'Aller au contenu principal',
      mainNav: 'Navigation principale',
      mobileNav: 'Navigation mobile',
      openMenu: 'Ouvrir le menu',
      closeMenu: 'Fermer le menu',
      languageSelector: 'Choisir la langue',
      switchToFrench: 'Passer en français',
      switchToArabic: 'Passer en arabe',
    },
    nav: {
      home: 'Accueil',
      services: 'Services',
      roles: 'Rôles',
      account: 'Comptes',
      languages: 'Langues',
      project: 'Projet',
      cta: 'Voir les services',
    },
    brand: {
      name: 'FST Campus',
      faculty: 'FST Sidi Bouzid',
      stage: 'Étape 5 — Comptes sécurisés',
    },
    hero: {
      eyebrow: 'Plateforme numérique de la FST Sidi Bouzid',
      title: 'Toute la vie universitaire, sur une seule plateforme.',
      description:
        'Ressources, examens, emploi du temps, résultats et services étudiants : FST Campus réunira la communauté de la FST Sidi Bouzid dans une expérience bilingue, sécurisée et accessible sur le web comme sur Android.',
      imageAlt:
        'Étudiant devant le bâtiment de la Faculté des Sciences et Techniques de Sidi Bouzid — FST Campus : Apprendre, Réussir, Innover. Votre campus, toujours avec vous !',
      primaryCta: 'Découvrir les services',
      secondaryCta: 'Comprendre les rôles',
      panelBadge: 'Aperçu du projet',
      panelTitle: 'Une base pensée pour durer',
      panelItems: [
        { label: 'Web + Android', value: 'Deux expériences natives' },
        { label: 'Français + العربية', value: 'Une interface réellement RTL' },
        { label: 'Supabase', value: 'Un backend partagé et sécurisé' },
      ],
      panelNoteTitle: 'Architecture commune',
      panelNote:
        'Les mêmes comptes, les mêmes données et les mêmes permissions sur le web et sur mobile.',
    },
    features: {
      eyebrow: 'Modules prévus',
      title: 'Tout l’essentiel, au même endroit.',
      description:
        'Les modules seront ajoutés progressivement, avec des données vérifiées et des permissions adaptées à chaque rôle.',
      badge: 'Développement progressif',
      extra:
        'Et aussi : objets perdus, stages et opportunités, clubs et événements.',
      items: [
        {
          title: 'Ressources académiques',
          description:
            'Cours, TD, TP et documents classés par niveau, spécialité, semestre et matière.',
          tag: 'Académique',
        },
        {
          title: 'Bibliothèque d’examens',
          description:
            'DS, examens principaux, rattrapages et corrections autorisées.',
          tag: 'Examens',
        },
        {
          title: 'Emploi du temps',
          description:
            'Consultation par groupe, enseignant et salle, sans données inventées.',
          tag: 'Organisation',
        },
        {
          title: 'Notes et résultats',
          description:
            'Saisie par les enseignants, validation et publication par l’administration.',
          tag: 'Résultats',
        },
        {
          title: 'Communauté',
          description:
            'Annonces, discussions, messages et modération universitaire.',
          tag: 'Vie étudiante',
        },
        {
          title: 'Assistant FST',
          description:
            'Aide en français, arabe et tunisien à partir d’informations vérifiées.',
          tag: 'Assistant',
        },
        {
          title: 'Carte du campus',
          description:
            'Bâtiments, salles et points utiles sur un plan configurable.',
          tag: 'Campus',
        },
        {
          title: 'Planificateur d’études',
          description:
            'Tâches, révisions, progression et minuteur Pomodoro.',
          tag: 'Productivité',
        },
      ],
    },
    roles: {
      eyebrow: 'Trois espaces distincts',
      title: 'Chaque rôle dispose de son propre espace.',
      description:
        'Pas de tableau de bord unique : étudiants, enseignants et administration auront des interfaces et des permissions séparées.',
      badge: 'Accès selon le rôle',
      items: [
        {
          title: 'Étudiants',
          description:
            'Accéder aux ressources, aux examens, à l’emploi du temps et aux services du campus.',
          points: [
            'Consulter ses propres résultats après publication',
            'Organiser ses révisions dans un espace privé',
            'Échanger avec la communauté universitaire',
          ],
        },
        {
          title: 'Enseignants',
          description:
            'Gérer les contenus de ses cours et suivre les groupes autorisés.',
          points: [
            'Publier les ressources de ses matières',
            'Saisir et soumettre les notes de ses groupes',
            'Partager annonces et supports pédagogiques',
          ],
        },
        {
          title: 'Administration',
          description:
            'Piloter la structure académique et garantir la fiabilité des données.',
          points: [
            'Gérer les utilisateurs, niveaux et spécialités',
            'Valider et publier les résultats officiels',
            'Modérer les contenus et configurer le campus',
          ],
        },
      ],
    },
    languages: {
      eyebrow: 'Bilingue par conception',
      title: 'Deux langues, une même expérience.',
      description:
        'Le français et l’arabe sont traités comme deux langues de première classe, avec une véritable mise en page de droite à gauche.',
      frenchTitle: 'Français',
      frenchText:
        'Navigation, formulaires et contenus restent alignés de gauche à droite, avec une typographie Inter lisible sur tous les écrans.',
      arabicTitle: 'العربية',
      arabicText:
        'واجهة كاملة من اليمين إلى اليسار بخط Cairo، مع محاذاة صحيحة للتنقل والنماذج والقوائم.',
      note: 'Le choix de la langue est instantané et mémorisé sur cet appareil.',
      hint: 'Essayez le sélecteur FR / AR dans la navigation.',
    },
    project: {
      eyebrow: 'Une construction progressive',
      title: 'Un projet réel, vérifié étape par étape.',
      description:
        'FST Campus avance sans données inventées et sans raccourcis techniques. Chaque module est construit, testé et sécurisé avant le suivant.',
      items: [
        {
          title: 'Sécurité par défaut',
          description:
            'Rôles, politiques RLS et audit des opérations sensibles.',
        },
        {
          title: 'Données vérifiées',
          description:
            'Aucun horaire, résultat ou document officiel n’est inventé.',
        },
        {
          title: 'Web + Android natif',
          description:
            'Une application Java et XML indépendante, sans WebView.',
        },
      ],
      ctaTitle: 'La plateforme prend forme.',
      ctaDescription:
        'Le socle visuel et l’authentification sécurisée sont en place. Les prochains modules s’appuieront sur des rôles et des politiques RLS vérifiés côté base de données.',
      primaryCta: 'Explorer les services',
      secondaryCta: 'Revenir en haut',
    },
    footer: {
      tagline:
        'La plateforme numérique de la communauté universitaire de la FST Sidi Bouzid.',
      navigationTitle: 'Navigation',
      projectTitle: 'Projet',
      stack: [
        'Web — React + TypeScript',
        'Android — Java + XML',
        'Backend — Supabase',
      ],
      stageTitle: 'État actuel',
      stage: 'Étape 5 — Comptes sécurisés',
      note: 'Aucune donnée officielle n’est publiée à ce stade.',
      copyright: '© {year} FST Campus. Tous droits réservés.',
    },
    config: {
      eyebrow: 'Configuration requise',
      title: 'La connexion Supabase doit être configurée.',
      missingText:
        'Ajoutez VITE_SUPABASE_URL et VITE_SUPABASE_PUBLISHABLE_KEY dans web/.env.local, puis redémarrez le serveur de développement.',
      secretText:
        'La clé actuelle est une clé secrète et ne doit jamais être utilisée dans le navigateur. Remplacez-la par la clé publishable du projet. Si cette clé secrète a été exposée, réinitialisez-la dans le tableau de bord Supabase.',
      note: 'Aucune clé secrète ne doit être préfixée par VITE_. Consultez web/.env.example et supabase/README.md.',
      demoNotice:
        'La démonstration frontend reste disponible : les modules de démonstration fonctionnent sans connexion Supabase.',
      demoLink: 'Voir les modules de démonstration',
      reload: 'Recharger la page',
    },
    notFound: {
      eyebrow: 'Erreur 404',
      title: 'Page introuvable',
      description:
        'La page demandée n’existe pas ou n’est pas encore disponible.',
      back: 'Retour à l’accueil',
    },
  },
  ar: {
    auth: authTranslations.ar,
    meta: {
      title:
        'FST Campus — المنصة الجامعية لكلية العلوم والتقنيات بسيدي بوزيد',
      description:
        'تجمع FST Campus الموارد الأكاديمية والامتحانات والجدول الزمني والنتائج وخدمات الطلبة في منصة آمنة ثنائية اللغة.',
    },
    a11y: {
      skipToContent: 'انتقل إلى المحتوى الرئيسي',
      mainNav: 'التنقل الرئيسي',
      mobileNav: 'قائمة التنقل للهاتف',
      openMenu: 'فتح القائمة',
      closeMenu: 'إغلاق القائمة',
      languageSelector: 'اختر اللغة',
      switchToFrench: 'التبديل إلى الفرنسية',
      switchToArabic: 'التبديل إلى العربية',
    },
    nav: {
      home: 'الرئيسية',
      services: 'الخدمات',
      roles: 'الأدوار',
      account: 'الحسابات',
      languages: 'اللغات',
      project: 'المشروع',
      cta: 'استكشف الخدمات',
    },
    brand: {
      name: 'FST Campus',
      faculty: 'كلية العلوم والتقنيات بسيدي بوزيد',
      stage: 'المرحلة 5 — حسابات آمنة',
    },
    hero: {
      eyebrow: 'المنصة الرقمية لكلية العلوم والتقنيات بسيدي بوزيد',
      title: 'كل الحياة الجامعية في منصة واحدة.',
      description:
        'الموارد والامتحانات والجدول الزمني والنتائج وخدمات الطلبة: ستجمع FST Campus مجتمع كلية العلوم والتقنيات بسيدي بوزيد في تجربة ثنائية اللغة وآمنة على الويب وأندرويد.',
      imageAlt:
        'طالب أمام مبنى كلية العلوم والتقنيات بسيدي بوزيد — FST Campus: تعلّم، انجح، ابتكر. حرمك الجامعي معك دائمًا!',
      primaryCta: 'اكتشف الخدمات',
      secondaryCta: 'تعرّف على الأدوار',
      panelBadge: 'لمحة عن المشروع',
      panelTitle: 'أساس مصمم ليدوم',
      panelItems: [
        { label: 'الويب + أندرويد', value: 'تجربتان أصليتان' },
        { label: 'الفرنسية + العربية', value: 'واجهة RTL حقيقية' },
        { label: 'Supabase', value: 'خادم مشترك وآمن' },
      ],
      panelNoteTitle: 'بنية مشتركة',
      panelNote:
        'نفس الحسابات والبيانات والصلاحيات على الويب وعلى الهاتف.',
    },
    features: {
      eyebrow: 'وحدات قادمة',
      title: 'كل الأساسيات في مكان واحد.',
      description:
        'ستُضاف الوحدات تدريجيًا، ببيانات موثوقة وصلاحيات مناسبة لكل دور.',
      badge: 'تطوير تدريجي',
      extra: 'وأيضًا: المفقودات، التدريبات والفرص، النوادي والفعاليات.',
      items: [
        {
          title: 'الموارد الأكاديمية',
          description:
            'دروس وأعمال موجّهة وأعمال تطبيقية ووثائق مرتبة حسب المستوى والتخصص والسداسي والمادة.',
          tag: 'أكاديمي',
        },
        {
          title: 'مكتبة الامتحانات',
          description:
            'امتحانات سابقة، امتحانات رئيسية، دورات تدارك وتصحيحات مرخّصة.',
          tag: 'امتحانات',
        },
        {
          title: 'الجدول الزمني',
          description:
            'استشارة الجدول حسب المجموعة والأستاذ والقاعة، دون بيانات مُختلقة.',
          tag: 'تنظيم',
        },
        {
          title: 'الدرجات والنتائج',
          description: 'إدخال من الأساتذة، مراجعة ونشر من الإدارة.',
          tag: 'نتائج',
        },
        {
          title: 'المجتمع الجامعي',
          description: 'إعلانات ونقاشات ورسائل وإشراف جامعي.',
          tag: 'الحياة الطلابية',
        },
        {
          title: 'مساعد FST',
          description:
            'مساعدة بالفرنسية والعربية والدارجة اعتمادًا على معلومات موثوقة.',
          tag: 'ذكاء اصطناعي',
        },
        {
          title: 'خريطة الحرم الجامعي',
          description:
            'مبانٍ وقاعات ونقاط مفيدة على خريطة قابلة للإعداد.',
          tag: 'الحرم الجامعي',
        },
        {
          title: 'مخطط الدراسة',
          description: 'مهام ومراجعة وتقدّم ومؤقت بومودورو.',
          tag: 'الإنتاجية',
        },
      ],
    },
    roles: {
      eyebrow: 'ثلاث مساحات مستقلة',
      title: 'لكل دور مساحته الخاصة.',
      description:
        'لا لوحة تحكم واحدة للجميع: للطلبة والأساتذة والإدارة واجهات وصلاحيات منفصلة.',
      badge: 'الوصول حسب الدور',
      items: [
        {
          title: 'الطلبة',
          description:
            'الوصول إلى الموارد والامتحانات والجدول الزمني وخدمات الحرم الجامعي.',
          points: [
            'الاطلاع على نتائجه الخاصة بعد النشر فقط',
            'تنظيم مراجعته في مساحة شخصية',
            'التواصل مع المجتمع الجامعي',
          ],
        },
        {
          title: 'الأساتذة',
          description:
            'إدارة محتوى دروسهم ومتابعة المجموعات المصرّح بها.',
          points: [
            'نشر موارد موادهم',
            'إدخال درجات مجموعاتهم وإرسالها',
            'مشاركة الإعلانات والوسائل التعليمية',
          ],
        },
        {
          title: 'الإدارة',
          description:
            'قيادة الهيكل الأكاديمي وضمان موثوقية البيانات.',
          points: [
            'إدارة المستخدمين والمستويات والتخصصات',
            'التحقق من النتائج الرسمية ونشرها',
            'الإشراف على المحتوى وإعداد الحرم الجامعي',
          ],
        },
      ],
    },
    languages: {
      eyebrow: 'ثنائية اللغة بالتصميم',
      title: 'لغتان، تجربة واحدة.',
      description:
        'الفرنسية والعربية لغتان أساسيتان، مع تخطيط حقيقي من اليمين إلى اليسار.',
      frenchTitle: 'Français',
      frenchText:
        'Navigation, formulaires et contenus restent alignés de gauche à droite, avec une typographie Inter lisible sur tous les écrans.',
      arabicTitle: 'العربية',
      arabicText:
        'واجهة كاملة من اليمين إلى اليسار بخط Cairo، مع محاذاة صحيحة للتنقل والنماذج والقوائم.',
      note: 'يُحفظ اختيار اللغة فورًا على هذا الجهاز.',
      hint: 'جرّب مبدّل FR / AR في شريط التنقل.',
    },
    project: {
      eyebrow: 'بناء تدريجي',
      title: 'مشروع حقيقي، يُتحقق منه خطوة بخطوة.',
      description:
        'يتقدم FST Campus دون بيانات مُختلقة أو اختصارات تقنية. تُبنى كل وحدة وتُختبر وتُؤمَّن قبل الانتقال إلى التي تليها.',
      items: [
        {
          title: 'الأمان أولًا',
          description: 'أدوار وسياسات RLS وتتبع للعمليات الحساسة.',
        },
        {
          title: 'بيانات موثوقة',
          description:
            'لا يتم اختراع أي جدول أو نتيجة أو وثيقة رسمية.',
        },
        {
          title: 'الويب + أندرويد أصلي',
          description: 'تطبيق Java وXML مستقل، دون WebView.',
        },
      ],
      ctaTitle: 'المنصة تتخذ شكلها.',
      ctaDescription:
        'أساس الواجهة والمصادقة الآمنة جاهزان. ستعتمد الوحدات القادمة على أدوار وسياسات RLS يتم التحقق منها داخل قاعدة البيانات.',
      primaryCta: 'استكشف الخدمات',
      secondaryCta: 'العودة إلى الأعلى',
    },
    footer: {
      tagline:
        'المنصة الرقمية للمجتمع الجامعي لكلية العلوم والتقنيات بسيدي بوزيد.',
      navigationTitle: 'التنقل',
      projectTitle: 'المشروع',
      stack: [
        'الويب — React + TypeScript',
        'أندرويد — Java + XML',
        'الخادم — Supabase',
      ],
      stageTitle: 'الحالة الحالية',
      stage: 'المرحلة 5 — حسابات آمنة',
      note: 'لا تُنشر أي بيانات رسمية في هذه المرحلة.',
      copyright: '© {year} FST Campus. جميع الحقوق محفوظة.',
    },
    config: {
      eyebrow: 'إعداد مطلوب',
      title: 'يجب إعداد اتصال Supabase.',
      missingText:
        'أضف VITE_SUPABASE_URL و VITE_SUPABASE_PUBLISHABLE_KEY إلى web/.env.local ثم أعد تشغيل خادم التطوير.',
      secretText:
        'المفتاح الحالي مفتاح سري ويجب ألا يُستخدم أبدًا في المتصفح. استبدله بمفتاح publishable الخاص بالمشروع. إذا تم كشف المفتاح السري، فأعد تعيينه من لوحة تحكم Supabase.',
      note: 'لا تضع أي مفتاح سري في متغير يبدأ بـ VITE_. راجع web/.env.example و supabase/README.md.',
      demoNotice:
        'ما زال العرض التجريبي للواجهة متاحًا: تعمل وحدات العرض دون اتصال Supabase.',
      demoLink: 'عرض وحدات العرض التجريبي',
      reload: 'إعادة تحميل الصفحة',
    },
    notFound: {
      eyebrow: 'خطأ 404',
      title: 'الصفحة غير موجودة',
      description: 'الصفحة المطلوبة غير موجودة أو غير متاحة بعد.',
      back: 'العودة إلى الرئيسية',
    },
  },
}
