/**
 * FR/AR copy for Lot B real results/grades (SQL 12).
 * Kept beside the connection code, like academicCopy.
 *
 * Honesty rules baked into the wording: no official grading rules are
 * known, so nothing here claims an official transcript or average.
 * The only average shown is provisional/internal, computed solely
 * from the scale and coefficient entered per assessment.
 */

export const gradesCopy = {
  fr: {
    title: 'Résultats',
    description:
      'Notes réelles du circuit enseignant → relecture administration → publication. Un étudiant ne voit que ses propres notes publiées.',
    notOfficial:
      'Les règles officielles de calcul (coefficients, compensation, MCCC) ne sont pas encore fournies par l’administration : cette page affiche les notes brutes publiées, pas un relevé officiel.',
    provisionalAverage: 'Moyenne provisoire interne',
    provisionalNote:
      'Calculée uniquement à partir des barèmes et coefficients saisis pour chaque évaluation (note ramenée sur 20). Ce n’est pas une moyenne officielle.',
    provisionalIncomplete:
      'Aucune moyenne n’est calculée : il manque un coefficient explicite (ou une absence est présente) pour au moins une évaluation publiée.',
    statuses: {
      draft: 'Brouillon',
      submitted: 'Soumise',
      under_review: 'En relecture',
      approved: 'Approuvée',
      rejected: 'Rejetée',
      published: 'Publiée',
      correcting: 'Correction en cours',
    },
    types: {
      ds: 'DS',
      tp: 'TP',
      exam: 'Examen',
      other: 'Autre',
    },
    student: {
      empty:
        'Aucun résultat publié pour le moment. Vos notes apparaîtront ici après saisie par l’enseignant, relecture et publication par l’administration.',
      ownOnly:
        'Vous ne voyez que vos propres notes publiées. Les brouillons et les notes des autres étudiants ne sont jamais affichés.',
      absent: 'Absent',
      score: 'Note',
      coefficient: 'Coefficient saisi',
      noCoefficient: 'non saisi',
      publishedOn: 'Publiée le',
    },
    teacher: {
      myAssessments: 'Mes évaluations',
      empty:
        'Aucune évaluation pour le moment. Créez un brouillon pour une matière que vous enseignez, saisissez les notes, puis soumettez pour relecture.',
      create: 'Nouvelle évaluation',
      editDraft: 'Modifier le brouillon',
      noTaughtSubjects:
        'Aucune matière ne vous est encore rattachée par l’administration : vous ne pouvez pas créer d’évaluation. Demandez le rattachement (module Matières).',
      submit: 'Soumettre pour relecture',
      resubmit: 'Re-soumettre après correction',
      submitHint:
        'Après soumission, les notes sont verrouillées jusqu’à la décision de l’administration.',
      rejectedReason: 'Motif du rejet',
      deleteDraft: 'Supprimer le brouillon',
      deleteConfirm: 'Supprimer définitivement ce brouillon et ses notes ?',
    },
    admin: {
      queue: 'File de relecture et publications',
      empty:
        'Aucune évaluation soumise pour le moment. Les brouillons des enseignants ne sont pas visibles ici.',
      noPermission:
        'Votre compte administrateur n’a pas la permission « publish_grades » : vous ne pouvez ni relire ni publier les notes.',
      underReview: 'Mettre en relecture',
      approve: 'Approuver',
      reject: 'Rejeter',
      publish: 'Publier',
      startCorrection: 'Ouvrir une correction',
      republish: 'Re-publier après correction',
      correctionHint:
        'Pendant la correction, les notes sont temporairement invisibles pour les étudiants. Chaque modification est tracée dans le journal d’audit.',
      correctionReason: 'Motif de la correction',
      rejectionReason: 'Motif du rejet (envoyé à l’enseignant)',
      reasonPlaceholder: 'Motif obligatoire (3 caractères minimum)…',
      audit: 'Journal d’audit des notes',
      auditEmpty: 'Aucun événement d’audit pour le moment.',
      myAssessments: 'Mes évaluations (créées par moi)',
    },
    form: {
      subject: 'Matière',
      group: 'Groupe ciblé',
      level: 'Niveau ciblé',
      department: 'Département ciblé',
      noGroup: 'Sans groupe précis',
      noLevel: 'Sans niveau précis',
      noDepartment: 'Sans département précis',
      targetHint:
        'Ciblez au moins un groupe, un niveau ou un département : seuls les étudiants correspondants pourront recevoir une note.',
      type: 'Type d’évaluation',
      titleFr: 'Titre (français)',
      titleAr: 'Titre (arabe)',
      semester: 'Semestre',
      noSemester: 'Non précisé',
      academicYear: 'Année universitaire (ex. 2026-2027, optionnel)',
      date: 'Date de l’évaluation (optionnel)',
      maxScore: 'Barème (note maximale)',
      coefficient: 'Coefficient (optionnel, saisi par le personnel autorisé)',
      coefficientHint:
        'Laissez vide si aucun coefficient officiel n’est connu : aucune moyenne ne sera calculée.',
      save: 'Enregistrer le brouillon',
      cancel: 'Annuler',
      validation:
        'Vérifiez les champs : matière, ciblage, titres FR/AR et barème positif requis.',
    },
    grid: {
      roster: 'Étudiants ciblés',
      rosterEmpty:
        'Aucun étudiant actif ne correspond encore au ciblage. L’administration doit rattacher les étudiants à leur département / niveau / groupe (structure académique).',
      student: 'Étudiant',
      studentNumber: 'Numéro',
      score: 'Note',
      absent: 'Absent',
      privateNote: 'Commentaire privé (enseignant/admin, jamais visible par l’étudiant)',
      saveEntries: 'Enregistrer les notes',
      saved: 'Notes enregistrées.',
      entryError:
        'Une note est invalide (nombre entre 0 et le barème, ou absent sans note). Corrigez puis ré-enregistrez.',
      entriesCount: 'notes saisies',
      readOnly:
        'Lecture seule dans ce statut : les notes sont verrouillées.',
      clearEntry: 'Effacer',
    },
    dashboardReal:
      'Résultats réels (circuit notes connecté) — ouvrez le module Résultats pour le détail.',
    dashboardAuditReal:
      'Le journal d’audit réel des notes est dans le module Résultats (admin publish_grades / view_audit_logs).',
  },
  ar: {
    title: 'النتائج',
    description:
      'درجات حقيقية عبر مسار الأستاذ ← مراجعة الإدارة ← النشر. الطالب لا يرى إلا درجاته المنشورة.',
    notOfficial:
      'قواعد الحساب الرسمية (المعاملات، التعويض، نظام الدراسة والامتحانات) لم تُقدَّم بعد من الإدارة: هذه الصفحة تعرض الدرجات الخام المنشورة، وليست كشفًا رسميًا.',
    provisionalAverage: 'معدّل مؤقت داخلي',
    provisionalNote:
      'يُحسب فقط من السلالم والمعاملات المُدخلة لكل تقييم (الدرجة محوّلة إلى 20). ليس معدّلًا رسميًا.',
    provisionalIncomplete:
      'لا يُحسب أي معدّل: ينقص معامل صريح (أو توجد حالة غياب) في تقييم منشور واحد على الأقل.',
    statuses: {
      draft: 'مسودة',
      submitted: 'مُقدَّمة',
      under_review: 'قيد المراجعة',
      approved: 'مُعتمدة',
      rejected: 'مرفوضة',
      published: 'منشورة',
      correcting: 'التصحيح جارٍ',
    },
    types: {
      ds: 'فرض مراقبة',
      tp: 'أعمال تطبيقية',
      exam: 'امتحان',
      other: 'أخرى',
    },
    student: {
      empty:
        'لا توجد نتائج منشورة حاليًا. ستظهر درجاتك هنا بعد إدخالها من الأستاذ ومراجعتها ونشرها من الإدارة.',
      ownOnly:
        'ترى فقط درجاتك المنشورة. المسودات ودرجات الطلبة الآخرين لا تظهر أبدًا.',
      absent: 'غائب',
      score: 'الدرجة',
      coefficient: 'المعامل المُدخل',
      noCoefficient: 'غير مُدخل',
      publishedOn: 'نُشرت في',
    },
    teacher: {
      myAssessments: 'تقييماتي',
      empty:
        'لا توجد تقييمات حاليًا. أنشئ مسودة لمادة تدرّسها، أدخل الدرجات، ثم قدّمها للمراجعة.',
      create: 'تقييم جديد',
      editDraft: 'تعديل المسودة',
      noTaughtSubjects:
        'لم تربطك الإدارة بأي مادة بعد: لا يمكنك إنشاء تقييم. اطلب الربط (وحدة المواد).',
      submit: 'التقديم للمراجعة',
      resubmit: 'إعادة التقديم بعد التصحيح',
      submitHint: 'بعد التقديم تُقفل الدرجات حتى قرار الإدارة.',
      rejectedReason: 'سبب الرفض',
      deleteDraft: 'حذف المسودة',
      deleteConfirm: 'حذف هذه المسودة ودرجاتها نهائيًا؟',
    },
    admin: {
      queue: 'قائمة المراجعة والمنشورات',
      empty:
        'لا توجد تقييمات مُقدَّمة حاليًا. مسودات الأساتذة غير مرئية هنا.',
      noPermission:
        'حسابك الإداري لا يملك صلاحية «publish_grades»: لا يمكنك مراجعة الدرجات ولا نشرها.',
      underReview: 'وضعها قيد المراجعة',
      approve: 'اعتماد',
      reject: 'رفض',
      publish: 'نشر',
      startCorrection: 'فتح تصحيح',
      republish: 'إعادة النشر بعد التصحيح',
      correctionHint:
        'أثناء التصحيح تكون الدرجات غير مرئية مؤقتًا للطلبة. كل تعديل يُسجَّل في سجل التدقيق.',
      correctionReason: 'سبب التصحيح',
      rejectionReason: 'سبب الرفض (يُرسل إلى الأستاذ)',
      reasonPlaceholder: 'السبب إجباري (3 أحرف على الأقل)…',
      audit: 'سجل تدقيق الدرجات',
      auditEmpty: 'لا توجد أحداث تدقيق حاليًا.',
      myAssessments: 'تقييماتي (أنشأتها بنفسي)',
    },
    form: {
      subject: 'المادة',
      group: 'الفوج المستهدف',
      level: 'المستوى المستهدف',
      department: 'القسم المستهدف',
      noGroup: 'بدون فوج محدد',
      noLevel: 'بدون مستوى محدد',
      noDepartment: 'بدون قسم محدد',
      targetHint:
        'استهدف فوجًا أو مستوى أو قسمًا على الأقل: الطلبة المطابقون فقط يمكنهم تلقّي درجة.',
      type: 'نوع التقييم',
      titleFr: 'العنوان (بالفرنسية)',
      titleAr: 'العنوان (بالعربية)',
      semester: 'السداسي',
      noSemester: 'غير محدد',
      academicYear: 'السنة الجامعية (مثال 2026-2027، اختياري)',
      date: 'تاريخ التقييم (اختياري)',
      maxScore: 'السلّم (الدرجة القصوى)',
      coefficient: 'المعامل (اختياري، يُدخله الموظف المخوّل)',
      coefficientHint:
        'اتركه فارغًا إذا لم يُعرف معامل رسمي: لن يُحسب أي معدّل.',
      save: 'حفظ المسودة',
      cancel: 'إلغاء',
      validation:
        'تحقق من الحقول: المادة والاستهداف والعنوانان بالفرنسية والعربية وسلّم موجب مطلوبة.',
    },
    grid: {
      roster: 'الطلبة المستهدفون',
      rosterEmpty:
        'لا يوجد طالب نشط يطابق الاستهداف بعد. يجب على الإدارة ربط الطلبة بقسمهم / مستواهم / فوجهم (الهيكلة الأكاديمية).',
      student: 'الطالب',
      studentNumber: 'الرقم',
      score: 'الدرجة',
      absent: 'غائب',
      privateNote: 'تعليق خاص (الأستاذ/الإدارة، لا يراه الطالب أبدًا)',
      saveEntries: 'حفظ الدرجات',
      saved: 'تم حفظ الدرجات.',
      entryError:
        'درجة غير صالحة (عدد بين 0 والسلّم، أو غائب بدون درجة). صحّح ثم أعد الحفظ.',
      entriesCount: 'درجة مُدخلة',
      readOnly: 'للقراءة فقط في هذه الحالة: الدرجات مقفلة.',
      clearEntry: 'مسح',
    },
    dashboardReal:
      'نتائج حقيقية (مسار الدرجات متصل) — افتح وحدة النتائج للتفاصيل.',
    dashboardAuditReal:
      'سجل تدقيق الدرجات الحقيقي موجود في وحدة النتائج (إدارة publish_grades / view_audit_logs).',
  },
} as const

export type GradesCopy = (typeof gradesCopy)['fr']
