/*
 * English copy of the public site. The Turkish file (tr.ts) must have exactly the same
 * shape: A missing or extra key fails the type check. Values that depend on a number or
 * a name are functions.
 */

const WORDS = ['zero', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine'];

/** 3 -> "three", 14 -> "14": Zero through nine are spelled out in running text. */
const inWords = (count: number) => WORDS[count] ?? count.toLocaleString('en-US');

/** The same at the start of a text: "Three". */
const capital = (text: string) => text.charAt(0).toUpperCase() + text.slice(1);

const en = {
  layout: {
    topOfPage: 'Top of the page',
    skipToContent: 'Skip to main content',
  },

  nav: {
    home: 'Home',
    about: 'About',
    projects: 'Projects',
    posts: 'Posts',
    workshop: 'Workshop',
    ask: 'Ask me',
    contact: 'Contact',
    main: 'Main',
    menu: 'Navigation menu',
    admin: 'Admin',
    getInTouch: 'Get in touch',
  },

  language: { label: 'Language' },

  common: {
    /** A number in running text, as the language writes it there. */
    number: inWords,
    opensInNewTab: '(opens in a new tab)',
    /** A link was followed, and nothing answered. */
    offline: "Couldn't reach the site. Check your connection and try again.",
    close: 'Close',
    elsewhere: 'Elsewhere',
    backHome: 'Back home',
    allPosts: 'All posts',
    readAboutMe: 'Read about me',
    minutes: (count: number) => `${count} min`,
    minutesRead: (count: number) => `${count} min read`,
    read: 'read',
  },

  footer: {
    sounds: { label: 'Sounds', on: 'Turn sounds on', off: 'Turn sounds off' },
    motion: { label: 'Animations', on: 'Start animations', off: 'Stop animations' },
    sayHelloText: 'Open to new projects, questions, and good ideas.',
    rights: 'All rights reserved.',
    backToTop: 'Back to top',
    theme: { label: 'Theme', light: 'Light', dark: 'Dark', system: 'System' },
    cookieSettings: 'Cookie settings',
    feed: 'RSS feed',
    legal: 'Legal',
    columns: { pages: 'Pages', elsewhere: 'Elsewhere', site: 'Site' },
    /** How the site is made, from content/source.ts; `about` says what each part does here. */
    source: {
      title: 'This site is open source.',
      link: 'See its code on GitHub',
      parts: 'What it uses from Laravel',
      hint: 'Pick one to see what it does here.',
      code: 'See the code',
      about: {
        flexible: 'GitHub data is refreshed in the background.',
        pool: 'Repository images are fetched all at once.',
        queue: 'Contact messages are ready for a queue, but go out at once here.',
        limiter: 'Sign-in attempts are limited.',
        scope: 'Tells published posts from drafts.',
        fortify: 'The admin can be opened with a passkey.',
        wayfinder: 'Routes are typed in TypeScript.',
        pest: 'Every change goes through the tests.',
      },
    },
  },

  /** Shared parts of the legal pages; the documents themselves are in i18n/legal. */
  legal: {
    updated: 'Last updated',
    contents: 'On this page',
    summary: 'In short',
    summaryNote: 'A plain-language summary. The full text below is what applies.',
    cookieSettings: 'cookie settings',
    readAlso: 'Also read',
    questions: 'Questions?',
    questionsText: 'Write to me about anything on this page.',
  },

  /** Cookie banner and settings (components/site/cookie-consent.tsx). */
  cookies: {
    region: 'Cookie consent',
    title: 'A few cookies, no tracking',
    text: 'This site uses cookies to work and, if you allow it, to remember your theme. Visits are counted without cookies; no ads, and your data is never sold.',
    noTracking: 'No tracking · No ads',
    acceptAll: 'Accept all',
    rejectAll: 'Reject all',
    customize: 'Customize',
    save: 'Save choices',
    settingsTitle: 'Cookie settings',
    settingsText: 'Choose which cookies this site may set. You can change this at any time from the footer.',
    policyLink: 'Read the privacy policy',
    alwaysOn: 'Always on',
    on: 'On',
    off: 'Off',
    categories: {
      necessary: {
        title: 'Necessary',
        text: 'Keep the site secure and working: They protect forms from forged requests and remember this choice.',
      },
      preferences: {
        title: 'Preferences',
        text: "Remember your theme, sounds, and terminal look, and which statuses you've seen, between visits.",
      },
    },
  },

  // TODO: Replace the placeholder bio with your own, here and in tr.ts.
  profile: {
    lead: 'I build software for the web, mobile, games, and the desktop, from the database and API to the screen people use every day.',
    body: 'I care about accessibility, performance, and maintainable code, and I like owning a feature from the first idea to production.',
    role: 'Software developer',
    /** The home page's title after the name: what the owner builds, for search results. */
    headline: 'Web, mobile, game, and desktop developer',
    location: 'Istanbul, Turkey',
    focus: 'Rust and Go',
    /** The owner's city, as shown next to the clock. */
    city: 'Istanbul',
    aboutDescription:
      "I'm Medet Erdal, a software developer in Istanbul. Who I am, what I make for the web, mobile, games, and the desktop, and the tools I reach for.",
    focusAreas: [
      { label: 'Web', value: 'Sites and web apps that load fast and that anyone can use with ease.' },
      { label: 'Mobile', value: 'Apps for iOS and Android, published on the stores.' },
      { label: 'Games', value: 'Games that are fun to play, from the first idea to a playable build.' },
      { label: 'Desktop and tools', value: 'Desktop apps and small tools that take the drudge out of daily work.' },
      { label: '3D and CAD', value: 'Technical drawings and 3D models, designed to exact measurements.' },
    ],
    principles: [
      {
        title: 'Find the real question.',
        detail: 'Listen closely, make sense of the moving parts, and agree on what matters before making anything.',
      },
      {
        title: 'Make it feel inevitable.',
        detail: 'Give the idea a clear shape through considered design, useful technology, and a little restraint.',
      },
      {
        title: 'Refine until it feels right.',
        detail: 'Fine-tune interactions, remove friction, and care for the smallest details. Stay around after launch.',
      },
    ],
    stackGroups: {
      languages: 'Languages',
      frameworks: 'Frameworks',
      platform: 'Platform & data',
      tooling: 'Tooling',
    },
  },

  time: {
    yourTime: 'Your time',
    showMine: 'Show my own time',
    showOwner: (city: string) => `Show the time in ${city}`,
    sameTime: 'Same time as you',
    /** "3h ahead of you", "2h 30m behind you". */
    difference: (hours: number, minutes: number, ahead: boolean) =>
      `${[hours && `${hours}h`, minutes && `${minutes}m`].filter(Boolean).join(' ')} ${ahead ? 'ahead of' : 'behind'} you`,
    timeIn: (city: string) => `Time in ${city}`,
    localTimeIn: (city: string) => `Local time in ${city}`,
    // Off the desk, each status says when a message gets an answer.
    asleep: 'Asleep; your message is the first thing I read',
    /** On Saturday and Sunday mornings, when no message is read on waking up. */
    asleepWeekend: 'Asleep; I read your message on Monday',
    weekend: 'Weekend; write and I reply on Monday',
    atDesk: 'Probably at my desk',
    awayFromDesk: 'Off the clock; write and I reply first thing',
    workingHours: (start: string, end: string, city: string) =>
      `On weekdays, I usually work ${start} to ${end} ${city} time and reply within 24 hours.`,
    range: (start: string, end: string) => `${start} to ${end}`,
    weekdays: (city: string) => `Weekdays, ${city} time`,
  },

  hero: {
    status: 'Status',
    hours: 'Working hours',
    sections: 'On this page',
    /** The five cards under the heading (components/site/home/every-screen.tsx). */
    screens: { label: 'What I do', web: 'Web', mobile: 'Mobile', game: 'Games', desktop: 'Desktop', cad: '3D' },
    /**
     * Quotes, one after another (components/site/home/quotes.tsx); `mark` is the part that is
     * lit. Atatürk's are translated. Add only what has a known source.
     */
    quotes: {
      label: 'Quotes',
      previous: 'Previous quote',
      next: 'Next quote',
      pause: 'Pause the quotes',
      play: 'Play the quotes',
      go: (number: number) => `Quote ${number}`,
      lines: [
        {
          lead: 'The truest guide is',
          mark: 'knowledge and science.',
          author: 'Mustafa Kemal Atatürk',
          source: 'Samsun, September 22, 1924',
        },
        {
          lead: 'In a short time, we have done',
          mark: 'many great things.',
          author: 'Mustafa Kemal Atatürk',
          source: 'Tenth Anniversary Speech, October 29, 1933',
        },
        {
          lead: 'We can never consider what we have done',
          mark: 'to be enough.',
          author: 'Mustafa Kemal Atatürk',
          source: 'Tenth Anniversary Speech, October 29, 1933',
        },
        {
          lead: 'The Republic asks of you generations free in thought,',
          mark: 'conscience, and learning.',
          author: 'Mustafa Kemal Atatürk',
          source: 'To teachers, Ankara, August 25, 1924',
        },
      ],
    },
    eyebrow: 'From idea to product, on every screen.',
    // The end of `eyebrow` that is lit; the five cards below show it (components/site/home/hero.tsx).
    mark: 'on every screen.',
    greeting: "Hi, I'm",
    intro: 'I build software for the web, mobile, games, and the desktop, and make CAD drawings and 3D models.',
    /** Follows `intro`, and is lit as the end of the heading is. */
    introEnd: 'From the first sketch to the finished thing, all in one pair of hands.',
    talkProject: "Let's talk about your project",
    seeProducts: 'See my products',
    /** On the owner's birthday only (components/site/home/birthday.tsx). */
    birthday: "It's my birthday today!",
    celebrate: 'Throw confetti',
  },

  aboutSection: {
    title: 'Building the web, end to end.',
    years: (count: number) => `${count}+ years`,
    description: (years: number) =>
      `I've been building software for over ${years} years. I carry an idea's design, back end, and release myself, and whatever the screen, I like making things that stay simple and last.`,
    foundation: 'Behind the software: the API, the database, the servers, and the release pipeline.',
    whatIDo: 'What I do',
  },

  /** /projects and the home page's projects section (pages/site/projects.tsx). */
  projects: {
    title: "Things I've made.",
    description: 'Products I run, and the code I keep in the open.',
    /** For search results and link previews; `description` is what the page itself says. */
    metaDescription:
      'The products Medet Erdal runs, among them Settiny, Defter, and Alpine, along with apps for macOS and open source projects on GitHub.',
    homeTitle: 'My own products. My best reference.',
    homeDescription: 'The products I run, and the code I share on GitHub.',
    products: 'Products',
    productsText: 'Built and run by me.',
    productsDetail: 'Websites, apps, themes, and a developer tool: some live, some on the way.',
    openSource: 'Open source',
    /** Names the row of links to the products and the repositories, for screen readers. */
    jump: 'Jump to a project',
    openSourceText: 'My public repositories on GitHub, most recently updated first.',
    openSourceTitle: 'Code I keep in the open.',
    openSourceDetail: 'My public repositories on GitHub: two highlights, then the rest by latest update.',
    live: 'Live',
    soon: 'Coming soon',
    kinds: { website: 'Website', app: 'App', theme: 'Theme', package: 'Package', repository: 'Repository' },
    visit: 'Visit site',
    onGitHub: 'View on GitHub',
    onMyBBMods: 'View on MyBB Mods',
    /** The terminal on Solo's card (components/site/projects/solo-check.tsx), for screen readers. */
    soloCheck:
      'Solo checks a commit in a terminal: The files pass, the message "feat: add a dark theme." is refused for its period and its article, and the commit goes through once both are gone.',
    tryAven: 'Try Aven',
    onMarketplace: 'Install in VS Code',
    /** A button to the same product for other software ("Flarum 2 version"). */
    siblingOf: (platform: string) => `${platform} version`,
    buy: (edition: string, platform?: string) => (platform ? `Buy ${edition} for ${platform}` : `Buy ${edition}`),
    /** The button to the email that asks for an edition without a checkout. */
    askForPro: (platform: string) => `Ask for Pro for ${platform}`,
    download: 'Download',
    downloadSoon: 'Not out yet',
    visitSoon: 'Not open yet',
    allProjects: 'All projects',
    readStory: 'Read the story',
    allOnGitHub: 'All on GitHub',
    noDescription: 'No description yet.',
    updated: 'Updated',
    language: 'Language',
    stars: (count: number) => (count === 1 ? 'One star' : `${capital(inWords(count))} stars`),
    activity: {
      total: (count: string) => `${count} contributions in the last year`,
      day: (count: number, date: string) =>
        count === 0
          ? `No contributions on ${date}`
          : `${capital(inWords(count))} ${count === 1 ? 'contribution' : 'contributions'} on ${date}`,
      label: (count: string) => `GitHub contribution calendar: ${count} contributions in the last year`,
      weekdays: ['Mon', 'Wed', 'Fri'],
      less: 'Less',
      more: 'More',
    },
    emptyTitle: "GitHub couldn't be reached just now.",
    emptyDetail: 'The repositories are all on GitHub in the meantime.',
    version: (version: string) => `Version ${version}`,
    /** Settiny's figures and its eDPI piece, on its story page (pages/site/products/settiny.tsx). */
    settiny: {
      browsePlayers: 'Browse players',
      /**
       * Figures from settiny.com's own pages (December 2026).
       * Rounded down, so they stay true as the site grows; update them now and then.
       */
      stats: [
        { value: '1,200+', label: 'player profiles' },
        { value: '15+', label: 'games in the sensitivity converter' },
        { value: '11', label: 'languages' },
      ],
      calculator: {
        title: 'A taste: your eDPI',
        text: 'eDPI is the number Settiny compares players by. Enter your own values and see how far your mouse travels for a full turn in CS2.',
        dpi: 'Mouse DPI',
        sensitivity: 'In-game sensitivity',
        edpi: 'eDPI',
        cm360: 'cm/360°',
        moreTools: 'More tools on Settiny',
      },
    },
    /** `short` is the one sentence on the home page; `summary` is for /projects. */
    items: {
      settiny: {
        short: 'Brings the settings, crosshairs, and gear of professional players together.',
        summary:
          'The settings, crosshairs, and gear of the pros in Counter-Strike 2, VALORANT, and other shooters, with a profile of your own, a community forum, and a team finder, in 11 languages.',
        tags: ['Esports', 'Game settings', 'Community'],
      },
      defter: {
        short: 'Brings CRM, bookkeeping, and stock together in one panel for small businesses.',
        summary:
          "CRM, bookkeeping, and stock for small businesses in one panel: customers, quotes, invoices, and what's in the warehouse. Free during the beta; sending e-Invoice, e-Archive, and e-Despatch documents starts with the launch.",
        tags: ['CRM', 'Bookkeeping', 'Stock'],
      },
      alpine: {
        short: 'Gives MyBB and Flarum forums a modern theme, free of charge.',
        summary:
          'A modern, all-in-one theme for MyBB\u00a01.8 and Flarum\u00a02: every page redesigned, light and dark mode, a phone-friendly layout, and community features built in. Free, with more in the Pro editions.',
        tags: ['MyBB', 'Flarum', 'Dark mode'],
      },
      verim: {
        short: 'Keeps the crops, yields, and costs of your fields in one digital ledger.',
        summary:
          'A digital ledger for farm fields: fields taken from the land registry by block and parcel, crop history and yield per season, every job with its inputs and cost, shared with your team.',
        tags: ['Farming', 'Land registry', 'Cost tracking'],
      },
      zipure: {
        short: 'Clears macOS and Windows clutter out of ZIP archives on your Mac.',
        summary:
          'A Mac app that clears `__MACOSX`, `.DS_Store`, `Thumbs.db`, and other macOS and Windows clutter out of ZIP archives: It recompresses nothing, never touches the original, and verifies every result.',
        tags: ['macOS', 'Swift', 'SwiftUI'],
      },
      netwend: {
        short: 'Measures and explains network latency and loss on macOS and Windows.',
        summary:
          'Network diagnostics for macOS and Windows: latency, jitter, loss, bufferbloat, the route, and DNS, measured and explained, with Cloudflare WARP or a local proxy for chosen apps or the whole computer.',
        tags: ['Rust', 'Tauri', 'Network diagnostics'],
      },
      solo: {
        short: 'Catches bad commit messages and leaked keys before they get into Git.',
        summary:
          'Git hooks, commit message rules, and staged file checks in one package with one config file: It catches badly written messages, leaked keys, and conflict markers before they are committed. This site uses it too.',
        tags: ['Git', 'npm', 'JavaScript'],
      },
      aven: {
        short: 'Brings a quiet aqua theme to Apple Terminal and VS Code.',
        summary:
          'A quiet aqua theme for Apple Terminal and VS Code, with light and dark modes. In Terminal the colors come with a simple zsh prompt and short Git commands, and the look changes together with macOS. Free and open source.',
        tags: ['Terminal', 'VS Code', 'Dark mode'],
      },
    },
  },

  /** Welcome pages, one per platform bio (pages/site/welcome.tsx, App\Enums\WelcomePlatform). */
  welcome: {
    title: (name: string) => `Welcome, I'm ${name}.`,
    intro: 'I design and build products for the web, mobile, games, and the desktop.',
    below: {
      posts: 'Below are my latest posts, my products, and the quickest way to write to me.',
      products: 'Below are my products, my latest posts, and the quickest way to write to me.',
      code: 'Below are my GitHub contributions of the last year, my products, and the quickest way to write to me.',
    },
    from: {
      x: 'From X',
      threads: 'From Threads',
      bluesky: 'From Bluesky',
      instagram: 'From Instagram',
      github: 'From GitHub',
    },
    now: "What I'm working on",
    post: {
      pinned: 'Pinned',
      time: 'now',
      minutes: (count: number) => `${count}m`,
      follow: 'Follow',
      text: "You clicked the link in my bio, welcome! Here you'll find what I make, what I've written lately, and how to reach me. If you have an idea in mind, write below; I read every message myself.",
      like: 'Like',
      star: 'Star',
      thanks: 'Thanks!',
      clock: (city: string, time: string) => `${time} in ${city}`,
    },
    updated: (date: string) => `Updated ${date}`,
    write: 'Write to me',
    products: 'See my products',
    activity: {
      eyebrow: 'GitHub',
      title: 'The code I wrote in the last year.',
      description: 'Each square is a day: The more it stands out, the more I contributed that day.',
    },
  },

  /** Product story pages (resources/js/pages/site/products). */
  productPages: {
    back: 'All projects',
    next: 'Next story',
    settiny: {
      eyebrow: 'Product story',
      title: "The pros' settings, in one place.",
      lead: 'Settiny keeps the settings and gear of esports players together. With 2.0 it opened up to everyone: Set up a profile of your own, ask the community, find a team, carry your settings from one game to another. I make it on my own, from the idea and the design to the code and the server.',
      description:
        "The story of Settiny: pro players' settings and gear, the player profiles, community, and team finder of 2.x, and a move that lost no address on the way.",
      figuresLabel: 'In figures',
      problem: {
        label: 'The problem',
        title: 'Settings were scattered everywhere.',
        text: "To learn a pro's sensitivity or crosshair, you went through videos, stream recordings, and forum threads one by one, and still couldn't tell whether the value you found was current.",
      },
      solution: {
        label: 'The answer',
        title: 'One page for every player.',
        text: "Settiny shows each player's sensitivity, crosshair code, video settings, and gear on one page, with the date of the last update. Put two players side by side, or copy a crosshair code in one click.",
      },
      release: {
        eyebrow: 'Version 2.5',
        title: 'From watching to playing.',
        description:
          'Version 1.x showed the pros. With 2.0, everyone who comes to the site can have a place of their own.',
        items: [
          {
            title: 'Your player profile',
            text: "Your settings in seven games and your gear, laid out like the pros' pages.",
          },
          {
            title: 'Community and team finder',
            text: 'A forum to talk settings; ads of teams looking for players and players looking for a team.',
          },
          {
            title: 'Eleven languages',
            text: 'English and Turkish, plus German, French, Spanish, Portuguese, Polish, Russian, Ukrainian, Azerbaijani, and Japanese.',
          },
          { title: 'A safe account', text: 'Sign-in with a passkey, and two-factor authentication.' },
        ],
      },
      craft: {
        eyebrow: 'How I built it',
        title: 'Without losing an address.',
        description:
          'Version 2.0 runs on a new server, on a new database. Every page Google knew and every link people had shared had to keep working after the move.',
        items: [
          'Every address of 1.x either opens or moves for good (301) to its new counterpart. I checked that with a command that opens every page in turn.',
          'The data moved from MySQL to PostgreSQL with a command that counts the rows on both sides and compares them.',
          'The move was rehearsed first on a copy of the live data. The old server was left untouched, ready as the way back.',
          'The same code runs on MySQL and on PostgreSQL; the tests pass on both.',
        ],
        stackLabel: 'Built with',
      },
    },
    alpine: {
      eyebrow: 'Product story',
      title: "Today's look for MyBB and Flarum forums.",
      /** The button to the showcase page, where the theme slides over the software's own look. */
      compare: (platform: string) => `Compare with standard ${platform}`,
      lead: 'Alpine is an all-in-one theme for forums: made for MyBB\u00a01.8, and now on Flarum\u00a02 too. It redesigns every page of the forum, works in light and dark mode, and feels at home on a phone. The community features members expect today come built in. Free, with more in the Pro editions.',
      description:
        'The story of Alpine: a theme for MyBB 1.8 and Flarum 2 with every page redesigned, light and dark mode, and a phone-friendly layout, free with Pro editions.',
      figuresLabel: 'In figures',
      figures: [
        { value: '2', label: 'forum platforms: MyBB\u00a01.8 and Flarum\u00a02' },
        { value: '3.0', label: 'MyBB version, December 2026' },
        { value: '1.0', label: 'Flarum version, December 2026' },
        { value: '14 days', label: 'free Pro Max trial on MyBB' },
      ],
      problem: {
        label: 'The problem',
        title: "MyBB's look stood still.",
        text: 'MyBB is solid, free forum software, but the default theme of 1.8 is hard to use on a phone. For notifications, reactions, or dark mode, forum owners hunted for separate plugins and tried to make them fit together.',
      },
      solution: {
        label: 'The answer',
        title: 'One install, one consistent forum.',
        text: 'Alpine comes as a theme and a plugin that work together. From forum lists to private messages, from profiles to moderation tools, every page speaks the same design language, with the features members expect inside.',
      },
      /** The forum's index at the top of the page, light and dark on the two sides of a handle. */
      split: {
        alt: 'The forum index with Alpine, light on the left of a handle and dark on the right',
        label: 'Compare light and dark mode',
        value: (light: number) => `${light}% light, ${100 - light}% dark`,
      },
      gallery: {
        eyebrow: 'Screens',
        title: 'Light, dark, on every screen.',
        description: 'The theme itself, on a test forum set up with sample members and threads.',
        light: 'The forum index with Alpine in light mode: the latest threads and the categories',
        phone: 'Dark mode on a phone, with the navigation bar at the bottom',
      },
      editions: {
        eyebrow: 'MyBB editions',
        title: 'Start free, grow when you need to.',
        description:
          'On MyBB the theme is free. Pro and Pro Max are unlocked with a license key from the Admin CP, and a 14-day Pro Max trial can be started once per board.',
        free: 'Free',
        tiers: [
          {
            name: 'Free',
            items: [
              'The whole theme, light and dark mode',
              'A navigation bar for phones',
              'Latest threads',
              'Cookie consent',
            ],
          },
          { name: 'Pro', items: ['Notifications', 'Emoji reactions', 'Solved threads', '@mentions', 'Activity feed'] },
          {
            name: 'Pro Max',
            items: [
              'Brand colors',
              'Profile hover cards',
              'Installable web app',
              'Badges and top members',
              'Blog',
              'Search and sharing tags',
            ],
          },
        ],
      },
      craft: {
        eyebrow: 'How I built it',
        title: 'Hundreds of templates, one design language.',
        description:
          'MyBB builds its pages from hundreds of templates, and plugins bring their own. Alpine had to tie them all to one look.',
        items: [
          'Every color is a CSS variable: A forum owner can recolor the whole theme from one stylesheet, without rebuilding it.',
          "A compatibility layer that answers MyBB's own markup makes plugins' pages match the theme too, in light and dark mode.",
          'Accessibility was planned from the start: one main heading per page, labeled fields, keyboard focus always visible, and respect for the **Reduce motion** setting.',
          "License keys are checked on the forum's own server; nothing is sent anywhere.",
          "The Flarum version isn't a port of the MyBB code: It's an extension written for Flarum\u00a02 from the start, carrying the same design language and features over.",
        ],
        stackLabel: 'Built with',
      },
      customize: {
        title: 'Change its colors from one file.',
        text: "On MyBB, `alpine-custom.css` in the Admin CP loads after the theme's styles; a few lines like these are enough, with no rebuild. On Flarum, **Admin → Appearance → Custom Styles** does the same.",
      },
      flarum: {
        eyebrow: 'Flarum 2',
        title: 'The same theme, now on Flarum.',
        description:
          'Alpine for Flarum brings the same look to Flarum\u00a02: every page redesigned, light and dark mode, a phone layout with a bottom tab bar. Free, with more in Pro. It installs with Composer, and its code is on GitHub.',
        shot: 'The forum index with Alpine for Flarum in light mode: a welcome area, tags, and the discussion list',
        phone: 'Dark mode on a phone, with the tab bar at the bottom',
        tiers: [
          {
            name: 'Free',
            items: [
              'The whole theme, light and dark mode',
              'A bottom tab bar on phones',
              "The author's column beside each post",
              'Drafts, spoiler blocks, and callout blocks',
              'Recent replies and related discussions',
            ],
          },
          {
            name: 'Pro',
            items: [
              'Accent colors and header patterns',
              'Announcement bar and homepage hero',
              'Reactions, best answer, view counts',
              'Members page, levels, profile hover cards',
              'Table of contents and reading progress',
            ],
          },
        ],
      },
    },
  },

  posts: {
    quote: {
      label: 'Quote selection',
      copyLink: 'Copy link',
      copied: 'Copied',
      onX: 'Quote on X',
    },
    tab: {
      left: (minutes: number) => `${minutes} min left`,
      paused: 'Half read...',
      welcome: 'Welcome back',
      finished: 'All done. Thanks for reading.',
    },
    pagination: {
      label: 'Pages of posts',
      of: 'of',
      previous: 'Previous',
      next: 'Next',
      page: (number: number) => `Page ${number}`,
    },
    title: 'Things I keep thinking about.',
    description: 'A few short notes on making, noticing, and finding a clearer way through.',
    emptyTitle: 'No posts found.',
    emptyDetail: 'They may be hiding, procrastinating, or stuck in draft purgatory.',
    listTitle: 'All posts',
    breadcrumb: 'Breadcrumb',
    postCode: 'Post code',
    morePosts: 'More posts',
    newer: 'Newer post',
    older: 'Older post',
    published: 'Published',
    updated: 'Updated',
    latest: 'Latest',
    readPost: 'Read post',
    comments: (count: number) => (count === 1 ? 'One comment' : `${capital(inWords(count))} comments`),
    search: {
      label: 'Search the titles and descriptions of posts',
      placeholder: 'Search titles and descriptions...',
      clear: 'Clear search',
      results: (count: number, total: number) => `${count} of ${total}`,
      emptyTitle: (query: string) => `No title or description contains "${query}".`,
      emptyText: 'Try a shorter or different word.',
    },
    sort: { label: 'Sort', newest: 'Newest', oldest: 'Oldest' },
    readingTime: 'Reading time',
    author: 'Author',
    onThisPage: 'On this page',
    openContents: (section: string) => `${section}, open contents`,
    aboutPost: 'About this post',
    subscribe: {
      title: 'Never miss a post',
      text: 'New posts land in your RSS reader as soon as they are out. No email, no tracking.',
      action: 'Subscribe via RSS',
    },
    copyLink: 'Copy link',
    linkCopied: 'Link copied',
    copyFailed: "Couldn't copy. Your browser may not allow it.",
    copyCode: 'Copy code',
    codeRegion: (language: string) => `Code: ${language}`,
    tableRegion: 'Table',
    codeCopied: 'Copied',
    readingProgress: 'Reading progress',
    jumpToComments: 'Jump to comments',
    writtenBy: 'Written by',
    share: {
      label: 'Share',
      title: 'Share this post',
      on: (name: string) => `Share on ${name}`,
      email: 'Email',
      native: 'Share...',
      emailBody: (title: string, url: string) => `${title}\n\n${url}`,
    },
    rail: {
      remaining: (minutes: number) => `~${minutes} min left`,
      done: 'Done. Thanks for reading!',
      notStarted: 'Not started yet',
    },
    reads: (count: number, formatted: string) =>
      count < 10 ? `${inWords(count)} ${count === 1 ? 'read' : 'reads'}` : `${formatted} reads`,
  },

  /** Comments under a post (components/site/comments.tsx). */
  comments: {
    title: 'Comments',
    count: (count: number) => (count === 1 ? 'One comment' : `${capital(inWords(count))} comments`),
    emptyTitle: 'No comments yet.',
    emptyText: 'Questions, corrections, and second opinions are all welcome.',
    failed: "The comments couldn't be shown. Reload the page to try again.",
    author: 'Author',
    reply: 'Reply',
    replyTo: (name: string) => `Reply to ${name}`,
    cancel: 'Cancel',
    form: {
      title: 'Leave a comment',
      replyTitle: (name: string) => `Replying to ${name}`,
      name: 'Name',
      email: 'Email',
      emailHint: 'Never shown. Only used if I need to answer in private.',
      body: 'Comment',
      bodyPlaceholder: 'A thought, a question, or a correction...',
      submit: 'Send comment',
      submitReply: 'Send reply',
      sending: 'Sending...',
      characters: (count: number, max: number) => `${count.toLocaleString('en-US')} / ${max.toLocaleString('en-US')}`,
      notice:
        'Comments appear after review. Sending one means you agree to the {terms}; the {privacy} explains how your data is handled.',
    },
    errors: {
      name: 'Enter your name (up to 80 characters).',
      email: 'Enter a valid email address.',
      body: (max: number) => `Write a comment of 2 to ${max.toLocaleString('en-US')} characters.`,
      parent:
        'The comment you replied to is no longer here. What you wrote is still in the form; you can send it as a comment of its own.',
      throttled: "That's a lot of comments in a short time. Please try again a little later.",
      unreachable: "The site couldn't be reached. What you wrote is still here; check your connection and try again.",
      unexpected: "Your comment couldn't be sent. What you wrote is still here; try again in a little while.",
    },
    sent: {
      title: 'Thanks, your comment is in.',
      text: 'It will appear here once it has been reviewed.',
      again: 'Write another',
      close: 'Close',
    },
  },

  approach: {
    label: 'Approach',
    titleStart: 'Thought first.',
    titleEnd: 'Craft always.',
    description: "A clear process makes room for good surprises. Here's how I like to get there.",
  },

  contact: {
    title: 'Have a good one in mind?',
    description: "Web, mobile, a game, or something else. Let's talk about your project and see if we're a good fit.",
    availabilityAway: 'Away from my desk, still open to new projects',
    availabilityAsleep: 'Asleep right now, your message is the first thing I read in the morning',
    availabilityAsleepWeekend: 'Asleep right now, your message is the first thing I read on Monday',
    availabilityWeekend: "It's the weekend; your message is the first thing I read on Monday",
    availability: 'Available for new projects',
    replyTime: 'On weekdays, I usually reply within 24 hours.',
    emailSubject: 'Project inquiry',
    getInTouch: 'Get in touch',
    copyEmail: 'Copy email',
    copyAddress: 'Copy address',
    copied: 'Copied',
    copiedMessage: 'Email address copied to clipboard',
    copyError: "Couldn't copy the email address. Use the email link instead.",
    startEmail: 'Start an email',
    replyTimeLabel: 'Reply time',
    replyWithin: 'Usually 24 hours',
    /** The same without a label beside it, in the chip on /contact. */
    replyChip: 'Reply in ~24 hours',
    workingHoursLabel: 'Working hours',
    /** The form on /contact (components/site/contact-form.tsx). */
    form: {
      eyebrow: 'Message',
      title: 'Tell me in a few lines.',
      description: 'Fill in the form, and my reply comes to your inbox.',
      topic: 'What do you want to build?',
      topics: {
        web: 'Web',
        mobile: 'Mobile app',
        game: 'Game',
        desktop: 'Desktop',
        cad: '3D and CAD',
        other: 'Something else',
      },
      name: 'Your name',
      email: 'Email',
      emailHint: 'My reply goes to this address.',
      message: 'Your message',
      messagePlaceholder: 'What you want to build, when it needs to be ready, examples if you have any...',
      characters: (count: number, max: number) => `${count.toLocaleString('en-US')}/${max.toLocaleString('en-US')}`,
      notice: "Your message reaches me only as an email; the site doesn't keep it. Details in the {privacy}.",
      submit: 'Send',
      sending: 'Sending...',
      sentTitle: 'Your message is in.',
      sentText: 'On weekdays, I usually reply by email within 24 hours.',
      again: 'Write another message',
      sentThanks: (name: string) => (name ? `Thank you, ${name}!` : 'Thank you!'),
      ready: 'Ready to send',
      left: (count: number) => (count === 1 ? 'One step left' : `${capital(inWords(count))} steps left`),
      /** Buttons under the message, each starting a line of it. */
      starters: [
        { label: 'What you want', line: 'What I want to build: ' },
        { label: 'By when', line: 'It needs to be ready by: ' },
        { label: 'Examples', line: 'Examples I like: ' },
      ],
      whatsappLabel: 'Quicker',
      whatsappText: 'For a short question, you can also write on WhatsApp.',
      whatsapp: 'Write on WhatsApp',
      errors: {
        name: 'Enter your name.',
        email: 'Enter a valid email address.',
        topic: 'Pick a topic.',
        message: (min: number, max: number) =>
          `Your message needs ${min} to ${max.toLocaleString('en-US')} characters.`,
        started: 'Finish the line you started.',
        throttled: 'That was a little fast. Could you try again a little later?',
        failed: (email: string) => `Your message couldn't be sent just now. Could you write to ${email} directly?`,
        /** No answer from the server, then one that wasn't expected. */
        unreachable: "The site couldn't be reached. What you wrote is still here; check your connection and try again.",
        unexpected: (email: string) =>
          `Your message couldn't be sent. What you wrote is still here; try again, or write to ${email}.`,
        retry: 'Try again',
        whatsapp: "WhatsApp couldn't be opened. Check your connection and try again.",
      },
    },
    page: {
      emailEyebrow: 'Email',
      emailTitle: 'Email is the quickest way.',
      emailDescription: 'I read and answer every message myself.',
      addressLabel: 'Address',
      includeLabel: 'Helpful to include',
      statusLabel: 'Right now',
      processEyebrow: 'Process',
      processTitle: 'How it goes.',
      processDescription: 'It starts with an email; we work out the rest together.',
      steps: [
        {
          title: 'Write',
          text: 'Tell me about the project, the goal, and the timeline you have in mind, in a few sentences.',
        },
        { title: 'Talk', text: 'On weekdays, I usually reply within 24 hours; if it helps, we set up a short call.' },
        {
          title: 'Start',
          text: 'Once scope and timeline are clear, I get to work, and you hear from me at every step.',
        },
      ],
      elsewhereEyebrow: 'Elsewhere',
      elsewhereTitle: 'Find me elsewhere.',
    },
  },

  /** The question page (pages/site/ask.tsx, components/site/ask). */
  workshop: {
    title: 'Workshop.',
    /** On the card of a product that isn't out yet, on /projects. */
    follow: 'See in the workshop',
    description: "Everything I make starts out as an idea. Here's how far each one has come.",
    road: {
      label: 'The road of the projects',
      next: 'The next idea',
      /** Under a project's name: leads to the form. */
      tellMe: 'Let me know',
      stops: {
        idea: { name: 'Idea', text: 'On paper' },
        design: { name: 'Design', text: 'What will it be like?' },
        build: { name: 'Build', text: 'On the bench' },
        polish: { name: 'Polish', text: 'Almost there' },
        live: { name: 'Live', text: 'Out, and still growing' },
      },
    },
    journal: {
      title: 'Workshop journal',
      text: "Short notes: What's done, and what has changed?",
      empty: "The first note is on its way. When something is finished or changes, I'll write it here.",
    },
    form: {
      title: "Want to hear when it's out?",
      /** Must stay true of Admin\AnnounceReleaseController. */
      text: "Pick a project, leave your address, and confirm it with the link you get by email. I'll write once when it's out, and then delete your address.",
      project: 'Which project?',
      email: 'Your email address',
      submit: 'Tell me',
      sending: 'Sending...',
      sent: (project: string) =>
        `One step left: Open the link in the email you get and confirm it, and you'll hear when ${project} is out. If it doesn't come, look in your spam folder too.`,
      /** After the link in the email: first the question, then what came of it. */
      confirm: (project: string) => `Shall I email you when ${project} is out?`,
      confirmButton: 'Yes, tell me',
      confirmed: (project: string) => `Done. I'll write to you when ${project} is out.`,
      expired: "This link no longer works. Leave your address again, and I'll send you a new one.",
      notice: "Your address isn't used for anything else. Details are in the {privacy}.",
      errors: {
        email: 'Enter a valid email address.',
        project: 'The project you picked no longer has a list. You can pick another one.',
        throttled: 'That was a little fast. Could you try again in a while?',
        unreachable: "The site couldn't be reached. Check your connection and try again.",
        unexpected: "Your address didn't arrive. Try again in a moment.",
      },
    },
  },

  ask: {
    title: 'Ask me anything.',
    description:
      "Whatever you're curious about: short or long, easy or hard. You don't need the right moment or the right words.",
    /** Under the title; each must stay true of what the site does. */
    promises: ['No name needed', 'Only I read it at first', 'It can stay off the site'],
    anonymous: 'Anonymous',
    form: {
      title: "What's on your mind?",
      body: 'Your question',
      placeholder: "I've always wondered...",
      idea: 'Give me an idea',
      /** Questions for those who don't know where to begin. */
      ideas: [
        'How did you get into software?',
        "What do you do when you're stuck?",
        'What would you learn first if you started over today?',
        'Did you ever think about quitting?',
        "What's the hardest part of shipping a product alone?",
        'How did Settiny come about?',
        "Which tool can't you give up, and why?",
        'How do I finish a project I started?',
      ],
      color: 'Color of your note',
      colors: { yellow: 'Yellow', pink: 'Pink', violet: 'Violet', blue: 'Blue', green: 'Green' },
      /** One of these beside the button, as the question grows. */
      cheer: {
        empty: 'Take your time.',
        started: 'Good start, keep going.',
        email: 'All it needs now is a valid email address.',
        ready: 'Ready. You can send it just as it is.',
      },
      name: 'Your name (optional)',
      nameHint: 'Leave it empty and your question shows as "Anonymous".',
      email: 'Email (optional)',
      emailPrivate: 'Email',
      emailHint: 'I write once, when I answer, and then delete your address.',
      private: "Don't publish it, answer only me",
      privateHint: 'My answer comes only to your inbox.',
      characters: (count: number, max: number) => `${count.toLocaleString('en-US')}/${max.toLocaleString('en-US')}`,
      notice:
        'If I answer, your question is published on this page, with your name if you gave one. What I keep, and for how long, is in the {privacy}.',
      noticePrivate:
        'Neither your question nor my answer is published on the site. What I keep, and for how long, is in the {privacy}.',
      submit: 'Drop it in the jar',
      sending: 'Sending...',
      errors: {
        body: (min: number, max: number) =>
          `Your question needs ${inWords(min)} to ${max.toLocaleString('en-US')} characters.`,
        name: 'Your name can be up to 80 characters long.',
        email: 'Enter a valid email address.',
        emailPrivate: 'I need your email address to answer only you.',
        throttled: 'That was a little fast. Could you try again a little later?',
        unreachable: "The site couldn't be reached. What you wrote is still here; check your connection and try again.",
        unexpected: "Your question couldn't be sent. What you wrote is still here; try again in a little while.",
      },
    },
    sent: {
      title: (name: string) => (name ? `I'm glad you asked, ${name}.` : "I'm glad you asked."),
      text: 'Your question is in the jar, and it reached me.',
      page: "If I answer it, you'll find both on this page.",
      email: "If I answer it, I'll email you, and you'll find it on this page too.",
      private: "If I answer it, I'll only email you; it won't show here.",
      again: 'Ask another question',
    },
    jar: {
      label: 'The question jar',
      title: (count: number) =>
        count === 0
          ? 'The jar is waiting for you.'
          : `${capital(inWords(count))} ${count === 1 ? 'question' : 'questions'} answered.`,
      empty: 'No answered questions yet. The white notes hold ideas; the first colored one could be yours.',
      text: 'Pull one out and see what someone asked.',
      pull: 'Pull one out',
      another: 'Pull another one',
      idea: 'Pull out an idea',
    },
    answers: {
      eyebrow: 'Answers',
      title: 'What people asked, and what I said.',
      description: 'Newest first. Maybe someone already asked yours.',
      more: (count: number) => `Show ${inWords(count)} more`,
    },
    steps: {
      eyebrow: 'Rest easy',
      title: 'What happens after you ask?',
      description: 'No surprises. This is the way your question goes.',
      items: [
        {
          title: 'Only I see it at first',
          text: "Your question lands in my admin area, not on the site. Your IP address isn't stored with it.",
        },
        {
          title: 'I read it and write an answer',
          text: "I read every question myself. I may not get to answer them all; those I don't answer aren't published.",
        },
        {
          title: 'You decide where it goes',
          text: "The answer is published on this page or, if you asked for that, comes only to your inbox. If you change your mind, write to me, and I'll take it down.",
        },
      ],
    },
    invite: {
      title: 'Just have a question?',
      text: "It doesn't have to be about a project. Ask whatever you're curious about, without a name if you like.",
      action: 'Ask a question',
    },
  },

  aboutPage: {
    /** Before the lead, as the heading doesn't say whose page it is. */
    greeting: (name: string) => `I'm ${name}.`,
    atAGlance: 'At a glance',
    role: 'Role',
    basedIn: 'Based in',
    experience: 'Experience',
    focus: 'Focus',
    localTime: 'Local time',
    onThisPage: 'On this page',
    chapters: {
      whatIDo: 'What I do',
      howIWork: 'How I work',
      stack: 'Stack',
      elsewhere: 'Elsewhere',
    },
    step: (count: number) => `Step ${count}`,
    nowFocus: 'Current focus',
    stackText:
      'My current focus is Rust and Go: services that start fast, command-line tools, and systems that stay calm under load. On the web I keep working with TypeScript, React, and Laravel.',
    elsewhereText: 'Find me on these, or write to me directly.',
  },

  status: {
    label: 'Status',
    new: 'New status',
    open: 'View statuses',
    openNew: 'View new status',
    count: (count: number) => `${inWords(count)} ${count === 1 ? 'status' : 'statuses'}`,
    title: (name: string) => `${name}'s status`,
    help: 'Tap the right side for the next one and the left for the previous; hold to pause. Arrow keys and space work too.',
    previous: 'Previous status',
    next: 'Next status',
    close: 'Close',
    hint: 'Hold to pause',
    paused: 'Paused',
    pause: 'Pause',
    play: 'Play',
    reply: 'Reply',
    replySubject: 'Re: your status',
  },

  terminal: {
    minimize: 'Minimize',
    zoom: 'Zoom',
    unzoom: 'Restore size',
    restore: 'Bring the terminal back',
    light: 'Light mode',
    dark: 'Dark mode',
    close: 'Close',
    title: 'Terminal',
    open: 'Open the terminal',
    inputLabel: 'Command',
    welcome: 'The theme is Aven. Type help for the commands; exit or Esc to close.',
    help: [
      ['help', 'shows this list'],
      ['gs', 'short Git status'],
      ['gl [count]', 'latest commits'],
      ['p <project>', 'goes to a project (p aven, p tedem)'],
      ['aven', 'about this theme and how to install it'],
      ['ls', 'lists the pages'],
      ['cd <page>', 'goes to a page (cd posts, cd ~)'],
      ['cat about', 'a few words about me'],
      ['ping tedem', 'can you reach me right now'],
      ['date', 'the time in Istanbul'],
      ['theme <light|dark|system>', 'changes the theme'],
      ['lang <tr|en>', 'changes the language'],
      ['copy email', 'copies my email address'],
      ['mail', 'opens an email draft'],
      ['logo', 'throws the logo'],
      ['clear', 'clears the screen'],
      ['exit', 'closes the terminal'],
    ] as [string, string][],
    notFound: (command: string) => `command not found: ${command}. Try help.`,
    noSuchProject: (name: string) => `No such project: ${name}`,
    aven: 'This terminal wears Aven, a quiet aqua theme for Apple Terminal and VS Code. To install it in Apple Terminal:',
    git: {
      ahead: 'ahead',
      clean: 'no changes',
      usage: 'Usage: gl [count]',
      only: 'Only git status and git log work here. For short: gs and gl.',
      ago: { now: 'now', steps: ['y', 'mo', 'w', 'd', 'h', 'm'] },
    },
    noSuchFile: (file: string) => `cat: ${file}: no such file`,
    noSuchPage: (page: string) => `cd: no such page: ${page}`,
    going: (page: string) => `Opening ${page}...`,
    copied: 'Email address copied to the clipboard.',
    copyFailed: "Couldn't copy; here it is:",
    themeSet: (theme: string) => `Theme: ${theme}`,
    themeUsage: 'Usage: theme light | dark | system',
    langUsage: 'Usage: lang tr | en',
    mail: 'Opening an email draft...',
    logo: 'Thrown. Catch it if you can.',
    whoami: 'A visitor. A curious one, if you found the terminal.',
    ping: {
      atDesk: 'tedem replies: at the desk, probably typing something.',
      away: 'tedem replies, with some delay: away from the desk.',
      weekend: 'tedem: weekend mode. Packets will be delivered on Monday.',
      asleep: 'zzz... no reply. tedem is asleep; your message is the first thing read in the morning.',
    },
    hire: 'Great call. Opening an email draft...',
    sudo: 'tedem will report this incident. (Kidding. Try sudo hire tedem.)',
    rm: 'Nice try.',
    hello: 'Hello! Thanks for coming all the way here.',
  },

  errors: {
    game: 'Drag the logo into the hole and fall through to the home page.',
    gameLabel: 'Drop the logo into the hole and go to the home page',
    label: (status: number) => `Error ${status}`,
    403: {
      title: 'Access denied',
      message: "This page exists, but you don't have access to it.",
    },
    404: {
      title: 'Page not found',
      message: "The page you're looking for doesn't exist or has moved.",
    },
    /** The address itself is wrong. */
    400: {
      title: "This address doesn't open",
      message: 'It may be incomplete or mistyped.',
    },
    /** Any other request that was refused. */
    refused: {
      title: "This request couldn't be completed",
      message: 'Go back, reload the page, and try again.',
    },
    419: {
      title: 'This page has expired',
      message: 'It was open for a long time. Go back, reload the page, and try again.',
    },
    429: {
      title: 'A little too fast',
      message: 'Too many requests came in a short time. Please try again in a minute.',
    },
    500: {
      title: 'Something went wrong',
      message: 'An error on my side stopped this page from loading. Please try again in a moment.',
    },
    503: {
      title: 'Back soon',
      message: 'The site is down for maintenance. Please check back in a few minutes.',
    },
    reportProblem: 'Report a problem',
    tryThese: 'Or try one of these',
  },
};

export type Messages = typeof en;

export default en;
