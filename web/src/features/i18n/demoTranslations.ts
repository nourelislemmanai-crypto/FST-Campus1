import type { Language } from './translations'

export interface DemoTranslation {
  nav: string
  hub: {
    eyebrow: string
    title: string
    description: string
    count: string
    reset: string
    resetConfirmTitle: string
    resetConfirmText: string
    resetDone: string
    resetHint: string
  }
  common: {
    demoBadge: string
    demoBanner: string
    demoActionNote: string
    search: string
    searchPlaceholder: string
    filters: string
    all: string
    resetFilters: string
    loading: string
    errorTitle: string
    errorText: string
    retry: string
    emptyTitle: string
    emptyText: string
    results: string
    add: string
    edit: string
    delete: string
    save: string
    cancel: string
    close: string
    confirm: string
    actions: string
    details: string
    preview: string
    download: string
    date: string
    status: string
    type: string
    category: string
    description: string
    title: string
    name: string
    required: string
    saved: string
    deleted: string
    backToModules: string
    openModule: string
    none: string
    notSpecified: string
  }
  announcements: {
    title: string
    description: string
    searchPlaceholder: string
    add: string
    edit: string
    formTitle: string
    fields: {
      titleFr: string
      titleAr: string
      bodyFr: string
      bodyAr: string
      category: string
      audience: string
      pinned: string
    }
    categories: Record<string, string>
    audiences: Record<string, string>
    emptyTitle: string
    emptyText: string
    manageHint: string
    publicTitle: string
    publicDescription: string
    teacherTitle: string
    teacherDescription: string
    adminTitle: string
    adminDescription: string
    demoNotice: string
    manageInDemo: string
  }
  structure: {
    title: string
    description: string
    tabs: Record<
      | 'departments'
      | 'levels'
      | 'groups'
      | 'subjects'
      | 'rooms'
      | 'years'
      | 'specialties',
      string
    >
    addTitles: Record<
      | 'departments'
      | 'levels'
      | 'groups'
      | 'subjects'
      | 'rooms'
      | 'years'
      | 'specialties',
      string
    >
    editTitles: Record<
      | 'departments'
      | 'levels'
      | 'groups'
      | 'subjects'
      | 'rooms'
      | 'years'
      | 'specialties',
      string
    >
    fields: {
      code: string
      nameFr: string
      nameAr: string
      rank: string
      department: string
      level: string
      semester: string
      credits: string
      building: string
      capacity: string
      head: string
      studentCount: string
      roomType: string
      year: string
      specialty: string
      startYear: string
      label: string
      chapter: string
      order: string
    }
    roomTypes: Record<'lecture' | 'lab' | 'tutorial', string>
    emptyTitles: Record<
      | 'departments'
      | 'levels'
      | 'groups'
      | 'subjects'
      | 'rooms'
      | 'years'
      | 'specialties',
      string
    >
    emptyText: string
    related: string
  }
  documents: {
    title: string
    description: string
    searchPlaceholder: string
    add: string
    edit: string
    formTitle: string
    fields: {
      fileName: string
      pages: string
      updatedAt: string
    }
    categories: Record<string, string>
    emptyTitle: string
    emptyText: string
    downloadNote: string
  }
  timetable: {
    title: string
    description: string
    filters: {
      group: string
      teacher: string
      room: string
      view: string
    }
    views: {
      week: string
      list: string
    }
    days: string[]
    types: Record<'course' | 'td' | 'tp' | 'exam', string>
    add: string
    edit: string
    formTitle: string
    fields: {
      day: string
      start: string
      end: string
      subject: string
      group: string
      teacher: string
      room: string
      type: string
    }
    emptyTitle: string
    emptyText: string
    weekHint: string
  }
  resources: {
    title: string
    description: string
    searchPlaceholder: string
    add: string
    edit: string
    formTitle: string
    types: Record<
      | 'course'
      | 'td'
      | 'tp'
      | 'exam'
      | 'correction'
      | 'video'
      | 'external',
      string
    >
    fields: {
      subject: string
      level: string
      fileType: string
      size: string
      downloads: string
      url: string
      year: string
      specialty: string
      semester: string
    }
    chaptersTitle: string
    chaptersEmpty: string
    chaptersHint: string
    openLink: string
    emptyTitle: string
    emptyText: string
    downloadNote: string
  }
  results: {
    title: string
    description: string
    student: string
    semester: string
    subject: string
    cc: string
    exam: string
    average: string
    credits: string
    status: string
    validated: string
    compensated: string
    failed: string
    overall: string
    overallHint: string
    add: string
    edit: string
    formTitle: string
    emptyTitle: string
    emptyText: string
    legendTitle: string
    legend: string
    workflow: {
      demoRole: string
      demoRoleNote: string
      roles: Record<'student' | 'teacher' | 'admin', string>
      statuses: Record<
        'draft' | 'submitted' | 'under_review' | 'published' | 'rejected',
        string
      >
      workflowStatus: string
      submitForReview: string
      startReview: string
      approvePublish: string
      reject: string
      auditLog: string
      auditEmpty: string
      reviewQueue: string
      reviewQueueEmpty: string
      teacherHint: string
      adminHint: string
      studentHint: string
      publishedOnlyNote: string
      submittedBy: string
      reviewedBy: string
      publishedAt: string
    }
  }
  exams: {
    title: string
    description: string
    searchPlaceholder: string
    add: string
    edit: string
    formTitle: string
    sessions: Record<'normal' | 'rattrapage' | 'principal', string>
    types: Record<'ds' | 'exam' | 'controle' | 'tp', string>
    fields: {
      subject: string
      level: string
      year: string
      session: string
      type: string
      pages: string
      specialty: string
      correctionLabel: string
    }
    correctionBadge: string
    correctionNote: string
    emptyTitle: string
    emptyText: string
    downloadNote: string
  }
  lostFound: {
    title: string
    description: string
    searchPlaceholder: string
    add: string
    edit: string
    formTitle: string
    types: Record<'lost' | 'found', string>
    categories: Record<string, string>
    statuses: Record<'open' | 'resolved', string>
    fields: {
      location: string
      contact: string
      reportedAt: string
    }
    markResolved: string
    emptyTitle: string
    emptyText: string
    privacyNote: string
  }
  internships: {
    title: string
    description: string
    searchPlaceholder: string
    add: string
    edit: string
    formTitle: string
    types: Record<'internship' | 'job', string>
    domains: Record<string, string>
    fields: {
      company: string
      location: string
      duration: string
      deadline: string
      remote: string
      domain: string
      apply: string
      applicationTitle: string
      applicantName: string
      applicantEmail: string
      message: string
      submitApplication: string
      applicationSent: string
      applicationNote: string
    }
    remote: string
    onsite: string
    emptyTitle: string
    emptyText: string
  }
  clubs: {
    title: string
    description: string
    searchPlaceholder: string
    tabs: {
      clubs: string
      events: string
    }
    categories: Record<string, string>
    fields: {
      members: string
      meeting: string
      join: string
      leave: string
      joined: string
      seats: string
      register: string
      registered: string
      club: string
    }
    addClub: string
    addEvent: string
    editClub: string
    editEvent: string
    emptyTitle: string
    emptyText: string
  }
  map: {
    title: string
    description: string
    searchPlaceholder: string
    filters: {
      type: string
    }
    types: Record<'building' | 'service' | 'room' | 'landmark', string>
    fields: {
      building: string
      floor: string
      x: string
      y: string
    }
    add: string
    edit: string
    formTitle: string
    emptyTitle: string
    emptyText: string
    hint: string
    legend: string
  }
  assistant: {
    title: string
    description: string
    placeholder: string
    send: string
    clear: string
    welcome: string
    disclaimer: string
    suggestions: string[]
    suggestionsTitle: string
    online: string
    fallback: string
    answers: Record<string, string>
  }
  planner: {
    title: string
    description: string
    searchPlaceholder: string
    add: string
    edit: string
    formTitle: string
    fields: {
      title: string
      subject: string
      dueDate: string
      priority: string
      done: string
    }
    priorities: Record<'low' | 'medium' | 'high', string>
    progress: string
    progressLabel: string
    upcoming: string
    noUpcoming: string
    timerTitle: string
    timerHint: string
    timerTask: string
    durations: Record<'15' | '25' | '50', string>
    start: string
    pause: string
    resume: string
    reset: string
    timerDone: string
    sessionsTitle: string
    totalMinutes: string
    kinds: Record<'pomodoro' | 'revision', string>
    markDone: string
    markUndone: string
    emptyTitle: string
    emptyText: string
    overdue: string
    dueToday: string
    dueSoon: string
    allDone: string
  }
  community: {
    title: string
    description: string
    searchPlaceholder: string
    add: string
    edit: string
    formTitle: string
    fields: {
      title: string
      body: string
      group: string
      anonymous: string
    }
    groups: Record<string, string>
    like: string
    unlike: string
    likes: string
    comments: string
    addComment: string
    commentPlaceholder: string
    sendComment: string
    save: string
    saved: string
    anonymousLabel: string
    emptyTitle: string
    emptyText: string
    backToPosts: string
    authorYou: string
    noComments: string
    deleteComment: string
  }
  messages: {
    title: string
    description: string
    searchPlaceholder: string
    placeholder: string
    send: string
    markRead: string
    unread: string
    emptyConversations: string
    emptyMessages: string
    selectConversation: string
    you: string
    participants: string
  }
  notifications: {
    title: string
    description: string
    types: Record<'system' | 'announcement' | 'account', string>
    markRead: string
    markAllRead: string
    unread: string
    read: string
    emptyTitle: string
    emptyText: string
    allRead: string
  }
  favourites: {
    title: string
    description: string
    searchPlaceholder: string
    types: Record<string, string>
    remove: string
    open: string
    emptyTitle: string
    emptyText: string
    addFavourite: string
    removeFavourite: string
    savedHint: string
    itemMissing: string
  }
  dashboards: {
    greeting: string
    upcomingTimetable: string
    recentAnnouncements: string
    tasksDue: string
    noTasks: string
    noAnnouncements: string
    noUpcoming: string
    unreadNotifications: string
    unreadMessages: string
    favouritesCount: string
    pendingReview: string
    reviewQueue: string
    drafts: string
    published: string
    myAverage: string
    subjectsTaught: string
    quickLinks: string
    viewAll: string
    demoStudents: string
    demoAnnouncements: string
    recentAudit: string
    totalResults: string
    publishedResults: string
    noAudit: string
    mySubjects: string
  }
  courses: {
    title: string
    description: string
    chaptersTitle: string
    chaptersEmpty: string
    chaptersHint: string
    year: string
    specialty: string
    semester: string
    subject: string
    order: string
  }
}

export const demoTranslations: Record<Language, DemoTranslation> = {
  fr: {
    nav: 'Modules',
    hub: {
      eyebrow: 'Démonstration frontend',
      title: 'Explorez les modules de FST Campus',
      description:
        'Dix-sept modules interactifs construits avec des données locales de démonstration. Aucune connexion Supabase, aucune donnée officielle et aucune action réelle ne sont effectuées.',
      count: '{count} modules de démonstration',
      reset: 'Réinitialiser les données de démo',
      resetConfirmTitle: 'Réinitialiser toutes les données de démonstration ?',
      resetConfirmText:
        'Toutes les modifications locales seront perdues. Aucune base Supabase ne sera touchée.',
      resetDone: 'Les données de démonstration ont été réinitialisées.',
      resetHint:
        'Les ajouts et modifications sont enregistrés uniquement dans ce navigateur.',
    },
    common: {
      demoBadge: 'Démo',
      demoBanner:
        'Données locales de démonstration. Aucune information officielle de la FST Sidi Bouzid n’est affichée.',
      demoActionNote:
        'Cette action modifie uniquement les données de démonstration dans votre navigateur.',
      search: 'Rechercher',
      searchPlaceholder: 'Rechercher…',
      filters: 'Filtres',
      all: 'Tous',
      resetFilters: 'Réinitialiser les filtres',
      loading: 'Chargement des données de démonstration…',
      errorTitle: 'Impossible de charger les données',
      errorText:
        'Les données locales de démonstration n’ont pas pu être lues. Réessayez ou réinitialisez la démo.',
      retry: 'Réessayer',
      emptyTitle: 'Aucun résultat',
      emptyText: 'Modifiez la recherche ou les filtres pour afficher des éléments.',
      results: '{count} résultat(s)',
      add: 'Ajouter',
      edit: 'Modifier',
      delete: 'Supprimer',
      save: 'Enregistrer',
      cancel: 'Annuler',
      close: 'Fermer',
      confirm: 'Confirmer',
      actions: 'Actions',
      details: 'Détails',
      preview: 'Aperçu',
      download: 'Télécharger',
      date: 'Date',
      status: 'Statut',
      type: 'Type',
      category: 'Catégorie',
      description: 'Description',
      title: 'Titre',
      name: 'Nom',
      required: 'Ce champ est obligatoire.',
      saved: 'Modification enregistrée localement.',
      deleted: 'Élément supprimé localement.',
      backToModules: 'Retour aux modules',
      openModule: 'Ouvrir le module',
      none: 'Aucun',
      notSpecified: 'Non précisé',
    },
    announcements: {
      title: 'Annonces',
      description:
        'Consultez, recherchez et gérez des annonces de démonstration par catégorie et par public.',
      searchPlaceholder: 'Rechercher une annonce…',
      add: 'Nouvelle annonce',
      edit: 'Modifier l’annonce',
      formTitle: 'Annonce de démonstration',
      fields: {
        titleFr: 'Titre en français',
        titleAr: 'Titre en arabe',
        bodyFr: 'Contenu en français',
        bodyAr: 'Contenu en arabe',
        category: 'Catégorie',
        audience: 'Public cible',
        pinned: 'Épingler en haut',
      },
      categories: {
        academic: 'Académique',
        exam: 'Examens',
        campus: 'Campus',
        event: 'Événement',
      },
      audiences: {
        all: 'Tous',
        student: 'Étudiants',
        teacher: 'Enseignants',
        admin: 'Administration',
      },
      emptyTitle: 'Aucune annonce',
      emptyText: 'Aucune annonce ne correspond à la recherche.',
      manageHint: 'Les annonces sont fictives et modifiables localement.',
      publicTitle: 'Annonces publiques',
      publicDescription:
        'Consultez les annonces de démonstration publiées pour tous. Ces annonces sont fictives et ne constituent pas une communication officielle.',
      teacherTitle: 'Annonces — Enseignants',
      teacherDescription:
        'Annonces de démonstration destinées aux enseignants et à l’ensemble du campus.',
      adminTitle: 'Annonces — Administration',
      adminDescription:
        'Toutes les annonces de démonstration. La publication se fera depuis l’espace administration une fois la base connectée.',
      demoNotice:
        'Démonstration locale : les annonces affichées sont fictives et stockées uniquement dans votre navigateur.',
      manageInDemo:
        'Gérer les annonces dans le module de démonstration',
    },
    structure: {
      title: 'Structure académique',
      description:
        'Explorez et modifiez des départements, niveaux, groupes, matières et salles de démonstration.',
      tabs: {
        departments: 'Départements',
        levels: 'Niveaux',
        groups: 'Groupes',
        subjects: 'Matières',
        rooms: 'Salles',
        years: 'Années',
        specialties: 'Spécialités',
      },
      addTitles: {
        departments: 'Ajouter un département',
        levels: 'Ajouter un niveau',
        groups: 'Ajouter un groupe',
        subjects: 'Ajouter une matière',
        rooms: 'Ajouter une salle',
        years: 'Ajouter une année',
        specialties: 'Ajouter une spécialité',
      },
      editTitles: {
        departments: 'Modifier le département',
        levels: 'Modifier le niveau',
        groups: 'Modifier le groupe',
        subjects: 'Modifier la matière',
        rooms: 'Modifier la salle',
        years: 'Modifier l’année',
        specialties: 'Modifier la spécialité',
      },
      fields: {
        code: 'Code',
        nameFr: 'Nom en français',
        nameAr: 'Nom en arabe',
        rank: 'Rang',
        department: 'Département',
        level: 'Niveau',
        semester: 'Semestre',
        credits: 'Crédits',
        building: 'Bâtiment',
        capacity: 'Capacité',
        head: 'Responsable',
        studentCount: 'Effectif',
        roomType: 'Type de salle',
        year: 'Année universitaire',
        specialty: 'Spécialité',
        startYear: 'Année de début',
        label: 'Libellé',
        chapter: 'Chapitre',
        order: 'Ordre',
      },
      roomTypes: {
        lecture: 'Cours magistral',
        lab: 'Laboratoire',
        tutorial: 'TD',
      },
      emptyTitles: {
        departments: 'Aucun département',
        levels: 'Aucun niveau',
        groups: 'Aucun groupe',
        subjects: 'Aucune matière',
        rooms: 'Aucune salle',
        years: 'Aucune année',
        specialties: 'Aucune spécialité',
      },
      emptyText: 'Ajoutez un élément de démonstration ou modifiez les filtres.',
      related: 'Données liées',
    },
    documents: {
      title: 'Documents',
      description:
        'Parcourez une bibliothèque documentaire de démonstration, prévisualisez et générez des fichiers fictifs.',
      searchPlaceholder: 'Rechercher un document…',
      add: 'Nouveau document',
      edit: 'Modifier le document',
      formTitle: 'Document de démonstration',
      fields: {
        fileName: 'Nom du fichier',
        pages: 'Nombre de pages',
        updatedAt: 'Date de mise à jour',
      },
      categories: {
        administrative: 'Administratif',
        academic: 'Académique',
        form: 'Formulaire',
        guide: 'Guide',
      },
      emptyTitle: 'Aucun document',
      emptyText: 'Aucun document ne correspond à la recherche.',
      downloadNote:
        'Le téléchargement génère un fichier texte de démonstration, pas le document original.',
    },
    timetable: {
      title: 'Emploi du temps',
      description:
        'Consultez un emploi du temps fictif par groupe, enseignant ou salle, en vue semaine ou en liste.',
      filters: {
        group: 'Groupe',
        teacher: 'Enseignant',
        room: 'Salle',
        view: 'Affichage',
      },
      views: {
        week: 'Semaine',
        list: 'Liste',
      },
      days: ['Lundi', 'Mardi', 'Mercredi', 'Jeudi', 'Vendredi', 'Samedi'],
      types: {
        course: 'Cours',
        td: 'TD',
        tp: 'TP',
        exam: 'Examen',
      },
      add: 'Ajouter un créneau',
      edit: 'Modifier le créneau',
      formTitle: 'Créneau de démonstration',
      fields: {
        day: 'Jour',
        start: 'Début',
        end: 'Fin',
        subject: 'Matière',
        group: 'Groupe',
        teacher: 'Enseignant',
        room: 'Salle',
        type: 'Type',
      },
      emptyTitle: 'Aucun créneau',
      emptyText: 'Aucun créneau ne correspond aux filtres.',
      weekHint:
        'Cliquez sur un créneau pour afficher ses détails. Les horaires sont fictifs.',
    },
    resources: {
      title: 'Ressources académiques',
      description:
        'Recherchez des supports de cours, TD, TP et corrections de démonstration.',
      searchPlaceholder: 'Rechercher une ressource…',
      add: 'Nouvelle ressource',
      edit: 'Modifier la ressource',
      formTitle: 'Ressource de démonstration',
      types: {
        course: 'Cours',
        td: 'TD',
        tp: 'TP',
        exam: 'Examen',
        correction: 'Correction',
        video: 'Vidéo',
        external: 'Lien externe',
      },
      fields: {
        subject: 'Matière',
        level: 'Niveau',
        fileType: 'Format',
        size: 'Taille',
        downloads: 'Téléchargements',
        url: 'Lien (démo)',
        year: 'Année universitaire',
        specialty: 'Spécialité',
        semester: 'Semestre',
      },
      chaptersTitle: 'Chapitres du cours',
      chaptersEmpty:
        'Aucun chapitre pour cette matière dans la démo.',
      chaptersHint:
        'Les chapitres sont des exemples fictifs pour organiser les ressources par matière.',
      openLink: 'Ouvrir le lien (démo)',
      emptyTitle: 'Aucune ressource',
      emptyText: 'Aucune ressource ne correspond à la recherche.',
      downloadNote:
        'Le téléchargement produit un fichier texte de démonstration.',
    },
    results: {
      title: 'Notes et résultats',
      description:
        'Consultez des résultats fictifs par étudiant et par semestre, avec moyenne pondérée et statut.',
      student: 'Étudiant de démonstration',
      semester: 'Semestre',
      subject: 'Matière',
      cc: 'Contrôle continu',
      exam: 'Examen',
      average: 'Moyenne',
      credits: 'Crédits',
      status: 'Statut',
      validated: 'Validé',
      compensated: 'Compensé',
      failed: 'Non validé',
      overall: 'Moyenne générale',
      overallHint: 'Moyenne pondérée par les crédits, calculée localement.',
      add: 'Ajouter une note',
      edit: 'Modifier la note',
      formTitle: 'Note de démonstration',
      emptyTitle: 'Aucune note',
      emptyText: 'Aucune note pour cet étudiant et ce semestre.',
      legendTitle: 'Règles de démonstration — exemple, non officielles',
      legend:
        'Moyenne = contrôle continu 40 % + examen 60 % ; validé ≥ 10, compensé ≥ 9. Ces règles sont des exemples configurables pour la démonstration : elles ne représentent aucune règle officielle de la FST, et les notes affichées sont fictives.',
      workflow: {
        demoRole: 'Rôle démo',
        demoRoleNote:
          'Sélecteur local uniquement : il change l’affichage de cette page de démonstration, ce n’est pas une authentification.',
        roles: {
          student: 'Étudiant',
          teacher: 'Enseignant',
          admin: 'Administration',
        },
        statuses: {
          draft: 'Brouillon',
          submitted: 'Soumise',
          under_review: 'En révision',
          published: 'Publiée',
          rejected: 'Rejetée',
        },
        workflowStatus: 'Circuit de validation',
        submitForReview: 'Soumettre pour révision',
        startReview: 'Mettre en révision',
        approvePublish: 'Approuver et publier',
        reject: 'Rejeter',
        auditLog: 'Journal des actions',
        auditEmpty: 'Aucune action enregistrée.',
        reviewQueue: 'File de révision',
        reviewQueueEmpty: 'Aucune note en attente de révision.',
        teacherHint:
          'Saisissez les notes des matières de démonstration, puis soumettez-les pour révision. Un brouillon n’est visible par aucun étudiant.',
        adminHint:
          'Examinez les notes soumises, puis approuvez et publiez, ou rejetez. Chaque action est consignée dans le journal.',
        studentHint:
          'Vous ne voyez que vos propres résultats publiés. Les notes non publiées sont masquées.',
        publishedOnlyNote:
          'Seules les notes publiées sont visibles ici. Les brouillons, notes soumises et notes en révision sont masqués.',
        submittedBy: 'Soumise par',
        reviewedBy: 'Révisée par',
        publishedAt: 'Publiée le',
      },
    },
    exams: {
      title: 'Examens',
      description:
        'Parcourez des sujets d’examen de démonstration par matière, niveau, année et session.',
      searchPlaceholder: 'Rechercher un examen…',
      add: 'Nouvel examen',
      edit: 'Modifier l’examen',
      formTitle: 'Examen de démonstration',
      sessions: {
        normal: 'Session normale',
        rattrapage: 'Rattrapage',
        principal: 'Session principale',
      },
      types: {
        ds: 'DS',
        exam: 'Examen',
        controle: 'Contrôle',
        tp: 'TP',
      },
      correctionBadge: 'Correction (démo)',
      correctionNote:
        'Correction d’exemple fournie dans la démo : ce n’est pas un document officiel vérifié.',
      fields: {
        subject: 'Matière',
        level: 'Niveau',
        year: 'Année',
        session: 'Session',
        type: 'Type',
        pages: 'Pages',
        specialty: 'Spécialité',
        correctionLabel: 'Libellé de la correction (démo)',
      },
      emptyTitle: 'Aucun examen',
      emptyText: 'Aucun examen ne correspond à la recherche.',
      downloadNote:
        'Le téléchargement génère un fichier texte de démonstration.',
    },
    lostFound: {
      title: 'Objets trouvés',
      description:
        'Déclarez ou recherchez des objets perdus et trouvés dans le cadre de la démonstration.',
      searchPlaceholder: 'Rechercher un objet…',
      add: 'Signaler un objet',
      edit: 'Modifier le signalement',
      formTitle: 'Signalement de démonstration',
      types: {
        lost: 'Perdu',
        found: 'Trouvé',
      },
      categories: {
        electronics: 'Électronique',
        documents: 'Documents',
        keys: 'Clés',
        clothing: 'Vêtements',
        other: 'Autre',
      },
      statuses: {
        open: 'En cours',
        resolved: 'Résolu',
      },
      fields: {
        location: 'Lieu',
        contact: 'Contact de démonstration',
        reportedAt: 'Date du signalement',
      },
      markResolved: 'Marquer comme résolu',
      emptyTitle: 'Aucun objet',
      emptyText: 'Aucun objet ne correspond à la recherche.',
      privacyNote:
        'Les contacts affichés sont fictifs. Ne publiez jamais de données personnelles réelles dans la démo.',
    },
    internships: {
      title: 'Stages et opportunités',
      description:
        'Explorez des offres fictives de stages et d’emplois, puis simulez une candidature locale.',
      searchPlaceholder: 'Rechercher une offre…',
      add: 'Nouvelle offre',
      edit: 'Modifier l’offre',
      formTitle: 'Offre de démonstration',
      types: {
        internship: 'Stage',
        job: 'Emploi',
      },
      domains: {
        software: 'Logiciel',
        networks: 'Réseaux',
        data: 'Données',
        engineering: 'Ingénierie',
        management: 'Gestion',
      },
      fields: {
        company: 'Entreprise',
        location: 'Lieu',
        duration: 'Durée',
        deadline: 'Date limite',
        remote: 'Télétravail',
        domain: 'Domaine',
        apply: 'Postuler (démo)',
        applicationTitle: 'Candidature de démonstration',
        applicantName: 'Nom',
        applicantEmail: 'Email',
        message: 'Message',
        submitApplication: 'Envoyer la candidature fictive',
        applicationSent:
          'Candidature simulée. Aucune donnée n’a été envoyée à une entreprise.',
        applicationNote:
          'Cette candidature reste dans votre navigateur et n’est transmise à personne.',
      },
      remote: 'Télétravail possible',
      onsite: 'Sur site',
      emptyTitle: 'Aucune offre',
      emptyText: 'Aucune offre ne correspond à la recherche.',
    },
    clubs: {
      title: 'Clubs et événements',
      description:
        'Découvrez des clubs et événements fictifs, rejoignez un club ou inscrivez-vous localement.',
      searchPlaceholder: 'Rechercher un club ou un événement…',
      tabs: {
        clubs: 'Clubs',
        events: 'Événements',
      },
      categories: {
        tech: 'Technologie',
        culture: 'Culture',
        sport: 'Sport',
        science: 'Sciences',
        social: 'Solidarité',
      },
      fields: {
        members: 'Membres',
        meeting: 'Réunion',
        join: 'Rejoindre',
        leave: 'Quitter',
        joined: 'Membre',
        seats: 'Places',
        register: 'S’inscrire',
        registered: 'Inscrit',
        club: 'Club',
      },
      addClub: 'Nouveau club',
      addEvent: 'Nouvel événement',
      editClub: 'Modifier le club',
      editEvent: 'Modifier l’événement',
      emptyTitle: 'Aucun élément',
      emptyText: 'Aucun club ou événement ne correspond à la recherche.',
    },
    map: {
      title: 'Carte du campus',
      description:
        'Explorez un plan interactif de démonstration avec bâtiments, services, salles et points utiles.',
      searchPlaceholder: 'Rechercher un lieu…',
      filters: {
        type: 'Type de lieu',
      },
      types: {
        building: 'Bâtiment',
        service: 'Service',
        room: 'Salle',
        landmark: 'Point utile',
      },
      fields: {
        building: 'Bâtiment',
        floor: 'Étage',
        x: 'Position horizontale (%)',
        y: 'Position verticale (%)',
      },
      add: 'Ajouter un lieu',
      edit: 'Modifier le lieu',
      formTitle: 'Lieu de démonstration',
      emptyTitle: 'Aucun lieu',
      emptyText: 'Aucun lieu ne correspond à la recherche.',
      hint: 'Cliquez sur un repère pour afficher ses détails. Le plan est fictif.',
      legend: 'Légende',
    },
    assistant: {
      title: 'Assistant FST',
      description:
        'Un assistant local à règles simples pour découvrir les modules. Aucune IA externe n’est connectée.',
      placeholder: 'Posez une question sur les modules…',
      send: 'Envoyer',
      clear: 'Effacer la conversation',
      welcome:
        'Bonjour ! Je suis un assistant de démonstration. Je peux vous orienter vers les modules Annonces, Emploi du temps, Résultats, Documents, Stages, Clubs, Carte et autres.',
      disclaimer:
        'Réponses locales et fictives, fondées uniquement sur les informations vérifiées de la démo. L’assistant n’invente jamais de dates d’examen, d’horaires, de numéros de salle, de notes ni d’annonces officielles : quand une information n’est pas disponible, il le dit clairement. Aucune IA externe n’est connectée.',
      suggestions: [
        'Où voir les annonces ?',
        'Comment consulter l’emploi du temps ?',
        'Où sont mes résultats ?',
        'Comment trouver un stage ?',
      ],
      suggestionsTitle: 'Questions suggérées',
      online: 'En ligne',
      fallback:
        'Je n’ai pas de réponse vérifiée pour cette question dans la démo. Je ne peux pas inventer de dates, d’horaires, de salles ou de notes : essayez un mot-clé comme annonces, emploi du temps, résultats, documents, stages, clubs, carte, examens, ressources, planificateur, communauté, messages, notifications ou favoris.',
      answers: {
        announcements:
          'Le module Annonces permet de rechercher et gérer des annonces fictives. Ouvrez /modules/announcements.',
        structure:
          'Le module Structure académique présente les départements, niveaux, groupes, matières et salles de démonstration. Ouvrez /modules/structure.',
        documents:
          'Le module Documents regroupe des documents fictifs avec recherche, filtres et aperçu. Ouvrez /modules/documents.',
        timetable:
          'Le module Emploi du temps affiche des créneaux fictifs par groupe, enseignant ou salle. Ouvrez /modules/timetable.',
        resources:
          'Le module Ressources académiques propose des cours, TD, TP, examens et corrections de démonstration. Ouvrez /modules/resources.',
        results:
          'Le module Notes et résultats montre des résultats fictifs par étudiant et semestre. Ouvrez /modules/results.',
        exams:
          'Le module Examens permet de parcourir des sujets fictifs par matière, niveau et session. Ouvrez /modules/exams.',
        lostFound:
          'Le module Objets trouvés permet de signaler et rechercher des objets fictifs. Ouvrez /modules/lost-found.',
        internships:
          'Le module Stages et opportunités présente des offres fictives et une candidature simulée. Ouvrez /modules/internships.',
        clubs:
          'Le module Clubs et événements permet de découvrir des clubs fictifs et de simuler une inscription. Ouvrez /modules/clubs.',
        map:
          'Le module Carte du campus propose un plan interactif fictif. Ouvrez /modules/map.',
        general:
          'Utilisez le hub /modules pour voir les dix-sept modules de démonstration. Toutes les données restent locales à votre navigateur.',
        planner:
          'Le planificateur d’études permet de créer des tâches par matière, de suivre les échéances et de lancer un minuteur Pomodoro de démonstration. Ouvrez /modules/planner.',
        community:
          'La communauté est un forum de démonstration pour publier, commenter et réagir. Ouvrez /modules/community.',
        messages:
          'Les messages sont des conversations de démonstration stockées localement. Ouvrez /modules/messages.',
        notifications:
          'Les notifications de démonstration regroupent système, annonces et compte. Ouvrez /modules/notifications.',
        favourites:
          'Les favoris regroupent les examens, ressources, documents, clubs et événements enregistrés localement. Ouvrez /modules/favoris.',
      },
    },
    planner: {
      title: 'Planificateur d’études',
      description:
        'Organisez vos tâches par matière, suivez vos échéances et lancez un minuteur Pomodoro de démonstration.',
      searchPlaceholder: 'Rechercher une tâche…',
      add: 'Nouvelle tâche',
      edit: 'Modifier la tâche',
      formTitle: 'Tâche de démonstration',
      fields: {
        title: 'Titre',
        subject: 'Matière',
        dueDate: 'Échéance',
        priority: 'Priorité',
        done: 'Terminée',
      },
      priorities: {
        low: 'Basse',
        medium: 'Moyenne',
        high: 'Haute',
      },
      progress: 'Progression',
      progressLabel: '{done} sur {total} tâches terminées',
      upcoming: 'Échéances à venir',
      noUpcoming: 'Aucune échéance à venir.',
      timerTitle: 'Minuteur Pomodoro',
      timerHint:
        'Le minuteur est local : il n’envoie rien et s’arrête si vous quittez la page. À la fin, une session est enregistrée.',
      timerTask: 'Tâche associée',
      durations: {
        '15': '15 minutes',
        '25': '25 minutes',
        '50': '50 minutes',
      },
      start: 'Démarrer',
      pause: 'Pause',
      resume: 'Reprendre',
      reset: 'Réinitialiser',
      timerDone: 'Session terminée et enregistrée localement.',
      sessionsTitle: 'Sessions enregistrées',
      totalMinutes: '{minutes} min de travail',
      kinds: {
        pomodoro: 'Pomodoro',
        revision: 'Révision',
      },
      markDone: 'Marquer terminée',
      markUndone: 'Marquer à faire',
      emptyTitle: 'Aucune tâche',
      emptyText:
        'Ajoutez une tâche de démonstration ou modifiez les filtres.',
      overdue: 'En retard',
      dueToday: 'Pour aujourd’hui',
      dueSoon: 'Bientôt',
      allDone: 'Toutes les tâches sont terminées.',
    },
    community: {
      title: 'Communauté',
      description:
        'Forum de démonstration : publiez, commentez et réagissez aux sujets des groupes fictifs.',
      searchPlaceholder: 'Rechercher une publication…',
      add: 'Nouvelle publication',
      edit: 'Modifier la publication',
      formTitle: 'Publication de démonstration',
      fields: {
        title: 'Titre',
        body: 'Contenu',
        group: 'Groupe',
        anonymous: 'Publier anonymement',
      },
      groups: {
        entraide: 'Entraide',
        ressources: 'Ressources',
        projets: 'Projets',
        general: 'Général',
      },
      like: 'J’aime',
      unlike: 'Ne plus aimer',
      likes: '{count} mention(s) J’aime',
      comments: 'Commentaires',
      addComment: 'Ajouter un commentaire',
      commentPlaceholder: 'Écrire un commentaire…',
      sendComment: 'Publier le commentaire',
      save: 'Enregistrer',
      saved: 'Enregistré',
      anonymousLabel: 'Anonyme',
      emptyTitle: 'Aucune publication',
      emptyText: 'Aucune publication ne correspond à la recherche.',
      backToPosts: 'Retour aux publications',
      authorYou: 'Vous',
      noComments: 'Aucun commentaire pour le moment.',
      deleteComment: 'Supprimer le commentaire',
    },
    messages: {
      title: 'Messages',
      description:
        'Conversations de démonstration stockées localement dans votre navigateur.',
      searchPlaceholder: 'Rechercher une conversation…',
      placeholder: 'Écrire un message…',
      send: 'Envoyer',
      markRead: 'Marquer comme lu',
      unread: '{count} non lu(s)',
      emptyConversations: 'Aucune conversation',
      emptyMessages: 'Aucun message dans cette conversation.',
      selectConversation:
        'Sélectionnez une conversation pour afficher les messages.',
      you: 'Vous',
      participants: 'Participants',
    },
    notifications: {
      title: 'Notifications',
      description:
        'Notifications de démonstration : système, annonces et compte.',
      types: {
        system: 'Système',
        announcement: 'Annonces',
        account: 'Compte',
      },
      markRead: 'Marquer comme lu',
      markAllRead: 'Tout marquer comme lu',
      unread: 'Non lue',
      read: 'Lue',
      emptyTitle: 'Aucune notification',
      emptyText: 'Aucune notification ne correspond au filtre.',
      allRead: 'Toutes les notifications sont lues.',
    },
    favourites: {
      title: 'Favoris',
      description:
        'Retrouvez les examens, ressources, documents, clubs et événements enregistrés localement.',
      searchPlaceholder: 'Rechercher un favori…',
      types: {
        exam: 'Examen',
        resource: 'Ressource',
        document: 'Document',
        club: 'Club',
        event: 'Événement',
        post: 'Publication',
      },
      remove: 'Retirer',
      open: 'Ouvrir',
      emptyTitle: 'Aucun favori',
      emptyText:
        'Enregistrez un élément depuis les modules Examens, Ressources, Documents, Communauté ou Favoris.',
      addFavourite: 'Ajouter aux favoris',
      removeFavourite: 'Retirer des favoris',
      savedHint: 'Les favoris sont stockés uniquement dans votre navigateur.',
      itemMissing: 'Élément supprimé de la démo',
    },
    dashboards: {
      greeting: 'Bonjour, voici votre espace de démonstration.',
      upcomingTimetable: 'Prochains cours (démo)',
      recentAnnouncements: 'Annonces récentes',
      tasksDue: 'Tâches à venir',
      noTasks: 'Aucune tâche à venir.',
      noAnnouncements: 'Aucune annonce récente.',
      noUpcoming: 'Aucun cours à venir dans la démo.',
      unreadNotifications: 'Notifications non lues',
      unreadMessages: 'Messages non lus',
      favouritesCount: 'Favoris enregistrés',
      pendingReview: 'Notes en attente de révision',
      reviewQueue: 'File de révision',
      drafts: 'Brouillons',
      published: 'Publiées',
      myAverage: 'Ma moyenne (démo, publiée)',
      subjectsTaught: 'Matières de démonstration',
      quickLinks: 'Accès rapides',
      viewAll: 'Tout voir',
      demoStudents: 'Étudiants de démonstration',
      demoAnnouncements: 'Annonces de démonstration',
      recentAudit: 'Dernières actions sur les notes',
      totalResults: 'Notes saisies',
      publishedResults: 'Notes publiées',
      noAudit: 'Aucune action enregistrée.',
      mySubjects: 'Mes matières (démo)',
    },
    courses: {
      title: 'Cours',
      description:
        'Parcourez les ressources de cours par année, spécialité, semestre et matière, avec les chapitres de démonstration.',
      chaptersTitle: 'Chapitres du cours',
      chaptersEmpty: 'Aucun chapitre pour cette matière dans la démo.',
      chaptersHint:
        'Les chapitres sont des exemples fictifs pour organiser les ressources par matière.',
      year: 'Année universitaire',
      specialty: 'Spécialité',
      semester: 'Semestre',
      subject: 'Matière',
      order: 'Ordre',
    },
  },
  ar: {
    nav: 'الوحدات',
    hub: {
      eyebrow: 'عرض الواجهة الأمامية',
      title: 'استكشف وحدات FST Campus',
      description:
        'سبع عشرة وحدة تفاعلية مبنية ببيانات محلية تجريبية. لا اتصال بـ Supabase ولا بيانات رسمية ولا إجراءات حقيقية.',
      count: '{count} وحدة تجريبية',
      reset: 'إعادة تعيين بيانات العرض',
      resetConfirmTitle: 'إعادة تعيين كل بيانات العرض؟',
      resetConfirmText:
        'ستُفقد جميع التعديلات المحلية. لن تُمس أي قاعدة بيانات Supabase.',
      resetDone: 'تمت إعادة تعيين بيانات العرض.',
      resetHint:
        'تُحفظ الإضافات والتعديلات في هذا المتصفح فقط.',
    },
    common: {
      demoBadge: 'تجريبي',
      demoBanner:
        'بيانات محلية تجريبية. لا تُعرض أي معلومات رسمية لكلية العلوم والتقنيات بسيدي بوزيد.',
      demoActionNote:
        'هذا الإجراء يعدّل بيانات العرض التجريبية في متصفحك فقط.',
      search: 'بحث',
      searchPlaceholder: 'ابحث…',
      filters: 'التصفية',
      all: 'الكل',
      resetFilters: 'إعادة تعيين التصفية',
      loading: 'جارٍ تحميل بيانات العرض…',
      errorTitle: 'تعذر تحميل البيانات',
      errorText:
        'تعذرت قراءة بيانات العرض المحلية. أعد المحاولة أو أعد تعيين العرض.',
      retry: 'إعادة المحاولة',
      emptyTitle: 'لا توجد نتائج',
      emptyText: 'غيّر البحث أو التصفية لعرض عناصر.',
      results: '{count} نتيجة',
      add: 'إضافة',
      edit: 'تعديل',
      delete: 'حذف',
      save: 'حفظ',
      cancel: 'إلغاء',
      close: 'إغلاق',
      confirm: 'تأكيد',
      actions: 'إجراءات',
      details: 'التفاصيل',
      preview: 'معاينة',
      download: 'تحميل',
      date: 'التاريخ',
      status: 'الحالة',
      type: 'النوع',
      category: 'الفئة',
      description: 'الوصف',
      title: 'العنوان',
      name: 'الاسم',
      required: 'هذا الحقل مطلوب.',
      saved: 'تم حفظ التعديل محليًا.',
      deleted: 'تم حذف العنصر محليًا.',
      backToModules: 'العودة إلى الوحدات',
      openModule: 'فتح الوحدة',
      none: 'لا شيء',
      notSpecified: 'غير محدد',
    },
    announcements: {
      title: 'الإعلانات',
      description:
        'اطّلع على إعلانات تجريبية وابحث فيها وأدرها حسب الفئة والجمهور.',
      searchPlaceholder: 'ابحث عن إعلان…',
      add: 'إعلان جديد',
      edit: 'تعديل الإعلان',
      formTitle: 'إعلان تجريبي',
      fields: {
        titleFr: 'العنوان بالفرنسية',
        titleAr: 'العنوان بالعربية',
        bodyFr: 'المحتوى بالفرنسية',
        bodyAr: 'المحتوى بالعربية',
        category: 'الفئة',
        audience: 'الجمهور المستهدف',
        pinned: 'تثبيت في الأعلى',
      },
      categories: {
        academic: 'أكاديمي',
        exam: 'امتحانات',
        campus: 'الحرم الجامعي',
        event: 'فعالية',
      },
      audiences: {
        all: 'الجميع',
        student: 'الطلبة',
        teacher: 'الأساتذة',
        admin: 'الإدارة',
      },
      emptyTitle: 'لا توجد إعلانات',
      emptyText: 'لا يوجد إعلان يطابق البحث.',
      manageHint: 'الإعلانات افتراضية وقابلة للتعديل محليًا.',
      publicTitle: 'الإعلانات العامة',
      publicDescription:
        'اطّلع على إعلانات العرض التجريبي المنشورة للجميع. هذه الإعلانات افتراضية ولا تشكّل بلاغًا رسميًا.',
      teacherTitle: 'الإعلانات — الأساتذة',
      teacherDescription:
        'إعلانات تجريبية موجّهة للأساتذة ولكامل الحرم الجامعي.',
      adminTitle: 'الإعلانات — الإدارة',
      adminDescription:
        'جميع إعلانات العرض التجريبي. سيتم النشر من مساحة الإدارة بعد ربط قاعدة البيانات.',
      demoNotice:
        'عرض محلي: الإعلانات المعروضة افتراضية ومخزّنة في متصفحك فقط.',
      manageInDemo: 'إدارة الإعلانات في وحدة العرض التجريبي',
    },
    structure: {
      title: 'الهيكل الأكاديمي',
      description:
        'استكشف وعدّل الأقسام والمستويات والمجموعات والمواد والقاعات التجريبية.',
      tabs: {
        departments: 'الأقسام',
        levels: 'المستويات',
        groups: 'المجموعات',
        subjects: 'المواد',
        rooms: 'القاعات',
        years: 'السنوات',
        specialties: 'التخصصات',
      },
      addTitles: {
        departments: 'إضافة قسم',
        levels: 'إضافة مستوى',
        groups: 'إضافة مجموعة',
        subjects: 'إضافة مادة',
        rooms: 'إضافة قاعة',
        years: 'إضافة سنة',
        specialties: 'إضافة تخصص',
      },
      editTitles: {
        departments: 'تعديل القسم',
        levels: 'تعديل المستوى',
        groups: 'تعديل المجموعة',
        subjects: 'تعديل المادة',
        rooms: 'تعديل القاعة',
        years: 'تعديل السنة',
        specialties: 'تعديل التخصص',
      },
      fields: {
        code: 'الرمز',
        nameFr: 'الاسم بالفرنسية',
        nameAr: 'الاسم بالعربية',
        rank: 'الترتيب',
        department: 'القسم',
        level: 'المستوى',
        semester: 'السداسي',
        credits: 'الأرصدة',
        building: 'المبنى',
        capacity: 'الطاقة',
        head: 'المسؤول',
        studentCount: 'عدد الطلبة',
        roomType: 'نوع القاعة',
        year: 'السنة الجامعية',
        specialty: 'التخصص',
        startYear: 'سنة البداية',
        label: 'التسمية',
        chapter: 'الفصل',
        order: 'الترتيب',
      },
      roomTypes: {
        lecture: 'درس نظري',
        lab: 'مختبر',
        tutorial: 'أعمال موجهة',
      },
      emptyTitles: {
        departments: 'لا يوجد قسم',
        levels: 'لا يوجد مستوى',
        groups: 'لا توجد مجموعة',
        subjects: 'لا توجد مادة',
        rooms: 'لا توجد قاعة',
        years: 'لا توجد سنة',
        specialties: 'لا يوجد تخصص',
      },
      emptyText: 'أضف عنصرًا تجريبيًا أو غيّر التصفية.',
      related: 'بيانات مرتبطة',
    },
    documents: {
      title: 'الوثائق',
      description:
        'تصفح مكتبة وثائق تجريبية، عاينها وأنشئ ملفات افتراضية.',
      searchPlaceholder: 'ابحث عن وثيقة…',
      add: 'وثيقة جديدة',
      edit: 'تعديل الوثيقة',
      formTitle: 'وثيقة تجريبية',
      fields: {
        fileName: 'اسم الملف',
        pages: 'عدد الصفحات',
        updatedAt: 'تاريخ التحديث',
      },
      categories: {
        administrative: 'إداري',
        academic: 'أكاديمي',
        form: 'استمارة',
        guide: 'دليل',
      },
      emptyTitle: 'لا توجد وثائق',
      emptyText: 'لا توجد وثيقة تطابق البحث.',
      downloadNote:
        'التنزيل ينشئ ملفًا نصيًا تجريبيًا وليس الوثيقة الأصلية.',
    },
    timetable: {
      title: 'الجدول الزمني',
      description:
        'اطّلع على جدول تجريبي حسب المجموعة أو الأستاذ أو القاعة، في عرض أسبوعي أو قائمة.',
      filters: {
        group: 'المجموعة',
        teacher: 'الأستاذ',
        room: 'القاعة',
        view: 'العرض',
      },
      views: {
        week: 'الأسبوع',
        list: 'القائمة',
      },
      days: ['الاثنين', 'الثلاثاء', 'الأربعاء', 'الخميس', 'الجمعة', 'السبت'],
      types: {
        course: 'درس',
        td: 'أعمال موجهة',
        tp: 'أعمال تطبيقية',
        exam: 'امتحان',
      },
      add: 'إضافة حصة',
      edit: 'تعديل الحصة',
      formTitle: 'حصة تجريبية',
      fields: {
        day: 'اليوم',
        start: 'البداية',
        end: 'النهاية',
        subject: 'المادة',
        group: 'المجموعة',
        teacher: 'الأستاذ',
        room: 'القاعة',
        type: 'النوع',
      },
      emptyTitle: 'لا توجد حصص',
      emptyText: 'لا توجد حصة تطابق التصفية.',
      weekHint:
        'انقر على حصة لعرض تفاصيلها. المواعيد افتراضية.',
    },
    resources: {
      title: 'الموارد الأكاديمية',
      description:
        'ابحث في دعامات الدروس والأعمال الموجهة والتطبيقية والتصحيحات التجريبية.',
      searchPlaceholder: 'ابحث عن مورد…',
      add: 'مورد جديد',
      edit: 'تعديل المورد',
      formTitle: 'مورد تجريبي',
      types: {
        course: 'درس',
        td: 'أعمال موجهة',
        tp: 'أعمال تطبيقية',
        exam: 'امتحان',
        correction: 'تصحيح',
        video: 'فيديو',
        external: 'رابط خارجي',
      },
      fields: {
        subject: 'المادة',
        level: 'المستوى',
        fileType: 'الصيغة',
        size: 'الحجم',
        downloads: 'التنزيلات',
        url: 'الرابط (تجريبي)',
        year: 'السنة الجامعية',
        specialty: 'التخصص',
        semester: 'السداسي',
      },
      chaptersTitle: 'فصول الدرس',
      chaptersEmpty: 'لا توجد فصول لهذه المادة في العرض.',
      chaptersHint: 'الفصول أمثلة افتراضية لتنظيم الموارد حسب المادة.',
      openLink: 'فتح الرابط (تجريبي)',
      emptyTitle: 'لا توجد موارد',
      emptyText: 'لا يوجد مورد يطابق البحث.',
      downloadNote: 'التنزيل ينشئ ملفًا نصيًا تجريبيًا.',
    },
    results: {
      title: 'الدرجات والنتائج',
      description:
        'اطّلع على نتائج تجريبية حسب الطالب والسداسي مع معدل مرجح وحالة.',
      student: 'طالب تجريبي',
      semester: 'السداسي',
      subject: 'المادة',
      cc: 'المراقبة المستمرة',
      exam: 'الامتحان',
      average: 'المعدل',
      credits: 'الأرصدة',
      status: 'الحالة',
      validated: 'مستوفى',
      compensated: 'تعويض',
      failed: 'غير مستوفى',
      overall: 'المعدل العام',
      overallHint: 'معدل مرجح بالأرصدة، يُحسب محليًا.',
      add: 'إضافة درجة',
      edit: 'تعديل الدرجة',
      formTitle: 'درجة تجريبية',
      emptyTitle: 'لا توجد درجات',
      emptyText: 'لا توجد درجات لهذا الطالب وهذا السداسي.',
      legendTitle: 'قواعد تجريبية — مثال، غير رسمية',
      legend:
        'المعدل = المراقبة المستمرة 40٪ + الامتحان 60٪؛ مستوفى ≥ 10، تعويض ≥ 9. هذه القواعد أمثلة قابلة للإعداد للعرض التجريبي: لا تمثل أي قاعدة رسمية للكلية، والدرجات المعروضة افتراضية.',
      workflow: {
        demoRole: 'دور تجريبي',
        demoRoleNote:
          'محدد محلي فقط: يغيّر عرض هذه الصفحة التجريبية، وليس مصادقة.',
        roles: {
          student: 'طالب',
          teacher: 'أستاذ',
          admin: 'إدارة',
        },
        statuses: {
          draft: 'مسودة',
          submitted: 'مُرسلة',
          under_review: 'قيد المراجعة',
          published: 'منشورة',
          rejected: 'مرفوضة',
        },
        workflowStatus: 'مسار المصادقة',
        submitForReview: 'إرسال للمراجعة',
        startReview: 'بدء المراجعة',
        approvePublish: 'الموافقة والنشر',
        reject: 'رفض',
        auditLog: 'سجل الإجراءات',
        auditEmpty: 'لا توجد إجراءات مسجلة.',
        reviewQueue: 'قائمة المراجعة',
        reviewQueueEmpty: 'لا توجد درجات في انتظار المراجعة.',
        teacherHint:
          'أدخل درجات المواد التجريبية ثم أرسلها للمراجعة. المسودة لا يراها أي طالب.',
        adminHint:
          'راجع الدرجات المرسلة ثم وافق وانشر أو ارفض. كل إجراء يُسجَّل في السجل.',
        studentHint:
          'ترى فقط نتائجك المنشورة. الدرجات غير المنشورة مخفية.',
        publishedOnlyNote:
          'تُعرض هنا الدرجات المنشورة فقط. المسودات والدرجات المرسلة وقيد المراجعة مخفية.',
        submittedBy: 'أرسلها',
        reviewedBy: 'راجعها',
        publishedAt: 'نُشرت في',
      },
    },
    exams: {
      title: 'الامتحانات',
      description:
        'تصفح مواضيع امتحانات تجريبية حسب المادة والمستوى والسنة والدورة.',
      searchPlaceholder: 'ابحث عن امتحان…',
      add: 'امتحان جديد',
      edit: 'تعديل الامتحان',
      formTitle: 'امتحان تجريبي',
      sessions: {
        normal: 'الدورة العادية',
        rattrapage: 'دورة التدارك',
        principal: 'الدورة الرئيسية',
      },
      types: {
        ds: 'اختبار',
        exam: 'امتحان',
        controle: 'مراقبة',
        tp: 'أعمال تطبيقية',
      },
      correctionBadge: 'تصحيح (تجريبي)',
      correctionNote:
        'تصحيح نموذجي مقدم في العرض: ليس وثيقة رسمية تم التحقق منها.',
      fields: {
        subject: 'المادة',
        level: 'المستوى',
        year: 'السنة',
        session: 'الدورة',
        type: 'النوع',
        pages: 'الصفحات',
        specialty: 'التخصص',
        correctionLabel: 'تسمية التصحيح (تجريبي)',
      },
      emptyTitle: 'لا توجد امتحانات',
      emptyText: 'لا يوجد امتحان يطابق البحث.',
      downloadNote: 'التنزيل ينشئ ملفًا نصيًا تجريبيًا.',
    },
    lostFound: {
      title: 'المفقودات',
      description:
        'أبلغ عن أشياء مفقودة أو ابحث عن أشياء عُثر عليها في إطار العرض التجريبي.',
      searchPlaceholder: 'ابحث عن غرض…',
      add: 'الإبلاغ عن غرض',
      edit: 'تعديل الإبلاغ',
      formTitle: 'إبلاغ تجريبي',
      types: {
        lost: 'مفقود',
        found: 'معثور عليه',
      },
      categories: {
        electronics: 'إلكترونيات',
        documents: 'وثائق',
        keys: 'مفاتيح',
        clothing: 'ملابس',
        other: 'أخرى',
      },
      statuses: {
        open: 'قيد المعالجة',
        resolved: 'تم الحل',
      },
      fields: {
        location: 'المكان',
        contact: 'جهة اتصال تجريبية',
        reportedAt: 'تاريخ الإبلاغ',
      },
      markResolved: 'وضع علامة تم الحل',
      emptyTitle: 'لا توجد عناصر',
      emptyText: 'لا يوجد غرض يطابق البحث.',
      privacyNote:
        'جهات الاتصال المعروضة افتراضية. لا تنشر بيانات شخصية حقيقية في العرض.',
    },
    internships: {
      title: 'التدريبات والفرص',
      description:
        'استكشف عروض تدريب ووظائف افتراضية ثم حاكِ ترشيحًا محليًا.',
      searchPlaceholder: 'ابحث عن عرض…',
      add: 'عرض جديد',
      edit: 'تعديل العرض',
      formTitle: 'عرض تجريبي',
      types: {
        internship: 'تدريب',
        job: 'وظيفة',
      },
      domains: {
        software: 'البرمجيات',
        networks: 'الشبكات',
        data: 'البيانات',
        engineering: 'الهندسة',
        management: 'الإدارة',
      },
      fields: {
        company: 'الشركة',
        location: 'المكان',
        duration: 'المدة',
        deadline: 'آخر أجل',
        remote: 'العمل عن بعد',
        domain: 'المجال',
        apply: 'ترشح (تجريبي)',
        applicationTitle: 'ترشيح تجريبي',
        applicantName: 'الاسم',
        applicantEmail: 'البريد الإلكتروني',
        message: 'الرسالة',
        submitApplication: 'إرسال الترشيح التجريبي',
        applicationSent:
          'تمت محاكاة الترشيح. لم تُرسل أي بيانات إلى أي شركة.',
        applicationNote:
          'يبقى هذا الترشيح في متصفحك ولا يُرسل إلى أي جهة.',
      },
      remote: 'إمكانية العمل عن بعد',
      onsite: 'حضوري',
      emptyTitle: 'لا توجد عروض',
      emptyText: 'لا يوجد عرض يطابق البحث.',
    },
    clubs: {
      title: 'النوادي والفعاليات',
      description:
        'اكتشف نوادي وفعاليات افتراضية، وانضم إلى نادٍ أو سجّل محليًا.',
      searchPlaceholder: 'ابحث عن نادٍ أو فعالية…',
      tabs: {
        clubs: 'النوادي',
        events: 'الفعاليات',
      },
      categories: {
        tech: 'التقنية',
        culture: 'الثقافة',
        sport: 'الرياضة',
        science: 'العلوم',
        social: 'التضامن',
      },
      fields: {
        members: 'الأعضاء',
        meeting: 'اللقاء',
        join: 'انضمام',
        leave: 'مغادرة',
        joined: 'عضو',
        seats: 'المقاعد',
        register: 'تسجيل',
        registered: 'مسجل',
        club: 'النادي',
      },
      addClub: 'نادٍ جديد',
      addEvent: 'فعالية جديدة',
      editClub: 'تعديل النادي',
      editEvent: 'تعديل الفعالية',
      emptyTitle: 'لا توجد عناصر',
      emptyText: 'لا يوجد نادٍ أو فعالية تطابق البحث.',
    },
    map: {
      title: 'خريطة الحرم الجامعي',
      description:
        'استكشف مخططًا تفاعليًا تجريبيًا يضم المباني والخدمات والقاعات والنقاط المفيدة.',
      searchPlaceholder: 'ابحث عن مكان…',
      filters: {
        type: 'نوع المكان',
      },
      types: {
        building: 'مبنى',
        service: 'خدمة',
        room: 'قاعة',
        landmark: 'نقطة مفيدة',
      },
      fields: {
        building: 'المبنى',
        floor: 'الطابق',
        x: 'الموضع الأفقي (%)',
        y: 'الموضع العمودي (%)',
      },
      add: 'إضافة مكان',
      edit: 'تعديل المكان',
      formTitle: 'مكان تجريبي',
      emptyTitle: 'لا توجد أماكن',
      emptyText: 'لا يوجد مكان يطابق البحث.',
      hint: 'انقر على علامة لعرض تفاصيلها. المخطط افتراضي.',
      legend: 'المفتاح',
    },
    assistant: {
      title: 'مساعد FST',
      description:
        'مساعد محلي بقواعد بسيطة لاكتشاف الوحدات. لا يوجد ذكاء اصطناعي خارجي متصل.',
      placeholder: 'اسأل عن إحدى الوحدات…',
      send: 'إرسال',
      clear: 'مسح المحادثة',
      welcome:
        'مرحبًا! أنا مساعد تجريبي. يمكنني توجيهك إلى وحدات الإعلانات والجدول الزمني والنتائج والوثائق والتدريبات والنوادي والخريطة وغيرها.',
      disclaimer:
        'إجابات محلية وافتراضية مبنية فقط على المعلومات التي تم التحقق منها في العرض. لا يخترع المساعد أبدًا تواريخ امتحانات أو مواعيد أو أرقام قاعات أو درجات أو إعلانات رسمية: عندما تكون المعلومة غير متوفرة يقول ذلك بوضوح. لا يوجد ذكاء اصطناعي خارجي متصل.',
      suggestions: [
        'أين أجد الإعلانات؟',
        'كيف أطّلع على الجدول الزمني؟',
        'أين توجد نتائجي؟',
        'كيف أجد تدريبًا؟',
        'كيفاش نشوف الامتحانات؟',
      ],
      suggestionsTitle: 'أسئلة مقترحة',
      online: 'متصل',
      fallback:
        'لا توجد إجابة تم التحقق منها لهذا السؤال في العرض. لا يمكنني اختراع تواريخ أو مواعيد أو قاعات أو درجات: جرّب كلمة مثل الإعلانات، الجدول، النتائج، الوثائق، التدريبات، النوادي، الخريطة، الامتحانات، الموارد، المخطط، المجتمع، الرسائل، الإشعارات أو المفضلة.',
      answers: {
        announcements:
          'تتيح وحدة الإعلانات البحث في إعلانات افتراضية وإدارتها. افتح /modules/announcements.',
        structure:
          'تعرض وحدة الهيكل الأكاديمي الأقسام والمستويات والمجموعات والمواد والقاعات التجريبية. افتح /modules/structure.',
        documents:
          'تجمع وحدة الوثائق وثائق افتراضية مع البحث والتصفية والمعاينة. افتح /modules/documents.',
        timetable:
          'تعرض وحدة الجدول الزمني حصصًا افتراضية حسب المجموعة أو الأستاذ أو القاعة. افتح /modules/timetable.',
        resources:
          'تقدم وحدة الموارد الأكاديمية دروسًا وأعمالًا موجهة وتطبيقية وامتحانات وتصحيحات تجريبية. افتح /modules/resources.',
        results:
          'تعرض وحدة الدرجات والنتائج نتائج افتراضية حسب الطالب والسداسي. افتح /modules/results.',
        exams:
          'تتيح وحدة الامتحانات تصفح مواضيع افتراضية حسب المادة والمستوى والدورة. افتح /modules/exams.',
        lostFound:
          'تتيح وحدة المفقودات الإبلاغ عن أشياء افتراضية والبحث عنها. افتح /modules/lost-found.',
        internships:
          'تعرض وحدة التدريبات والفرص عروضًا افتراضية وترشيحًا محاكى. افتح /modules/internships.',
        clubs:
          'تتيح وحدة النوادي والفعاليات اكتشاف نوادٍ افتراضية ومحاكاة التسجيل. افتح /modules/clubs.',
        map:
          'تقدم وحدة خريطة الحرم الجامعي مخططًا تفاعليًا افتراضيًا. افتح /modules/map.',
        general:
          'استخدم مركز /modules لعرض الوحدات السبع عشرة التجريبية. تبقى كل البيانات محلية في متصفحك.',
        planner:
          'يتيح مخطط الدراسة إنشاء مهام حسب المادة ومتابعة المواعيد النهائية وتشغيل مؤقت بومودورو تجريبي. افتح /modules/planner.',
        community:
          'المجتمع منتدى تجريبي للنشر والتعليق والتفاعل. افتح /modules/community.',
        messages:
          'الرسائل محادثات تجريبية مخزنة محليًا. افتح /modules/messages.',
        notifications:
          'تجمع الإشعارات التجريبية النظام والإعلانات والحساب. افتح /modules/notifications.',
        favourites:
          'تجمع المفضلة الامتحانات والموارد والوثائق والنوادي والفعاليات المحفوظة محليًا. افتح /modules/favoris.',
      },
    },
    planner: {
      title: 'مخطط الدراسة',
      description:
        'نظّم مهامك حسب المادة، وتابع المواعيد النهائية، وشغّل مؤقت بومودورو تجريبيًا.',
      searchPlaceholder: 'ابحث عن مهمة…',
      add: 'مهمة جديدة',
      edit: 'تعديل المهمة',
      formTitle: 'مهمة تجريبية',
      fields: {
        title: 'العنوان',
        subject: 'المادة',
        dueDate: 'الموعد النهائي',
        priority: 'الأولوية',
        done: 'منجزة',
      },
      priorities: {
        low: 'منخفضة',
        medium: 'متوسطة',
        high: 'عالية',
      },
      progress: 'التقدم',
      progressLabel: '{done} من {total} مهام منجزة',
      upcoming: 'المواعيد القادمة',
      noUpcoming: 'لا توجد مواعيد قادمة.',
      timerTitle: 'مؤقت بومودورو',
      timerHint:
        'المؤقت محلي: لا يرسل شيئًا ويتوقف عند مغادرة الصفحة. عند انتهائه تُسجَّل جلسة.',
      timerTask: 'المهمة المرتبطة',
      durations: {
        '15': '15 دقيقة',
        '25': '25 دقيقة',
        '50': '50 دقيقة',
      },
      start: 'ابدأ',
      pause: 'إيقاف مؤقت',
      resume: 'استئناف',
      reset: 'إعادة تعيين',
      timerDone: 'انتهت الجلسة وسُجّلت محليًا.',
      sessionsTitle: 'الجلسات المسجلة',
      totalMinutes: '{minutes} دقيقة عمل',
      kinds: {
        pomodoro: 'بومودورو',
        revision: 'مراجعة',
      },
      markDone: 'وضع علامة منجزة',
      markUndone: 'وضع علامة قيد التنفيذ',
      emptyTitle: 'لا توجد مهام',
      emptyText: 'أضف مهمة تجريبية أو عدّل عوامل التصفية.',
      overdue: 'متأخرة',
      dueToday: 'لليوم',
      dueSoon: 'قريبًا',
      allDone: 'كل المهام منجزة.',
    },
    community: {
      title: 'المجتمع',
      description:
        'منتدى تجريبي: انشر وعلّق وتفاعل مع مواضيع المجموعات الافتراضية.',
      searchPlaceholder: 'ابحث عن منشور…',
      add: 'منشور جديد',
      edit: 'تعديل المنشور',
      formTitle: 'منشور تجريبي',
      fields: {
        title: 'العنوان',
        body: 'المحتوى',
        group: 'المجموعة',
        anonymous: 'النشر دون اسم',
      },
      groups: {
        entraide: 'المساعدة المتبادلة',
        ressources: 'الموارد',
        projets: 'المشاريع',
        general: 'عام',
      },
      like: 'أعجبني',
      unlike: 'إلغاء الإعجاب',
      likes: '{count} إعجاب',
      comments: 'التعليقات',
      addComment: 'إضافة تعليق',
      commentPlaceholder: 'اكتب تعليقًا…',
      sendComment: 'نشر التعليق',
      save: 'حفظ',
      saved: 'محفوظ',
      anonymousLabel: 'مجهول',
      emptyTitle: 'لا توجد منشورات',
      emptyText: 'لا يوجد منشور مطابق للبحث.',
      backToPosts: 'العودة إلى المنشورات',
      authorYou: 'أنت',
      noComments: 'لا توجد تعليقات بعد.',
      deleteComment: 'حذف التعليق',
    },
    messages: {
      title: 'الرسائل',
      description: 'محادثات تجريبية مخزنة محليًا في متصفحك.',
      searchPlaceholder: 'ابحث عن محادثة…',
      placeholder: 'اكتب رسالة…',
      send: 'إرسال',
      markRead: 'وضع علامة مقروءة',
      unread: '{count} غير مقروءة',
      emptyConversations: 'لا توجد محادثات',
      emptyMessages: 'لا توجد رسائل في هذه المحادثة.',
      selectConversation: 'اختر محادثة لعرض الرسائل.',
      you: 'أنت',
      participants: 'المشاركون',
    },
    notifications: {
      title: 'الإشعارات',
      description: 'إشعارات تجريبية: النظام والإعلانات والحساب.',
      types: {
        system: 'النظام',
        announcement: 'الإعلانات',
        account: 'الحساب',
      },
      markRead: 'وضع علامة مقروءة',
      markAllRead: 'وضع علامة مقروءة للكل',
      unread: 'غير مقروءة',
      read: 'مقروءة',
      emptyTitle: 'لا توجد إشعارات',
      emptyText: 'لا يوجد إشعار مطابق للتصفية.',
      allRead: 'كل الإشعارات مقروءة.',
    },
    favourites: {
      title: 'المفضلة',
      description:
        'اعثر على الامتحانات والموارد والوثائق والنوادي والفعاليات المحفوظة محليًا.',
      searchPlaceholder: 'ابحث في المفضلة…',
      types: {
        exam: 'امتحان',
        resource: 'مورد',
        document: 'وثيقة',
        club: 'نادٍ',
        event: 'فعالية',
        post: 'منشور',
      },
      remove: 'إزالة',
      open: 'فتح',
      emptyTitle: 'لا توجد عناصر مفضلة',
      emptyText:
        'احفظ عنصرًا من وحدات الامتحانات أو الموارد أو الوثائق أو المجتمع أو المفضلة.',
      addFavourite: 'إضافة إلى المفضلة',
      removeFavourite: 'إزالة من المفضلة',
      savedHint: 'تُخزَّن المفضلة في متصفحك فقط.',
      itemMissing: 'عنصر محذوف من العرض',
    },
    dashboards: {
      greeting: 'مرحبًا، هذه مساحتك التجريبية.',
      upcomingTimetable: 'الحصص القادمة (تجريبي)',
      recentAnnouncements: 'الإعلانات الأخيرة',
      tasksDue: 'المهام القادمة',
      noTasks: 'لا توجد مهام قادمة.',
      noAnnouncements: 'لا توجد إعلانات أخيرة.',
      noUpcoming: 'لا توجد حصص قادمة في العرض.',
      unreadNotifications: 'إشعارات غير مقروءة',
      unreadMessages: 'رسائل غير مقروءة',
      favouritesCount: 'عناصر محفوظة في المفضلة',
      pendingReview: 'درجات في انتظار المراجعة',
      reviewQueue: 'قائمة المراجعة',
      drafts: 'مسودات',
      published: 'منشورة',
      myAverage: 'معدلي (تجريبي، منشور)',
      subjectsTaught: 'مواد تجريبية',
      quickLinks: 'روابط سريعة',
      viewAll: 'عرض الكل',
      demoStudents: 'طلبة تجريبيون',
      demoAnnouncements: 'إعلانات تجريبية',
      recentAudit: 'آخر الإجراءات على الدرجات',
      totalResults: 'درجات مدخلة',
      publishedResults: 'درجات منشورة',
      noAudit: 'لا توجد إجراءات مسجلة.',
      mySubjects: 'موادي (تجريبي)',
    },
    courses: {
      title: 'الدروس',
      description:
        'تصفح موارد الدروس حسب السنة والتخصص والسداسي والمادة، مع فصول تجريبية.',
      chaptersTitle: 'فصول الدرس',
      chaptersEmpty: 'لا توجد فصول لهذه المادة في العرض.',
      chaptersHint: 'الفصول أمثلة افتراضية لتنظيم الموارد حسب المادة.',
      year: 'السنة الجامعية',
      specialty: 'التخصص',
      semester: 'السداسي',
      subject: 'المادة',
      order: 'الترتيب',
    },
  },
}
