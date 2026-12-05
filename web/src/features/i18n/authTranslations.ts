import type { AdminPermissionName } from '../../types/database'
import type { Language } from './translations'

export interface AuthTranslation {
  homeTitle: string
  homeText: string
  loginTitle: string
  loginSubtitle: string
  registerTitle: string
  registerSubtitle: string
  forgotTitle: string
  forgotSubtitle: string
  resetTitle: string
  resetSubtitle: string
  accountTitle: string
  accountSubtitle: string
  fullName: string
  fullNamePlaceholder: string
  email: string
  emailPlaceholder: string
  password: string
  passwordPlaceholder: string
  passwordHint: string
  showPassword: string
  hidePassword: string
  newPassword: string
  confirmPassword: string
  confirmPasswordPlaceholder: string
  role: string
  roleHelp: string
  roleStudent: string
  roleStudentHint: string
  roleTeacher: string
  roleTeacherHint: string
  roleAdmin: string
  roleAdminHint: string
  login: string
  loggingIn: string
  register: string
  registering: string
  logout: string
  loggingOut: string
  forgotPassword: string
  sendResetLink: string
  sendingResetLink: string
  resetPassword: string
  updatePassword: string
  updatingPassword: string
  backToLogin: string
  backHome: string
  noAccount: string
  hasAccount: string
  createAccount: string
  mySpace: string
  account: string
  signedInAs: string
  roleLabel: string
  loading: string
  checkEmailTitle: string
  checkEmailText: string
  resetSentTitle: string
  resetSentText: string
  resetInvalidTitle: string
  resetInvalidText: string
  passwordUpdatedTitle: string
  passwordUpdatedText: string
  profileTitle: string
  profileDescription: string
  phone: string
  phonePlaceholder: string
  preferredLanguage: string
  saveProfile: string
  savingProfile: string
  profileSaved: string
  emailReadOnly: string
  roleReadOnly: string
  securityTitle: string
  securityDescription: string
  sendPasswordLink: string
  passwordLinkSent: string
  memberSince: string
  accountStatus: string
  emailVerified: string
  emailNotVerified: string
  emailVerificationNotice: string
  permissionsTitle: string
  permissionsEmpty: string
  plannedModulesTitle: string
  plannedModulesDescription: string
  plannedBadge: string
  frontendOnlyBadge: string
  announcementsCardTitle: string
  announcementsCardText: string
  announcementsCardLink: string
  inactiveModulesNote: string
  dashboard: {
    studentTitle: string
    studentDescription: string
    teacherTitle: string
    teacherDescription: string
    adminTitle: string
    adminDescription: string
    noticeTitle: string
    noticeText: string
  }
  forbiddenTitle: string
  forbiddenText: string
  secureNote: string
  demo: {
    title: string
    text: string
    chooseRole: string
    note: string
    banner: string
    enter: string
  }
  validation: {
    required: string
    email: string
    nameMin: string
    passwordMin: string
    passwordMismatch: string
  }
  errors: {
    invalid_credentials: string
    email_not_confirmed: string
    user_already_exists: string
    weak_password: string
    over_email_send_rate_limit: string
    same_password: string
    session_missing: string
    profile_unavailable: string
    unknown: string
  }
  permissions: Record<AdminPermissionName, string>
}

export const authTranslations: Record<Language, AuthTranslation> = {
  fr: {
    homeTitle: 'Un compte pour chaque membre de la communauté.',
    homeText:
      'Créez votre compte étudiant ou enseignant. L’accès administrateur reste attribué uniquement par l’administration, avec des permissions contrôlées directement dans la base de données.',
    loginTitle: 'Connexion',
    loginSubtitle: 'Accédez à votre espace personnel FST Campus.',
    registerTitle: 'Créer un compte',
    registerSubtitle: 'Rejoignez FST Campus comme étudiant ou enseignant.',
    forgotTitle: 'Mot de passe oublié',
    forgotSubtitle:
      'Recevez un lien sécurisé pour réinitialiser votre mot de passe.',
    resetTitle: 'Nouveau mot de passe',
    resetSubtitle: 'Choisissez un mot de passe d’au moins 8 caractères.',
    accountTitle: 'Mon compte',
    accountSubtitle:
      'Gérez vos informations personnelles et la sécurité de votre compte.',
    fullName: 'Nom complet',
    fullNamePlaceholder: 'Prénom et nom',
    email: 'Adresse email',
    emailPlaceholder: 'prenom.nom@exemple.tn',
    password: 'Mot de passe',
    passwordPlaceholder: 'Saisissez votre mot de passe',
    passwordHint: '8 caractères minimum.',
    showPassword: 'Afficher le mot de passe',
    hidePassword: 'Masquer le mot de passe',
    newPassword: 'Nouveau mot de passe',
    confirmPassword: 'Confirmer le mot de passe',
    confirmPasswordPlaceholder: 'Répétez le mot de passe',
    role: 'Profil',
    roleHelp:
      'Choisissez votre profil. L’accès administrateur est attribué uniquement par l’administration.',
    roleStudent: 'Étudiant',
    roleStudentHint: 'Ressources, résultats et services étudiants.',
    roleTeacher: 'Enseignant',
    roleTeacherHint: 'Cours, groupes et supports pédagogiques.',
    roleAdmin: 'Administrateur',
    roleAdminHint: 'Ce rôle ne peut pas être choisi à l’inscription.',
    login: 'Se connecter',
    loggingIn: 'Connexion…',
    register: 'Créer un compte',
    registering: 'Création…',
    logout: 'Se déconnecter',
    loggingOut: 'Déconnexion…',
    forgotPassword: 'Mot de passe oublié ?',
    sendResetLink: 'Envoyer le lien',
    sendingResetLink: 'Envoi…',
    resetPassword: 'Réinitialiser',
    updatePassword: 'Mettre à jour le mot de passe',
    updatingPassword: 'Mise à jour…',
    backToLogin: 'Retour à la connexion',
    backHome: 'Retour à l’accueil',
    noAccount: 'Pas encore de compte ?',
    hasAccount: 'Vous avez déjà un compte ?',
    createAccount: 'Créer un compte',
    mySpace: 'Mon espace',
    account: 'Mon compte',
    signedInAs: 'Connecté en tant que',
    roleLabel: 'Rôle',
    loading: 'Chargement…',
    checkEmailTitle: 'Vérifiez votre email',
    checkEmailText:
      'Un email de confirmation a été envoyé. Ouvrez le lien reçu avant de vous connecter.',
    resetSentTitle: 'Email envoyé',
    resetSentText:
      'Si un compte existe avec cette adresse, un lien de réinitialisation vient d’être envoyé.',
    resetInvalidTitle: 'Lien invalide',
    resetInvalidText:
      'Ce lien de réinitialisation est invalide ou a expiré. Demandez un nouveau lien.',
    passwordUpdatedTitle: 'Mot de passe mis à jour',
    passwordUpdatedText:
      'Votre mot de passe a été modifié. Vous pouvez continuer vers votre compte.',
    profileTitle: 'Informations personnelles',
    profileDescription:
      'Ces informations sont visibles uniquement par vous et les administrateurs autorisés.',
    phone: 'Téléphone',
    phonePlaceholder: '+216 …',
    preferredLanguage: 'Langue préférée',
    saveProfile: 'Enregistrer',
    savingProfile: 'Enregistrement…',
    profileSaved: 'Vos informations ont été enregistrées.',
    emailReadOnly:
      'L’adresse email est gérée par le service d’authentification.',
    roleReadOnly:
      'Le rôle est attribué par l’administration et ne peut pas être modifié ici.',
    securityTitle: 'Sécurité',
    securityDescription:
      'Un lien de réinitialisation sera envoyé à votre adresse email.',
    sendPasswordLink: 'Envoyer un lien de réinitialisation',
    passwordLinkSent: 'Lien envoyé. Consultez votre boîte email.',
    memberSince: 'Membre depuis',
    accountStatus: 'État du compte',
    emailVerified: 'Email confirmé',
    emailNotVerified: 'Email non confirmé',
    emailVerificationNotice:
      'Confirmez votre adresse email depuis le lien reçu pour activer toutes les fonctions du compte.',
    permissionsTitle: 'Permissions administratives',
    permissionsEmpty:
      'Aucune permission spécifique n’est encore attribuée à ce compte.',
    plannedModulesTitle: 'Modules prévus pour cet espace',
    plannedModulesDescription:
      'Ces modules sont planifiés mais ne sont pas encore actifs. Aucune donnée métier n’est affichée à ce stade.',
    plannedBadge: 'Planifié',
    frontendOnlyBadge: 'Démo frontend',
    announcementsCardTitle: 'Annonces',
    announcementsCardText:
      'Consultez les annonces de démonstration publiées pour votre espace.',
    announcementsCardLink: 'Voir les annonces',
    inactiveModulesNote:
      'Les modules ci-dessous nécessitent la base de données et les migrations Supabase. Ils restent volontairement inactifs.',
    dashboard: {
      studentTitle: 'Espace étudiant',
      studentDescription:
        'Votre compte étudiant est prêt. Les ressources, notes et services seront ajoutés à l’étape suivante.',
      teacherTitle: 'Espace enseignant',
      teacherDescription:
        'Votre compte enseignant est prêt. Les cours, groupes et supports seront ajoutés à l’étape suivante.',
      adminTitle: 'Espace administration',
      adminDescription:
        'Votre compte administrateur est prêt. La gestion des utilisateurs et de la structure académique sera ajoutée à l’étape suivante.',
      noticeTitle: 'Socle Stage 5',
      noticeText:
        'Cette version couvre uniquement l’authentification, les rôles et la sécurité des données. Aucun module académique n’est encore actif.',
    },
    forbiddenTitle: 'Accès refusé',
    forbiddenText: 'Votre rôle ne permet pas d’accéder à cette page.',
    secureNote:
      'Vos données sont protégées par des politiques RLS appliquées directement dans PostgreSQL.',
    demo: {
      title: 'Connexion démo',
      text: 'La connexion réelle nécessite Supabase, qui n’est pas configuré dans cette démo. Vous pouvez explorer les espaces avec un compte de démonstration : aucune donnée réelle n’est utilisée.',
      chooseRole:
        'Choisissez un rôle de démonstration pour explorer l’espace correspondant.',
      note: 'Session enregistrée uniquement dans ce navigateur. Déconnectez-vous pour l’effacer. Ce n’est pas un compte réel.',
      banner:
        'Session de démonstration — données fictives uniquement, aucune donnée réelle.',
      enter: 'Entrer en mode démo',
    },
    validation: {
      required: 'Ce champ est obligatoire.',
      email: 'Saisissez une adresse email valide.',
      nameMin: 'Saisissez au moins 2 caractères.',
      passwordMin: 'Utilisez au moins 8 caractères.',
      passwordMismatch: 'Les mots de passe ne correspondent pas.',
    },
    errors: {
      invalid_credentials: 'Email ou mot de passe incorrect.',
      email_not_confirmed:
        'Confirmez votre adresse email avant de vous connecter.',
      user_already_exists:
        'Un compte existe déjà avec cette adresse email.',
      weak_password:
        'Le mot de passe est trop faible. Utilisez au moins 8 caractères.',
      over_email_send_rate_limit:
        'Trop de tentatives. Réessayez dans quelques minutes.',
      same_password:
        'Le nouveau mot de passe doit être différent de l’ancien.',
      session_missing:
        'Le lien est invalide ou a expiré. Demandez un nouveau lien.',
      profile_unavailable:
        'Votre profil n’a pas pu être chargé. Réessayez plus tard.',
      unknown: 'Une erreur est survenue. Réessayez.',
    },
    permissions: {
      manage_users: 'Gestion des utilisateurs',
      manage_academic_structure: 'Gestion de la structure académique',
      manage_announcements: 'Gestion des annonces',
      moderate_content: 'Modération des contenus',
      view_audit_logs: 'Consultation des journaux d’audit',
    },
  },
  ar: {
    homeTitle: 'حساب لكل فرد من المجتمع الجامعي.',
    homeText:
      'أنشئ حسابك كطالب أو أستاذ. يبقى دور المسؤول محصورًا في تعيين الإدارة، بصلاحيات تُفرض مباشرة داخل قاعدة البيانات.',
    loginTitle: 'تسجيل الدخول',
    loginSubtitle: 'ادخل إلى مساحتك الشخصية في FST Campus.',
    registerTitle: 'إنشاء حساب',
    registerSubtitle: 'انضم إلى FST Campus كطالب أو أستاذ.',
    forgotTitle: 'نسيت كلمة المرور',
    forgotSubtitle: 'استلم رابطًا آمنًا لإعادة تعيين كلمة المرور.',
    resetTitle: 'كلمة مرور جديدة',
    resetSubtitle: 'اختر كلمة مرور من 8 أحرف على الأقل.',
    accountTitle: 'حسابي',
    accountSubtitle: 'أدر معلوماتك الشخصية وأمان حسابك.',
    fullName: 'الاسم الكامل',
    fullNamePlaceholder: 'الاسم واللقب',
    email: 'البريد الإلكتروني',
    emailPlaceholder: 'prenom.nom@exemple.tn',
    password: 'كلمة المرور',
    passwordPlaceholder: 'أدخل كلمة المرور',
    passwordHint: '8 أحرف على الأقل.',
    showPassword: 'إظهار كلمة المرور',
    hidePassword: 'إخفاء كلمة المرور',
    newPassword: 'كلمة المرور الجديدة',
    confirmPassword: 'تأكيد كلمة المرور',
    confirmPasswordPlaceholder: 'أعد كتابة كلمة المرور',
    role: 'الصفة',
    roleHelp:
      'اختر صفتك. دور المسؤول تُمنحه الإدارة فقط ولا يمكن اختياره عند التسجيل.',
    roleStudent: 'طالب',
    roleStudentHint: 'الموارد والنتائج وخدمات الطلبة.',
    roleTeacher: 'أستاذ',
    roleTeacherHint: 'الدروس والمجموعات والوسائل التعليمية.',
    roleAdmin: 'مسؤول',
    roleAdminHint: 'لا يمكن اختيار هذا الدور عند التسجيل.',
    login: 'تسجيل الدخول',
    loggingIn: 'جارٍ الدخول…',
    register: 'إنشاء حساب',
    registering: 'جارٍ الإنشاء…',
    logout: 'تسجيل الخروج',
    loggingOut: 'جارٍ الخروج…',
    forgotPassword: 'نسيت كلمة المرور؟',
    sendResetLink: 'إرسال الرابط',
    sendingResetLink: 'جارٍ الإرسال…',
    resetPassword: 'إعادة التعيين',
    updatePassword: 'تحديث كلمة المرور',
    updatingPassword: 'جارٍ التحديث…',
    backToLogin: 'العودة إلى تسجيل الدخول',
    backHome: 'العودة إلى الرئيسية',
    noAccount: 'ليس لديك حساب بعد؟',
    hasAccount: 'لديك حساب بالفعل؟',
    createAccount: 'إنشاء حساب',
    mySpace: 'مساحتي',
    account: 'حسابي',
    signedInAs: 'متصل بصفة',
    roleLabel: 'الدور',
    loading: 'جارٍ التحميل…',
    checkEmailTitle: 'تحقق من بريدك الإلكتروني',
    checkEmailText:
      'تم إرسال رسالة تأكيد. افتح الرابط الوارد قبل تسجيل الدخول.',
    resetSentTitle: 'تم إرسال البريد',
    resetSentText:
      'إذا كان هناك حساب بهذا البريد، فقد تم إرسال رابط إعادة التعيين للتو.',
    resetInvalidTitle: 'رابط غير صالح',
    resetInvalidText:
      'رابط إعادة التعيين غير صالح أو منتهي الصلاحية. اطلب رابطًا جديدًا.',
    passwordUpdatedTitle: 'تم تحديث كلمة المرور',
    passwordUpdatedText:
      'تم تغيير كلمة المرور. يمكنك المتابعة إلى حسابك.',
    profileTitle: 'المعلومات الشخصية',
    profileDescription:
      'تظهر هذه المعلومات لك وللمسؤولين المصرح لهم فقط.',
    phone: 'الهاتف',
    phonePlaceholder: '+216 …',
    preferredLanguage: 'اللغة المفضلة',
    saveProfile: 'حفظ',
    savingProfile: 'جارٍ الحفظ…',
    profileSaved: 'تم حفظ معلوماتك.',
    emailReadOnly: 'يُدار البريد الإلكتروني عبر خدمة المصادقة.',
    roleReadOnly: 'يُمنح الدور من الإدارة ولا يمكن تغييره هنا.',
    securityTitle: 'الأمان',
    securityDescription:
      'سيُرسل رابط إعادة التعيين إلى بريدك الإلكتروني.',
    sendPasswordLink: 'إرسال رابط إعادة التعيين',
    passwordLinkSent: 'تم إرسال الرابط. تحقق من بريدك الإلكتروني.',
    memberSince: 'عضو منذ',
    accountStatus: 'حالة الحساب',
    emailVerified: 'البريد مؤكد',
    emailNotVerified: 'البريد غير مؤكد',
    emailVerificationNotice:
      'أكد بريدك الإلكتروني عبر الرابط الذي استلمته لتفعيل جميع وظائف الحساب.',
    permissionsTitle: 'الصلاحيات الإدارية',
    permissionsEmpty: 'لم تُمنح أي صلاحية محددة لهذا الحساب بعد.',
    plannedModulesTitle: 'وحدات مخططة لهذه المساحة',
    plannedModulesDescription:
      'هذه الوحدات مخططة لكنها غير نشطة بعد. لا تُعرض أي بيانات أكاديمية في هذه المرحلة.',
    plannedBadge: 'مخطط',
    frontendOnlyBadge: 'عرض واجهة',
    announcementsCardTitle: 'الإعلانات',
    announcementsCardText:
      'اطّلع على إعلانات العرض التجريبي المنشورة لمساحتك.',
    announcementsCardLink: 'عرض الإعلانات',
    inactiveModulesNote:
      'تتطلب الوحدات أدناه قاعدة البيانات وترحيلات Supabase. وهي معطلة عمدًا في الوقت الحالي.',
    dashboard: {
      studentTitle: 'مساحة الطالب',
      studentDescription:
        'حسابك الطلابي جاهز. ستُضاف الموارد والنتائج والخدمات في المرحلة التالية.',
      teacherTitle: 'مساحة الأستاذ',
      teacherDescription:
        'حسابك التعليمي جاهز. ستُضاف الدروس والمجموعات والوسائل في المرحلة التالية.',
      adminTitle: 'مساحة الإدارة',
      adminDescription:
        'حسابك الإداري جاهز. ستُضاف إدارة المستخدمين والهيكل الأكاديمي في المرحلة التالية.',
      noticeTitle: 'أساس المرحلة 5',
      noticeText:
        'تغطي هذه النسخة المصادقة والأدوار وأمان البيانات فقط. لا توجد أي وحدة أكاديمية نشطة بعد.',
    },
    forbiddenTitle: 'تم رفض الوصول',
    forbiddenText: 'دورك لا يسمح بالوصول إلى هذه الصفحة.',
    secureNote:
      'بياناتك محمية بسياسات RLS تُطبَّق مباشرة داخل PostgreSQL.',
    demo: {
      title: 'دخول تجريبي',
      text: 'يتطلب الدخول الحقيقي Supabase، وهو غير مُعدّ في هذا العرض التجريبي. يمكنك استكشاف المساحات بحساب تجريبي: لا تُستخدم أي بيانات حقيقية.',
      chooseRole: 'اختر دورًا تجريبيًا لاستكشاف المساحة المقابلة.',
      note: 'تُحفظ الجلسة في هذا المتصفح فقط. سجّل الخروج لمسحها. هذا ليس حسابًا حقيقيًا.',
      banner: 'جلسة تجريبية — بيانات افتراضية فقط، لا بيانات حقيقية.',
      enter: 'الدخول في الوضع التجريبي',
    },
    validation: {
      required: 'هذا الحقل مطلوب.',
      email: 'أدخل بريدًا إلكترونيًا صالحًا.',
      nameMin: 'أدخل حرفين على الأقل.',
      passwordMin: 'استخدم 8 أحرف على الأقل.',
      passwordMismatch: 'كلمتا المرور غير متطابقتين.',
    },
    errors: {
      invalid_credentials: 'البريد الإلكتروني أو كلمة المرور غير صحيحة.',
      email_not_confirmed: 'أكد بريدك الإلكتروني قبل تسجيل الدخول.',
      user_already_exists: 'يوجد حساب بالفعل بهذا البريد الإلكتروني.',
      weak_password: 'كلمة المرور ضعيفة. استخدم 8 أحرف على الأقل.',
      over_email_send_rate_limit:
        'محاولات كثيرة. أعد المحاولة بعد بضع دقائق.',
      same_password: 'يجب أن تختلف كلمة المرور الجديدة عن السابقة.',
      session_missing:
        'الرابط غير صالح أو منتهي الصلاحية. اطلب رابطًا جديدًا.',
      profile_unavailable:
        'تعذر تحميل ملفك الشخصي. أعد المحاولة لاحقًا.',
      unknown: 'حدث خطأ. أعد المحاولة.',
    },
    permissions: {
      manage_users: 'إدارة المستخدمين',
      manage_academic_structure: 'إدارة الهيكل الأكاديمي',
      manage_announcements: 'إدارة الإعلانات',
      moderate_content: 'الإشراف على المحتوى',
      view_audit_logs: 'الاطلاع على سجلات التدقيق',
    },
  },
}
