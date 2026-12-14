/**
 * FR/AR copy for Lot C real directory / public profiles / privacy
 * (SQL 13). Kept beside the connection code, like gradesCopy.
 *
 * Honesty rules baked into the wording: the directory only lists
 * real accounts that chose to be visible, emails/phones are never
 * shown. Internal messaging is real since Lot E (SQL 15): the button
 * opens/creates the direct conversation, preference/block enforced
 * server-side.
 */

export const directoryCopy = {
  fr: {
    title: 'Annuaire',
    description:
      'Membres réels de la faculté qui acceptent d’apparaître dans l’annuaire interne. Le rôle affiché vient du compte serveur ; les emails et téléphones ne sont jamais affichés.',
    profileTitle: 'Profil',
    profileDescription:
      'Profil public interne : seules les informations que la personne accepte de montrer sont affichées.',
    roles: {
      student: 'Étudiant',
      teacher: 'Enseignant',
      admin: 'Administrateur',
    },
    you: 'Vous',
    hiddenBadge: 'Masqué de l’annuaire',
    searchPlaceholder: 'Rechercher un nom…',
    searchLabel: 'Recherche par nom',
    allRoles: 'Tous les rôles',
    roleLabel: 'Rôle',
    allDepartments: 'Tous les départements',
    departmentLabel: 'Département',
    allLevels: 'Tous les niveaux',
    levelLabel: 'Niveau',
    allGroups: 'Tous les groupes',
    groupLabel: 'Groupe',
    resultsCount: '{count} membre(s) visible(s)',
    emptyTitle: 'Aucun membre visible pour le moment',
    emptyText:
      'L’annuaire ne contient que les comptes réels qui acceptent d’y apparaître. Il se remplira au fur et à mesure des inscriptions et des rattachements par l’administration — aucun membre n’est inventé.',
    noResultsTitle: 'Aucun résultat',
    noResultsText:
      'Aucun membre visible ne correspond à ces critères. Les profils masqués par confidentialité n’apparaissent jamais ici.',
    loadMore: 'Charger plus',
    viewProfile: 'Voir le profil',
    message: 'Message',
    messageRefused:
      'Cette personne n’accepte pas les messages internes selon ses réglages de confidentialité.',
    messagingSoon:
      'Messagerie interne réelle : le bouton ouvre ou crée la conversation privée avec cette personne. Seuls les participants peuvent la lire ; l’administration n’y a aucun accès.',
    contactAccepted: 'Accepte d’être contactée',
    contactRefused: 'N’accepte pas les contacts',
    itsYou: 'C’est votre profil public, tel que les autres membres peuvent le voir selon vos réglages.',
    notFoundTitle: 'Profil introuvable ou privé',
    notFoundText:
      'Ce profil n’existe pas, est désactivé, ou la personne a choisi de ne pas apparaître. Par confidentialité, ces cas ne sont pas distingués.',
    backToDirectory: 'Retour à l’annuaire',
    loginNote:
      'L’annuaire interne est réservé aux membres connectés. Connectez-vous pour le consulter.',
    departmentNotSpecified: 'Département non précisé',
    privacy: {
      title: 'Confidentialité de mon profil',
      note: 'Ces réglages s’appliquent immédiatement à l’annuaire et à votre profil public. Votre email, votre téléphone et vos numéros officiels ne sont jamais affichés, quels que soient ces réglages.',
      visibilityLabel: 'Qui peut me voir dans l’annuaire',
      visibilityOptions: {
        everyone: 'Tous les membres connectés',
        authenticated: 'Membres connectés uniquement',
        nobody: 'Personne (profil masqué)',
      },
      contactLabel: 'Qui peut me contacter',
      messageLabel: 'Qui peut m’envoyer un message interne',
      preferenceOptions: {
        everyone: 'Tous les membres connectés',
        teachers_only: 'Enseignants et administration uniquement',
        nobody: 'Personne',
      },
      showDepartment: 'Afficher mon département',
      showLevel: 'Afficher mon niveau',
      showGroup: 'Afficher mon groupe',
      showTitle: 'Afficher mon titre / fonction',
      showOffice: 'Afficher mon bureau',
      showAvatar: 'Afficher ma photo de profil',
      save: 'Enregistrer mes réglages',
      saved: 'Réglages de confidentialité enregistrés.',
      saveError: 'Enregistrement refusé ou échoué. Réessayez.',
    },
    avatar: {
      title: 'Photo de profil',
      note: 'Image JPEG, PNG ou WebP, 5 Mo maximum. Elle n’est visible que selon votre réglage « Afficher ma photo de profil ».',
      upload: 'Choisir une photo',
      remove: 'Retirer la photo',
      saved: 'Photo de profil mise à jour.',
      removed: 'Photo de profil retirée.',
      error: 'Photo refusée : vérifiez le format (JPEG/PNG/WebP) et la taille (5 Mo maximum).',
      none: 'Aucune photo de profil.',
    },
    picker: {
      label: 'Rechercher un enseignant dans l’annuaire',
      placeholder: 'Nom de l’enseignant…',
      empty:
        'Aucun enseignant visible ne correspond. Un enseignant masqué de l’annuaire ne peut pas être choisi ici : utilisez alors son identifiant (UUID).',
      selected: 'Enseignant choisi : {name}',
    },
  },
  ar: {
    title: 'الدليل',
    description:
      'الأعضاء الحقيقيون في الكلية الذين يقبلون الظهور في الدليل الداخلي. الدور المعروض يأتي من الحساب على الخادم؛ لا تُعرض عناوين البريد أو أرقام الهاتف أبدًا.',
    profileTitle: 'الملف الشخصي',
    profileDescription:
      'ملف داخلي عام: تُعرض فقط المعلومات التي يقبل الشخص إظهارها.',
    roles: {
      student: 'طالب',
      teacher: 'أستاذ',
      admin: 'مسؤول',
    },
    you: 'أنت',
    hiddenBadge: 'مخفي من الدليل',
    searchPlaceholder: 'ابحث عن اسم…',
    searchLabel: 'البحث بالاسم',
    allRoles: 'كل الأدوار',
    roleLabel: 'الدور',
    allDepartments: 'كل الأقسام',
    departmentLabel: 'القسم',
    allLevels: 'كل المستويات',
    levelLabel: 'المستوى',
    allGroups: 'كل الأفواج',
    groupLabel: 'الفوج',
    resultsCount: '{count} عضو ظاهر',
    emptyTitle: 'لا يوجد عضو ظاهر حاليًا',
    emptyText:
      'لا يحتوي الدليل إلا على الحسابات الحقيقية التي تقبل الظهور فيه. سيمتلئ تدريجيًا مع التسجيلات وربط الإدارة للحسابات — لا يُخترع أي عضو.',
    noResultsTitle: 'لا توجد نتائج',
    noResultsText:
      'لا يوجد عضو ظاهر يطابق هذه المعايير. الملفات المخفية لأسباب الخصوصية لا تظهر هنا أبدًا.',
    loadMore: 'تحميل المزيد',
    viewProfile: 'عرض الملف',
    message: 'رسالة',
    messageRefused:
      'هذا الشخص لا يقبل الرسائل الداخلية حسب إعدادات الخصوصية الخاصة به.',
    messagingSoon:
      'مراسلة داخلية حقيقية: الزر يفتح أو ينشئ المحادثة الخاصة مع هذا الشخص. المشاركون فقط يمكنهم قراءتها؛ الإدارة لا تملك أي وصول إليها.',
    contactAccepted: 'يقبل التواصل',
    contactRefused: 'لا يقبل التواصل',
    itsYou: 'هذا ملفك العام، كما يمكن للأعضاء الآخرين رؤيته حسب إعداداتك.',
    notFoundTitle: 'الملف غير موجود أو خاص',
    notFoundText:
      'هذا الملف غير موجود، أو معطّل، أو اختار الشخص عدم الظهور. حفاظًا على الخصوصية، لا يتم التمييز بين هذه الحالات.',
    backToDirectory: 'العودة إلى الدليل',
    loginNote:
      'الدليل الداخلي مخصص للأعضاء المسجلين. سجّل الدخول للاطلاع عليه.',
    departmentNotSpecified: 'القسم غير محدد',
    privacy: {
      title: 'خصوصية ملفي',
      note: 'تُطبق هذه الإعدادات فورًا على الدليل وعلى ملفك العام. لا يُعرض بريدك أو هاتفك أو أرقامك الرسمية أبدًا، مهما كانت هذه الإعدادات.',
      visibilityLabel: 'من يمكنه رؤيتي في الدليل',
      visibilityOptions: {
        everyone: 'كل الأعضاء المسجلين',
        authenticated: 'الأعضاء المسجلون فقط',
        nobody: 'لا أحد (ملف مخفي)',
      },
      contactLabel: 'من يمكنه التواصل معي',
      messageLabel: 'من يمكنه إرسال رسالة داخلية إليّ',
      preferenceOptions: {
        everyone: 'كل الأعضاء المسجلين',
        teachers_only: 'الأساتذة والإدارة فقط',
        nobody: 'لا أحد',
      },
      showDepartment: 'إظهار قسمي',
      showLevel: 'إظهار مستواي',
      showGroup: 'إظهار فوجي',
      showTitle: 'إظهار لقبي / وظيفتي',
      showOffice: 'إظهار مكتبي',
      showAvatar: 'إظهار صورة ملفي',
      save: 'حفظ إعداداتي',
      saved: 'تم حفظ إعدادات الخصوصية.',
      saveError: 'رُفض الحفظ أو فشل. حاول مجددًا.',
    },
    avatar: {
      title: 'صورة الملف الشخصي',
      note: 'صورة JPEG أو PNG أو WebP، بحد أقصى 5 ميغابايت. لا تظهر إلا حسب إعداد «إظهار صورة ملفي».',
      upload: 'اختيار صورة',
      remove: 'إزالة الصورة',
      saved: 'تم تحديث صورة الملف الشخصي.',
      removed: 'تمت إزالة صورة الملف الشخصي.',
      error: 'رُفضت الصورة: تحقق من الصيغة (JPEG/PNG/WebP) والحجم (5 ميغابايت كحد أقصى).',
      none: 'لا توجد صورة ملف شخصي.',
    },
    picker: {
      label: 'ابحث عن أستاذ في الدليل',
      placeholder: 'اسم الأستاذ…',
      empty:
        'لا يوجد أستاذ ظاهر يطابق البحث. الأستاذ المخفي من الدليل لا يمكن اختياره هنا: استعمل عندها معرّفه (UUID).',
      selected: 'الأستاذ المختار: {name}',
    },
  },
}

export type DirectoryCopy = (typeof directoryCopy)['fr']
