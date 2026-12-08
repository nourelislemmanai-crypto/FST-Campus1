import type { Language } from '../i18n/translations'

/**
 * Lot 8 — FR/AR copy for the administration/permissions surfaces.
 * Kept in one typed module (same precedent as inline FR/AR notes in
 * earlier lots) so the large demoTranslations file stays untouched.
 * Every string is demo-honest: guards are JavaScript/localStorage,
 * never real security.
 */
export interface AdminCopy {
  permissionsTitle: string
  permissionsDescription: string
  permissionsDemoNote: string
  permissionEnabled: string
  permissionDisabled: string
  permissionEffects: Record<string, string>
  usersTitle: string
  usersDescription: string
  usersDenied: string
  usersNoEmail: string
  auditTitle: string
  auditDescription: string
  auditDenied: string
  auditSearchPlaceholder: string
  auditSourceAll: string
  auditSourceAdmin: string
  auditSourceModeration: string
  auditSourceGrades: string
  auditEmpty: string
  auditImmutableNote: string
  auditBy: string
  readOnlyOfficialNote: string
  readOnlyTeacherNote: string
  permissionOffNote: string
  announcementDraft: string
  announcementPublished: string
  announcementStatusLabel: string
  announcementPublish: string
  announcementUnpublish: string
  announcementSeededReadOnly: string
  announcementAudienceHiddenNote: string
  moderationDeniedPermission: string
  queueFilterTarget: string
  queueFilterReason: string
  queueSearchPlaceholder: string
  queueNoMatch: string
  auditSearchModerationPlaceholder: string
  resultsRejectReasonLabel: string
  resultsRejectReasonRequired: string
  resultsAuditSearchPlaceholder: string
  actionLabels: Record<string, string>
}

const fr: AdminCopy = {
  permissionsTitle: 'Permissions administratives (démo)',
  permissionsDescription:
    'Chaque interrupteur active ou désactive réellement la surface démo correspondante. Les changements sont tracés dans le journal d’administration.',
  permissionsDemoNote:
    'Démo uniquement : ces permissions sont appliquées par le JavaScript de cette page sur les données locales du navigateur. Ce n’est pas une sécurité réelle — l’application réelle reposera sur l’authentification et les règles d’accès de la base de données.',
  permissionEnabled: 'Activée',
  permissionDisabled: 'Désactivée',
  permissionEffects: {
    manage_users: 'Carte des utilisateurs démo ci-dessous',
    manage_academic_structure:
      'Écriture : structure, documents, emploi du temps, examens',
    manage_announcements: 'Création/édition des annonces officielles démo',
    moderate_content: 'File de modération et épinglage communautaire',
    view_audit_logs: 'Journal d’administration et sections d’audit',
  },
  usersTitle: 'Utilisateurs de démonstration',
  usersDescription:
    'Les trois comptes démo de cet navigateur, avec leur rôle exact. Lecture seule : aucun compte réel n’est géré ici.',
  usersDenied:
    'La permission « Gérer les utilisateurs » est désactivée : cette carte est masquée. Réactivez-la ci-dessus pour la revoir (démo).',
  usersNoEmail: 'Aucun email n’est affiché, même en démo.',
  auditTitle: 'Journal d’administration',
  auditDescription:
    'Trace des actions d’administration, de modération et du circuit des notes (démo). Chaque entrée indique l’acteur, l’action, la cible et l’horodatage.',
  auditDenied:
    'La permission « Consulter les journaux d’audit » est désactivée : le journal est masqué. Réactivez-la depuis le tableau de bord d’administration (démo).',
  auditSearchPlaceholder: 'Rechercher (action, acteur, cible, motif)…',
  auditSourceAll: 'Toutes les sources',
  auditSourceAdmin: 'Administration',
  auditSourceModeration: 'Modération',
  auditSourceGrades: 'Notes',
  auditEmpty: 'Aucune entrée ne correspond.',
  auditImmutableNote:
    'Les entrées du journal ne peuvent ni être modifiées ni être supprimées depuis l’interface.',
  auditBy: 'par {actor}',
  readOnlyOfficialNote:
    'Lecture seule : la gestion de ce contenu officiel démo est réservée à l’administration démo. Connectez-vous avec le rôle administrateur pour modifier.',
  readOnlyTeacherNote:
    'Lecture seule : la gestion de ces ressources démo est réservée aux enseignants et à l’administration démo.',
  permissionOffNote:
    'La permission correspondante est désactivée dans le tableau de bord d’administration (démo) : les actions d’écriture sont suspendues.',
  announcementDraft: 'Brouillon',
  announcementPublished: 'Publiée',
  announcementStatusLabel: 'État de publication',
  announcementPublish: 'Publier',
  announcementUnpublish: 'Dépublier',
  announcementSeededReadOnly:
    'Annonce de démonstration initiale — lecture seule, même pour l’administration.',
  announcementAudienceHiddenNote:
    'Seules les annonces destinées à votre rôle (ou à tout le monde) sont affichées ici.',
  moderationDeniedPermission:
    'La permission « Modérer le contenu » est désactivée : la file de modération est suspendue. Réactivez-la depuis le tableau de bord d’administration (démo).',
  queueFilterTarget: 'Type de cible',
  queueFilterReason: 'Motif du signalement',
  queueSearchPlaceholder: 'Rechercher dans les signalements…',
  queueNoMatch: 'Aucun signalement ne correspond à ces filtres.',
  auditSearchModerationPlaceholder: 'Rechercher dans le journal…',
  resultsRejectReasonLabel: 'Motif du rejet (obligatoire)',
  resultsRejectReasonRequired:
    'Indiquez le motif du rejet : il est tracé dans le journal des notes.',
  resultsAuditSearchPlaceholder: 'Rechercher dans le journal des notes…',
  actionLabels: {
    announcement_created: 'Annonce créée',
    announcement_updated: 'Annonce modifiée',
    announcement_deleted: 'Annonce supprimée',
    announcement_published: 'Annonce publiée',
    announcement_unpublished: 'Annonce dépubliée',
    permission_enabled: 'Permission activée',
    permission_disabled: 'Permission désactivée',
    academic_created: 'Contenu académique créé',
    academic_updated: 'Contenu académique modifié',
    academic_deleted: 'Contenu académique supprimé',
  },
}

const ar: AdminCopy = {
  permissionsTitle: 'الصلاحيات الإدارية (تجريبي)',
  permissionsDescription:
    'كل مفتاح يُفعّل أو يُعطّل فعليًا سطح العرض التجريبي المقابل. تُسجَّل التغييرات في سجل الإدارة.',
  permissionsDemoNote:
    'تجريبي فقط: تُطبَّق هذه الصلاحيات بواسطة جافاسكريبت هذه الصفحة على البيانات المحلية للمتصفح. ليست حماية حقيقية — سيعتمد التطبيق الحقيقي على المصادقة وقواعد الوصول في قاعدة البيانات.',
  permissionEnabled: 'مفعّلة',
  permissionDisabled: 'معطّلة',
  permissionEffects: {
    manage_users: 'بطاقة مستخدمي العرض التجريبي أدناه',
    manage_academic_structure: 'الكتابة: الهيكلة، الوثائق، جدول الدروس، الامتحانات',
    manage_announcements: 'إنشاء/تحرير الإعلانات الرسمية التجريبية',
    moderate_content: 'قائمة الإشراف وتثبيت المنشورات',
    view_audit_logs: 'سجل الإدارة وأقسام التدقيق',
  },
  usersTitle: 'مستخدمو العرض التجريبي',
  usersDescription:
    'حسابات العرض التجريبي الثلاثة في هذا المتصفح، مع دور كل منها بدقة. للقراءة فقط: لا يُدار أي حساب حقيقي هنا.',
  usersDenied:
    'صلاحية «إدارة المستخدمين» معطّلة: هذه البطاقة مخفية. أعد تفعيلها أعلاه لرؤيتها (تجريبي).',
  usersNoEmail: 'لا يُعرض أي بريد إلكتروني، حتى في العرض التجريبي.',
  auditTitle: 'سجل الإدارة',
  auditDescription:
    'أثر إجراءات الإدارة والإشراف ودورة الدرجات (تجريبي). يُظهر كل إدخال الفاعل والإجراء والهدف والطابع الزمني.',
  auditDenied:
    'صلاحية «الاطلاع على سجلات التدقيق» معطّلة: السجل مخفي. أعد تفعيلها من لوحة تحكم الإدارة (تجريبي).',
  auditSearchPlaceholder: 'بحث (إجراء، فاعل، هدف، سبب)…',
  auditSourceAll: 'كل المصادر',
  auditSourceAdmin: 'الإدارة',
  auditSourceModeration: 'الإشراف',
  auditSourceGrades: 'الدرجات',
  auditEmpty: 'لا يوجد إدخال مطابق.',
  auditImmutableNote: 'لا يمكن تعديل إدخالات السجل أو حذفها من الواجهة.',
  auditBy: 'بواسطة {actor}',
  readOnlyOfficialNote:
    'للقراءة فقط: إدارة هذا المحتوى الرسمي التجريبي محصورة بإدارة العرض التجريبي. سجّل الدخول بدور المسؤول للتعديل.',
  readOnlyTeacherNote:
    'للقراءة فقط: إدارة هذه الموارد التجريبية محصورة بالمدرّسين وإدارة العرض التجريبي.',
  permissionOffNote:
    'الصلاحية المقابلة معطّلة في لوحة تحكم الإدارة (تجريبي): إجراءات الكتابة موقوفة.',
  announcementDraft: 'مسودة',
  announcementPublished: 'منشورة',
  announcementStatusLabel: 'حالة النشر',
  announcementPublish: 'نشر',
  announcementUnpublish: 'إلغاء النشر',
  announcementSeededReadOnly:
    'إعلان تجريبي أولي — للقراءة فقط، حتى للإدارة.',
  announcementAudienceHiddenNote:
    'تُعرض هنا فقط الإعلانات الموجّهة إلى دورك (أو إلى الجميع).',
  moderationDeniedPermission:
    'صلاحية «الإشراف على المحتوى» معطّلة: قائمة الإشراف موقوفة. أعد تفعيلها من لوحة تحكم الإدارة (تجريبي).',
  queueFilterTarget: 'نوع الهدف',
  queueFilterReason: 'سبب البلاغ',
  queueSearchPlaceholder: 'بحث في البلاغات…',
  queueNoMatch: 'لا يوجد بلاغ مطابق لهذه المرشحات.',
  auditSearchModerationPlaceholder: 'بحث في السجل…',
  resultsRejectReasonLabel: 'سبب الرفض (إلزامي)',
  resultsRejectReasonRequired: 'اذكر سبب الرفض: يُسجَّل في سجل الدرجات.',
  resultsAuditSearchPlaceholder: 'بحث في سجل الدرجات…',
  actionLabels: {
    announcement_created: 'تم إنشاء إعلان',
    announcement_updated: 'تم تعديل إعلان',
    announcement_deleted: 'تم حذف إعلان',
    announcement_published: 'تم نشر إعلان',
    announcement_unpublished: 'تم إلغاء نشر إعلان',
    permission_enabled: 'تم تفعيل صلاحية',
    permission_disabled: 'تم تعطيل صلاحية',
    academic_created: 'تم إنشاء محتوى أكاديمي',
    academic_updated: 'تم تعديل محتوى أكاديمي',
    academic_deleted: 'تم حذف محتوى أكاديمي',
  },
}

export function adminCopy(language: Language): AdminCopy {
  return language === 'ar' ? ar : fr
}
