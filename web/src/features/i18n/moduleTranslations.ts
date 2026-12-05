import type { Language } from './translations'

export type CampusModuleId =
  | 'resources'
  | 'exams'
  | 'timetable'
  | 'results'
  | 'announcements'
  | 'documents'
  | 'structure'
  | 'lostFound'
  | 'internships'
  | 'clubs'
  | 'campusMap'
  | 'assistant'
  | 'planner'
  | 'community'
  | 'messages'
  | 'notifications'
  | 'favourites'

export interface ModuleCopy {
  title: string
  description: string
}

export type ModulePhase = 1 | 2 | 3 | 4

export const moduleTranslations: Record<
  Language,
  Record<CampusModuleId, ModuleCopy>
> = {
  fr: {
    resources: {
      title: 'Ressources académiques',
      description:
        'Cours, TD, TP et documents classés par département, niveau, semestre et matière.',
    },
    exams: {
      title: 'Examens et corrections',
      description:
        'Sujets d’examens, sessions de rattrapage et corrections autorisées.',
    },
    timetable: {
      title: 'Emploi du temps',
      description:
        'Créneaux par groupe, enseignant et salle, publiés par l’administration.',
    },
    results: {
      title: 'Notes et résultats',
      description:
        'Saisie par les enseignants, validation puis publication des résultats.',
    },
    announcements: {
      title: 'Annonces',
      description:
        'Communications officielles ciblées par rôle, département et niveau.',
    },
    documents: {
      title: 'Documents administratifs',
      description:
        'Attestations, formulaires et documents utiles téléchargeables.',
    },
    structure: {
      title: 'Structure académique',
      description:
        'Départements, niveaux, groupes, matières et salles du campus.',
    },
    lostFound: {
      title: 'Objets perdus',
      description:
        'Déclaration et consultation des objets trouvés sur le campus.',
    },
    internships: {
      title: 'Stages et opportunités',
      description:
        'Offres de stages, projets et opportunités validées par la faculté.',
    },
    clubs: {
      title: 'Clubs et événements',
      description:
        'Clubs étudiants, activités et calendrier des événements du campus.',
    },
    campusMap: {
      title: 'Carte du campus',
      description:
        'Bâtiments, salles et points utiles sur un plan configurable.',
    },
    assistant: {
      title: 'Assistant virtuel',
      description:
        'Assistant pour répondre aux questions fréquentes sur le campus.',
    },
    planner: {
      title: 'Planificateur d’études',
      description:
        'Tâches par matière, échéances et minuteur Pomodoro pour organiser ses révisions.',
    },
    community: {
      title: 'Communauté',
      description:
        'Forum étudiant : publications, commentaires et entraide entre étudiants.',
    },
    messages: {
      title: 'Messages',
      description:
        'Conversations entre étudiants, enseignants et clubs du campus.',
    },
    notifications: {
      title: 'Notifications',
      description:
        'Alertes système, annonces et informations de compte, au même endroit.',
    },
    favourites: {
      title: 'Favoris',
      description:
        'Examens, ressources, documents, clubs et événements enregistrés.',
    },
  },
  ar: {
    resources: {
      title: 'الموارد الأكاديمية',
      description:
        'دروس وأعمال موجّهة وتطبيقية ووثائق مرتبة حسب القسم والمستوى والسداسي والمادة.',
    },
    exams: {
      title: 'الامتحانات والتصحيحات',
      description:
        'مواضيع الامتحانات ودورات التدارك والتصحيحات المرخّصة.',
    },
    timetable: {
      title: 'الجدول الزمني',
      description:
        'الحصص حسب المجموعة والأستاذ والقاعة، تنشرها الإدارة.',
    },
    results: {
      title: 'الدرجات والنتائج',
      description:
        'إدخال من الأساتذة، ثم مراجعة ونشر النتائج من الإدارة.',
    },
    announcements: {
      title: 'الإعلانات',
      description:
        'بلاغات رسمية موجّهة حسب الدور والقسم والمستوى.',
    },
    documents: {
      title: 'الوثائق الإدارية',
      description:
        'شهادات واستمارات ووثائق مفيدة قابلة للتحميل.',
    },
    structure: {
      title: 'الهيكل الأكاديمي',
      description:
        'أقسام ومستويات ومجموعات ومواد وقاعات الحرم الجامعي.',
    },
    lostFound: {
      title: 'المفقودات',
      description:
        'الإبلاغ عن المفقودات والاطلاع على الأشياء التي عُثر عليها في الحرم الجامعي.',
    },
    internships: {
      title: 'التدريبات والفرص',
      description:
        'عروض تدريب ومشاريع وفرص مصادق عليها من الكلية.',
    },
    clubs: {
      title: 'النوادي والفعاليات',
      description:
        'النوادي الطلابية والأنشطة ورزنامة فعاليات الحرم الجامعي.',
    },
    campusMap: {
      title: 'خريطة الحرم الجامعي',
      description:
        'المباني والقاعات والنقاط المفيدة على خريطة قابلة للإعداد.',
    },
    assistant: {
      title: 'المساعد الافتراضي',
      description:
        'مساعد للإجابة عن الأسئلة الشائعة حول الحرم الجامعي.',
    },
    planner: {
      title: 'مخطط الدراسة',
      description:
        'مهام حسب المادة ومواعيد نهائية ومؤقت بومودورو لتنظيم المراجعة.',
    },
    community: {
      title: 'المجتمع',
      description:
        'منتدى طلابي: منشورات وتعليقات ومساعدة متبادلة بين الطلبة.',
    },
    messages: {
      title: 'الرسائل',
      description:
        'محادثات بين الطلبة والأساتذة ونوادي الحرم الجامعي.',
    },
    notifications: {
      title: 'الإشعارات',
      description:
        'تنبيهات النظام والإعلانات ومعلومات الحساب في مكان واحد.',
    },
    favourites: {
      title: 'المفضلة',
      description:
        'امتحانات وموارد ووثائق ونوادٍ وفعاليات محفوظة.',
    },
  },
}

export const modulePhaseTranslations: Record<
  Language,
  Record<ModulePhase, string>
> = {
  fr: {
    1: 'Phase 1 — Socle et consultation',
    2: 'Phase 2 — Espace étudiant',
    3: 'Phase 3 — Enseignants et administration',
    4: 'Phase 4 — Vie de campus',
  },
  ar: {
    1: 'المرحلة 1 — الأساس والاستشارة',
    2: 'المرحلة 2 — مساحة الطالب',
    3: 'المرحلة 3 — الأساتذة والإدارة',
    4: 'المرحلة 4 — حياة الحرم الجامعي',
  },
}
