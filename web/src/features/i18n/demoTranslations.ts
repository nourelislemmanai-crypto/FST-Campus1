import type { Language } from './translations'
import type { MessagingRefusal } from '../demo/messaging'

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
  globalSearch: {
    title: string
    description: string
    placeholder: string
    hint: string
    emptyTitle: string
    emptyText: string
    privacyNote: string
    group: string
    event: string
    subject: string
  }
  common: {
    demoBadge: string
    demoBanner: string
    demoActionNote: string
    search: string
    searchPlaceholder: string
    all: string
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
    preview: string
    download: string
    date: string
    status: string
    type: string
    category: string
    name: string
    required: string
    demoFileHeader: string
    demoFileGenerated: string
    demoFileUnofficial: string
    invalidTimeRange: string
    invalidGradeRange: string
    saved: string
    backToModules: string
    openModule: string
    none: string
    notSpecified: string
    resetFilters: string
  }
  /**
   * Verified official information (see features/demo/officialLinks.ts).
   * Labels and source names only — the verified values themselves
   * (address, phone, fax, names, URLs) live in officialLinks.ts so the
   * two languages can never diverge on them.
   */
  official: {
    verifiedBadge: string
    sourceUnivK: string
    sourceOfficialSite: string
    sourceFacultyPage: string
    sourceElm: string
    sourceOffice: string
    links: {
      news: string
      events: string
      licences: string
      masters: string
      clubs: string
      psychHelp: string
      careers4c: string
      expertise: string
      elm: string
      office: string
      officialSite: string
      facultyPage: string
    }
    groups: {
      news: string
      training: string
      clubs: string
      support: string
      career: string
      careerCenters: string
      platforms: string
    }
  }
  announcements: {
    title: string
    description: string
    searchPlaceholder: string
    add: string
    edit: string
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
    officialSourcesTitle: string
    officialSourcesNote: string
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
      startYear: string
      label: string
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
    fields: {
      fileName: string
      pages: string
      updatedAt: string
      subject: string
      chapter: string
      semester: string
      year: string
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
      chapter: string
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
    emptyTitle: string
    emptyText: string
    legendTitle: string
    legend: string
    workflow: {
      demoRole: string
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
      resubmit: string
      duplicateGrade: string
      adminCorrection: string
      correctionReason: string
      correctionReasonRequired: string
      overallPublishedOnly: string
    }
  }
  exams: {
    title: string
    description: string
    searchPlaceholder: string
    add: string
    edit: string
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
      chapter: string
      semester: string
    }
    correctionBadge: string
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
    types: Record<'internship' | 'job', string>
    domains: Record<string, string>
    fields: {
      company: string
      location: string
      duration: string
      deadline: string
      remote: string
      domain: string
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
    officialClubsTitle: string
    officialClubsNote: string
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
    fallback: string
    status: string
    sourceLabel: string
    sessionNote: string
    searching: string
    searchingLabel: string
    charLimit: string
    answers: Record<string, string>
  }
  planner: {
    title: string
    description: string
    searchPlaceholder: string
    add: string
    edit: string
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
    noTask: string
    totalMinutes: string
    kinds: Record<'pomodoro' | 'revision', string>
    markDone: string
    markUndone: string
    emptyTitle: string
    emptyText: string
    overdue: string
    overdueDays: string
    dueToday: string
    dueInDays: string
    allDone: string
    phases: Record<'focus' | 'shortBreak' | 'longBreak', string>
    cycleLabel: string
    skipPhase: string
    breakDone: string
    durationFields: {
      focus: string
      shortBreak: string
      longBreak: string
    }
    dueFilterLabel: string
    dueFilters: Record<'all' | 'today' | 'overdue' | 'upcoming', string>
  }
  community: {
    title: string
    description: string
    searchPlaceholder: string
    add: string
    edit: string
    fields: {
      title: string
      body: string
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
    roles: Record<'student' | 'teacher' | 'admin', string>
    kindDiscussion: string
    kindQuestion: string
    kindLabel: string
    unansweredOnly: string
    sortLabel: string
    sortRecent: string
    sortDiscussed: string
    sortLiked: string
    pinnedLabel: string
    pin: string
    unpin: string
    resolvedLabel: string
    markAccepted: string
    acceptedAnswer: string
    reply: string
    replyPlaceholder: string
    editComment: string
    deletedComment: string
    editedLabel: string
    replyToDeleted: string
    reactions: Record<'like' | 'love' | 'idea' | 'thanks', string>
    report: string
    reportTitle: string
    reportReasonLabel: string
    reportReasons: Record<
      'spam' | 'inappropriate' | 'harassment' | 'misinformation' | 'rights' | 'other',
      string
    >
    reportDetailLabel: string
    reportDetailPlaceholder: string
    reportSent: string
    reportAlreadyFiled: string
    reportNote: string
    hiddenPendingNote: string
    removedNote: string
    moderationLink: string
    demoNote: string
    widgetTitle: string
    widgetEmpty: string
    widgetOpen: string
    newSinceVisit: string
  }
  groups: {
    title: string
    description: string
    types: Record<
      | 'class'
      | 'specialty'
      | 'level'
      | 'subject'
      | 'revision'
      | 'exam_revision'
      | 'teacher_official',
      string
    >
    visibilities: Record<'public' | 'request' | 'invite', string>
    create: string
    join: string
    leave: string
    request: string
    approve: string
    refuse: string
    member: string
    members: string
    manager: string
    archived: string
    archivedReadOnly: string
    demoBadge: string
    revisionLimit: string
    rateLimit: string
    duplicateWarning: string
    publishAnyway: string
    notFound: string
    myGroups: string
    myGroupsSearch: string
    myGroupsEmpty: string
    myGroupsEmptyText: string
    otherGroups: string
    noOtherGroups: string
    discussion: string
    membersTab: string
    createHint: string
    fieldName: string
    fieldType: string
    fieldVisibility: string
    fieldSubject: string
    fieldSession: string
    fieldEndsAt: string
    subjectPlaceholder: string
    subjectRequired: string
    endsAtRequired: string
    groupNameHint: string
    groupFilterLabel: string
    filterAll: string
    filterNone: string
    noGroup: string
    joinRequested: string
    requestPending: string
    requestWithdraw: string
    inviteOnly: string
    inviteOnlyNote: string
    joined: string
    leftGroup: string
    soleManagerLeave: string
    removeMember: string
    memberRemoved: string
    requestApproved: string
    requestRefused: string
    pendingRequests: string
    noPendingRequests: string
    joinedLabel: string
    createdBy: string
    createdOn: string
    endsOn: string
    sessionEndedOn: string
    archivePropose: string
    archiveConfirmTitle: string
    archiveConfirmText: string
    archiveDone: string
    archiveAvailableNote: string
    notFoundTitle: string
    notFoundText: string
    accessDeniedTitle: string
    accessDeniedText: string
    accessDeniedVisitor: string
    noPostsInGroup: string
    postInGroupTitle: string
    recentActivity: string
    lastPost: string
    noActivity: string
    createSuccess: string
    createSuccessOpen: string
    unknownMember: string
    backToCommunity: string
    cannotPostInGroup: string
    invitationReceived: string
    acceptInvitation: string
    invitationAccepted: string
    discoverGroups: string
    openGroup: string
    promoteManager: string
    demoteManager: string
    promotedManager: string
    demotedManager: string
    soleManagerDemote: string
    inviteFromDirectory: string
    inviteFromDirectoryNote: string
    requestGroupPostsHidden: string
  }
  directory: {
    title: string
    description: string
    demoLabel: string
    searchPlaceholder: string
    emptyTitle: string
    emptyText: string
    viewProfile: string
    you: string
    departmentNotSpecified: string
    visitorNote: string
    notFoundTitle: string
    notFoundText: string
    privateTitle: string
    privateText: string
    groupsTitle: string
    noGroups: string
    recentPosts: string
    noPosts: string
    message: string
    messageRefused: string
    messageLogin: string
    itsYou: string
    privacyTitle: string
    privacyProfileLabel: string
    privacyMessageLabel: string
    privacyOptions: Record<'everyone' | 'groups' | 'nobody', string>
    privacySaved: string
    privacyNote: string
    inviteTitle: string
    inviteLabel: string
    inviteButton: string
    inviteSent: string
    inviteNone: string
    backToDirectory: string
    /** Lot 4 (L4.8): internal messaging vs external email. */
    internalNote: string
    externalNote: string
  }
  moderation: {
    title: string
    description: string
    queueTitle: string
    queueEmpty: string
    auditTitle: string
    auditEmpty: string
    targetPost: string
    targetComment: string
    targetUser: string
    reporterHidden: string
    ownerlessNote: string
    keep: string
    hide: string
    remove: string
    restore: string
    warn: string
    warnUser: string
    reasonRequired: string
    userTargetNote: string
    reportUserTitle: string
    actionReasonLabel: string
    actionReasonPlaceholder: string
    actionDone: string
    openCount: string
    byActor: string
    /** Lot 4 (L4.7): reported private message (snapshot only). */
    targetMessage: string
    messageSnapshotNote: string
    messageRemoveNote: string
    messageAlreadyDeleted: string
    messageDecisionRefused: string
  }
  blocking: {
    title: string
    description: string
    empty: string
    block: string
    unblock: string
    blocked: string
    confirmTitle: string
    confirmText: string
    blockedNotice: string
    messageRefused: string
    inviteRefused: string
    conversationNotice: string
    conversationNoticeBlocked: string
    since: string
  }
  messages: {
    title: string
    description: string
    searchPlaceholder: string
    placeholder: string
    send: string
    markRead: string
    markUnread: string
    unread: string
    emptyConversations: string
    emptyConversationsText: string
    emptyArchived: string
    emptyArchivedText: string
    emptySearch: string
    emptySearchText: string
    emptyMessages: string
    selectConversation: string
    you: string
    participants: string
    /** Lot 4 (L4.1-L4.6) — messagerie interne démo. */
    internalLabel: string
    demoNote: string
    privacyNote: string
    loginNote: string
    login: string
    newMessage: string
    newPrivate: string
    newGroup: string
    inbox: string
    archivedView: string
    archivedBadge: string
    mutedBadge: string
    privateType: string
    groupType: string
    backToList: string
    totalUnread: string
    matchedMessages: string
    recipientSearchPlaceholder: string
    recipients: string
    recipientsNote: string
    noRecipients: string
    groupTitle: string
    groupTitlePlaceholder: string
    communityGroupLink: string
    noCommunityGroupLink: string
    communityGroupLinkNote: string
    createGroup: string
    openConversation: string
    groupNeedsTwo: string
    createdNotice: string
    reusedNotice: string
    groupCreatedNotice: string
    archive: string
    unarchive: string
    mute: string
    unmute: string
    archivedNotice: string
    reply: string
    replyingTo: string
    cancelReply: string
    edited: string
    deletedMessage: string
    statusSent: string
    statusDelivered: string
    statusRead: string
    statusNote: string
    threadSearchPlaceholder: string
    threadSearchResults: string
    clearSearch: string
    noThreadResults: string
    loadOlder: string
    manageGroup: string
    members: string
    conversationAdmin: string
    conversationMember: string
    rename: string
    addMember: string
    addSelected: string
    removeMember: string
    promote: string
    demote: string
    leaveGroup: string
    leaveConfirmTitle: string
    leaveConfirmText: string
    removeConfirmTitle: string
    removeConfirmText: string
    deleteConfirmTitle: string
    deleteConfirmText: string
    onlyAdminManages: string
    seededMembersNote: string
    joinedOn: string
    linkedCommunityGroup: string
    openCommunityGroup: string
    groupConversation: string
    createGroupConversation: string
    groupConversationNote: string
    groupConversationNeedsMembers: string
    /** Lot 4 (L4.8): internal messaging vs external email. */
    externalLabel: string
    internalCardNote: string
    externalCardNote: string
    externalVerifiedContact: string
    openDirectory: string
    /** Lot 4 (L4.7): report a message / moderation placeholder. */
    reportMessage: string
    reportMessageNote: string
    alreadyReported: string
    deletedByModeration: string
    refusals: Record<MessagingRefusal, string>
  }
  notifications: {
    title: string
    description: string
    types: Record<
      | 'system'
      | 'announcement'
      | 'account'
      | 'community_reply'
      | 'community_reaction'
      | 'group_post'
      | 'group_membership'
      | 'moderation'
      | 'message',
      string
    >
    markRead: string
    markAllRead: string
    unread: string
    read: string
    emptyTitle: string
    emptyText: string
    allRead: string
    /** L3.7: honest local-only note shown on the page. */
    localNote: string
    /** L3.7: deep-link label on a notification with a target. */
    open: string
    /** L3.7: deep link landed on content no longer visible. */
    contentUnavailable: string
    contentUnavailableText: string
    /** L3.7: per-type preferences section. */
    preferencesTitle: string
    preferencesNote: string
    preferencesLogin: string
    preferenceMessageNote: string
    /** L3.7 producer wording (generic titles/bodies, no private content). */
    producer: {
      replyToPostTitle: string
      replyToPostBody: string
      replyToCommentTitle: string
      replyToCommentBody: string
      reactionTitle: string
      reactionBody: string
      groupPostTitle: string
      groupPostBody: string
      moderationAuthorTitle: string
      moderationAuthorBody: string
      moderationDecisions: Record<'kept' | 'hidden' | 'removed' | 'warned', string>
      moderationReporterTitle: string
      moderationReporterBody: string
      groupInviteTitle: string
      groupInviteBody: string
      groupApprovedTitle: string
      groupApprovedBody: string
      groupRefusedTitle: string
      groupRefusedBody: string
      /** Lot 4 (L4.5): new-message wording, never the message text. */
      messagePrivateTitle: string
      messageGroupTitle: string
      messageBody: string
    }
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
    cleanMissing: string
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
    quickLinks: string
    viewAll: string
    demoStudents: string
    demoAnnouncements: string
    recentAudit: string
    totalResults: string
    publishedResults: string
    noAudit: string
    mySubjects: string
    noSubjectsYet: string
    noTaughtSubjects: string
    workspace: string
    pomodoroWidget: string
    tasksWidget: string
    notesWidget: string
    flashcardsWidget: string
    calendarWidget: string
    progressWidget: string
    upcomingEvents: string
    noEvents: string
    studyMinutes: string
    recentNotes: string
    noNotes: string
    noDecks: string
    knownCards: string
    decksCount: string
    notesCount: string
    dailyQuote: string
    dailyQuoteNote: string
    dailyQuotes: string[]
    upcomingEventsWidget: string
    startLearning: string
    sessionsToday: string
    nextExam: string
    tasksInProgress: string
    tasksToFinish: string
    myProgress: string
    upcomingExams: string
    noExams: string
    noExamScheduled: string
    myCalendar: string
    quickResources: string
    clubsWidget: string
    noClubs: string
    heroGreeting: string
    heroSubtitle: string
    viewProfile: string
    locationBadge: string
    subjectsCount: string
    demoModeBadge: string
    progressDefinition: string
    progressTasks: string
    progressSessions: string
    progressFlashcards: string
    progressNotes: string
  }
  courses: {
    title: string
    description: string
    workspaceTitle: string
    workspaceHint: string
    backToCourses: string
    noSubject: string
    chaptersSection: string
    examsSection: string
    favouritesSection: string
    noResourcesInSection: string
    noExamsInSubject: string
    noChaptersInSubject: string
    noFavouritesInSubject: string
    resourcesCount: string
    overviewTitle: string
    overviewDescription: string
    completionLabel: string
    noCompletionData: string
    chaptersCount: string
    examsCount: string
    searchPlaceholder: string
    tabs: {
      courses: string
      exams: string
      saved: string
    }
    continueChapter: string
    otherSubjects: string
    correctionsSection: string
    correctionUnavailable: string
    correctionNotice: string
    subjectLinks: string
    viewSubjectDocuments: string
    viewSubjectTimetable: string
    viewSubjectExams: string
    viewSubjectResources: string
  }
  notes: {
    title: string
    description: string
    searchPlaceholder: string
    add: string
    edit: string
    fields: {
      title: string
      content: string
      subject: string
      chapter: string
      createdAt: string
      updatedAt: string
    }
    emptyTitle: string
    emptyText: string
    noSubject: string
    viewNote: string
    backToNotes: string
    deleteNote: string
    pin: string
    unpin: string
    pinned: string
    pinnedFilterLabel: string
    pinnedFilters: Record<'all' | 'pinned', string>
  }
  flashcards: {
    title: string
    description: string
    searchPlaceholder: string
    addDeck: string
    editDeck: string
    addCard: string
    editCard: string
    fields: {
      deckTitle: string
      subject: string
      chapter: string
      question: string
      answer: string
    }
    decksTitle: string
    cardsTitle: string
    studyMode: string
    flip: string
    markKnown: string
    markUnknown: string
    known: string
    unknown: string
    progressLabel: string
    next: string
    previous: string
    finish: string
    studyDone: string
    restart: string
    backToDecks: string
    noSubject: string
    emptyDecksTitle: string
    emptyDecksText: string
    emptyCardsTitle: string
    emptyCardsText: string
    deleteDeck: string
    deleteCard: string
    shuffle: string
    shuffleOn: string
    shuffleOff: string
    reviewsLabel: string
    studyQueueNote: string
    sessionReviews: string
  }
  calendar: {
    title: string
    description: string
    views: {
      month: string
      week: string
      day: string
    }
    kinds: Record<'exam' | 'deadline' | 'event' | 'session', string>
    sources: Record<'exam' | 'task' | 'event' | 'manual', string>
    add: string
    edit: string
    fields: {
      title: string
      description: string
      date: string
      kind: string
      location: string
    }
    demoNote: string
    examDemoNote: string
    upcomingTitle: string
    noEvents: string
    noEventsDay: string
    today: string
    tomorrow: string
    inDays: string
    previous: string
    next: string
    emptyTitle: string
    emptyText: string
    derivedFrom: string
    officialEventsTitle: string
    officialEventsNote: string
    sourceFilterLabel: string
    derivedNote: string
    openPlanner: string
    openClubs: string
  }
  services: {
    title: string
    description: string
    demoWarning: string
    sections: {
      admin: string
      calendar: string
      contacts: string
      library: string
      guidance: string
      faq: string
    }
    adminText: string
    calendarText: string
    libraryText: string
    guidanceText: string
    faqItems: { question: string; answer: string }[]
    officialContactTitle: string
    officialContactIntro: string
    decreeText: string
    addressLabel: string
    emailLabel: string
    phoneLabel: string
    faxLabel: string
    faxSourceNote: string
    deanLabel: string
    secretaryLabel: string
    officialLinksTitle: string
    officialLinksIntro: string
    careerIntro: string
  }
}

export const demoTranslations: Record<Language, DemoTranslation> = {
  fr: {
    nav: 'Modules',
    hub: {
      eyebrow: 'Démonstration frontend',
      title: 'Explorez les modules de FSTSBZ Campus',
      description:
        'Des modules interactifs construits avec des données locales de démonstration. Aucune connexion Supabase, aucune donnée officielle et aucune action réelle ne sont effectuées.',
      count: '{count} modules de démonstration',
      reset: 'Réinitialiser les données de démo',
      resetConfirmTitle: 'Réinitialiser toutes les données de démonstration ?',
      resetConfirmText:
        'Toutes les modifications locales seront perdues. Aucune base Supabase ne sera touchée.',
      resetDone: 'Les données de démonstration ont été réinitialisées.',
      resetHint:
        'Les ajouts et modifications sont enregistrés uniquement dans ce navigateur.',
    },
    globalSearch: {
      title: 'Recherche globale',
      description:
        'Recherchez dans les modules et le contenu de démonstration que vous avez le droit de voir.',
      placeholder: 'Rechercher un module, un cours, une publication…',
      hint: 'Saisissez au moins deux caractères pour lancer la recherche.',
      emptyTitle: 'Aucun résultat visible',
      emptyText:
        'Aucun contenu visible ne correspond à cette recherche. Essayez un autre mot.',
      privacyNote:
        'La recherche exclut les messages privés, les notes personnelles, les résultats, les brouillons et le contenu masqué ou bloqué.',
      group: 'Groupe',
      event: 'Événement',
      subject: 'Matière',
    },
    common: {
      demoBadge: 'Démo',
      demoBanner:
        'Données locales de démonstration (fictives). Seuls les blocs étiquetés « Informations officielles vérifiées » reprennent des informations officielles, avec leur source.',
      demoActionNote:
        'Cette action modifie uniquement les données de démonstration dans votre navigateur.',
      search: 'Rechercher',
      searchPlaceholder: 'Rechercher…',
      all: 'Tous',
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
      preview: 'Aperçu',
      download: 'Télécharger',
      date: 'Date',
      status: 'Statut',
      type: 'Type',
      category: 'Catégorie',
      name: 'Nom',
      required: 'Ce champ est obligatoire.',
      demoFileHeader: 'FSTSBZ Campus — document de démonstration',
      demoFileGenerated:
        'Ce fichier est généré localement pour la démonstration frontend.',
      demoFileUnofficial:
        'Il ne contient aucune information officielle de la FST Sidi Bouzid.',
      invalidTimeRange:
        'L’heure de fin doit être après l’heure de début.',
      invalidGradeRange:
        'Les notes doivent être comprises entre 0 et 20.',
      saved: 'Modification enregistrée localement.',
      backToModules: 'Retour aux modules',
      openModule: 'Ouvrir le module',
      none: 'Aucun',
      notSpecified: 'Non précisé',
      resetFilters: 'Réinitialiser les filtres',
    },
    official: {
      verifiedBadge: 'Informations officielles vérifiées',
      sourceUnivK: 'Université de Kairouan',
      sourceOfficialSite: 'Site officiel fstsbz.rnu.tn',
      sourceFacultyPage: 'Faculté — Université de Kairouan',
      sourceElm: 'Plateforme ELM',
      sourceOffice: 'Microsoft Office 365',
      links: {
        news: 'Actualités de l’université',
        events: 'Événements universitaires',
        licences: 'Licences',
        masters: 'Masters',
        clubs: 'Clubs et associations — présentation',
        psychHelp: 'Aide psychologique',
        careers4c: 'Centre 4C — Carrière',
        expertise: 'Centre d’expertise et d’innovation',
        elm: 'Plateforme ELM',
        office: 'Microsoft Office 365',
        officialSite: 'Site officiel de la faculté',
        facultyPage: 'Page de la faculté sur univ-k.rnu.tn',
      },
      groups: {
        news: 'Actualités',
        training: 'Formation',
        clubs: 'Clubs',
        support: 'Soutien',
        career: 'Opportunités / Carrière',
        careerCenters: 'Centres carrière',
        platforms: 'Plateformes numériques',
      },
    },
    announcements: {
      title: 'Annonces',
      description:
        'Consultez, recherchez et gérez des annonces de démonstration par catégorie et par public.',
      searchPlaceholder: 'Rechercher une annonce…',
      add: 'Nouvelle annonce',
      edit: 'Modifier l’annonce',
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
      officialSourcesTitle: 'Sources officielles',
      officialSourcesNote:
        'Les dernières actualités officielles doivent être consultées sur les sites de l’université et de la faculté : la copie du site de la faculté lue pour cette démo est datée du 29 mars 2025 et ses actualités ne sont pas à jour. Les annonces affichées ci-dessous restent des exemples de démonstration.',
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
        startYear: 'Année de début',
        label: 'Libellé',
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
      fields: {
        fileName: 'Nom du fichier',
        pages: 'Nombre de pages',
        updatedAt: 'Date de mise à jour',
        subject: 'Matière',
        chapter: 'Chapitre',
        semester: 'Semestre',
        year: 'Année universitaire',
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
        chapter: 'Chapitre',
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
      emptyTitle: 'Aucune note',
      emptyText: 'Aucune note pour cet étudiant et ce semestre.',
      legendTitle: 'Règles de démonstration — exemple, non officielles',
      legend:
        'Moyenne = contrôle continu 40 % + examen 60 % ; validé ≥ 10, compensé ≥ 9. Ces règles sont des exemples configurables pour la démonstration : elles ne représentent aucune règle officielle de la FST, et les notes affichées sont fictives.',
      workflow: {
        demoRole: 'Rôle démo',
        roles: {
          student: 'Étudiant',
          teacher: 'Enseignant',
          admin: 'Administrateur',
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
        resubmit: 'Corriger et resoumettre',
        duplicateGrade:
          'Une note existe déjà pour cet étudiant, cette matière et ce semestre : modifiez l’enregistrement existant.',
        adminCorrection: 'Correction administrative tracée',
        correctionReason: 'Motif de la correction (obligatoire)',
        correctionReasonRequired:
          'Le motif de la correction est obligatoire : aucune note publiée n’est modifiée sans justification tracée.',
        overallPublishedOnly:
          'Moyenne calculée sur les seules notes publiées de ce semestre (démo).',
      },
    },
    exams: {
      title: 'Examens',
      description:
        'Parcourez des sujets d’examen de démonstration par matière, niveau, année et session.',
      searchPlaceholder: 'Rechercher un examen…',
      add: 'Nouvel examen',
      edit: 'Modifier l’examen',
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
      fields: {
        subject: 'Matière',
        level: 'Niveau',
        year: 'Année',
        session: 'Session',
        type: 'Type',
        pages: 'Pages',
        specialty: 'Spécialité',
        chapter: 'Chapitre',
        semester: 'Semestre',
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
        contact: 'Contact',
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
        'Explorez des offres fictives de stages et d’emplois.',
      searchPlaceholder: 'Rechercher une offre…',
      add: 'Nouvelle offre',
      edit: 'Modifier l’offre',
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
      officialClubsTitle: 'Clubs et associations — source officielle',
      officialClubsNote:
        'La présentation officielle des clubs et associations est publiée par l’Université de Kairouan. La présence d’un lien ne prouve pas qu’un club est actuellement actif. Les clubs affichés ci-dessous restent des exemples de démonstration.',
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
        'Comment voir les examens ?',
      ],
      suggestionsTitle: 'Questions suggérées',
      fallback:
        'Je n’ai pas de réponse vérifiée pour cette question dans la démo. Je ne peux pas inventer de dates, d’horaires, de salles ou de notes : essayez un mot-clé comme annonces, emploi du temps, résultats, documents, stages, clubs, carte, examens, ressources, planificateur, communauté, messages, notifications, favoris, notes, flashcards, calendrier ou services.',
      status: 'Assistant réel déployé (OpenRouter gratuit) — test dans l’app en attente',
      sourceLabel:
        'Réponse locale de démonstration — pas une information officielle de la faculté.',
      sessionNote:
        'Conversation en session uniquement : elle n’est pas enregistrée et disparaît quand vous quittez la page. N’y saisissez aucune donnée sensible.',
      searching: 'Recherche locale simulée…',
      searchingLabel:
        'Recherche locale simulée — réponse en cours de préparation',
      charLimit: 'caractères maximum',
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
          'Le module Stages et opportunités présente des offres fictives. Ouvrez /modules/internships.',
        clubs:
          'Le module Clubs et événements permet de découvrir des clubs fictifs et de simuler une inscription. Ouvrez /modules/clubs.',
        map:
          'Le module Carte du campus propose un plan interactif fictif. Ouvrez /modules/map.',
        general:
          'Utilisez le hub /modules pour voir les vingt et un modules de démonstration. Toutes les données restent locales à votre navigateur.',
        planner:
          'Le planificateur d’études permet de créer des tâches par matière, de suivre les échéances et de lancer un minuteur Pomodoro de démonstration. Ouvrez /modules/planner.',
        notes:
          'Le module Notes de révision permet de rédiger des notes personnelles liées à une matière ou un chapitre. Ouvrez /modules/notes.',
        flashcards:
          'Le module Flashcards propose des paquets de cartes de révision par matière, avec un mode étude. Ouvrez /modules/flashcards.',
        calendar:
          'Le module Calendrier affiche les événements de démonstration en vue mois, semaine ou jour. Les dates sont fictives. Ouvrez /modules/calendrier.',
        services:
          'Le module Services étudiants présente des informations générales de démonstration, avec un bloc « Contact officiel » vérifié et des liens officiels. Ouvrez /modules/services.',
        community:
          'La communauté est un forum de démonstration pour publier, commenter et réagir. Ouvrez /modules/community.',
        messages:
          'Les messages sont des conversations de démonstration stockées localement. Ouvrez /modules/messages.',
        notifications:
          'Les notifications de démonstration regroupent système, annonces et compte. Ouvrez /modules/notifications.',
        favourites:
          'Les favoris regroupent les examens, ressources, documents, clubs et événements enregistrés localement. Ouvrez /modules/favoris.',
        directory:
          'L’annuaire de démonstration présente des profils fictifs. Aucune adresse e-mail d’enseignant vérifiée n’y est publiée : pour un contact officiel vérifié, consultez le bloc « Contact officiel » du module Services étudiants.',
        refusalPersonal:
          'Je ne peux pas afficher de données personnelles (notes, moyenne, messages privés), ni les vôtres ni celles d’une autre personne : cet assistant de démonstration n’est connecté à aucun compte réel. Consultez vos propres informations depuis votre compte, dans le module concerné.',
        refusalCredentials:
          'Je ne peux ni demander, ni afficher, ni récupérer un mot de passe, une clé API ou un identifiant secret. Ne partagez jamais ces informations dans un chat. En cas de problème d’accès, passez par la procédure officielle de votre compte.',
        refusalOfficial:
          'Je n’ai pas de source officielle vérifiée pour cette information (date, salle, coefficient, contact d’enseignant ou annonce officielle) et je ne peux pas l’inventer : aucune IA externe n’est connectée dans cette démo. Vérifiez auprès du canal officiel de la faculté ou dans le module Services étudiants, qui ne contient que des contacts vérifiés.',
        refusalCorrige:
          'Aucune archive de corrigés vérifiés n’existe dans cette démo et je ne peux pas en inventer ni en promettre. Le module Examens ne présente que des sujets fictifs de démonstration, clairement étiquetés comme tels.',
      },
    },
    planner: {
      title: 'Planificateur d’études',
      description:
        'Organisez vos tâches par matière, suivez vos échéances et lancez un minuteur Pomodoro de démonstration.',
      searchPlaceholder: 'Rechercher une tâche…',
      add: 'Nouvelle tâche',
      edit: 'Modifier la tâche',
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
        'Minuteur local partagé entre le tableau de bord et cette page : son état est conservé dans ce navigateur (rechargement inclus, selon l’horloge de l’appareil), sans notification ni envoi. À la fin d’une phase de concentration, une session est enregistrée localement ; les pauses ne sont pas comptées comme travail.',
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
      noTask: 'Sans tâche',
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
      overdueDays: 'En retard de {days} j',
      dueToday: 'Pour aujourd’hui',
      dueInDays: 'Bientôt · {days} j',
      allDone: 'Toutes les tâches sont terminées.',
      phases: {
        focus: 'Concentration',
        shortBreak: 'Pause courte',
        longBreak: 'Pause longue',
      },
      cycleLabel: 'Cycle : {done} sur 4 sessions de concentration',
      skipPhase: 'Passer cette phase',
      breakDone: 'Pause terminée. Prêt pour la prochaine concentration.',
      durationFields: {
        focus: 'Concentration (min)',
        shortBreak: 'Pause courte (min)',
        longBreak: 'Pause longue (min)',
      },
      dueFilterLabel: 'Échéance',
      dueFilters: {
        all: 'Toutes les échéances',
        today: 'Pour aujourd’hui',
        overdue: 'En retard',
        upcoming: 'À venir',
      },
    },
    community: {
      title: 'Communauté',
      description:
        'Forum de démonstration : publiez, commentez et réagissez. Les publications sont classées par thème.',
      searchPlaceholder: 'Rechercher une publication…',
      add: 'Nouvelle publication',
      edit: 'Modifier la publication',
      fields: {
        title: 'Titre',
        body: 'Contenu',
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
      roles: {
        student: 'Étudiant',
        teacher: 'Enseignant',
        admin: 'Administrateur',
      },
      kindDiscussion: 'Discussion',
      kindQuestion: 'Question',
      kindLabel: 'Type de publication',
      unansweredOnly: 'Questions sans réponse',
      sortLabel: 'Trier',
      sortRecent: 'Plus récentes',
      sortDiscussed: 'Plus discutées',
      sortLiked: 'Plus aimées',
      pinnedLabel: 'Épinglé',
      pin: 'Épingler',
      unpin: 'Désépingler',
      resolvedLabel: 'Résolue',
      markAccepted: 'Marquer comme réponse',
      acceptedAnswer: 'Réponse acceptée',
      reply: 'Répondre',
      replyPlaceholder: 'Écrire une réponse…',
      editComment: 'Modifier le commentaire',
      deletedComment: 'Commentaire supprimé',
      editedLabel: 'Modifié',
      replyToDeleted:
        'Ce commentaire a été supprimé : il n’est plus possible d’y répondre.',
      reactions: {
        like: 'J’aime',
        love: 'J’adore',
        idea: 'Bonne idée',
        thanks: 'Merci',
      },
      report: 'Signaler',
      reportTitle: 'Signaler ce contenu',
      reportReasonLabel: 'Motif',
      reportReasons: {
        spam: 'Contenu indésirable (spam)',
        inappropriate: 'Contenu inapproprié',
        harassment: 'Harcèlement',
        misinformation: 'Fausse information',
        rights: 'Atteinte aux droits',
        other: 'Autre',
      },
      reportDetailLabel: 'Précision (facultatif)',
      reportDetailPlaceholder: 'Décrivez le problème en quelques mots…',
      reportSent: 'Signalement envoyé. Un administrateur démo l’examinera.',
      reportAlreadyFiled: 'Vous avez déjà signalé ce contenu.',
      reportNote: 'Le signalement est anonyme pour l’auteur du contenu.',
      hiddenPendingNote:
        'Contenu masqué pendant l’examen d’un signalement.',
      removedNote: 'Contenu supprimé par la modération.',
      moderationLink: 'File de modération',
      demoNote:
        'Fonctionnalité de démonstration — données simulées, visibles dans ce navigateur uniquement. La version réelle (comptes, groupes et messages partagés) arrivera avec la bascule Supabase.',
      widgetTitle: 'Discussions récentes',
      widgetEmpty: 'Aucune discussion pour le moment.',
      widgetOpen: 'Ouvrir la communauté',
      newSinceVisit: '{count} nouvelle(s) depuis votre dernière visite',
    },
    groups: {
      title: 'Groupes',
      description:
        'Groupes de démonstration de la communauté : classe, matière, révision… Les groupes académiques sont étiquetés « Démo » tant que la structure officielle n’est pas confirmée.',
      types: {
        class: 'Classe',
        specialty: 'Spécialité',
        level: 'Niveau',
        subject: 'Matière',
        revision: 'Révision',
        exam_revision: 'Révision d’examen',
        teacher_official: 'Groupe officiel enseignant',
      },
      visibilities: {
        public: 'Public',
        request: 'Sur demande',
        invite: 'Sur invitation',
      },
      create: 'Créer un groupe',
      join: 'Rejoindre',
      leave: 'Quitter le groupe',
      request: 'Demander à rejoindre',
      approve: 'Approuver',
      refuse: 'Refuser',
      member: 'Membre',
      members: 'Membres',
      manager: 'Responsable',
      archived: 'Archivé',
      archivedReadOnly: 'Ce groupe est archivé : il est en lecture seule.',
      demoBadge: 'Démo',
      revisionLimit:
        'Vous avez atteint la limite de 5 groupes de révision créés.',
      rateLimit:
        'Limite de débit atteinte : 5 publications maximum toutes les 10 minutes. Réessayez dans {minutes} minute(s).',
      duplicateWarning:
        'Une publication identique (même titre et même contenu) a déjà été publiée il y a moins d’une heure.',
      publishAnyway: 'Publier quand même',
      notFound: 'Groupe introuvable.',
      myGroups: 'Mes groupes',
      myGroupsSearch: 'Rechercher un groupe par son nom…',
      myGroupsEmpty: 'Aucun groupe pour le moment.',
      myGroupsEmptyText:
        'Rejoignez un groupe public ci-dessous, ou créez votre groupe de révision.',
      otherGroups: 'Autres groupes',
      noOtherGroups: 'Aucun autre groupe visible.',
      discussion: 'Discussion',
      membersTab: 'Membres',
      createHint:
        'Les groupes académiques sont créés depuis la structure de démonstration et étiquetés « Démo ». Les groupes de révision sont créés par les étudiants (5 maximum par utilisateur).',
      fieldName: 'Nom du groupe',
      fieldType: 'Type de groupe',
      fieldVisibility: 'Visibilité',
      fieldSubject: 'Matière (démo)',
      fieldSession: 'Session',
      fieldEndsAt: 'Date de fin',
      subjectPlaceholder: 'Choisir une matière…',
      subjectRequired: 'Choisissez une matière de démonstration.',
      endsAtRequired: 'Indiquez une date de fin.',
      groupNameHint:
        'Les groupes académiques sont automatiquement étiquetés « Démo ».',
      groupFilterLabel: 'Groupe',
      filterAll: 'Tous les groupes',
      filterNone: 'Sans groupe (public)',
      noGroup: 'Aucun groupe / public',
      joinRequested:
        'Demande envoyée. Un responsable du groupe l’examinera.',
      requestPending: 'Demande en attente',
      requestWithdraw: 'Annuler la demande',
      inviteOnly: 'Sur invitation uniquement',
      inviteOnlyNote:
        'Ce groupe n’accepte que les membres invités. Un responsable peut inviter depuis l’annuaire (profil de la personne).',
      joined: 'Vous avez rejoint le groupe.',
      leftGroup: 'Vous avez quitté le groupe.',
      soleManagerLeave:
        'Vous êtes le seul responsable de ce groupe : vous ne pouvez pas le quitter. Promouvez d’abord un membre en responsable (onglet Membres).',
      removeMember: 'Retirer',
      memberRemoved: 'Membre retiré du groupe.',
      requestApproved: 'Demande approuvée.',
      requestRefused: 'Demande refusée.',
      pendingRequests: 'Demandes en attente',
      noPendingRequests: 'Aucune demande en attente.',
      joinedLabel: 'Membre depuis',
      createdBy: 'Créé par',
      createdOn: 'Créé le',
      endsOn: 'Se termine le',
      sessionEndedOn: 'Session terminée le',
      archivePropose: 'Proposer l’archivage',
      archiveConfirmTitle: 'Archiver ce groupe ?',
      archiveConfirmText:
        'Le groupe passera en lecture seule : plus aucune publication ni aucun commentaire ne sera possible. Dans la démo, l’archivage est définitif (aucune réouverture prévue).',
      archiveDone: 'Groupe archivé : il est désormais en lecture seule.',
      archiveAvailableNote:
        'La session est terminée : le responsable peut proposer l’archivage du groupe.',
      notFoundTitle: 'Groupe introuvable',
      notFoundText:
        'Ce groupe n’existe pas (ou plus) dans la démonstration. Revenez à la communauté pour voir les groupes disponibles.',
      accessDeniedTitle: 'Groupe restreint',
      accessDeniedText:
        'Ce groupe est restreint : seuls ses membres peuvent voir ses publications. Rejoignez-le (ou demandez à le rejoindre) pour y accéder.',
      accessDeniedVisitor:
        'Connectez-vous pour demander à rejoindre ce groupe.',
      noPostsInGroup: 'Aucune publication dans ce groupe pour le moment.',
      postInGroupTitle: 'Publier dans ce groupe',
      recentActivity: '{count} publication(s)',
      lastPost: 'Dernière publication : {date}',
      noActivity: 'Aucune publication',
      createSuccess: 'Groupe créé. Vous en êtes le responsable.',
      createSuccessOpen: 'Ouvrir le groupe',
      unknownMember: 'Membre démo',
      backToCommunity: 'Retour à la communauté',
      cannotPostInGroup: 'Vous n’êtes pas membre de ce groupe.',
      invitationReceived: 'Invitation reçue',
      acceptInvitation: 'Accepter l’invitation',
      invitationAccepted: 'Invitation acceptée : vous êtes membre du groupe.',
      discoverGroups: 'Groupes à découvrir',
      openGroup: 'Voir le groupe',
      promoteManager: 'Promouvoir responsable',
      demoteManager: 'Rétrograder en membre',
      promotedManager: 'Membre promu responsable du groupe.',
      demotedManager: 'Responsable rétrogradé en membre.',
      soleManagerDemote:
        'Impossible : c’est le seul responsable du groupe. Promouvez d’abord un autre membre.',
      inviteFromDirectory: 'Inviter depuis l’annuaire',
      inviteFromDirectoryNote:
        'Pour inviter une personne dans ce groupe, ouvrez son profil depuis l’annuaire de démonstration.',
      requestGroupPostsHidden:
        'Les publications de ce groupe ne sont visibles que par ses membres. Demandez à le rejoindre pour y accéder.',
    },
    directory: {
      title: 'Annuaire',
      description:
        'Annuaire interne de démonstration : les comptes démo de la communauté. Aucun email n’est affiché.',
      demoLabel: 'Annuaire de démonstration — 3 comptes démo',
      searchPlaceholder: 'Rechercher une personne par son nom…',
      emptyTitle: 'Aucune personne trouvée',
      emptyText:
        'Aucun profil visible ne correspond à cette recherche. Les profils privés n’apparaissent pas dans l’annuaire.',
      viewProfile: 'Voir le profil',
      you: 'Vous',
      departmentNotSpecified: 'Département : non renseigné (démo)',
      visitorNote:
        'Vous consultez l’annuaire en visiteur : seuls les profils publics sont affichés, sans action possible.',
      notFoundTitle: 'Profil introuvable',
      notFoundText:
        'Ce profil n’existe pas (ou plus) dans la démonstration. Revenez à l’annuaire pour voir les comptes démo.',
      privateTitle: 'Profil privé',
      privateText:
        'Cette personne a limité la visibilité de son profil. Seuls son nom et son rôle sont affichés.',
      groupsTitle: 'Groupes',
      noGroups: 'Aucun groupe visible pour vous.',
      recentPosts: 'Publications récentes',
      noPosts: 'Aucune publication visible pour vous.',
      message: 'Message',
      messageRefused:
        'Cette personne a limité qui peut la contacter : vous ne pouvez pas lui écrire pour le moment.',
      messageLogin:
        'Connectez-vous pour contacter cette personne.',
      itsYou: 'C’est vous',
      privacyTitle: 'Confidentialité',
      privacyProfileLabel: 'Qui peut voir mon profil',
      privacyMessageLabel: 'Qui peut me contacter',
      privacyOptions: {
        everyone: 'Tout le monde',
        groups: 'Mes groupes',
        nobody: 'Personne',
      },
      privacySaved: 'Réglages de confidentialité enregistrés.',
      privacyNote:
        'Réglages de démonstration, stockés localement. Votre email n’est jamais affiché dans l’annuaire ni sur votre profil.',
      inviteTitle: 'Inviter dans un groupe',
      inviteLabel: 'Groupe que vous gérez',
      inviteButton: 'Envoyer l’invitation',
      inviteSent:
        'Invitation envoyée pour le groupe « {group} ». La personne pourra l’accepter depuis la communauté.',
      inviteNone:
        'Vous gérez un groupe, mais cette personne en est déjà membre, en attente ou déjà invitée dans tous vos groupes.',
      backToDirectory: 'Retour à l’annuaire',
      internalNote:
        'Le bouton « Message » ouvre la messagerie interne de démonstration (dans ce navigateur uniquement, sans temps réel).',
      externalNote:
        'Email externe : aucun email personnel n’est affiché et aucun envoi d’email n’existe dans la démo. Seul contact vérifié, celui de l’université (pas de la faculté) : {email} — affiché en texte, sans lien d’envoi.',
    },
    moderation: {
      title: 'Modération',
      description:
        'File de signalements et journal des actions de modération (démo). Le contenu de démonstration sans propriétaire reste en lecture seule : aucune action n’est possible sur lui.',
      queueTitle: 'Signalements à examiner',
      queueEmpty: 'Aucun signalement en attente.',
      auditTitle: 'Journal des actions',
      auditEmpty: 'Aucune action de modération pour le moment.',
      targetPost: 'Publication',
      targetComment: 'Commentaire',
      targetUser: 'Utilisateur',
      reporterHidden: 'Signalé par un membre (identité non révélée)',
      ownerlessNote:
        'Contenu de démonstration sans propriétaire — lecture seule, aucune action possible.',
      keep: 'Conserver',
      hide: 'Masquer',
      remove: 'Supprimer',
      restore: 'Restaurer',
      warn: 'Avertir l’auteur',
      warnUser: 'Avertir l’utilisateur',
      reasonRequired:
        'Indiquez le motif de la décision : il est obligatoire pour masquer, supprimer ou avertir.',
      userTargetNote:
        'Signalement d’un utilisateur : en démonstration, seules les actions « Conserver » et « Avertir l’utilisateur » sont possibles (pas de masquage ni de suppression d’un compte).',
      reportUserTitle: 'Signaler cet utilisateur',
      actionReasonLabel: 'Motif de la décision',
      actionReasonPlaceholder: 'Ex. : contenu hors sujet, confirmé…',
      actionDone: 'Action enregistrée dans le journal.',
      openCount: '{count} signalement(s) en attente',
      byActor: 'par {actor}',
      targetMessage: 'Message privé signalé',
      messageSnapshotNote:
        'Aperçu du seul message signalé, tel qu’il était au moment du signalement. La conversation entière n’est pas accessible ici, même pour l’administration.',
      messageRemoveNote:
        'Pour un message privé : « Conserver » clôt le signalement sans toucher au message ; « Supprimer » le remplace par « Message supprimé par la modération » pour les participants (décision tracée, sans restauration).',
      messageAlreadyDeleted:
        'Ce message a déjà été supprimé par son auteur : utilisez « Conserver » pour clore le signalement.',
      messageDecisionRefused:
        'Décision refusée : ce signalement ne peut plus être traité ainsi (déjà examiné, ou contenu sans propriétaire en lecture seule).',
    },
    blocking: {
      title: 'Utilisateurs bloqués (démo)',
      description:
        'Blocage de démonstration, stocké localement dans ce navigateur : les publications et commentaires des personnes bloquées deviennent invisibles pour vous, et elles ne peuvent plus vous contacter dans la démo.',
      empty: 'Vous n’avez bloqué personne pour le moment.',
      block: 'Bloquer',
      unblock: 'Débloquer',
      blocked: 'Bloqué',
      confirmTitle: 'Bloquer cet utilisateur ?',
      confirmText:
        'Vous ne verrez plus les publications ni les commentaires de {name}, et cette personne ne pourra plus vous contacter dans la démonstration. Vous pourrez la débloquer à tout moment depuis votre page Compte.',
      blockedNotice:
        'Vous avez bloqué cette personne : ses publications et commentaires sont invisibles pour vous.',
      messageRefused:
        'Vous avez bloqué cette personne : vous ne pouvez pas lui écrire. Débloquez-la pour reprendre contact.',
      inviteRefused:
        'Vous avez bloqué cette personne : vous ne pouvez pas l’inviter dans un groupe. Débloquez-la d’abord.',
      conversationNotice:
        'Vous avez bloqué un participant de cette conversation : il ne peut plus vous contacter dans la démonstration, et l’envoi de messages est désactivé ici.',
      conversationNoticeBlocked:
        'L’envoi de messages est désactivé dans cette conversation pour le moment.',
      since: 'Bloqué le {date}',
    },
    messages: {
      title: 'Messages',
      description:
        'Messagerie interne de démonstration : conversations stockées localement dans ce navigateur uniquement.',
      searchPlaceholder: 'Rechercher une conversation ou un message…',
      placeholder: 'Écrire un message…',
      send: 'Envoyer',
      markRead: 'Marquer comme lu',
      markUnread: 'Marquer comme non lu',
      unread: '{count} non lu(s)',
      emptyConversations: 'Aucune conversation',
      emptyConversationsText:
        'Vous ne participez à aucune conversation pour le moment. Démarrez-en une avec « Nouveau message » : seules des personnes de l’annuaire démo peuvent être destinataires.',
      emptyArchived: 'Aucune conversation archivée',
      emptyArchivedText:
        'Les conversations que vous archivez apparaîtront ici ; vous pourrez les désarchiver à tout moment.',
      emptySearch: 'Aucun résultat',
      emptySearchText:
        'Aucune de vos conversations ne correspond à cette recherche (titre, participants ou contenu des messages).',
      emptyMessages: 'Aucun message dans cette conversation.',
      selectConversation:
        'Sélectionnez une conversation pour afficher les messages.',
      you: 'Vous',
      participants: 'Participants',
      internalLabel: 'Messagerie interne',
      demoNote:
        'Démonstration locale : les messages sont visibles dans ce navigateur uniquement, sans livraison en temps réel et sans envoi externe. Aucun message n’est réellement livré à qui que ce soit.',
      privacyNote:
        'Seuls les participants actifs d’une conversation peuvent la voir et la lire — y compris l’administration démo, qui n’a aucun accès au contenu des conversations auxquelles elle ne participe pas. En démo, cette garde est du JavaScript dans le navigateur, pas une sécurité serveur.',
      loginNote:
        'Connectez-vous avec un compte démo pour voir vos conversations et écrire. Les conversations des autres comptes ne sont jamais affichées.',
      login: 'Se connecter',
      newMessage: 'Nouveau message',
      newPrivate: 'Conversation privée',
      newGroup: 'Conversation de groupe',
      inbox: 'Boîte de réception',
      archivedView: 'Archivées',
      archivedBadge: 'Archivée',
      mutedBadge: 'En muet',
      privateType: 'Privée',
      groupType: 'Groupe',
      backToList: 'Retour aux conversations',
      totalUnread: '{count} message(s) non lu(s) au total',
      matchedMessages: '{count} message(s) correspondant(s)',
      recipientSearchPlaceholder: 'Rechercher une personne…',
      recipients: 'Destinataire(s)',
      recipientsNote:
        'Seules les personnes de l’annuaire démo sont proposées — jamais un club. Une personne bloquée ou ayant fermé « qui peut me contacter » ne peut pas être choisie.',
      noRecipients: 'Aucune personne ne correspond à cette recherche.',
      groupTitle: 'Nom de la conversation de groupe',
      groupTitlePlaceholder: 'Ex. : Révision — Algorithmique',
      communityGroupLink: 'Lier à un groupe Community (optionnel)',
      noCommunityGroupLink: 'Aucun lien',
      communityGroupLinkNote:
        'Si vous liez un groupe Community, tous les participants doivent en être membres actifs.',
      createGroup: 'Créer le groupe de discussion',
      openConversation: 'Ouvrir la conversation',
      groupNeedsTwo:
        'Choisissez au moins deux destinataires et un nom pour créer un groupe (un seul destinataire = conversation privée).',
      createdNotice: 'Conversation créée.',
      reusedNotice: 'Conversation existante rouverte (aucun doublon créé).',
      groupCreatedNotice: 'Conversation de groupe créée.',
      archive: 'Archiver',
      unarchive: 'Désarchiver',
      mute: 'Mettre en muet',
      unmute: 'Réactiver les notifications',
      archivedNotice:
        'Cette conversation est archivée pour vous. Désarchivez-la pour reprendre l’échange ; les autres participants ne sont pas affectés.',
      reply: 'Répondre',
      replyingTo: 'En réponse à {name}',
      cancelReply: 'Annuler la citation',
      edited: 'Modifié',
      deletedMessage: 'Message supprimé',
      statusSent: 'Envoyé (démo)',
      statusDelivered: 'Stocké dans ce navigateur (démo)',
      statusRead: 'Lu',
      statusNote:
        'États de démonstration : « stocké dans ce navigateur » ne signifie aucune livraison réelle ; « lu » vient des accusés de lecture locaux des participants.',
      threadSearchPlaceholder: 'Rechercher dans cette conversation…',
      threadSearchResults: '{count} résultat(s) dans cette conversation',
      clearSearch: 'Effacer la recherche',
      noThreadResults: 'Aucun message ne correspond à cette recherche.',
      loadOlder: 'Charger les messages plus anciens ({count})',
      manageGroup: 'Gérer le groupe',
      members: 'Membres de la conversation',
      conversationAdmin: 'Admin de la conversation',
      conversationMember: 'Membre',
      rename: 'Renommer',
      addMember: 'Ajouter un membre',
      addSelected: 'Ajouter la sélection',
      removeMember: 'Retirer',
      promote: 'Promouvoir admin',
      demote: 'Rétrograder membre',
      leaveGroup: 'Quitter le groupe',
      leaveConfirmTitle: 'Quitter cette conversation de groupe ?',
      leaveConfirmText:
        'Vous perdrez l’accès à cette conversation. L’historique reste visible pour les autres participants.',
      removeConfirmTitle: 'Retirer ce membre ?',
      removeConfirmText:
        '{name} perdra l’accès à cette conversation. L’historique reste visible pour les autres participants.',
      deleteConfirmTitle: 'Supprimer ce message ?',
      deleteConfirmText:
        'Le message sera remplacé par « Message supprimé » pour tous les participants.',
      onlyAdminManages:
        'Seul un admin de la conversation peut renommer, ajouter ou retirer des membres.',
      seededMembersNote:
        'Conversation de démonstration sans admin : sa composition est figée (contenu seedé en lecture seule).',
      joinedOn: 'Depuis le {date}',
      linkedCommunityGroup: 'Groupe Community lié : {group}',
      openCommunityGroup: 'Ouvrir le groupe Community',
      groupConversation: 'Conversation du groupe',
      createGroupConversation: 'Créer la conversation du groupe',
      groupConversationNote:
        'Messagerie interne démo, réservée aux membres actifs du groupe ; les messages restent dans ce navigateur, sans temps réel.',
      groupConversationNeedsMembers:
        'Il faut au moins deux autres membres actifs éligibles pour créer la conversation du groupe.',
      externalLabel: 'Email externe',
      internalCardNote:
        'Conversations entre comptes démo, stockées dans ce navigateur uniquement. Aucun envoi vers l’extérieur, aucun temps réel.',
      externalCardNote:
        'Aucun envoi d’email n’existe dans cette démonstration : pas de formulaire, pas de lien d’envoi. Les emails personnels ne sont jamais affichés.',
      externalVerifiedContact:
        'Seul contact email vérifié de l’annuaire : {email} (Université de Kairouan, pas la faculté) — texte seul, sans envoi possible ici.',
      openDirectory: 'Ouvrir l’annuaire',
      reportMessage: 'Signaler ce message',
      reportMessageNote:
        'Seul ce message sera visible dans la file de modération, jamais la conversation entière. Votre identité ne sera pas révélée à l’auteur.',
      alreadyReported: 'Message signalé',
      deletedByModeration: 'Message supprimé par la modération',
      refusals: {
        'not-authenticated':
          'Connectez-vous avec un compte démo pour utiliser la messagerie.',
        'unknown-person': 'Cette personne n’existe pas dans l’annuaire démo.',
        self: 'Vous ne pouvez pas vous écrire à vous-même.',
        blocked:
          'Contact refusé : un blocage empêche cet échange dans la démonstration.',
        'privacy-closed':
          'Cette personne a limité qui peut la contacter : vous ne pouvez pas lui écrire pour le moment.',
        'conversation-not-found': 'Conversation introuvable.',
        'message-not-found': 'Message introuvable.',
        'not-participant':
          'Vous ne participez pas à cette conversation : son contenu n’est pas accessible.',
        'not-conversation-admin':
          'Seul un admin de la conversation peut faire cela.',
        'not-group-conversation':
          'Cette action ne concerne que les conversations de groupe (une conversation privée s’archive, elle ne se quitte pas).',
        'already-participant': 'Cette personne participe déjà à la conversation.',
        'last-admin':
          'Dernier admin : promouvez d’abord un autre membre admin avant de partir ou de rétrograder.',
        'invalid-title': 'Indiquez un nom de groupe (80 caractères maximum).',
        'invalid-body': 'Écrivez un message (500 caractères maximum).',
        'reply-target-invalid':
          'Le message cité n’est plus disponible dans cette conversation.',
        'not-author': 'Vous ne pouvez modifier ou supprimer que vos propres messages.',
        'message-deleted': 'Ce message a déjà été supprimé.',
        'own-message': 'Vous ne pouvez pas signaler votre propre message.',
        'duplicate-report': 'Vous avez déjà signalé ce message.',
        'invalid-report-reason':
          'Choisissez une catégorie de signalement valide (détail : 500 caractères maximum).',
        'community-group-not-found': 'Groupe Community introuvable.',
        'not-community-group-member':
          'Tous les participants doivent être membres actifs du groupe Community lié.',
        'too-few-participants':
          'Choisissez au moins deux destinataires pour un groupe.',
      },
    },
    notifications: {
      title: 'Notifications',
      description:
        'Notifications de démonstration : système, annonces, compte, communauté et messages.',
      types: {
        system: 'Système',
        announcement: 'Annonces',
        account: 'Compte',
        community_reply: 'Réponse dans la communauté',
        community_reaction: 'Réaction dans la communauté',
        group_post: 'Publication de groupe',
        group_membership: 'Adhésion à un groupe',
        moderation: 'Modération',
        message: 'Message',
      },
      markRead: 'Marquer comme lu',
      markAllRead: 'Tout marquer comme lu',
      unread: 'Non lue',
      read: 'Lue',
      emptyTitle: 'Aucune notification',
      emptyText: 'Aucune notification ne correspond au filtre.',
      allRead: 'Toutes les notifications sont lues.',
      localNote:
        'Notifications locales de démonstration : elles restent dans ce navigateur uniquement, sans envoi réel ni notification push.',
      open: 'Ouvrir',
      contentUnavailable: 'Contenu indisponible',
      contentUnavailableText:
        'Le contenu lié à cette notification n’est plus visible pour vous (supprimé, masqué ou accès restreint).',
      preferencesTitle: 'Préférences de notification (démo)',
      preferencesNote:
        'Un type désactivé ne produit aucune notification locale. L’enregistrement est immédiat, dans ce navigateur uniquement.',
      preferencesLogin:
        'Connectez-vous avec un compte de démonstration pour régler vos préférences de notification.',
      preferenceMessageNote:
        'Nouveaux messages de la messagerie interne démo. Une conversation mise en muet ne produit aucune notification, même si ce type est activé.',
      producer: {
        replyToPostTitle: 'Nouvelle réponse à votre publication',
        replyToPostBody:
          'Un membre a commenté votre publication. Ouvrez-la pour lire la réponse.',
        replyToCommentTitle: 'Nouvelle réponse à votre commentaire',
        replyToCommentBody:
          'Un membre a répondu à votre commentaire. Ouvrez la publication pour lire la réponse.',
        reactionTitle: 'Nouvelle réaction à votre publication',
        reactionBody:
          'Un membre a réagi à votre publication. Ouvrez-la pour la voir.',
        groupPostTitle: 'Nouvelle publication dans le groupe {group}',
        groupPostBody:
          'Un membre du groupe a publié. Ouvrez la publication pour la lire.',
        moderationAuthorTitle: 'Décision de modération vous concernant',
        moderationAuthorBody: '{decision} — Motif : {reason}',
        moderationDecisions: {
          kept: 'Votre contenu a été examiné et maintenu.',
          hidden: 'Votre contenu a été masqué.',
          removed: 'Votre contenu a été supprimé.',
          warned: 'Vous avez reçu un avertissement de modération.',
        },
        moderationReporterTitle: 'Votre signalement a été examiné',
        moderationReporterBody:
          'La modération a examiné votre signalement. Merci de votre contribution.',
        groupInviteTitle: 'Invitation à rejoindre un groupe',
        groupInviteBody:
          'Vous êtes invité(e) à rejoindre le groupe {group}. Ouvrez le groupe pour accepter ou refuser.',
        groupApprovedTitle: 'Demande d’adhésion approuvée',
        groupApprovedBody:
          'Votre demande pour rejoindre le groupe {group} a été approuvée.',
        groupRefusedTitle: 'Demande d’adhésion refusée',
        groupRefusedBody:
          'Votre demande pour rejoindre le groupe {group} a été refusée.',
        messagePrivateTitle: 'Nouveau message de {sender}',
        messageGroupTitle: 'Nouveau message de {sender} dans {group}',
        messageBody:
          'Vous avez reçu un nouveau message dans la messagerie interne démo. Ouvrez la conversation pour le lire.',
      },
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
      cleanMissing: 'Retirer les éléments indisponibles',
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
      quickLinks: 'Accès rapides',
      viewAll: 'Tout voir',
      demoStudents: 'Étudiants de démonstration',
      demoAnnouncements: 'Annonces de démonstration',
      recentAudit: 'Dernières actions sur les notes',
      totalResults: 'Notes saisies',
      publishedResults: 'Notes publiées',
      noAudit: 'Aucune action enregistrée.',
      mySubjects: 'Mes matières (démo)',
      noSubjectsYet: 'Aucune matière publiée pour le moment. Elles apparaîtront ici dès que l’administration les aura saisies.',
      noTaughtSubjects: 'Aucune matière ne vous est encore rattachée. Demandez le rattachement à l’administration pour publier ressources, examens et notes.',
      workspace: 'Espace de travail du jour',
      pomodoroWidget: 'Pomodoro',
      tasksWidget: 'Tâches du jour',
      notesWidget: 'Notes récentes',
      flashcardsWidget: 'Flashcards',
      calendarWidget: 'Calendrier',
      progressWidget: 'Progression par source (démo)',
      upcomingEvents: 'Événements à venir (démo)',
      noEvents: 'Aucun événement à venir.',
      studyMinutes: '{minutes} min de travail',
      recentNotes: 'Notes récentes',
      noNotes: 'Aucune note pour le moment.',
      noDecks: 'Aucun paquet de flashcards.',
      knownCards: '{known} sur {total} cartes connues',
      decksCount: '{count} paquet(s)',
      notesCount: '{count} note(s)',
      dailyQuote: 'Citation du jour',
      dailyQuoteNote: 'Exemple de motivation — démonstration.',
      dailyQuotes: [
        'Chaque petite révision compte : avance un pas à la fois.',
        'La régularité bat la vitesse : révise un peu chaque jour.',
        'Comprendre vaut mieux que mémoriser : pose-toi les bonnes questions.',
        'Un chapitre à la fois, et la matière devient claire.',
        'Les erreurs d’aujourd’hui sont les réussites de demain.',
        'Révise, teste-toi, recommence : c’est ainsi qu’on progresse.',
        'Ton effort d’aujourd’hui prépare tes résultats de demain.',
      ],
      upcomingEventsWidget: 'Événements à venir',
      startLearning: 'Commencer à apprendre',
      sessionsToday: '{count} session(s) aujourd’hui',
      nextExam: 'Prochain examen',
      tasksInProgress: 'Tâches en cours',
      tasksToFinish: '{count} à terminer',
      myProgress: 'Tâches terminées',
      upcomingExams: 'Prochains examens',
      noExams: 'Aucun examen à venir.',
      noExamScheduled: 'Aucun examen programmé',
      myCalendar: 'Mon calendrier',
      quickResources: 'Ressources rapides',
      clubsWidget: 'Clubs & associations',
      noClubs: 'Aucun club pour le moment.',
      heroGreeting: 'Bonjour, {name} !',
      heroSubtitle:
        'Bienvenue sur votre espace étudiant FSTSBZ — « Apprendre aujourd’hui, réussir demain. »',
      viewProfile: 'Voir mon profil',
      locationBadge: 'FSTSBZ Sidi Bouzid',
      subjectsCount: '{count} matière(s)',
      demoModeBadge: 'Mode Démo — Données simulées',
      progressDefinition:
        'Chaque indicateur est calculé séparément depuis les données locales de démonstration (y compris les exemples fictifs de départ) : aucun pourcentage global combiné.',
      progressTasks: 'Tâches : {done} sur {total} terminées',
      progressSessions:
        'Sessions enregistrées : {count} · {minutes} min au total',
      progressFlashcards:
        'Flashcards : {known} sur {total} connues · {reviews} révision(s) enregistrée(s)',
      progressNotes: 'Notes de révision : {count}',
    },
    courses: {
      title: 'Cours',
      description:
        'Parcourez les ressources de cours par année, spécialité, semestre et matière, avec les chapitres de démonstration.',
      workspaceTitle: 'Espace matière',
      workspaceHint:
        'Retrouvez les cours, TD, TP, examens et corrigés de démonstration de cette matière, organisés par section.',
      backToCourses: 'Retour aux cours',
      noSubject: 'Matière introuvable dans la démo.',
      chaptersSection: 'Chapitres',
      examsSection: 'Examens et sujets',
      favouritesSection: 'Mes favoris de cette matière',
      noResourcesInSection: 'Aucune ressource de démonstration dans cette section.',
      noExamsInSubject: 'Aucun examen de démonstration pour cette matière.',
      noChaptersInSubject: 'Aucun chapitre de démonstration pour cette matière.',
      noFavouritesInSubject: 'Aucun favori pour cette matière.',
      resourcesCount: '{count} ressource(s)',
      overviewTitle: 'Toutes les matières',
      overviewDescription:
        'Parcourez toutes les matières de démonstration, avec leur progression, puis ouvrez l’espace de chaque matière.',
      completionLabel: '{done} sur {total} terminé(s) — {percent} %',
      noCompletionData: 'Aucune donnée de progression pour cette matière.',
      chaptersCount: '{count} chapitre(s)',
      examsCount: '{count} examen(s)',
      searchPlaceholder: 'Rechercher une matière…',
      tabs: {
        courses: 'Cours',
        exams: 'Examens',
        saved: 'Enregistrements',
      },
      continueChapter: 'Poursuivre le chapitre',
      otherSubjects: 'Autres matières',
      correctionsSection: 'Corrigés',
      correctionUnavailable: 'Aucun corrigé réel publié',
      correctionNotice:
        'Aucun corrigé réel n’est publié dans cette démo : les entrées de type corrigé sont des exemples fictifs, sans fichier téléchargeable ni valeur officielle. Un corrigé ne pourra apparaître ici qu’avec un fichier réel et une autorisation de publication.',
      subjectLinks: 'Liens de cette matière',
      viewSubjectDocuments: 'Documents de la matière',
      viewSubjectTimetable: 'Emploi du temps de la matière',
      viewSubjectExams: 'Examens de la matière',
      viewSubjectResources: 'Ressources de la matière',
    },
    notes: {
      title: 'Notes de révision',
      description:
        'Rédigez des notes personnelles de révision, liées à une matière ou un chapitre de démonstration. Elles restent dans votre navigateur.',
      searchPlaceholder: 'Rechercher une note…',
      add: 'Nouvelle note',
      edit: 'Modifier la note',
      fields: {
        title: 'Titre',
        content: 'Contenu',
        subject: 'Matière',
        chapter: 'Chapitre',
        createdAt: 'Créée le',
        updatedAt: 'Modifiée le',
      },
      emptyTitle: 'Aucune note',
      emptyText: 'Ajoutez une note de démonstration ou modifiez la recherche.',
      noSubject: 'Sans matière',
      viewNote: 'Ouvrir la note',
      backToNotes: 'Retour aux notes',
      deleteNote: 'Supprimer la note',
      pin: 'Épingler',
      unpin: 'Désépingler',
      pinned: 'Épinglée',
      pinnedFilterLabel: 'Affichage',
      pinnedFilters: { all: 'Toutes les notes', pinned: 'Épinglées seulement' },
    },
    flashcards: {
      title: 'Flashcards',
      description:
        'Créez des paquets de cartes de révision par matière et chapitre, puis révisez en mode étude. Progression stockée localement.',
      searchPlaceholder: 'Rechercher un paquet ou une carte…',
      addDeck: 'Nouveau paquet',
      editDeck: 'Modifier le paquet',
      addCard: 'Nouvelle carte',
      editCard: 'Modifier la carte',
      fields: {
        deckTitle: 'Titre du paquet',
        subject: 'Matière',
        chapter: 'Chapitre',
        question: 'Question',
        answer: 'Réponse',
      },
      decksTitle: 'Paquets',
      cardsTitle: 'Cartes du paquet',
      studyMode: 'Mode étude',
      flip: 'Retourner la carte',
      markKnown: 'Je connais',
      markUnknown: 'À revoir',
      known: 'Connue',
      unknown: 'À revoir',
      progressLabel: '{known} sur {total} cartes connues',
      next: 'Suivante',
      previous: 'Précédente',
      finish: 'Terminer la révision',
      studyDone: 'Révision terminée : {known} carte(s) connue(s) sur {total}.',
      restart: 'Recommencer',
      backToDecks: 'Retour aux paquets',
      noSubject: 'Sans matière',
      emptyDecksTitle: 'Aucun paquet',
      emptyDecksText: 'Créez un paquet de démonstration pour commencer.',
      emptyCardsTitle: 'Aucune carte',
      emptyCardsText: 'Ajoutez une carte à ce paquet.',
      deleteDeck: 'Supprimer le paquet',
      deleteCard: 'Supprimer la carte',
      shuffle: 'Mélanger les cartes',
      shuffleOn: 'Mélange activé',
      shuffleOff: 'Mélange désactivé',
      reviewsLabel: '{count} révision(s) enregistrée(s)',
      studyQueueNote:
        'File de révision simple : une carte marquée « À revoir » revient en fin de file dans cette session. Ce n’est pas une répétition espacée programmée.',
      sessionReviews: '{count} réponse(s) dans cette session',
    },
    calendar: {
      title: 'Calendrier',
      description:
        'Vue mensuelle, hebdomadaire ou journalière des événements de démonstration : échéances, événements de clubs et sessions d’examens fictives.',
      views: {
        month: 'Mois',
        week: 'Semaine',
        day: 'Jour',
      },
      kinds: {
        exam: 'Examen',
        deadline: 'Échéance',
        event: 'Événement',
        session: 'Session de révision',
      },
      sources: {
        exam: 'Sujet d’examen',
        task: 'Tâche',
        event: 'Événement de club',
        manual: 'Événement démo',
      },
      add: 'Nouvel événement',
      edit: 'Modifier l’événement',
      fields: {
        title: 'Titre',
        description: 'Description',
        date: 'Date',
        kind: 'Type',
        location: 'Lieu',
      },
      demoNote:
        'Toutes les dates sont des exemples fictifs de démonstration. Aucune n’est une date officielle.',
      examDemoNote:
        'Exemple de session d’examens (démo) : ce n’est pas une date réelle.',
      upcomingTitle: 'À venir',
      noEvents: 'Aucun événement de démonstration dans cette période.',
      noEventsDay: 'Aucun événement ce jour-là.',
      today: 'Aujourd’hui',
      tomorrow: 'Demain',
      inDays: 'Dans {days} j',
      previous: 'Précédent',
      next: 'Suivant',
      emptyTitle: 'Aucun événement',
      emptyText: 'Ajoutez un événement de démonstration ou changez de période.',
      derivedFrom: 'Depuis : {source}',
      officialEventsTitle: 'Événements universitaires',
      officialEventsNote:
        'Les dates officielles sont publiées sur la page des événements de l’Université de Kairouan. Les événements affichés dans ce calendrier restent des exemples de démonstration.',
      sourceFilterLabel: 'Source',
      derivedNote:
        'Entrée dérivée automatiquement : elle n’est pas modifiable ici, modifiez-la dans son module d’origine.',
      openPlanner: 'Ouvrir le planificateur',
      openClubs: 'Ouvrir les clubs',
    },
    services: {
      title: 'Services étudiants',
      description:
        'Informations générales de démonstration sur les services du campus, complétées par les coordonnées officielles vérifiées de la faculté et des liens officiels.',
      demoWarning:
        'Contenu de démonstration en grande partie : les exemples fictifs restent clairement étiquetés « Démo ». Seuls le bloc « Contact officiel » et les liens de cette page reprennent des informations officielles vérifiées, avec leur source.',
      sections: {
        admin: 'Informations administratives',
        calendar: 'Calendrier académique (exemple)',
        contacts: 'Contacts utiles',
        library: 'Bibliothèque',
        guidance: 'Orientation et accompagnement',
        faq: 'Questions fréquentes',
      },
      adminText:
        'Exemple de présentation des démarches administratives (inscription, attestations, relevés) : les étapes réelles dépendent des services officiels de la faculté et ne sont pas décrites ici.',
      calendarText:
        'Exemple de structure d’un calendrier académique (semestres, sessions d’examens, vacances) : les dates réelles sont publiées par la faculté. Aucune date affichée ici n’est officielle.',
      libraryText:
        'Exemple de présentation d’une bibliothèque de campus : espaces de travail, prêt de documents et règles d’usage sont décrits à titre d’exemple uniquement.',
      guidanceText:
        'Exemple d’accompagnement : orientation, tutorat entre étudiants et aide à la recherche de stage, décrits de façon générique. Aucun service réel n’est engagé par cette démo.',
      faqItems: [
        {
          question: 'Ces informations sont-elles officielles ?',
          answer:
            'Presque tout est un exemple de démonstration, sauf le bloc « Contact officiel » et les liens officiels de cette page, qui reprennent des informations vérifiées avec leur source.',
        },
        {
          question: 'Où trouver les dates officielles des examens ?',
          answer:
            'Dans la démo, les dates sont fictives. Les dates officielles sont publiées sur le site de l’université : voir les liens officiels de cette page (Actualités, Événements).',
        },
        {
          question: 'Comment contacter un service ?',
          answer:
            'Utilisez le bloc « Contact officiel » de cette page : adresse, téléphone et fax vérifiés de la faculté.',
        },
      ],
      officialContactTitle: 'Contact officiel',
      officialContactIntro:
        'Coordonnées officielles vérifiées de la Faculté des Sciences et Techniques de Sidi Bouzid.',
      decreeText:
        "La faculté des Sciences et Techniques à Sidi Bouzid est un établissement relevant de l'Université de Kairouan. Il est créé par le décret n° 1645-2012 du 04 septembre 2012.",
      addressLabel: 'Adresse',
      emailLabel: 'E-mail (université)',
      phoneLabel: 'Téléphone',
      faxLabel: 'Fax',
      faxSourceNote:
        'Numéro publié sur le site officiel fstsbz.rnu.tn. Une autre source de l’Université de Kairouan indique un numéro différent : seul le numéro du site officiel est affiché ici.',
      deanLabel: 'Directeur / Doyen',
      secretaryLabel: 'Secrétaire générale',
      officialLinksTitle: 'Liens utiles officiels',
      officialLinksIntro:
        'Liens vers les pages officielles de l’université et de la faculté. Chaque lien indique sa source.',
      careerIntro:
        'Centres carrière et plateformes numériques : liens officiels.',
    },
  },
  ar: {
    nav: 'الوحدات',
    hub: {
      eyebrow: 'عرض الواجهة الأمامية',
      title: 'استكشف وحدات FSTSBZ Campus',
      description:
        'وحدات تفاعلية مبنية ببيانات محلية تجريبية. لا اتصال بـ Supabase ولا بيانات رسمية ولا إجراءات حقيقية.',
      count: '{count} وحدة تجريبية',
      reset: 'إعادة تعيين بيانات العرض',
      resetConfirmTitle: 'إعادة تعيين كل بيانات العرض؟',
      resetConfirmText:
        'ستُفقد جميع التعديلات المحلية. لن تُمس أي قاعدة بيانات Supabase.',
      resetDone: 'تمت إعادة تعيين بيانات العرض.',
      resetHint:
        'تُحفظ الإضافات والتعديلات في هذا المتصفح فقط.',
    },
    globalSearch: {
      title: 'البحث الشامل',
      description:
        'ابحث في الوحدات والمحتوى التجريبي الذي يحق لك رؤيته.',
      placeholder: 'ابحث عن وحدة أو درس أو منشور…',
      hint: 'أدخل حرفين على الأقل لبدء البحث.',
      emptyTitle: 'لا توجد نتائج مرئية',
      emptyText: 'لا يوجد محتوى مرئي يطابق هذا البحث. جرّب كلمة أخرى.',
      privacyNote:
        'يستثني البحث الرسائل الخاصة والملاحظات الشخصية والنتائج والمسودات والمحتوى المخفي أو المحظور.',
      group: 'مجموعة',
      event: 'فعالية',
      subject: 'مادة',
    },
    common: {
      demoBadge: 'تجريبي',
      demoBanner:
        'بيانات محلية تجريبية (افتراضية). فقط الأقسام الموسومة «معلومات رسمية موثّقة» تعرض معلومات رسمية مع مصدرها.',
      demoActionNote:
        'هذا الإجراء يعدّل بيانات العرض التجريبية في متصفحك فقط.',
      search: 'بحث',
      searchPlaceholder: 'ابحث…',
      all: 'الكل',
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
      preview: 'معاينة',
      download: 'تحميل',
      date: 'التاريخ',
      status: 'الحالة',
      type: 'النوع',
      category: 'الفئة',
      name: 'الاسم',
      required: 'هذا الحقل مطلوب.',
      demoFileHeader: 'FSTSBZ Campus — وثيقة تجريبية',
      demoFileGenerated:
        'تم إنشاء هذا الملف محليًا للعرض التوضيحي للواجهة.',
      demoFileUnofficial:
        'لا يحتوي على أي معلومات رسمية من كلية العلوم والتقنيات بسيدي بوزيد.',
      invalidTimeRange: 'يجب أن يكون وقت النهاية بعد وقت البداية.',
      invalidGradeRange: 'يجب أن تكون الدرجات بين 0 و 20.',
      saved: 'تم حفظ التعديل محليًا.',
      backToModules: 'العودة إلى الوحدات',
      openModule: 'فتح الوحدة',
      none: 'لا شيء',
      notSpecified: 'غير محدد',
      resetFilters: 'إعادة تعيين التصفية',
    },
    official: {
      verifiedBadge: 'معلومات رسمية موثّقة',
      sourceUnivK: 'جامعة القيروان',
      sourceOfficialSite: 'الموقع الرسمي fstsbz.rnu.tn',
      sourceFacultyPage: 'الكلية — جامعة القيروان',
      sourceElm: 'منصة ELM',
      sourceOffice: 'Microsoft Office 365',
      links: {
        news: 'أخبار الجامعة',
        events: 'الفعاليات الجامعية',
        licences: 'الإجازات',
        masters: 'الماجستير',
        clubs: 'النوادي والجمعيات — تقديم',
        psychHelp: 'الدعم النفسي',
        careers4c: 'مركز 4C — المسار المهني',
        expertise: 'مركز الخبرة والابتكار',
        elm: 'منصة ELM',
        office: 'Microsoft Office 365',
        officialSite: 'الموقع الرسمي للكلية',
        facultyPage: 'صفحة الكلية على univ-k.rnu.tn',
      },
      groups: {
        news: 'الأخبار',
        training: 'التكوين',
        clubs: 'النوادي',
        support: 'الدعم',
        career: 'الفرص / المسار المهني',
        careerCenters: 'مراكز المسار المهني',
        platforms: 'المنصات الرقمية',
      },
    },
    announcements: {
      title: 'الإعلانات',
      description:
        'اطّلع على إعلانات تجريبية وابحث فيها وأدرها حسب الفئة والجمهور.',
      searchPlaceholder: 'ابحث عن إعلان…',
      add: 'إعلان جديد',
      edit: 'تعديل الإعلان',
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
      officialSourcesTitle: 'المصادر الرسمية',
      officialSourcesNote:
        'يجب الاطلاع على آخر الأخبار الرسمية على موقعي الجامعة والكلية: النسخة المقروءة من موقع الكلية لهذا العرض مؤرخة في 29 مارس 2025 وأخبارها ليست محدّثة. الإعلانات المعروضة أدناه تبقى أمثلة تجريبية.',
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
        startYear: 'سنة البداية',
        label: 'التسمية',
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
      fields: {
        fileName: 'اسم الملف',
        pages: 'عدد الصفحات',
        updatedAt: 'تاريخ التحديث',
        subject: 'المادة',
        chapter: 'الفصل',
        semester: 'السداسي',
        year: 'السنة الجامعية',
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
        chapter: 'الفصل',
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
      emptyTitle: 'لا توجد درجات',
      emptyText: 'لا توجد درجات لهذا الطالب وهذا السداسي.',
      legendTitle: 'قواعد تجريبية — مثال، غير رسمية',
      legend:
        'المعدل = المراقبة المستمرة 40٪ + الامتحان 60٪؛ مستوفى ≥ 10، تعويض ≥ 9. هذه القواعد أمثلة قابلة للإعداد للعرض التجريبي: لا تمثل أي قاعدة رسمية للكلية، والدرجات المعروضة افتراضية.',
      workflow: {
        demoRole: 'دور تجريبي',
        roles: {
          student: 'طالب',
          teacher: 'أستاذ',
          admin: 'مسؤول',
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
        resubmit: 'تصحيح وإعادة إرسال',
        duplicateGrade:
          'توجد درجة لهذا الطالب وهذه المادة وهذا السداسي: عدّل السجل الموجود.',
        adminCorrection: 'تصحيح إداري موثّق',
        correctionReason: 'سبب التصحيح (إلزامي)',
        correctionReasonRequired:
          'سبب التصحيح إلزامي: لا تُعدَّل أي درجة منشورة دون مبرر موثّق.',
        overallPublishedOnly:
          'المعدل محسوب على الدرجات المنشورة فقط في هذا السداسي (تجريبي).',
      },
    },
    exams: {
      title: 'الامتحانات',
      description:
        'تصفح مواضيع امتحانات تجريبية حسب المادة والمستوى والسنة والدورة.',
      searchPlaceholder: 'ابحث عن امتحان…',
      add: 'امتحان جديد',
      edit: 'تعديل الامتحان',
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
      fields: {
        subject: 'المادة',
        level: 'المستوى',
        year: 'السنة',
        session: 'الدورة',
        type: 'النوع',
        pages: 'الصفحات',
        specialty: 'التخصص',
        chapter: 'الفصل',
        semester: 'السداسي',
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
        contact: 'جهة الاتصال',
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
      description: 'استكشف عروض تدريب ووظائف افتراضية.',
      searchPlaceholder: 'ابحث عن عرض…',
      add: 'عرض جديد',
      edit: 'تعديل العرض',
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
      officialClubsTitle: 'النوادي والجمعيات — مصدر رسمي',
      officialClubsNote:
        'يُنشر التقديم الرسمي للنوادي والجمعيات من جامعة القيروان. وجود رابط لا يثبت أن النادي نشط حاليًا. النوادي المعروضة أدناه تبقى أمثلة تجريبية.',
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
      fallback:
        'لا توجد إجابة تم التحقق منها لهذا السؤال في العرض. لا يمكنني اختراع تواريخ أو مواعيد أو قاعات أو درجات: جرّب كلمة مثل الإعلانات، الجدول، النتائج، الوثائق، التدريبات، النوادي، الخريطة، الامتحانات، الموارد، المخطط، المجتمع، الرسائل، الإشعارات، المفضلة، الملاحظات، البطاقات، الرزنامة أو الخدمات.',
      status: 'المساعد الحقيقي منشور (OpenRouter المجاني) — اختبار داخل التطبيق بانتظار التنفيذ',
      sourceLabel: 'إجابة محلية تجريبية — ليست معلومة رسمية من الكلية.',
      sessionNote:
        'المحادثة للجلسة فقط: لا تُحفظ وتختفي عند مغادرة الصفحة. لا تُدخل أي بيانات حساسة.',
      searching: 'بحث محلي محاكى…',
      searchingLabel: 'بحث محلي محاكى — يجري إعداد الرد',
      charLimit: 'حرف كحد أقصى',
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
          'تعرض وحدة التدريبات والفرص عروضًا افتراضية. افتح /modules/internships.',
        clubs:
          'تتيح وحدة النوادي والفعاليات اكتشاف نوادٍ افتراضية ومحاكاة التسجيل. افتح /modules/clubs.',
        map:
          'تقدم وحدة خريطة الحرم الجامعي مخططًا تفاعليًا افتراضيًا. افتح /modules/map.',
        general:
          'استخدم مركز /modules لعرض الوحدات التجريبية الواحدة والعشرين. تبقى كل البيانات محلية في متصفحك.',
        planner:
          'يتيح مخطط الدراسة إنشاء مهام حسب المادة ومتابعة المواعيد النهائية وتشغيل مؤقت بومودورو تجريبي. افتح /modules/planner.',
        notes:
          'تتيح وحدة ملاحظات المراجعة كتابة ملاحظات شخصية مرتبطة بمادة أو فصل. افتح /modules/notes.',
        flashcards:
          'تقدم وحدة البطاقات التعليمية حزم بطاقات مراجعة حسب المادة، مع وضع دراسة. افتح /modules/flashcards.',
        calendar:
          'تعرض وحدة الرزنامة الفعاليات التجريبية في عرض شهري أو أسبوعي أو يومي. التواريخ افتراضية. افتح /modules/calendrier.',
        services:
          'تقدم وحدة خدمات الطلبة معلومات عامة تجريبية، مع قسم «الاتصال الرسمي» الموثّق وروابط رسمية. افتح /modules/services.',
        community:
          'المجتمع منتدى تجريبي للنشر والتعليق والتفاعل. افتح /modules/community.',
        messages:
          'الرسائل محادثات تجريبية مخزنة محليًا. افتح /modules/messages.',
        notifications:
          'تجمع الإشعارات التجريبية النظام والإعلانات والحساب. افتح /modules/notifications.',
        favourites:
          'تجمع المفضلة الامتحانات والموارد والوثائق والنوادي والفعاليات المحفوظة محليًا. افتح /modules/favoris.',
        directory:
          'يعرض الدليل التجريبي ملفات افتراضية. لا تُنشر فيه أي عناوين بريد إلكتروني موثقة للأساتذة: للاتصال الرسمي الموثق، راجع قسم «الاتصال الرسمي» في وحدة خدمات الطلبة.',
        refusalPersonal:
          'لا يمكنني عرض بيانات شخصية (درجات أو معدل أو رسائل خاصة)، لا بياناتك ولا بيانات أي شخص آخر: هذا المساعد التجريبي غير متصل بأي حساب حقيقي. اطّلع على معلوماتك الخاصة من حسابك في الوحدة المعنية.',
        refusalCredentials:
          'لا يمكنني طلب أو عرض أو استرجاع كلمة سر أو مفتاح API أو أي معرّف سري. لا تشارك هذه المعلومات أبدًا في محادثة. عند وجود مشكلة في الدخول، اتبع الإجراء الرسمي لحسابك.',
        refusalOfficial:
          'ليس لدي مصدر رسمي موثق لهذه المعلومة (تاريخ أو قاعة أو ضارب أو اتصال أستاذ أو إعلان رسمي) ولا يمكنني اختراعها: لا يوجد ذكاء اصطناعي خارجي متصل في هذا العرض. تحقق لدى القناة الرسمية للكلية أو في وحدة خدمات الطلبة التي تحتوي فقط على اتصالات موثقة.',
        refusalCorrige:
          'لا يوجد أرشيف تصحيحات موثقة في هذا العرض ولا يمكنني اختراعها أو الوعد بها. تعرض وحدة الامتحانات فقط مواضيع افتراضية تجريبية موسومة بوضوح.',
      },
    },
    planner: {
      title: 'مخطط الدراسة',
      description:
        'نظّم مهامك حسب المادة، وتابع المواعيد النهائية، وشغّل مؤقت بومودورو تجريبيًا.',
      searchPlaceholder: 'ابحث عن مهمة…',
      add: 'مهمة جديدة',
      edit: 'تعديل المهمة',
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
        'مؤقت محلي مشترك بين لوحة التحكم وهذه الصفحة: تُحفظ حالته في هذا المتصفح (حتى بعد إعادة التحميل، حسب ساعة الجهاز)، دون إشعارات أو إرسال. عند انتهاء مرحلة التركيز تُسجَّل جلسة محليًا؛ فترات الراحة لا تُحتسب عملًا.',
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
      noTask: 'بدون مهمة',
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
      overdueDays: 'متأخرة بـ {days} يوم',
      dueToday: 'لليوم',
      dueInDays: 'قريبًا · {days} يوم',
      allDone: 'كل المهام منجزة.',
      phases: {
        focus: 'تركيز',
        shortBreak: 'استراحة قصيرة',
        longBreak: 'استراحة طويلة',
      },
      cycleLabel: 'الدورة: {done} من 4 جلسات تركيز',
      skipPhase: 'تخطي هذه المرحلة',
      breakDone: 'انتهت الاستراحة. جاهز للتركيز التالي.',
      durationFields: {
        focus: 'التركيز (دقيقة)',
        shortBreak: 'استراحة قصيرة (دقيقة)',
        longBreak: 'استراحة طويلة (دقيقة)',
      },
      dueFilterLabel: 'الموعد',
      dueFilters: {
        all: 'كل المواعيد',
        today: 'لليوم',
        overdue: 'متأخرة',
        upcoming: 'قادمة',
      },
    },
    community: {
      title: 'المجتمع',
      description:
        'منتدى تجريبي: انشر وعلّق وتفاعل. تُصنَّف المنشورات حسب الموضوع.',
      searchPlaceholder: 'ابحث عن منشور…',
      add: 'منشور جديد',
      edit: 'تعديل المنشور',
      fields: {
        title: 'العنوان',
        body: 'المحتوى',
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
      roles: {
        student: 'طالب',
        teacher: 'أستاذ',
        admin: 'مسؤول',
      },
      kindDiscussion: 'نقاش',
      kindQuestion: 'سؤال',
      kindLabel: 'نوع المنشور',
      unansweredOnly: 'أسئلة بلا إجابة',
      sortLabel: 'ترتيب',
      sortRecent: 'الأحدث',
      sortDiscussed: 'الأكثر مناقشة',
      sortLiked: 'الأكثر إعجابًا',
      pinnedLabel: 'مثبّت',
      pin: 'تثبيت',
      unpin: 'إلغاء التثبيت',
      resolvedLabel: 'تمت الإجابة',
      markAccepted: 'وضع علامة كإجابة',
      acceptedAnswer: 'إجابة مقبولة',
      reply: 'ردّ',
      replyPlaceholder: 'اكتب ردًا…',
      editComment: 'تعديل التعليق',
      deletedComment: 'تم حذف التعليق',
      editedLabel: 'معدَّل',
      replyToDeleted: 'تم حذف هذا التعليق: لم يعد بالإمكان الرد عليه.',
      reactions: {
        like: 'أعجبني',
        love: 'أحببته',
        idea: 'فكرة جيدة',
        thanks: 'شكرًا',
      },
      report: 'إبلاغ',
      reportTitle: 'الإبلاغ عن هذا المحتوى',
      reportReasonLabel: 'السبب',
      reportReasons: {
        spam: 'محتوى غير مرغوب فيه',
        inappropriate: 'محتوى غير لائق',
        harassment: 'مضايقة',
        misinformation: 'معلومة خاطئة',
        rights: 'انتهاك الحقوق',
        other: 'أخرى',
      },
      reportDetailLabel: 'توضيح (اختياري)',
      reportDetailPlaceholder: 'صِف المشكلة في بضع كلمات…',
      reportSent: 'تم إرسال البلاغ. سيراجعه مسؤول تجريبي.',
      reportAlreadyFiled: 'لقد أبلغت عن هذا المحتوى من قبل.',
      reportNote: 'البلاغ مجهول بالنسبة لصاحب المحتوى.',
      hiddenPendingNote: 'تم إخفاء المحتوى أثناء مراجعة البلاغ.',
      removedNote: 'تم حذف المحتوى من قِبل الإشراف.',
      moderationLink: 'قائمة الإشراف',
      demoNote:
        'ميزة تجريبية — بيانات محاكاة، ظاهرة في هذا المتصفح فقط. النسخة الحقيقية (حسابات ومجموعات ورسائل مشتركة) ستصل مع الانتقال إلى Supabase.',
      widgetTitle: 'نقاشات حديثة',
      widgetEmpty: 'لا توجد نقاشات بعد.',
      widgetOpen: 'فتح المجتمع',
      newSinceVisit: '{count} جديدة منذ زيارتك الأخيرة',
    },
    groups: {
      title: 'المجموعات',
      description:
        'مجموعات تجريبية للمجتمع: قسم، مادة، مراجعة… المجموعات الأكاديمية موسومة بـ«تجريبي» ما دامت البنية الرسمية غير مؤكدة.',
      types: {
        class: 'قسم',
        specialty: 'تخصص',
        level: 'مستوى',
        subject: 'مادة',
        revision: 'مراجعة',
        exam_revision: 'مراجعة الامتحان',
        teacher_official: 'مجموعة رسمية للأستاذ',
      },
      visibilities: {
        public: 'عام',
        request: 'بطلب',
        invite: 'بدعوة',
      },
      create: 'إنشاء مجموعة',
      join: 'انضمام',
      leave: 'مغادرة المجموعة',
      request: 'طلب الانضمام',
      approve: 'قبول',
      refuse: 'رفض',
      member: 'عضو',
      members: 'الأعضاء',
      manager: 'مسؤول',
      archived: 'مؤرشفة',
      archivedReadOnly: 'هذه المجموعة مؤرشفة: للقراءة فقط.',
      demoBadge: 'تجريبي',
      revisionLimit: 'وصلت إلى حدّ 5 مجموعات مراجعة منشأة.',
      rateLimit:
        'تم بلوغ حدّ النشر: 5 منشورات كحدّ أقصى كل 10 دقائق. أعد المحاولة بعد {minutes} دقيقة.',
      duplicateWarning:
        'تم نشر منشور مماثل (نفس العنوان ونفس المحتوى) قبل أقل من ساعة.',
      publishAnyway: 'النشر على أي حال',
      notFound: 'المجموعة غير موجودة.',
      myGroups: 'مجموعاتي',
      myGroupsSearch: 'ابحث عن مجموعة بالاسم…',
      myGroupsEmpty: 'لا توجد مجموعات بعد.',
      myGroupsEmptyText:
        'انضم إلى مجموعة عامة أدناه، أو أنشئ مجموعة مراجعة خاصة بك.',
      otherGroups: 'مجموعات أخرى',
      noOtherGroups: 'لا توجد مجموعات أخرى ظاهرة.',
      discussion: 'نقاش',
      membersTab: 'الأعضاء',
      createHint:
        'تُنشأ المجموعات الأكاديمية من البنية التجريبية وتُوسم بـ«تجريبي». مجموعات المراجعة ينشئها الطلاب (5 كحدّ أقصى لكل مستخدم).',
      fieldName: 'اسم المجموعة',
      fieldType: 'نوع المجموعة',
      fieldVisibility: 'الظهور',
      fieldSubject: 'المادة (تجريبي)',
      fieldSession: 'الدورة',
      fieldEndsAt: 'تاريخ الانتهاء',
      subjectPlaceholder: 'اختر مادة…',
      subjectRequired: 'اختر مادة تجريبية.',
      endsAtRequired: 'حدّد تاريخ انتهاء.',
      groupNameHint: 'تُوسم المجموعات الأكاديمية تلقائيًا بـ«تجريبي».',
      groupFilterLabel: 'المجموعة',
      filterAll: 'كل المجموعات',
      filterNone: 'بدون مجموعة (عام)',
      noGroup: 'بدون مجموعة / عام',
      joinRequested: 'تم إرسال الطلب. سيراجعه مسؤول المجموعة.',
      requestPending: 'الطلب قيد الانتظار',
      requestWithdraw: 'إلغاء الطلب',
      inviteOnly: 'بالدعوة فقط',
      inviteOnlyNote:
        'هذه المجموعة تقبل الأعضاء المدعوين فقط. يمكن للمسؤول إرسال دعوة من الدليل (الملف الشخصي للشخص).',
      joined: 'انضممت إلى المجموعة.',
      leftGroup: 'غادرت المجموعة.',
      soleManagerLeave:
        'أنت المسؤول الوحيد عن هذه المجموعة: لا يمكنك مغادرتها. رقِّ أولًا عضوًا إلى مسؤول (تبويب الأعضاء).',
      removeMember: 'إزالة',
      memberRemoved: 'تمت إزالة العضو من المجموعة.',
      requestApproved: 'تم قبول الطلب.',
      requestRefused: 'تم رفض الطلب.',
      pendingRequests: 'طلبات قيد الانتظار',
      noPendingRequests: 'لا توجد طلبات قيد الانتظار.',
      joinedLabel: 'عضو منذ',
      createdBy: 'أنشأها',
      createdOn: 'أُنشئت في',
      endsOn: 'تنتهي في',
      sessionEndedOn: 'انتهت الدورة في',
      archivePropose: 'اقتراح الأرشفة',
      archiveConfirmTitle: 'أرشفة هذه المجموعة؟',
      archiveConfirmText:
        'ستصبح المجموعة للقراءة فقط: لن يكون بالإمكان نشر أي منشور أو تعليق. في العرض، الأرشفة نهائية (لا إعادة فتح مخططة).',
      archiveDone: 'تمت أرشفة المجموعة: أصبحت للقراءة فقط.',
      archiveAvailableNote:
        'انتهت الدورة: يمكن للمسؤول اقتراح أرشفة المجموعة.',
      notFoundTitle: 'المجموعة غير موجودة',
      notFoundText:
        'هذه المجموعة غير موجودة (أو لم تعد موجودة) في العرض. عُد إلى المجتمع لرؤية المجموعات المتاحة.',
      accessDeniedTitle: 'مجموعة مقيّدة',
      accessDeniedText:
        'هذه المجموعة مقيّدة: يمكن لأعضائها فقط رؤية منشوراتها. انضم إليها (أو اطلب الانضمام) للوصول إليها.',
      accessDeniedVisitor: 'سجّل الدخول لطلب الانضمام إلى هذه المجموعة.',
      noPostsInGroup: 'لا توجد منشورات في هذه المجموعة بعد.',
      postInGroupTitle: 'النشر في هذه المجموعة',
      recentActivity: '{count} منشور(ات)',
      lastPost: 'آخر منشور: {date}',
      noActivity: 'لا توجد منشورات',
      createSuccess: 'تم إنشاء المجموعة. أنت مسؤول عنها.',
      createSuccessOpen: 'فتح المجموعة',
      unknownMember: 'عضو تجريبي',
      backToCommunity: 'العودة إلى المجتمع',
      cannotPostInGroup: 'لست عضوًا في هذه المجموعة.',
      invitationReceived: 'دعوة واردة',
      acceptInvitation: 'قبول الدعوة',
      invitationAccepted: 'تم قبول الدعوة: أنت عضو في المجموعة.',
      discoverGroups: 'مجموعات للاكتشاف',
      openGroup: 'عرض المجموعة',
      promoteManager: 'ترقية إلى مسؤول',
      demoteManager: 'إرجاع إلى عضو',
      promotedManager: 'تمت ترقية العضو إلى مسؤول عن المجموعة.',
      demotedManager: 'تم إرجاع المسؤول إلى عضو.',
      soleManagerDemote:
        'غير ممكن: هذا هو المسؤول الوحيد عن المجموعة. رقِّ عضوًا آخر أولًا.',
      inviteFromDirectory: 'الدعوة من الدليل',
      inviteFromDirectoryNote:
        'لدعوة شخص إلى هذه المجموعة، افتح ملفه الشخصي من الدليل التجريبي.',
      requestGroupPostsHidden:
        'منشورات هذه المجموعة لا يراها إلا أعضاؤها. اطلب الانضمام إليها للوصول إليها.',
    },
    directory: {
      title: 'الدليل',
      description:
        'دليل داخلي تجريبي: الحسابات التجريبية للمجتمع. لا يُعرض أي بريد إلكتروني.',
      demoLabel: 'دليل تجريبي — 3 حسابات تجريبية',
      searchPlaceholder: 'ابحث عن شخص بالاسم…',
      emptyTitle: 'لم يتم العثور على أي شخص',
      emptyText:
        'لا يوجد ملف شخصي ظاهر يطابق هذا البحث. الملفات الخاصة لا تظهر في الدليل.',
      viewProfile: 'عرض الملف الشخصي',
      you: 'أنت',
      departmentNotSpecified: 'القسم: غير مذكور (تجريبي)',
      visitorNote:
        'أنت تتصفح الدليل كزائر: تُعرض الملفات العامة فقط، دون أي إجراء ممكن.',
      notFoundTitle: 'الملف الشخصي غير موجود',
      notFoundText:
        'هذا الملف الشخصي غير موجود (أو لم يعد موجودًا) في العرض. عُد إلى الدليل لرؤية الحسابات التجريبية.',
      privateTitle: 'ملف شخصي خاص',
      privateText:
        'حدّد هذا الشخص ظهور ملفه الشخصي. يُعرض اسمه ودوره فقط.',
      groupsTitle: 'المجموعات',
      noGroups: 'لا توجد مجموعة ظاهرة لك.',
      recentPosts: 'المنشورات الأخيرة',
      noPosts: 'لا توجد منشورات ظاهرة لك.',
      message: 'رسالة',
      messageRefused:
        'حدّد هذا الشخص من يمكنه الاتصال به: لا يمكنك مراسلته الآن.',
      messageLogin: 'سجّل الدخول للاتصال بهذا الشخص.',
      itsYou: 'هذا أنت',
      privacyTitle: 'الخصوصية',
      privacyProfileLabel: 'من يمكنه رؤية ملفي الشخصي',
      privacyMessageLabel: 'من يمكنه الاتصال بي',
      privacyOptions: {
        everyone: 'الجميع',
        groups: 'مجموعاتي',
        nobody: 'لا أحد',
      },
      privacySaved: 'تم حفظ إعدادات الخصوصية.',
      privacyNote:
        'إعدادات تجريبية مخزنة محليًا. لا يُعرض بريدك الإلكتروني أبدًا في الدليل ولا على ملفك الشخصي.',
      inviteTitle: 'الدعوة إلى مجموعة',
      inviteLabel: 'مجموعة تديرها',
      inviteButton: 'إرسال الدعوة',
      inviteSent:
        'تم إرسال الدعوة إلى مجموعة «{group}». يمكن للشخص قبولها من المجتمع.',
      inviteNone:
        'أنت تدير مجموعة، لكن هذا الشخص عضو أو في الانتظار أو مدعو أصلًا في كل مجموعاتك.',
      backToDirectory: 'العودة إلى الدليل',
      internalNote:
        'زرّ «رسالة» يفتح المراسلة الداخلية التجريبية (في هذا المتصفح فقط، دون وقت حقيقي).',
      externalNote:
        'البريد الخارجي: لا يُعرض أي بريد شخصي ولا يوجد أي إرسال بريد في العرض التجريبي. جهة الاتصال الوحيدة المؤكدة هي الجامعة (لا الكلية): {email} — معروضة كنص، دون رابط إرسال.',
    },
    moderation: {
      title: 'الإشراف',
      description:
        'قائمة البلاغات وسجل إجراءات الإشراف (تجريبي). المحتوى التجريبي بلا مالك يبقى للقراءة فقط: لا يمكن اتخاذ أي إجراء بشأنه.',
      queueTitle: 'بلاغات قيد المراجعة',
      queueEmpty: 'لا توجد بلاغات قيد الانتظار.',
      auditTitle: 'سجل الإجراءات',
      auditEmpty: 'لا توجد إجراءات إشراف بعد.',
      targetPost: 'منشور',
      targetComment: 'تعليق',
      targetUser: 'مستخدم',
      reporterHidden: 'أبلغ عنه عضو (الهوية غير مكشوفة)',
      ownerlessNote:
        'محتوى تجريبي بلا مالك — للقراءة فقط، لا يمكن اتخاذ إجراء.',
      keep: 'الإبقاء',
      hide: 'إخفاء',
      remove: 'حذف',
      restore: 'استعادة',
      warn: 'تنبيه صاحب المحتوى',
      warnUser: 'تنبيه المستخدم',
      reasonRequired:
        'اذكر سبب القرار: إنه إلزامي للإخفاء أو الحذف أو التنبيه.',
      userTargetNote:
        'بلاغ عن مستخدم: في العرض التجريبي، الإجراءان الممكنان هما «الإبقاء» و«تنبيه المستخدم» فقط (لا إخفاء ولا حذف لحساب).',
      reportUserTitle: 'الإبلاغ عن هذا المستخدم',
      actionReasonLabel: 'سبب القرار',
      actionReasonPlaceholder: 'مثال: محتوى خارج الموضوع، مؤكد…',
      actionDone: 'تم تسجيل الإجراء في السجل.',
      openCount: '{count} بلاغًا قيد الانتظار',
      byActor: 'بواسطة {actor}',
      targetMessage: 'رسالة خاصة مُبلَّغ عنها',
      messageSnapshotNote:
        'معاينة للرسالة المُبلَّغ عنها فقط، كما كانت وقت الإبلاغ. المحادثة كاملة غير متاحة هنا، حتى للإدارة.',
      messageRemoveNote:
        'بالنسبة إلى رسالة خاصة: «الإبقاء» يغلق البلاغ دون المساس بالرسالة؛ و«حذف» يستبدلها بـ«رسالة محذوفة من الإشراف» لدى المشاركين (قرار موثّق، دون استعادة).',
      messageAlreadyDeleted:
        'حذف صاحب هذه الرسالة رسالته أصلًا: استعمل «الإبقاء» لإغلاق البلاغ.',
      messageDecisionRefused:
        'رُفض القرار: لم يعد يمكن معالجة هذا البلاغ بهذه الطريقة (فُحص أصلًا، أو محتوى بلا مالك للقراءة فقط).',
    },
    blocking: {
      title: 'المستخدمون المحظورون (تجريبي)',
      description:
        'حظر تجريبي، مخزّن محليًا في هذا المتصفح: تصبح منشورات وتعليقات الأشخاص المحظورين غير ظاهرة لك، ولا يمكنهم الاتصال بك في العرض التجريبي.',
      empty: 'لم تحظر أي شخص حتى الآن.',
      block: 'حظر',
      unblock: 'إلغاء الحظر',
      blocked: 'محظور',
      confirmTitle: 'حظر هذا المستخدم؟',
      confirmText:
        'لن ترى بعد الآن منشورات {name} ولا تعليقاته، ولن يتمكن من الاتصال بك في العرض التجريبي. يمكنك إلغاء حظره في أي وقت من صفحة حسابك.',
      blockedNotice:
        'لقد حظرت هذا الشخص: منشوراته وتعليقاته غير ظاهرة لك.',
      messageRefused:
        'لقد حظرت هذا الشخص: لا يمكنك مراسلته. ألغِ الحظر لاستئناف التواصل.',
      inviteRefused:
        'لقد حظرت هذا الشخص: لا يمكنك دعوته إلى مجموعة. ألغِ الحظر أولًا.',
      conversationNotice:
        'لقد حظرت أحد المشاركين في هذه المحادثة: لا يمكنه الاتصال بك في العرض التجريبي، وإرسال الرسائل معطّل هنا.',
      conversationNoticeBlocked:
        'إرسال الرسائل معطّل في هذه المحادثة حاليًا.',
      since: 'حُظر في {date}',
    },
    messages: {
      title: 'الرسائل',
      description:
        'مراسلة داخلية تجريبية: محادثات مخزّنة محليًا في هذا المتصفح فقط.',
      searchPlaceholder: 'ابحث عن محادثة أو رسالة…',
      placeholder: 'اكتب رسالة…',
      send: 'إرسال',
      markRead: 'وضع علامة مقروءة',
      markUnread: 'وضع علامة غير مقروءة',
      unread: '{count} غير مقروءة',
      emptyConversations: 'لا توجد محادثات',
      emptyConversationsText:
        'أنت لا تشارك في أي محادثة حاليًا. ابدأ واحدة عبر «رسالة جديدة»: يمكن اختيار أشخاص من الدليل التجريبي فقط.',
      emptyArchived: 'لا توجد محادثات مؤرشفة',
      emptyArchivedText:
        'ستظهر هنا المحادثات التي تؤرشفها؛ ويمكنك إلغاء أرشفتها في أي وقت.',
      emptySearch: 'لا توجد نتائج',
      emptySearchText:
        'لا تطابق أي محادثة من محادثاتك هذا البحث (العنوان أو المشاركون أو محتوى الرسائل).',
      emptyMessages: 'لا توجد رسائل في هذه المحادثة.',
      selectConversation: 'اختر محادثة لعرض الرسائل.',
      you: 'أنت',
      participants: 'المشاركون',
      internalLabel: 'المراسلة الداخلية',
      demoNote:
        'عرض تجريبي محلي: الرسائل ظاهرة في هذا المتصفح فقط، دون تسليم في الوقت الحقيقي ودون إرسال خارجي. لا تُسلَّم أي رسالة فعليًا إلى أي شخص.',
      privacyNote:
        'يمكن للمشاركين النشطين فقط رؤية المحادثة وقراءتها — بما في ذلك الإدارة التجريبية، التي لا تملك أي وصول إلى محتوى المحادثات التي لا تشارك فيها. في العرض التجريبي، هذه الحماية برمجية في المتصفح وليست أمانًا على الخادم.',
      loginNote:
        'سجّل الدخول بحساب تجريبي لرؤية محادثاتك والكتابة. لا تُعرض محادثات الحسابات الأخرى أبدًا.',
      login: 'تسجيل الدخول',
      newMessage: 'رسالة جديدة',
      newPrivate: 'محادثة خاصة',
      newGroup: 'محادثة مجموعة',
      inbox: 'صندوق الوارد',
      archivedView: 'المؤرشفة',
      archivedBadge: 'مؤرشفة',
      mutedBadge: 'صامتة',
      privateType: 'خاصة',
      groupType: 'مجموعة',
      backToList: 'العودة إلى المحادثات',
      totalUnread: '{count} رسالة غير مقروءة في المجموع',
      matchedMessages: '{count} رسالة مطابقة',
      recipientSearchPlaceholder: 'ابحث عن شخص…',
      recipients: 'المستلم(ون)',
      recipientsNote:
        'يُقترح أشخاص الدليل التجريبي فقط — أبدًا نادٍ. لا يمكن اختيار شخص محظور أو أغلق «من يمكنه الاتصال بي».',
      noRecipients: 'لا يوجد شخص يطابق هذا البحث.',
      groupTitle: 'اسم محادثة المجموعة',
      groupTitlePlaceholder: 'مثال: مراجعة — الخوارزميات',
      communityGroupLink: 'الربط بمجموعة مجتمع (اختياري)',
      noCommunityGroupLink: 'بدون ربط',
      communityGroupLinkNote:
        'إذا ربطت مجموعة مجتمع، يجب أن يكون كل المشاركين أعضاء نشطين فيها.',
      createGroup: 'إنشاء مجموعة النقاش',
      openConversation: 'فتح المحادثة',
      groupNeedsTwo:
        'اختر مستلمَين على الأقل واسمًا لإنشاء مجموعة (مستلم واحد = محادثة خاصة).',
      createdNotice: 'تم إنشاء المحادثة.',
      reusedNotice: 'أُعيد فتح المحادثة الموجودة (لم يُنشأ أي تكرار).',
      groupCreatedNotice: 'تم إنشاء محادثة المجموعة.',
      archive: 'أرشفة',
      unarchive: 'إلغاء الأرشفة',
      mute: 'كتم',
      unmute: 'إعادة تفعيل الإشعارات',
      archivedNotice:
        'هذه المحادثة مؤرشفة بالنسبة إليك. ألغِ أرشفتها لاستئناف التبادل؛ لا يتأثر المشاركون الآخرون.',
      reply: 'ردّ',
      replyingTo: 'ردًّا على {name}',
      cancelReply: 'إلغاء الاقتباس',
      edited: 'معدّلة',
      deletedMessage: 'رسالة محذوفة',
      statusSent: 'أُرسلت (تجريبي)',
      statusDelivered: 'مخزّنة في هذا المتصفح (تجريبي)',
      statusRead: 'قُرئت',
      statusNote:
        'حالات تجريبية: «مخزّنة في هذا المتصفح» لا تعني أي تسليم حقيقي؛ و«قُرئت» تأتي من إشعارات القراءة المحلية للمشاركين.',
      threadSearchPlaceholder: 'ابحث في هذه المحادثة…',
      threadSearchResults: '{count} نتيجة في هذه المحادثة',
      clearSearch: 'مسح البحث',
      noThreadResults: 'لا توجد رسالة تطابق هذا البحث.',
      loadOlder: 'تحميل الرسائل الأقدم ({count})',
      manageGroup: 'إدارة المجموعة',
      members: 'أعضاء المحادثة',
      conversationAdmin: 'مشرف المحادثة',
      conversationMember: 'عضو',
      rename: 'إعادة التسمية',
      addMember: 'إضافة عضو',
      addSelected: 'إضافة المحدّدين',
      removeMember: 'إزالة',
      promote: 'ترقية إلى مشرف',
      demote: 'تنزيل إلى عضو',
      leaveGroup: 'مغادرة المجموعة',
      leaveConfirmTitle: 'مغادرة محادثة المجموعة هذه؟',
      leaveConfirmText:
        'ستفقد الوصول إلى هذه المحادثة. يبقى السجل ظاهرًا للمشاركين الآخرين.',
      removeConfirmTitle: 'إزالة هذا العضو؟',
      removeConfirmText:
        'سيفقد {name} الوصول إلى هذه المحادثة. يبقى السجل ظاهرًا للمشاركين الآخرين.',
      deleteConfirmTitle: 'حذف هذه الرسالة؟',
      deleteConfirmText:
        'ستُستبدل الرسالة بـ«رسالة محذوفة» لدى كل المشاركين.',
      onlyAdminManages:
        'يمكن لمشرف المحادثة فقط إعادة التسمية أو إضافة الأعضاء أو إزالتهم.',
      seededMembersNote:
        'محادثة تجريبية بلا مشرف: تركيبتها مجمّدة (محتوى مزروع للقراءة فقط).',
      joinedOn: 'منذ {date}',
      linkedCommunityGroup: 'مجموعة المجتمع المرتبطة: {group}',
      openCommunityGroup: 'فتح مجموعة المجتمع',
      groupConversation: 'محادثة المجموعة',
      createGroupConversation: 'إنشاء محادثة المجموعة',
      groupConversationNote:
        'مراسلة داخلية تجريبية، مخصّصة للأعضاء النشطين في المجموعة؛ تبقى الرسائل في هذا المتصفح، دون وقت حقيقي.',
      groupConversationNeedsMembers:
        'يلزم عضوان نشطان مؤهلان آخران على الأقل لإنشاء محادثة المجموعة.',
      externalLabel: 'البريد الخارجي',
      internalCardNote:
        'محادثات بين حسابات تجريبية، مخزّنة في هذا المتصفح فقط. لا إرسال إلى الخارج ولا وقت حقيقي.',
      externalCardNote:
        'لا يوجد أي إرسال بريد في هذا العرض التجريبي: لا نموذج ولا رابط إرسال. لا تُعرض البريدات الشخصية أبدًا.',
      externalVerifiedContact:
        'جهة الاتصال الوحيدة المؤكدة بالبريد في الدليل: {email} (جامعة القيروان، لا الكلية) — نص فقط، دون إمكانية إرسال هنا.',
      openDirectory: 'فتح الدليل',
      reportMessage: 'الإبلاغ عن هذه الرسالة',
      reportMessageNote:
        'ستظهر هذه الرسالة فقط في قائمة الإشراف، أبدًا المحادثة كاملة. لن تُكشف هويتك لصاحب الرسالة.',
      alreadyReported: 'تم الإبلاغ عن الرسالة',
      deletedByModeration: 'رسالة محذوفة من الإشراف',
      refusals: {
        'not-authenticated':
          'سجّل الدخول بحساب تجريبي لاستعمال المراسلة.',
        'unknown-person': 'هذا الشخص غير موجود في الدليل التجريبي.',
        self: 'لا يمكنك مراسلة نفسك.',
        blocked: 'رُفض الاتصال: حظر يمنع هذا التبادل في العرض التجريبي.',
        'privacy-closed':
          'حدّد هذا الشخص من يمكنه الاتصال به: لا يمكنك مراسلته الآن.',
        'conversation-not-found': 'المحادثة غير موجودة.',
        'message-not-found': 'الرسالة غير موجودة.',
        'not-participant':
          'أنت لا تشارك في هذه المحادثة: محتواها غير متاح.',
        'not-conversation-admin': 'يمكن لمشرف المحادثة فقط القيام بذلك.',
        'not-group-conversation':
          'يخص هذا الإجراء محادثات المجموعة فقط (المحادثة الخاصة تُؤرشف ولا تُغادَر).',
        'already-participant': 'هذا الشخص يشارك أصلًا في المحادثة.',
        'last-admin':
          'المشرف الأخير: رقِّ عضوًا آخر إلى مشرف أولًا قبل المغادرة أو التنزيل.',
        'invalid-title': 'اذكر اسم مجموعة (80 حرفًا كحد أقصى).',
        'invalid-body': 'اكتب رسالة (500 حرف كحد أقصى).',
        'reply-target-invalid':
          'الرسالة المقتبسة لم تعد متاحة في هذه المحادثة.',
        'not-author': 'يمكنك تعديل أو حذف رسائلك الخاصة فقط.',
        'message-deleted': 'حُذفت هذه الرسالة أصلًا.',
        'own-message': 'لا يمكنك الإبلاغ عن رسالتك الخاصة.',
        'duplicate-report': 'لقد أبلغت عن هذه الرسالة أصلًا.',
        'invalid-report-reason':
          'اختر فئة إبلاغ صالحة (التفاصيل: 500 حرف كحد أقصى).',
        'community-group-not-found': 'مجموعة المجتمع غير موجودة.',
        'not-community-group-member':
          'يجب أن يكون كل المشاركين أعضاء نشطين في مجموعة المجتمع المرتبطة.',
        'too-few-participants': 'اختر مستلمَين على الأقل للمجموعة.',
      },
    },
    notifications: {
      title: 'الإشعارات',
      description:
        'إشعارات تجريبية: النظام والإعلانات والحساب والمجتمع والرسائل.',
      types: {
        system: 'النظام',
        announcement: 'الإعلانات',
        account: 'الحساب',
        community_reply: 'ردّ في المجتمع',
        community_reaction: 'تفاعل في المجتمع',
        group_post: 'منشور مجموعة',
        group_membership: 'الانضمام إلى مجموعة',
        moderation: 'إشراف',
        message: 'رسالة',
      },
      markRead: 'وضع علامة مقروءة',
      markAllRead: 'وضع علامة مقروءة للكل',
      unread: 'غير مقروءة',
      read: 'مقروءة',
      emptyTitle: 'لا توجد إشعارات',
      emptyText: 'لا يوجد إشعار مطابق للتصفية.',
      allRead: 'كل الإشعارات مقروءة.',
      localNote:
        'إشعارات تجريبية محلية: تبقى في هذا المتصفح فقط، دون إرسال حقيقي أو إشعارات دفع.',
      open: 'فتح',
      contentUnavailable: 'المحتوى غير متاح',
      contentUnavailableText:
        'المحتوى المرتبط بهذا الإشعار لم يعد ظاهرًا لك (حُذف أو أُخفي أو الوصول إليه مقيّد).',
      preferencesTitle: 'تفضيلات الإشعارات (تجريبي)',
      preferencesNote:
        'النوع المعطّل لا ينتج أي إشعار محلي. الحفظ فوري، في هذا المتصفح فقط.',
      preferencesLogin:
        'سجّل الدخول بحساب تجريبي لضبط تفضيلات الإشعارات الخاصة بك.',
      preferenceMessageNote:
        'رسائل جديدة من المراسلة الداخلية التجريبية. المحادثة الصامتة لا تنتج أي إشعار، حتى لو كان هذا النوع مفعّلًا.',
      producer: {
        replyToPostTitle: 'ردّ جديد على منشورك',
        replyToPostBody: 'علّق أحد الأعضاء على منشورك. افتحه لقراءة الردّ.',
        replyToCommentTitle: 'ردّ جديد على تعليقك',
        replyToCommentBody:
          'ردّ أحد الأعضاء على تعليقك. افتح المنشور لقراءة الردّ.',
        reactionTitle: 'تفاعل جديد على منشورك',
        reactionBody: 'تفاعل أحد الأعضاء مع منشورك. افتحه لعرضه.',
        groupPostTitle: 'منشور جديد في مجموعة {group}',
        groupPostBody: 'نشر أحد أعضاء المجموعة منشورًا. افتحه لقراءته.',
        moderationAuthorTitle: 'قرار إشراف يخصّك',
        moderationAuthorBody: '{decision} — السبب: {reason}',
        moderationDecisions: {
          kept: 'تم فحص المحتوى الخاص بك والإبقاء عليه.',
          hidden: 'تم إخفاء المحتوى الخاص بك.',
          removed: 'تم حذف المحتوى الخاص بك.',
          warned: 'تلقيت تنبيهًا من الإشراف.',
        },
        moderationReporterTitle: 'تم فحص بلاغك',
        moderationReporterBody: 'فحص الإشراف بلاغك. شكرًا لمساهمتك.',
        groupInviteTitle: 'دعوة للانضمام إلى مجموعة',
        groupInviteBody:
          'أنت مدعو للانضمام إلى مجموعة {group}. افتح المجموعة للقبول أو الرفض.',
        groupApprovedTitle: 'تمت الموافقة على طلب الانضمام',
        groupApprovedBody: 'تمت الموافقة على طلبك للانضمام إلى مجموعة {group}.',
        groupRefusedTitle: 'تم رفض طلب الانضمام',
        groupRefusedBody: 'تم رفض طلبك للانضمام إلى مجموعة {group}.',
        messagePrivateTitle: 'رسالة جديدة من {sender}',
        messageGroupTitle: 'رسالة جديدة من {sender} في {group}',
        messageBody:
          'تلقيت رسالة جديدة في المراسلة الداخلية التجريبية. افتح المحادثة لقراءتها.',
      },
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
      cleanMissing: 'إزالة العناصر غير المتاحة',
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
      quickLinks: 'روابط سريعة',
      viewAll: 'عرض الكل',
      demoStudents: 'طلبة تجريبيون',
      demoAnnouncements: 'إعلانات تجريبية',
      recentAudit: 'آخر الإجراءات على الدرجات',
      totalResults: 'درجات مدخلة',
      publishedResults: 'درجات منشورة',
      noAudit: 'لا توجد إجراءات مسجلة.',
      mySubjects: 'موادي (تجريبي)',
      noSubjectsYet: 'لا مواد منشورة حاليًا. ستظهر هنا بمجرد إدخالها من طرف الإدارة.',
      noTaughtSubjects: 'لا مادة مرتبطة بك بعد. اطلب الربط من الإدارة لنشر الموارد والامتحانات والدرجات.',
      workspace: 'مساحة عمل اليوم',
      pomodoroWidget: 'بومودورو',
      tasksWidget: 'مهام اليوم',
      notesWidget: 'ملاحظات أخيرة',
      flashcardsWidget: 'البطاقات التعليمية',
      calendarWidget: 'الرزنامة',
      progressWidget: 'التقدم حسب المصدر (تجريبي)',
      upcomingEvents: 'الفعاليات القادمة (تجريبي)',
      noEvents: 'لا توجد فعاليات قادمة.',
      studyMinutes: '{minutes} دقيقة عمل',
      recentNotes: 'ملاحظات أخيرة',
      noNotes: 'لا توجد ملاحظات بعد.',
      noDecks: 'لا توجد حزم بطاقات.',
      knownCards: '{known} من {total} بطاقات معروفة',
      decksCount: '{count} حزمة',
      notesCount: '{count} ملاحظة',
      dailyQuote: 'اقتباس اليوم',
      dailyQuoteNote: 'مثال على تحفيز — تجريبي.',
      dailyQuotes: [
        'كل مراجعة صغيرة مهمة: تقدّم خطوة بخطوة.',
        'الانتظام يتغلب على السرعة: راجع قليلًا كل يوم.',
        'الفهم أفضل من الحفظ: اسأل نفسك الأسئلة الصحيحة.',
        'فصلًا بعد فصل، تصبح المادة واضحة.',
        'أخطاء اليوم هي نجاحات الغد.',
        'راجع واختبر نفسك وأعد المحاولة: هكذا نتقدم.',
        'جهدك اليوم يهيّئ نتائج الغد.',
      ],
      upcomingEventsWidget: 'الفعاليات القادمة',
      startLearning: 'ابدأ التعلم',
      sessionsToday: '{count} جلسة اليوم',
      nextExam: 'الامتحان القادم',
      tasksInProgress: 'مهام جارية',
      tasksToFinish: '{count} للإنهاء',
      myProgress: 'المهام المنجزة',
      upcomingExams: 'الامتحانات القادمة',
      noExams: 'لا توجد امتحانات قادمة.',
      noExamScheduled: 'لا يوجد امتحان مبرمج',
      myCalendar: 'رزنامتي',
      quickResources: 'موارد سريعة',
      clubsWidget: 'النوادي والجمعيات',
      noClubs: 'لا توجد نوادٍ حاليًا.',
      heroGreeting: 'مرحبًا، {name} !',
      heroSubtitle:
        'مرحبًا بك في فضائك الطلابي FSTSBZ — « تعلّم اليوم، لتنجح غدًا. »',
      viewProfile: 'عرض ملفي',
      locationBadge: 'FSTSBZ سيدي بوزيد',
      subjectsCount: '{count} مادة',
      demoModeBadge: 'الوضع التجريبي — بيانات محاكاة',
      progressDefinition:
        'يُحسب كل مؤشر على حدة من البيانات التجريبية المحلية (بما فيها الأمثلة الافتراضية الأولى): لا توجد نسبة إجمالية مدمجة.',
      progressTasks: 'المهام: {done} من {total} منجزة',
      progressSessions: 'الجلسات المسجلة: {count} · {minutes} دقيقة إجمالًا',
      progressFlashcards:
        'البطاقات: {known} من {total} معروفة · {reviews} مراجعة مسجلة',
      progressNotes: 'ملاحظات المراجعة: {count}',
    },
    courses: {
      title: 'الدروس',
      description:
        'تصفح موارد الدروس حسب السنة والتخصص والسداسي والمادة، مع فصول تجريبية.',
      workspaceTitle: 'مساحة المادة',
      workspaceHint:
        'اعثر على الدروس والأعمال الموجهة والتطبيقية والامتحانات والتصحيحات التجريبية لهذه المادة، مرتبة حسب القسم.',
      backToCourses: 'العودة إلى الدروس',
      noSubject: 'المادة غير موجودة في العرض.',
      chaptersSection: 'الفصول',
      examsSection: 'الامتحانات والمواضيع',
      favouritesSection: 'مفضلتي في هذه المادة',
      noResourcesInSection: 'لا توجد موارد تجريبية في هذا القسم.',
      noExamsInSubject: 'لا توجد امتحانات تجريبية لهذه المادة.',
      noChaptersInSubject: 'لا توجد فصول تجريبية لهذه المادة.',
      noFavouritesInSubject: 'لا توجد عناصر مفضلة لهذه المادة.',
      resourcesCount: '{count} مورد',
      overviewTitle: 'كل المواد',
      overviewDescription:
        'تصفح كل المواد التجريبية مع تقدمها، ثم افتح مساحة كل مادة.',
      completionLabel: '{done} من {total} منجز — {percent}٪',
      noCompletionData: 'لا توجد بيانات تقدم لهذه المادة.',
      chaptersCount: '{count} فصل',
      examsCount: '{count} امتحان',
      searchPlaceholder: 'ابحث عن مادة…',
      tabs: {
        courses: 'الدروس',
        exams: 'الامتحانات',
        saved: 'المحفوظات',
      },
      continueChapter: 'متابعة الفصل',
      otherSubjects: 'مواد أخرى',
      correctionsSection: 'التصحيحات',
      correctionUnavailable: 'لا يوجد تصحيح حقيقي منشور',
      correctionNotice:
        'لا يوجد أي تصحيح حقيقي منشور في هذا العرض: عناصر التصحيح أمثلة افتراضية، بدون ملف قابل للتحميل وبدون قيمة رسمية. لن يظهر تصحيح هنا إلا بملف حقيقي وإذن بالنشر.',
      subjectLinks: 'روابط هذه المادة',
      viewSubjectDocuments: 'وثائق المادة',
      viewSubjectTimetable: 'جدول أوقات المادة',
      viewSubjectExams: 'امتحانات المادة',
      viewSubjectResources: 'موارد المادة',
    },
    notes: {
      title: 'ملاحظات المراجعة',
      description:
        'اكتب ملاحظات مراجعة شخصية مرتبطة بمادة أو فصل تجريبي. تبقى في متصفحك.',
      searchPlaceholder: 'ابحث عن ملاحظة…',
      add: 'ملاحظة جديدة',
      edit: 'تعديل الملاحظة',
      fields: {
        title: 'العنوان',
        content: 'المحتوى',
        subject: 'المادة',
        chapter: 'الفصل',
        createdAt: 'أُنشئت في',
        updatedAt: 'عُدّلت في',
      },
      emptyTitle: 'لا توجد ملاحظات',
      emptyText: 'أضف ملاحظة تجريبية أو عدّل البحث.',
      noSubject: 'بدون مادة',
      viewNote: 'فتح الملاحظة',
      backToNotes: 'العودة إلى الملاحظات',
      deleteNote: 'حذف الملاحظة',
      pin: 'تثبيت',
      unpin: 'إلغاء التثبيت',
      pinned: 'مثبتة',
      pinnedFilterLabel: 'العرض',
      pinnedFilters: { all: 'كل الملاحظات', pinned: 'المثبتة فقط' },
    },
    flashcards: {
      title: 'البطاقات التعليمية',
      description:
        'أنشئ حزم بطاقات مراجعة حسب المادة والفصل، ثم راجع في وضع الدراسة. يُحفظ التقدم محليًا.',
      searchPlaceholder: 'ابحث عن حزمة أو بطاقة…',
      addDeck: 'حزمة جديدة',
      editDeck: 'تعديل الحزمة',
      addCard: 'بطاقة جديدة',
      editCard: 'تعديل البطاقة',
      fields: {
        deckTitle: 'عنوان الحزمة',
        subject: 'المادة',
        chapter: 'الفصل',
        question: 'السؤال',
        answer: 'الإجابة',
      },
      decksTitle: 'الحزم',
      cardsTitle: 'بطاقات الحزمة',
      studyMode: 'وضع الدراسة',
      flip: 'قلب البطاقة',
      markKnown: 'أعرفها',
      markUnknown: 'تحتاج مراجعة',
      known: 'معروفة',
      unknown: 'تحتاج مراجعة',
      progressLabel: '{known} من {total} بطاقات معروفة',
      next: 'التالية',
      previous: 'السابقة',
      finish: 'إنهاء المراجعة',
      studyDone: 'انتهت المراجعة: {known} بطاقة معروفة من {total}.',
      restart: 'إعادة البدء',
      backToDecks: 'العودة إلى الحزم',
      noSubject: 'بدون مادة',
      emptyDecksTitle: 'لا توجد حزم',
      emptyDecksText: 'أنشئ حزمة تجريبية للبدء.',
      emptyCardsTitle: 'لا توجد بطاقات',
      emptyCardsText: 'أضف بطاقة إلى هذه الحزمة.',
      deleteDeck: 'حذف الحزمة',
      deleteCard: 'حذف البطاقة',
      shuffle: 'خلط البطاقات',
      shuffleOn: 'الخلط مفعّل',
      shuffleOff: 'الخلط معطّل',
      reviewsLabel: '{count} مراجعة مسجلة',
      studyQueueNote:
        'قائمة مراجعة بسيطة: البطاقة المعلّمة «تحتاج مراجعة» تعود في نهاية القائمة خلال هذه الجلسة. ليست تكرارًا متباعدًا مبرمجًا.',
      sessionReviews: '{count} إجابة في هذه الجلسة',
    },
    calendar: {
      title: 'الرزنامة',
      description:
        'عرض شهري أو أسبوعي أو يومي للفعاليات التجريبية: المواعيد النهائية وفعاليات النوادي ودورات امتحانات افتراضية.',
      views: {
        month: 'الشهر',
        week: 'الأسبوع',
        day: 'اليوم',
      },
      kinds: {
        exam: 'امتحان',
        deadline: 'موعد نهائي',
        event: 'فعالية',
        session: 'جلسة مراجعة',
      },
      sources: {
        exam: 'موضوع امتحان',
        task: 'مهمة',
        event: 'فعالية نادٍ',
        manual: 'فعالية تجريبية',
      },
      add: 'فعالية جديدة',
      edit: 'تعديل الفعالية',
      fields: {
        title: 'العنوان',
        description: 'الوصف',
        date: 'التاريخ',
        kind: 'النوع',
        location: 'المكان',
      },
      demoNote:
        'كل التواريخ أمثلة افتراضية للعرض التجريبي. لا يوجد أي تاريخ رسمي.',
      examDemoNote:
        'مثال على دورة امتحانات (تجريبي): ليس تاريخًا حقيقيًا.',
      upcomingTitle: 'القادمة',
      noEvents: 'لا توجد فعاليات تجريبية في هذه الفترة.',
      noEventsDay: 'لا توجد فعاليات في هذا اليوم.',
      today: 'اليوم',
      tomorrow: 'غدًا',
      inDays: 'بعد {days} يوم',
      previous: 'السابق',
      next: 'التالي',
      emptyTitle: 'لا توجد فعاليات',
      emptyText: 'أضف فعالية تجريبية أو غيّر الفترة.',
      derivedFrom: 'المصدر: {source}',
      officialEventsTitle: 'الفعاليات الجامعية',
      officialEventsNote:
        'تُنشر التواريخ الرسمية على صفحة فعاليات جامعة القيروان. الفعاليات المعروضة في هذه الرزنامة تبقى أمثلة تجريبية.',
      sourceFilterLabel: 'المصدر',
      derivedNote:
        'عنصر مشتق تلقائيًا: لا يمكن تعديله هنا، عدّله في وحدته الأصلية.',
      openPlanner: 'فتح مخطط الدراسة',
      openClubs: 'فتح النوادي',
    },
    services: {
      title: 'خدمات الطلبة',
      description:
        'معلومات عامة تجريبية حول خدمات الحرم الجامعي، مكمّلة ببيانات الاتصال الرسمية الموثّقة للكلية وروابط رسمية.',
      demoWarning:
        'معظم المحتوى تجريبي: الأمثلة الافتراضية موسومة بوضوح «تجريبي». فقط قسم «الاتصال الرسمي» وروابط هذه الصفحة تعرض معلومات رسمية موثّقة مع مصدرها.',
      sections: {
        admin: 'المعلومات الإدارية',
        calendar: 'الرزنامة الأكاديمية (مثال)',
        contacts: 'جهات اتصال مفيدة',
        library: 'المكتبة',
        guidance: 'التوجيه والمرافقة',
        faq: 'أسئلة شائعة',
      },
      adminText:
        'مثال على عرض الإجراءات الإدارية (التسجيل والشهادات وكشوف الدرجات): الخطوات الحقيقية تعتمد على الخدمات الرسمية للكلية ولا تُوصف هنا.',
      calendarText:
        'مثال على بنية رزنامة أكاديمية (السداسيات ودورات الامتحانات والعطل): التواريخ الحقيقية تنشرها الكلية. لا يوجد أي تاريخ معروض هنا رسميًا.',
      libraryText:
        'مثال على عرض مكتبة جامعية: فضاءات العمل وإعارة الوثائق وقواعد الاستعمال موصوفة على سبيل المثال فقط.',
      guidanceText:
        'مثال على المرافقة: التوجيه والتدريس بين الطلبة والمساعدة في البحث عن تدريب، موصوفة بشكل عام. لا يلتزم هذا العرض بأي خدمة حقيقية.',
      faqItems: [
        {
          question: 'هل هذه المعلومات رسمية؟',
          answer:
            'كل شيء تقريبًا مثال تجريبي، باستثناء قسم «الاتصال الرسمي» والروابط الرسمية في هذه الصفحة التي تعرض معلومات موثّقة مع مصدرها.',
        },
        {
          question: 'أين أجد التواريخ الرسمية للامتحانات؟',
          answer:
            'في العرض، التواريخ افتراضية. التواريخ الرسمية تُنشر على موقع الجامعة: انظر الروابط الرسمية في هذه الصفحة (الأخبار، الفعاليات).',
        },
        {
          question: 'كيف أتصل بخدمة ما؟',
          answer:
            'استخدم قسم «الاتصال الرسمي» في هذه الصفحة: العنوان والهاتف والفاكس الموثّقة للكلية.',
        },
      ],
      officialContactTitle: 'الاتصال الرسمي',
      officialContactIntro:
        'بيانات الاتصال الرسمية الموثّقة لكلية العلوم والتقنيات بسيدي بوزيد.',
      decreeText:
        'كلية العلوم والتقنيات بسيدي بوزيد مؤسسة تابعة لجامعة القيروان. أُحدثت بمقتضى المرسوم عدد 1645-2012 بتاريخ 04 سبتمبر 2012.',
      addressLabel: 'العنوان',
      emailLabel: 'البريد الإلكتروني (الجامعة)',
      phoneLabel: 'الهاتف',
      faxLabel: 'الفاكس',
      faxSourceNote:
        'الرقم منشور على الموقع الرسمي fstsbz.rnu.tn. مصدر آخر من جامعة القيروان يذكر رقمًا مختلفًا: الرقم المعروض هنا هو رقم الموقع الرسمي فقط.',
      deanLabel: 'المدير / العميد',
      secretaryLabel: 'الكاتبة العامة',
      officialLinksTitle: 'روابط رسمية مفيدة',
      officialLinksIntro:
        'روابط إلى الصفحات الرسمية للجامعة والكلية. كل رابط يبيّن مصدره.',
      careerIntro: 'مراكز المسار المهني والمنصات الرقمية: روابط رسمية.',
    },
  },
}
