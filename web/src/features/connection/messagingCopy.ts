import type { MessagingRefusalCode } from './messagingService'

/**
 * FR/AR copy for Lot E real messaging (SQL 15). Shared labels are
 * reused from the demo translations in the page component; this file
 * carries the real-mode wording: absolute admin privacy, honest empty
 * states (messaging starts empty, nothing invented), preference/block
 * refusals, reported-message snapshot, attachments, realtime/polling.
 */

const fr = {
  title: 'Messages',
  description:
    'Messagerie interne réelle de la faculté : conversations privées et de groupe entre comptes réels. Seuls les participants actifs peuvent lire un fil.',
  loginNote:
    'La messagerie est réservée aux membres connectés de la faculté. Connectez-vous pour voir vos conversations.',
  login: 'Se connecter',
  privacyNote:
    'Confidentialité : seuls les participants actifs d’une conversation peuvent la voir et la lire. L’administration n’a aucun accès au contenu des conversations auxquelles elle ne participe pas — la seule exception est un message spécifiquement signalé, visible seul dans la file de modération.',
  adminOwnNote:
    'Vous voyez uniquement vos propres conversations, comme tout membre : il n’existe pas de boîte de réception administrative des conversations des autres.',
  emptyTitle: 'Aucune conversation pour le moment',
  emptyText:
    'La messagerie réelle démarre vide. Démarrez une conversation depuis l’annuaire ou avec « Nouveau message » : seules des personnes réelles de la faculté peuvent être destinataires.',
  emptyArchivedTitle: 'Aucune conversation archivée',
  emptyArchivedText:
    'Les conversations que vous archivez apparaîtront ici ; vous pourrez les désarchiver à tout moment.',
  noResultsTitle: 'Aucun résultat',
  noResultsText:
    'Rien ne correspond à cette recherche dans vos conversations. La recherche ne couvre jamais les conversations des autres.',
  selectConversation: 'Sélectionnez une conversation pour afficher les messages.',
  conversationUnavailable:
    'Conversation introuvable ou inaccessible : vous n’y participez pas, ou elle n’existe pas.',
  newMessage: 'Nouveau message',
  newDirect: 'Conversation privée',
  newGroup: 'Conversation de groupe',
  inbox: 'Boîte de réception',
  archivedView: 'Archivées',
  searchPlaceholder: 'Rechercher dans vos conversations…',
  threadSearchPlaceholder: 'Rechercher dans cette conversation…',
  recipientSearchPlaceholder: 'Rechercher une personne…',
  recipients: 'Destinataire(s)',
  recipientsNote:
    'Seules les personnes visibles dans l’annuaire et acceptant les messages sont proposées. Une personne bloquée, masquée ou ayant fermé « qui peut me contacter » ne peut pas être choisie.',
  noRecipients: 'Aucune personne ne correspond à cette recherche.',
  groupTitleLabel: 'Nom de la conversation de groupe',
  groupTitlePlaceholder: 'Ex. : Révision — Algorithmique',
  communityGroupLink: 'Lier à un groupe Community (optionnel)',
  noCommunityGroupLink: 'Aucun lien',
  communityGroupLinkNote:
    'Si vous liez un groupe Community, tous les participants doivent en être membres actifs. Quitter le groupe retire aussi de la conversation.',
  createGroup: 'Créer le groupe de discussion',
  groupNeedsTwo:
    'Choisissez au moins deux destinataires et un nom (2 à 80 caractères) pour créer un groupe ; un seul destinataire = conversation privée.',
  startConversation: 'Démarrer la conversation',
  createdNotice: 'Conversation créée.',
  reusedNotice: 'Conversation existante rouverte (aucun doublon créé).',
  groupCreatedNotice: 'Conversation de groupe créée.',
  savedNotice: 'Modification enregistrée.',
  sentNotice: 'Message envoyé.',
  you: 'Vous',
  hiddenMember: 'Membre de la faculté',
  deletedMember: 'Compte supprimé',
  participants: 'Participants',
  participantCount: '{count} participant(s)',
  conversationAdmin: 'Admin de la conversation',
  conversationMember: 'Membre',
  leftParticipant: 'A quitté la conversation',
  joinedOn: 'Depuis le {date}',
  manageGroup: 'Gérer le groupe',
  rename: 'Renommer',
  addMember: 'Ajouter un membre',
  addSelected: 'Ajouter la sélection',
  removeMember: 'Retirer',
  promote: 'Promouvoir admin',
  demote: 'Rétrograder membre',
  leaveGroup: 'Quitter le groupe',
  leaveConfirmTitle: 'Quitter cette conversation de groupe ?',
  leaveConfirmText:
    'Vous perdrez l’accès à cette conversation, historique compris. L’historique reste visible pour les autres participants.',
  removeConfirmTitle: 'Retirer ce membre ?',
  removeConfirmText:
    '{name} perdra l’accès à cette conversation, historique compris. L’historique reste visible pour les autres participants.',
  onlyAdminManages:
    'Seul un admin de la conversation peut renommer, ajouter ou retirer des membres.',
  linkedCommunityGroup: 'Groupe Community lié',
  openCommunityGroup: 'Ouvrir le groupe Community',
  archive: 'Archiver',
  unarchive: 'Désarchiver',
  mute: 'Mettre en muet',
  unmute: 'Réactiver les notifications',
  archivedBadge: 'Archivée',
  mutedBadge: 'En muet',
  archivedNotice:
    'Cette conversation est archivée pour vous. Un nouveau message la fera réapparaître ; les autres participants ne sont pas affectés.',
  markRead: 'Marquer comme lu',
  markUnread: 'Marquer comme non lu',
  unreadCount: '{count} non lu(s)',
  totalUnread: '{count} message(s) non lu(s) au total',
  matchedMessages: '{count} message(s) correspondant(s)',
  backToList: 'Retour aux conversations',
  loadOlder: 'Charger les messages plus anciens',
  loadMore: 'Charger plus de conversations',
  emptyMessages: 'Aucun message dans cette conversation pour le moment.',
  placeholder: 'Écrire un message…',
  send: 'Envoyer',
  reply: 'Répondre',
  replyingTo: 'En réponse à {name}',
  cancelReply: 'Annuler la citation',
  quotedDeleted: 'Message cité supprimé',
  edited: 'Modifié',
  edit: 'Modifier',
  editWindowNote: 'Modification possible pendant 15 minutes après l’envoi.',
  delete: 'Supprimer',
  deleteConfirmTitle: 'Supprimer ce message ?',
  deleteConfirmText:
    'Le message sera remplacé par « Message supprimé » pour tous les participants et son contenu sera effacé.',
  deletedMessage: 'Message supprimé',
  deletedByModeration: 'Message supprimé par la modération',
  statusSent: 'Envoyé',
  statusRead: 'Lu',
  readByCount: 'Lu par {count}',
  report: 'Signaler ce message',
  reportTitle: 'Signaler ce message',
  reportNote:
    'Seul ce message sera visible dans la file de modération, jamais la conversation entière ni les autres messages. Votre identité ne sera pas révélée à l’auteur.',
  reportCategoryLabel: 'Catégorie',
  reportReasonLabel: 'Motif',
  reportReasonPlaceholder: 'Décrivez le problème (3 caractères minimum)…',
  reportSent: 'Signalement envoyé. La modération ne verra que ce message.',
  selectPlaceholder: 'Choisir…',
  reportCategories: {
    spam: 'Spam',
    inappropriate: 'Contenu inapproprié',
    harassment: 'Harcèlement',
    misinformation: 'Fausses informations',
    rights: 'Droits / vie privée',
    exam_leak: 'Fuite d’examen',
    other: 'Autre',
  },
  block: 'Bloquer',
  unblock: 'Débloquer',
  blockedNotice:
    'Un blocage empêche l’envoi dans cette conversation. Débloquez la personne pour reprendre l’échange.',
  attach: 'Joindre un fichier',
  attachmentNote: 'PDF ou image, 10 Mo maximum. Fichier privé, visible des seuls participants.',
  attachmentInvalid: 'Fichier refusé : PDF ou image (JPEG, PNG, WebP), 10 Mo maximum.',
  removeAttachment: 'Retirer le fichier',
  openAttachment: 'Ouvrir le fichier',
  reactions: {
    like: 'J’aime',
    love: 'Adorer',
    idea: 'Idée',
    thanks: 'Merci',
  },
  realtimeNote: 'Mise à jour en temps réel active.',
  pollingNote: 'Temps réel indisponible : actualisation automatique périodique.',
  genericError: 'Une erreur est survenue. Réessayez.',
  cancel: 'Annuler',
  save: 'Enregistrer',
  refusals: {
    not_authenticated: 'Connectez-vous pour utiliser la messagerie.',
    recipient_unavailable:
      'Cette personne n’est pas disponible pour un nouveau contact (compte inactif, masqué ou introuvable).',
    self: 'Vous ne pouvez pas vous écrire à vous-même.',
    blocked: 'Contact refusé : un blocage empêche cet échange.',
    privacy_closed:
      'Cette personne a limité qui peut la contacter : vous ne pouvez pas lui écrire pour le moment.',
    conversation_not_found:
      'Conversation introuvable ou inaccessible : vous n’y participez pas, ou elle n’existe pas.',
    message_not_found: 'Message introuvable ou inaccessible.',
    not_conversation_admin:
      'Seul un admin de la conversation peut faire cela.',
    not_group_conversation:
      'Cette action ne concerne que les conversations de groupe (une conversation privée s’archive, elle ne se quitte pas).',
    already_participant: 'Cette personne participe déjà à la conversation.',
    last_admin:
      'Dernier admin : promouvez d’abord un autre membre admin avant de partir ou de rétrograder.',
    invalid_title: 'Indiquez un nom de groupe (2 à 80 caractères).',
    invalid_body: 'Écrivez un message (500 caractères maximum).',
    reply_target_invalid:
      'Le message cité n’est plus disponible dans cette conversation.',
    not_author: 'Vous ne pouvez modifier ou supprimer que vos propres messages.',
    message_deleted: 'Ce message a déjà été supprimé.',
    edit_window_expired:
      'La fenêtre de modification de 15 minutes est écoulée.',
    own_message: 'Vous ne pouvez pas signaler votre propre message.',
    already_reported: 'Vous avez déjà signalé ce message.',
    rate_limited:
      'Limite anti-spam atteinte. Patientez un moment avant de réessayer.',
    too_few_participants:
      'Choisissez au moins deux destinataires pour un groupe.',
    too_many_participants: 'Trop de participants (100 maximum).',
    community_group_not_found: 'Groupe Community introuvable.',
    not_community_group_member:
      'Tous les participants doivent être membres actifs du groupe Community lié.',
    invalid_attachment:
      'Pièce jointe refusée : PDF ou image, 10 Mo maximum, 5 par message.',
  } satisfies Record<MessagingRefusalCode, string>,
}

const ar: typeof fr = {
  title: 'الرسائل',
  description:
    'المراسلة الداخلية الحقيقية للكلية: محادثات خاصة وجماعية بين حسابات حقيقية. المشاركون النشطون فقط يمكنهم قراءة محادثة.',
  loginNote:
    'المراسلة مخصصة لأعضاء الكلية المسجلين. سجّل الدخول لرؤية محادثاتك.',
  login: 'تسجيل الدخول',
  privacyNote:
    'الخصوصية: المشاركون النشطون في المحادثة فقط يمكنهم رؤيتها وقراءتها. لا تملك الإدارة أي وصول إلى محتوى المحادثات التي لا تشارك فيها — الاستثناء الوحيد هو رسالة مُبلَّغ عنها تحديدًا، تظهر وحدها في قائمة الإشراف.',
  adminOwnNote:
    'ترى محادثاتك الخاصة فقط، مثل أي عضو: لا يوجد صندوق وارد إداري لمحادثات الآخرين.',
  emptyTitle: 'لا توجد محادثة بعد',
  emptyText:
    'تبدأ المراسلة الحقيقية فارغة. ابدأ محادثة من الدليل أو عبر «رسالة جديدة»: أشخاص حقيقيون من الكلية فقط يمكن أن يكونوا مستلمين.',
  emptyArchivedTitle: 'لا توجد محادثة مؤرشفة',
  emptyArchivedText:
    'ستظهر هنا المحادثات التي تؤرشفها؛ يمكنك إلغاء أرشفتها في أي وقت.',
  noResultsTitle: 'لا توجد نتائج',
  noResultsText:
    'لا شيء يطابق هذا البحث في محادثاتك. البحث لا يشمل أبدًا محادثات الآخرين.',
  selectConversation: 'اختر محادثة لعرض الرسائل.',
  conversationUnavailable:
    'المحادثة غير موجودة أو غير متاحة: أنت لا تشارك فيها، أو أنها غير موجودة.',
  newMessage: 'رسالة جديدة',
  newDirect: 'محادثة خاصة',
  newGroup: 'محادثة جماعية',
  inbox: 'صندوق الوارد',
  archivedView: 'المؤرشفة',
  searchPlaceholder: 'ابحث في محادثاتك…',
  threadSearchPlaceholder: 'ابحث في هذه المحادثة…',
  recipientSearchPlaceholder: 'ابحث عن شخص…',
  recipients: 'المستلم(ون)',
  recipientsNote:
    'يُقترح فقط الأشخاص الظاهرون في الدليل والذين يقبلون الرسائل. لا يمكن اختيار شخص محظور أو مخفي أو أغلق «من يمكنه مراسلتي».',
  noRecipients: 'لا يوجد شخص يطابق هذا البحث.',
  groupTitleLabel: 'اسم المحادثة الجماعية',
  groupTitlePlaceholder: 'مثال: مراجعة — الخوارزميات',
  communityGroupLink: 'الربط بمجموعة مجتمع (اختياري)',
  noCommunityGroupLink: 'بدون ربط',
  communityGroupLinkNote:
    'إذا ربطت مجموعة مجتمع، يجب أن يكون جميع المشاركين أعضاء نشطين فيها. مغادرة المجموعة تزيل أيضًا من المحادثة.',
  createGroup: 'إنشاء مجموعة النقاش',
  groupNeedsTwo:
    'اختر مستلمين على الأقل واسمًا (2 إلى 80 حرفًا) لإنشاء مجموعة؛ مستلم واحد = محادثة خاصة.',
  startConversation: 'بدء المحادثة',
  createdNotice: 'تم إنشاء المحادثة.',
  reusedNotice: 'أُعيد فتح المحادثة الموجودة (لم يُنشأ أي تكرار).',
  groupCreatedNotice: 'تم إنشاء المحادثة الجماعية.',
  savedNotice: 'تم حفظ التعديل.',
  sentNotice: 'تم إرسال الرسالة.',
  you: 'أنت',
  hiddenMember: 'عضو في الكلية',
  deletedMember: 'حساب محذوف',
  participants: 'المشاركون',
  participantCount: '{count} مشارك(ون)',
  conversationAdmin: 'مشرف المحادثة',
  conversationMember: 'عضو',
  leftParticipant: 'غادر المحادثة',
  joinedOn: 'منذ {date}',
  manageGroup: 'إدارة المجموعة',
  rename: 'إعادة التسمية',
  addMember: 'إضافة عضو',
  addSelected: 'إضافة المحددين',
  removeMember: 'إزالة',
  promote: 'الترقية إلى مشرف',
  demote: 'التنزيل إلى عضو',
  leaveGroup: 'مغادرة المجموعة',
  leaveConfirmTitle: 'مغادرة هذه المحادثة الجماعية؟',
  leaveConfirmText:
    'ستفقد الوصول إلى هذه المحادثة، بما في ذلك السجل. يبقى السجل ظاهرًا للمشاركين الآخرين.',
  removeConfirmTitle: 'إزالة هذا العضو؟',
  removeConfirmText:
    'سيفقد {name} الوصول إلى هذه المحادثة، بما في ذلك السجل. يبقى السجل ظاهرًا للمشاركين الآخرين.',
  onlyAdminManages:
    'مشرف المحادثة فقط يمكنه إعادة التسمية أو إضافة أو إزالة الأعضاء.',
  linkedCommunityGroup: 'مجموعة المجتمع المرتبطة',
  openCommunityGroup: 'فتح مجموعة المجتمع',
  archive: 'أرشفة',
  unarchive: 'إلغاء الأرشفة',
  mute: 'كتم الإشعارات',
  unmute: 'إعادة تفعيل الإشعارات',
  archivedBadge: 'مؤرشفة',
  mutedBadge: 'مكتومة',
  archivedNotice:
    'هذه المحادثة مؤرشفة بالنسبة لك. رسالة جديدة ستعيد إظهارها؛ المشاركون الآخرون غير متأثرين.',
  markRead: 'وضع علامة مقروء',
  markUnread: 'وضع علامة غير مقروء',
  unreadCount: '{count} غير مقروءة',
  totalUnread: '{count} رسالة غير مقروءة في المجموع',
  matchedMessages: '{count} رسالة مطابقة',
  backToList: 'عودة إلى المحادثات',
  loadOlder: 'تحميل الرسائل الأقدم',
  loadMore: 'تحميل المزيد من المحادثات',
  emptyMessages: 'لا توجد رسائل في هذه المحادثة بعد.',
  placeholder: 'اكتب رسالة…',
  send: 'إرسال',
  reply: 'رد',
  replyingTo: 'ردًا على {name}',
  cancelReply: 'إلغاء الاقتباس',
  quotedDeleted: 'الرسالة المقتبسة محذوفة',
  edited: 'معدّلة',
  edit: 'تعديل',
  editWindowNote: 'يمكن التعديل خلال 15 دقيقة بعد الإرسال.',
  delete: 'حذف',
  deleteConfirmTitle: 'حذف هذه الرسالة؟',
  deleteConfirmText:
    'ستُستبدل الرسالة بـ«رسالة محذوفة» لجميع المشاركين وسيُمسح محتواها.',
  deletedMessage: 'رسالة محذوفة',
  deletedByModeration: 'رسالة حذفها الإشراف',
  statusSent: 'مُرسلة',
  statusRead: 'مقروءة',
  readByCount: 'قرأها {count}',
  report: 'الإبلاغ عن هذه الرسالة',
  reportTitle: 'الإبلاغ عن هذه الرسالة',
  reportNote:
    'هذه الرسالة فقط ستظهر في قائمة الإشراف، أبدًا المحادثة كاملة ولا الرسائل الأخرى. لن تُكشف هويتك للمؤلف.',
  reportCategoryLabel: 'الفئة',
  reportReasonLabel: 'السبب',
  reportReasonPlaceholder: 'صف المشكلة (3 أحرف على الأقل)…',
  reportSent: 'تم إرسال البلاغ. لن يرى الإشراف إلا هذه الرسالة.',
  selectPlaceholder: 'اختر…',
  reportCategories: {
    spam: 'رسائل مزعجة',
    inappropriate: 'محتوى غير لائق',
    harassment: 'تحرش',
    misinformation: 'معلومات خاطئة',
    rights: 'حقوق / خصوصية',
    exam_leak: 'تسريب امتحان',
    other: 'أخرى',
  },
  block: 'حظر',
  unblock: 'إلغاء الحظر',
  blockedNotice:
    'يمنع حظرٌ الإرسال في هذه المحادثة. ألغِ حظر الشخص لاستئناف التبادل.',
  attach: 'إرفاق ملف',
  attachmentNote: 'PDF أو صورة، 10 ميغابايت كحد أقصى. ملف خاص، يراه المشاركون فقط.',
  attachmentInvalid: 'الملف مرفوض: PDF أو صورة (JPEG، PNG، WebP)، 10 ميغابايت كحد أقصى.',
  removeAttachment: 'إزالة الملف',
  openAttachment: 'فتح الملف',
  reactions: {
    like: 'أعجبني',
    love: 'أحببت',
    idea: 'فكرة',
    thanks: 'شكرًا',
  },
  realtimeNote: 'التحديث في الوقت الحقيقي مفعّل.',
  pollingNote: 'الوقت الحقيقي غير متاح: تحديث تلقائي دوري.',
  genericError: 'حدث خطأ. حاول مرة أخرى.',
  cancel: 'إلغاء',
  save: 'حفظ',
  refusals: {
    not_authenticated: 'سجّل الدخول لاستخدام المراسلة.',
    recipient_unavailable:
      'هذا الشخص غير متاح لاتصال جديد (حساب غير نشط أو مخفي أو غير موجود).',
    self: 'لا يمكنك مراسلة نفسك.',
    blocked: 'الاتصال مرفوض: حظر يمنع هذا التبادل.',
    privacy_closed:
      'هذا الشخص حدّد من يمكنه مراسلته: لا يمكنك مراسلته حاليًا.',
    conversation_not_found:
      'المحادثة غير موجودة أو غير متاحة: أنت لا تشارك فيها، أو أنها غير موجودة.',
    message_not_found: 'الرسالة غير موجودة أو غير متاحة.',
    not_conversation_admin: 'مشرف المحادثة فقط يمكنه فعل ذلك.',
    not_group_conversation:
      'هذا الإجراء يخص المحادثات الجماعية فقط (المحادثة الخاصة تُؤرشف ولا تُغادَر).',
    already_participant: 'هذا الشخص يشارك بالفعل في المحادثة.',
    last_admin:
      'آخر مشرف: رقِّ عضوًا آخر إلى مشرف أولًا قبل المغادرة أو التنزيل.',
    invalid_title: 'أدخل اسم مجموعة (2 إلى 80 حرفًا).',
    invalid_body: 'اكتب رسالة (500 حرف كحد أقصى).',
    reply_target_invalid: 'الرسالة المقتبسة لم تعد متاحة في هذه المحادثة.',
    not_author: 'يمكنك تعديل أو حذف رسائلك الخاصة فقط.',
    message_deleted: 'هذه الرسالة حُذفت بالفعل.',
    edit_window_expired: 'انتهت مهلة التعديل (15 دقيقة).',
    own_message: 'لا يمكنك الإبلاغ عن رسالتك الخاصة.',
    already_reported: 'لقد أبلغت عن هذه الرسالة بالفعل.',
    rate_limited: 'تم بلوغ حد مكافحة الإزعاج. انتظر قليلًا قبل المحاولة مجددًا.',
    too_few_participants: 'اختر مستلمين على الأقل لمجموعة.',
    too_many_participants: 'عدد كبير جدًا من المشاركين (100 كحد أقصى).',
    community_group_not_found: 'مجموعة المجتمع غير موجودة.',
    not_community_group_member:
      'يجب أن يكون جميع المشاركين أعضاء نشطين في مجموعة المجتمع المرتبطة.',
    invalid_attachment:
      'المرفق مرفوض: PDF أو صورة، 10 ميغابايت كحد أقصى، 5 لكل رسالة.',
  },
}

export type MessagingCopy = typeof fr

export const messagingCopy: Record<'fr' | 'ar', MessagingCopy> = { fr, ar }
