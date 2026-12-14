import type { NotificationType } from '../../types/database'
import type { RealSearchKind } from './consolidation'

/** Lot H FR/AR copy: real search, notification preferences, audit, dashboards. */
export const consolidationCopy = {
  fr: {
    searchKinds: {
      announcement: 'Annonce',
      subject: 'Matière',
      resource: 'Ressource',
      document: 'Document',
      exam: 'Examen',
      directory: 'Annuaire',
    } as Record<RealSearchKind, string>,
    searchRealNote:
      'Recherche dans les données réelles publiées uniquement. Les messages privés, vos données personnelles, les brouillons et les profils masqués ne sont jamais indexés.',
    emailAbsent:
      "Il n'y a pas de boîte e-mail dans FSTSBZ Campus : aucun fournisseur e-mail n'est configuré. Le contact passe par la messagerie interne, selon la préférence de contact de chaque membre (annuaire).",
    preferencesTitle: 'Préférences de notification',
    preferencesNote:
      "Choisissez les types de notifications que vous recevez. Les notifications système, de compte et les décisions de modération concernant votre contenu restent toujours actives.",
    preferencesSaved: 'Préférence enregistrée.',
    preferencesError: "Impossible d'enregistrer la préférence pour le moment.",
    notificationTypes: {
      announcement: 'Annonces publiées',
      grade_submitted: 'Notes soumises (relecture)',
      grade_rejected: 'Notes rejetées',
      grade_under_review: 'Notes en relecture',
      grade_published: 'Notes publiées',
      exam_published: "Sujets d'examen publiés",
      correction_published: 'Corrigés publiés',
      timetable_published: "Emploi du temps publié",
      document_published: 'Documents publiés',
      club_event: 'Événements de clubs',
      report_filed: 'Signalements (modération)',
      community_reply: 'Réponses Community',
      community_reaction: 'Réactions Community',
      group_invitation: 'Invitations à un groupe',
      group_approved: 'Adhésion à un groupe approuvée',
      message_received: 'Messages privés reçus',
      accepted_answer: 'Réponse acceptée',
      task_reminder: 'Rappels de tâches',
    } as Partial<Record<NotificationType, string>>,
    auditRealNote:
      'Journal réel : décisions de modération (Community, messages signalés, vie du campus) et événements du circuit des notes. Le contenu signalé et les messages privés ne sont jamais affichés ici.',
    auditSourceModeration: 'Modération',
    auditSourceGrades: 'Notes',
    auditUnknownActor: 'Acteur non résolu',
    auditGradeTarget: 'Évaluation (circuit des notes)',
    auditDenied:
      "Votre compte n'a pas la permission « view_audit_logs » (ni « moderate_content » / « publish_grades » pour les sources correspondantes).",
    auditEmpty: 'Aucun événement réel pour le moment.',
    dashboardRealNote:
      'Données réelles de votre compte et contenu publié uniquement.',
    membersVisible: 'Membres visibles (annuaire)',
    announcementsPublished: 'Annonces publiées',
    permissionsRealNote:
      "Permissions réelles de votre compte (lecture seule ici). L'attribution se fait par l'administration via SQL — voir le guide de bascule. Aucun interrupteur local ne modifie les droits réels.",
    usersRealNote:
      "Membres visibles dans l'annuaire selon leurs réglages de confidentialité. Emails et téléphones ne sont jamais affichés ; il n'y a pas de boîte e-mail intégrée.",
    blockedTitle: 'Utilisateurs bloqués',
    blockedEmpty: 'Vous ne bloquez aucun utilisateur.',
    unblock: 'Débloquer',
    favouriteOpen: 'Ouvrir',
    missingSchemaTitle: 'Module pas encore installé sur la base réelle',
    missingSchemaText:
      "Les tables de ce module n'existent pas encore dans Supabase. Exécutez le fichier SQL indiqué (voir le guide de bascule), puis rechargez la page. Aucune donnée de démonstration n'est affichée à la place.",
    missingSchemaFile: 'Fichier à exécuter : {file}',
    missingSchemaReload: 'Recharger',
  },
  ar: {
    searchKinds: {
      announcement: 'إعلان',
      subject: 'مادة',
      resource: 'مورد',
      document: 'وثيقة',
      exam: 'امتحان',
      directory: 'الدليل',
    } as Record<RealSearchKind, string>,
    searchRealNote:
      'البحث في البيانات الحقيقية المنشورة فقط. الرسائل الخاصة وبياناتك الشخصية والمسودات والملفات المخفية لا تُفهرس أبدًا.',
    emailAbsent:
      'لا يوجد صندوق بريد إلكتروني في FSTSBZ Campus: لم يُهيَّأ أي مزوّد بريد. التواصل يتم عبر المراسلة الداخلية حسب تفضيل الاتصال لكل عضو (الدليل).',
    preferencesTitle: 'تفضيلات الإشعارات',
    preferencesNote:
      'اختر أنواع الإشعارات التي تتلقاها. إشعارات النظام والحساب وقرارات الإشراف المتعلقة بمحتواك تبقى دائمًا مفعّلة.',
    preferencesSaved: 'حُفظ التفضيل.',
    preferencesError: 'تعذّر حفظ التفضيل حاليًا.',
    notificationTypes: {
      announcement: 'الإعلانات المنشورة',
      grade_submitted: 'الأعداد المقدَّمة (للمراجعة)',
      grade_rejected: 'الأعداد المرفوضة',
      grade_under_review: 'الأعداد قيد المراجعة',
      grade_published: 'الأعداد المنشورة',
      exam_published: 'مواضيع الامتحانات المنشورة',
      correction_published: 'الإصلاحات المنشورة',
      timetable_published: 'جدول الأوقات المنشور',
      document_published: 'الوثائق المنشورة',
      club_event: 'أنشطة النوادي',
      report_filed: 'التبليغات (الإشراف)',
      community_reply: 'ردود Community',
      community_reaction: 'تفاعلات Community',
      group_invitation: 'دعوات إلى مجموعة',
      group_approved: 'الموافقة على الانضمام إلى مجموعة',
      message_received: 'الرسائل الخاصة الواردة',
      accepted_answer: 'إجابة مقبولة',
      task_reminder: 'تذكيرات المهام',
    } as Partial<Record<NotificationType, string>>,
    auditRealNote:
      'سجل حقيقي: قرارات الإشراف (Community والرسائل المبلَّغ عنها وحياة الحرم) وأحداث مسار الأعداد. المحتوى المبلَّغ عنه والرسائل الخاصة لا تُعرض هنا أبدًا.',
    auditSourceModeration: 'الإشراف',
    auditSourceGrades: 'الأعداد',
    auditUnknownActor: 'فاعل غير محدد',
    auditGradeTarget: 'تقييم (مسار الأعداد)',
    auditDenied:
      'حسابك لا يملك صلاحية «view_audit_logs» (ولا «moderate_content» / «publish_grades» للمصادر المقابلة).',
    auditEmpty: 'لا أحداث حقيقية حاليًا.',
    dashboardRealNote: 'بيانات حقيقية لحسابك والمحتوى المنشور فقط.',
    membersVisible: 'الأعضاء الظاهرون (الدليل)',
    announcementsPublished: 'الإعلانات المنشورة',
    permissionsRealNote:
      'صلاحيات حسابك الحقيقية (للقراءة فقط هنا). الإسناد يتم من الإدارة عبر SQL — انظر دليل التحويل. لا مفتاح محلي يغيّر الحقوق الحقيقية.',
    usersRealNote:
      'الأعضاء الظاهرون في الدليل حسب إعدادات الخصوصية. البريد والهاتف لا يُعرضان أبدًا؛ لا يوجد صندوق بريد مدمج.',
    blockedTitle: 'المستخدمون المحظورون',
    blockedEmpty: 'لا تحظر أي مستخدم.',
    unblock: 'إلغاء الحظر',
    favouriteOpen: 'فتح',
    missingSchemaTitle: 'الوحدة غير مثبّتة بعد في القاعدة الحقيقية',
    missingSchemaText:
      'جداول هذه الوحدة غير موجودة بعد في Supabase. نفّذ ملف SQL المذكور (انظر دليل التحويل) ثم أعد تحميل الصفحة. لا تُعرض أي بيانات تجريبية بدلًا منها.',
    missingSchemaFile: 'الملف المطلوب تنفيذه: {file}',
    missingSchemaReload: 'إعادة التحميل',
  },
} as const
