import type { Dictionary } from "./es";

export const en: Dictionary = {
  simple: {
    settings: "Settings",
    addTask: "Add task",
    sound: "Sound",
    history: "History",
    immersive: "View background",
    skip: "Skip",
    taskPlaceholder: "Write a task",
    taskEmpty: "Add a task to track its time.",
  },
  workspace: {
    exitFocus: "Back to my space",
    taskLimit: "You've reached the limit of 500 tasks. Remove one to continue.",
    silence: "Silence",
    soundPlay: "Play ambience",
    soundPause: "Pause ambience",
  },
  meta: {
    title: "pomodoryzz — Your space to focus",
    description:
      "Free Pomodoro timer with nested tasks, real time tracking, daily streaks, ambient sound and a floating window. No account, no server: your data never leaves your browser.",
    ogAlt:
      "The pomodoryzz timer showing an ensō ink circle over an illustrated background",
  },

  brand: {
    name: "pomodoryzz",
    tagline: "One stroke. One task. One closed circle.",
  },

  nav: {
    timer: "Timer",
    features: "Features",
    method: "Method",
    install: "Install",
    faq: "FAQ",
    language: "Language",
    skipToTimer: "Skip to timer",
  },

  timer: {
    focus: "Focus",
    shortBreak: "Short break",
    longBreak: "Long break",
    focusKanji: "集中",
    shortBreakKanji: "小休",
    longBreakKanji: "大休",
    start: "Start",
    pause: "Pause",
    resume: "Resume",
    reset: "Reset",
    skip: "Skip phase",
    cycle: "Cycle",
    endsAt: "Ends at",
    working: "in progress",
    round: "Round",
    ariaProgress: "Current phase progress",
    ariaRemaining: "Time remaining",
  },

  tasks: {
    title: "Tasks",
    kanji: "作業",
    placeholder: "What are you focusing on?",
    subtaskPlaceholder: "Add subtask",
    add: "Add",
    empty: "No tasks yet. Write the first one and set it as your focus.",
    emptyHint:
      "While the timer runs, minutes are added to the focused task automatically.",
    focus: "Focus",
    unfocus: "Clear focus",
    focused: "Focused",
    addSubtask: "Add subtask",
    rename: "Rename",
    remove: "Delete",
    moveUp: "Move up",
    moveDown: "Move down",
    clearCompleted: "Clear completed",
    completed: "completed",
    total: "total",
    tracked: "tracked",
    ariaList: "Task list",
    maxDepth: "Cannot nest any deeper",
  },

  challenge: {
    title: "Today's challenge",
    kanji: "今日",
    goal: "Daily goal",
    pomodoros: "pomodoros",
    progress: "{done} of {goal}",
    reached: "Goal reached!",
    claim: "Claim seal",
    claimed: "Daily seal earned",
    remaining: "{count} more for today's seal",
    streak: "Streak",
    streakDays: "days",
    longestStreak: "Best streak",
    startStreak: "Complete a pomodoro to start your streak",
    todaySeals: "Today's seals",
  },

  stats: {
    title: "Statistics",
    kanji: "記録",
    today: "Today",
    week: "7 days",
    focusTime: "Focus time",
    sessions: "Sessions",
    shortBreaks: "Short breaks",
    longBreaks: "Long breaks",
    dailyAverage: "Daily average",
    noData: "No data yet. Complete your first pomodoro.",
    ariaChart: "Pomodoros completed over the last 7 days",
  },

  settings: {
    title: "Settings",
    kanji: "設定",
    open: "Open settings",
    close: "Close",
    durations: "Durations",
    focusMinutes: "Focus",
    shortBreakMinutes: "Short break",
    longBreakMinutes: "Long break",
    cycles: "Pomodoros before a long break",
    minutes: "min",
    behaviour: "Behaviour",
    autoStartBreaks: "Start breaks automatically",
    autoStartFocus: "Start focus automatically",
    alarm: "Sound when a phase ends",
    alarmVolume: "Alert volume",
    notifications: "System notifications",
    notificationsHint: "Your browser will ask for permission the first time",
    notificationsBlocked: "Permission denied in the browser",
    appearance: "Appearance",
    background: "Focus mode background",
    scrim: "Darken the background",
    showSeconds: "Show seconds",
    reducedMotion: "Reduce motion",
    dailyGoal: "Daily pomodoro goal",
    audio: "Ambient sound",
    ambience: "Track",
    ambienceNone: "No sound",
    ambienceVolume: "Ambience volume",
    data: "Data",
    dataHint:
      "Everything is stored in this browser. There is no server and no account: nothing leaves your device.",
    exportData: "Export my data",
    resetAll: "Delete all my data",
    resetConfirm:
      "This deletes tasks, history and settings. It cannot be undone.",
    resetConfirmAction: "Yes, delete everything",
    cancel: "Cancel",
  },

  background: {
    title: "Background",
    presets: "Scenes",
    custom: "Your photos",
    upload: "Upload image",
    uploadHint: "Up to {max} images · JPG, PNG or WebP · max {size} MB",
    remove: "Remove",
    privacy:
      "Your images are stored only in this browser and are never uploaded.",
    invalidType: "That file is not a valid image",
    tooLarge: "The image exceeds the maximum size",
    tooMany: "You have reached the image limit",
    processingError: "The image could not be processed",
    slotsUsed: "{used} of {max}",
  },

  pip: {
    open: "Floating window",
    close: "Close floating window",
    unsupported: "Your browser does not support the floating window",
    hint: "Keep the timer above everything else while you work",
  },

  landing: {
    heroTitle: "Focus that leaves a mark",
    heroSubtitle:
      "A Pomodoro timer with nested tasks, real time tracking, ambient sound and daily streaks. Every finished session stamps a seal. Free, no account needed.",
    heroCta: "Start focusing",
    heroSecondary: "See how it works",

    featuresEyebrow: "Features",
    featuresTitle: "Everything you need to hold the flow",
    features: [
      {
        kanji: "円",
        title: "The circle paints itself",
        body: "Progress is not a bar: it is an ink stroke that closes as the session ends. A complete ensō is a complete pomodoro.",
      },
      {
        kanji: "作",
        title: "Tasks that actually add up",
        body: "Nest subtasks under a project and focus one. Minutes accumulate on it and roll up to the project, so the real total is always there without you keeping count.",
      },
      {
        kanji: "印",
        title: "One seal per session",
        body: "Every pomodoro stamps a hanko seal on the day's scroll. Set a goal and earn the big seal when you hit it.",
      },
      {
        kanji: "火",
        title: "Daily streaks",
        body: "Show up each day and watch the chain grow. The streak survives until a whole day passes with no work.",
      },
      {
        kanji: "音",
        title: "Ambient sound",
        body: "Background tracks with their own volume, independent from the end-of-phase alert.",
      },
      {
        kanji: "景",
        title: "Your scene",
        body: "Pick an illustration or upload your own photos. They are optimised and kept only in your browser.",
      },
    ],

    methodEyebrow: "Method",
    methodTitle: "Four sprints and a real break",
    methodBody:
      "The Pomodoro Technique splits work into short, deliberate intervals: focus stays sharp and rest arrives without guilt.",
    steps: [
      {
        title: "Pick one task",
        body: "Just one. The thing you are doing right now.",
      },
      {
        title: "Focus for 25 min",
        body: "One pomodoro. No new tabs, no detours.",
      },
      {
        title: "Break for 5 min",
        body: "Actually get up. Pause the break if you must, but do not skip it.",
      },
      {
        title: "Repeat ×4",
        body: "After four pomodoros, take a longer 15 minute break.",
      },
    ],

    scienceEyebrow: "Why it works",
    scienceTitle: "Twenty minutes is the sweet spot",
    scienceBody:
      "The ability to hold attention on a single thing runs out at around twenty minutes. Drifting is natural; what restores the edge is a short, deliberate cut. The whole technique rests on that.",

    installEyebrow: "Install",
    installTitle: "Your focus, one click away",
    installBody:
      "Install it as an app: it opens in its own window, works offline and never goes through a store.",
    installSteps: [
      {
        title: "Open it in your browser",
        body: "Chrome, Edge or any Chromium browser on desktop.",
      },
      {
        title: "Hit install",
        body: "The icon shows up in the address bar.",
      },
      {
        title: "Open it anywhere",
        body: "It sits in your dock or taskbar like any other app.",
      },
    ],
    installFallback:
      "No icon? Open the browser menu and choose “Install app” or “Add to home screen”.",

    faqEyebrow: "FAQ",
    faqTitle: "Frequently asked questions",
    faq: [
      {
        q: "What is the Pomodoro Technique?",
        a: "A time management method created by Francesco Cirillo in the late eighties. You work in 25 minute intervals called pomodoros, each followed by a 5 minute break, with a long break every four rounds. This timer runs the whole cycle for you and counts every pomodoro you finish.",
      },
      {
        q: "Does the timer keep running if I switch tabs or close the browser?",
        a: "Yes. The countdown stores an end time anchored to the system clock rather than a counter that ticks down, so neither background tab throttling nor sleeping the machine can drift it. Close the page and come back and it resumes exactly where it was; if the session expired while you were away, it is credited anyway.",
      },
      {
        q: "Does it track how long I spend on each task?",
        a: "Yes. Mark a task as focused and the running timer's minutes are added to it automatically. The total rolls up to parent tasks, so a project shows the real sum of all its subtasks. Tracking is capped by the current session, so it can never over-count.",
      },
      {
        q: "Can I keep the timer on top of other windows?",
        a: "Yes, on Chromium browsers you can pop it out into a floating window that stays above everything else. It shows the live ring and time, and its button controls the real timer.",
      },
      {
        q: "Can I use my own background images?",
        a: "Yes. In Settings → Background you can upload your photos. They are resized on your own device and stored in the browser: they are never sent anywhere.",
      },
      {
        q: "Do I need an account? Where is my data stored?",
        a: "There is no account, signup or login, and no server either: tasks, streaks, settings and images live in your browser and sync across the tabs you have open. You can export or delete everything at any time from Settings.",
      },
      {
        q: "Is it free?",
        a: "Yes, and everything is included. There is no paid tier, no locked features, no ads and no analytics.",
      },
    ],
  },

  footer: {
    builtWith: "Made with ink and code",
    method: "Based on the Pomodoro Technique by Francesco Cirillo",
    source: "Source code",
    privacy: "No accounts, no server, no tracking",
  },

  common: {
    minutes: "min",
    hours: "h",
    seconds: "s",
    close: "Close",
    save: "Save",
    loading: "Loading…",
  },
};
