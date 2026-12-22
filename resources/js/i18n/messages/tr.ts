import type { Messages } from '@/i18n/messages/en';

/* Turkish copy of the public site; same shape as en.ts. */

const tr: Messages = {
  layout: {
    topOfPage: 'Sayfanın başı',
    skipToContent: 'Ana içeriğe geç',
  },

  nav: {
    home: 'Ana sayfa',
    about: 'Hakkımda',
    projects: 'Projeler',
    posts: 'Yazılar',
    contact: 'İletişim',
    main: 'Ana menü',
    menu: 'Gezinme menüsü',
    admin: 'Yönetim',
    getInTouch: 'Bana yaz',
  },

  language: { label: 'Dil' },

  common: {
    opensInNewTab: '(yeni sekmede açılır)',
    close: 'Kapat',
    elsewhere: 'Diğer hesaplarım',
    backHome: 'Ana sayfaya dön',
    allPosts: 'Tüm yazılar',
    readAboutMe: 'Hakkımda',
    minutes: (count) => `${count} dk`,
    minutesRead: (count) => `${count} dk okuma`,
    read: 'okuma',
  },

  footer: {
    sounds: { label: 'Sesler', on: 'Sesleri aç', off: 'Sesleri kapat' },
    sayHelloText: 'Yeni projelere, sorulara ve iyi fikirlere açığım.',
    rights: 'Tüm hakları saklıdır.',
    backToTop: 'Başa dön',
    theme: { label: 'Tema', light: 'Açık', dark: 'Koyu', system: 'Sistem' },
    cookieSettings: 'Çerez ayarları',
    feed: 'RSS akışı',
    legal: 'Yasal',
    columns: { pages: 'Sayfalar', elsewhere: 'Hesaplar', site: 'Site' },
    /** How the site is made, from content/source.ts; `about` says what each part does here. */
    source: {
      title: 'Bu site açık kaynak.',
      link: 'GitHub’da kodunu gör',
      parts: 'Laravel’den kullandıkları',
      hint: 'Birini seç, burada ne işe yaradığını gör.',
      code: 'Kodunu gör',
      about: {
        flexible: 'GitHub verileri arka planda tazeleniyor.',
        pool: 'Depo görselleri aynı anda çekiliyor.',
        queue: 'İletişim mesajları kuyruktan gidiyor.',
        limiter: 'Giriş denemeleri sınırlı.',
        scope: 'Yayındaki yazıları taslaklardan ayırıyor.',
        fortify: 'Yönetim paneline geçiş anahtarıyla girilebiliyor.',
        wayfinder: 'Rotalar TypeScript’te tipleriyle duruyor.',
        pest: 'Her değişiklik testlerden geçiyor.',
      },
    },
  },

  legal: {
    updated: 'Son güncelleme',
    contents: 'Bu sayfada',
    summary: 'Kısaca',
    summaryNote: 'Kısa ve anlaşılır hâli. Bağlayıcı olan, aşağıdaki metnin tamamı.',
    cookieSettings: 'çerez ayarları',
    readAlso: 'Bunlara da göz at',
    questions: 'Aklına takılan bir şey mi var?',
    questionsText: 'Bu sayfadaki her konuda bana yazabilirsin.',
  },

  cookies: {
    region: 'Çerez izni',
    title: 'Birkaç çerez, izleme yok',
    text: 'Bu site çalışmak için ve izin verirsen temanı hatırlamak için çerez kullanır. Ziyaretler çerezsiz sayılır; reklam yok, üçüncü taraflarla paylaşılan bir şey yok.',
    noTracking: 'İzleme yok · Reklam yok',
    acceptAll: 'Tümünü kabul et',
    rejectAll: 'Tümünü reddet',
    customize: 'Özelleştir',
    save: 'Seçimleri kaydet',
    settingsTitle: 'Çerez ayarları',
    settingsText:
      'Bu sitenin hangi çerezleri kullanabileceğini seç. Kararını istediğin zaman alt bilgiden değiştirebilirsin.',
    policyLink: 'Gizlilik Politikası’nı oku',
    alwaysOn: 'Her zaman açık',
    on: 'Açık',
    off: 'Kapalı',
    categories: {
      necessary: {
        title: 'Zorunlu',
        text: 'Siteyi güvende ve çalışır tutar: formları sahte isteklere karşı korur ve bu seçimini hatırlar.',
      },
      preferences: {
        title: 'Tercihler',
        text: 'Seçtiğin temayı, sesleri ve terminal görünümünü, bir de hangi durumları gördüğünü ziyaretler arasında hatırlar.',
      },
    },
  },

  profile: {
    lead: 'Web, mobil, oyun ve masaüstü için yazılım geliştiriyorum: veritabanından ve API’den, insanların her gün dokunduğu ekrana kadar.',
    body: 'Herkesin rahatça kullanabildiği, hızlı açılan ve yıllar sonra da okunabilen işler çıkarmaya önem veriyorum; bir özelliği ilk fikirden yayına kadar sahiplenmeyi seviyorum.',
    role: 'Yazılım geliştirici',
    headline: 'Web, mobil, oyun ve masaüstü geliştirici',
    location: 'İstanbul, Türkiye',
    focus: 'Rust ve Go',
    city: 'İstanbul',
    aboutDescription: 'Kimim, ne yapıyorum, hangi araçlarla çalışıyorum.',
    focusAreas: [
      { label: 'Web', value: 'Hızlı açılan, herkesin rahatça kullandığı siteler ve web uygulamaları.' },
      { label: 'Mobil', value: 'iOS ve Android için, mağazada yayınlanan uygulamalar.' },
      { label: 'Oyun', value: 'İlk fikirden oynanabilir sürüme, oynaması keyifli oyunlar.' },
      { label: 'Masaüstü ve araçlar', value: 'Masaüstü uygulamaları ve günlük işi kısaltan küçük araçlar.' },
      { label: '3D ve CAD', value: 'Teknik çizimler ve ölçüsüne göre tasarlanmış 3D modeller.' },
    ],
    principles: [
      {
        title: 'Asıl soruyu bul.',
        detail:
          'Önce dikkatle dinle. Parçaların birbirine nasıl bağlandığını anla ve bir şey üretmeden önce neyin gerçekten önemli olduğunda uzlaş.',
      },
      {
        title: 'Başka türlü olamazmış gibi dursun.',
        detail: 'Özenli tasarım, işe yarayan teknoloji ve biraz da sadelikle fikre net bir biçim ver.',
      },
      {
        title: 'İçine sinene kadar uğraş.',
        detail:
          'Etkileşimleri ince ayarla, insanı yoran her şeyi ayıkla, en küçük ayrıntıya da özen göster. Yayından sonra da yanında ol.',
      },
    ],
    stackGroups: {
      languages: 'Diller',
      frameworks: 'Framework’ler',
      platform: 'Platform ve veri',
      tooling: 'Araçlar',
    },
  },

  time: {
    yourTime: 'Senin saatin',
    showMine: 'Kendi saatimi göster',
    showOwner: (city: string) => `${city} saatini göster`,
    sameTime: 'Seninle aynı saatteyiz',
    difference: (hours, minutes, ahead) =>
      `Senden ${[hours && `${hours} sa`, minutes && `${minutes} dk`].filter(Boolean).join(' ')} ${ahead ? 'ileride' : 'geride'}`,
    timeIn: (city) => `${city} saati`,
    localTimeIn: (city) => `${city} yerel saati`,
    atDesk: 'Büyük ihtimalle masamdayım',
    // Off the desk, each status says when a message gets an answer.
    asleep: 'Uyuyorum; uyanınca ilk mesajını okurum',
    weekend: 'Hafta sonu; yazarsan pazartesi dönerim',
    awayFromDesk: 'Mesai dışındayım; yazarsan ilk iş dönerim',
    workingHours: (start, end, city) => `Hafta içi genellikle ${city} saatiyle ${start}–${end} arası çalışıyorum.`,
    weekdays: (city) => `Hafta içi, ${city} saatiyle`,
  },

  hero: {
    status: 'Durum',
    hours: 'Çalışma saatleri',
    sections: 'Bu sayfada',
    /** The buttons under the screens beside the heading, in the order of `places` (home/screens.tsx). */
    screensLabel: 'Ekranı seç',
    screens: { web: 'Web', mobile: 'Mobil', game: 'Oyun', desktop: 'Masaüstü' },
    /**
     * Quotes, one after another (components/site/home/quotes.tsx); `mark` is the part that is
     * lit. Add only what has a known source.
     */
    quotes: {
      label: 'Sözler',
      previous: 'Önceki söz',
      next: 'Sonraki söz',
      pause: 'Sözleri durdur',
      play: 'Sözleri oynat',
      go: (number: number) => `${number}. söz`,
      lines: [
        {
          lead: 'En hakiki mürşit',
          mark: 'ilimdir, fendir.',
          author: 'Mustafa Kemal Atatürk',
          source: 'Samsun, 22 Eylül 1924',
        },
        {
          lead: 'Az zamanda',
          mark: 'çok ve büyük işler yaptık.',
          author: 'Mustafa Kemal Atatürk',
          source: 'Onuncu Yıl Nutku, 29 Ekim 1933',
        },
        {
          lead: 'Yaptıklarımızı',
          mark: 'asla kâfi göremeyiz.',
          author: 'Mustafa Kemal Atatürk',
          source: 'Onuncu Yıl Nutku, 29 Ekim 1933',
        },
        {
          lead: 'Cumhuriyet sizden fikri hür, vicdanı hür, irfanı hür',
          mark: 'nesiller ister.',
          author: 'Mustafa Kemal Atatürk',
          source: 'Öğretmenlere, Ankara, 25 Ağustos 1924',
        },
      ],
    },
    eyebrow: 'Fikirden ürüne, her ekranda.',
    // The heading draws a line under `mark` and runs through `places` once, then rests on the
    // first: the one written in `eyebrow` (components/site/home/hero.tsx).
    mark: 'ürüne',
    places: ['her ekranda', 'webde', 'telefonda', 'oyunda', 'masaüstünde'],
    // Short on purpose: "Merhaba, ben" wraps the hero heading onto three lines.
    greeting: 'Ben',
    intro:
      'Web, mobil, oyun ve masaüstü için yazılım tasarlayıp geliştiriyorum. İlk taslaktan mağazadaki sürüme kadar, tek elden.',
    talkProject: 'Projeni konuşalım',
    seeProducts: 'Ürünlerime göz at',
    /** On the owner's birthday only (components/site/home/birthday.tsx). */
    birthday: 'Bugün benim doğum günüm!',
    celebrate: 'Konfeti patlat',
  },

  aboutSection: {
    title: 'Veritabanından ekrana, baştan sona.',
    years: (count) => `${count}+ yıl`,
    description: (years: number) =>
      `${years} yılı aşkın süredir yazılım geliştiriyorum. Bir fikrin tasarımını, arka ucunu ve yayınını tek elden taşıyorum; ekran ne olursa olsun sade ve uzun ömürlü işler çıkarmayı seviyorum.`,
    foundation: 'Yazılımların arkasında: API, veritabanı, sunucu ve yayın altyapısı.',
    whatIDo: 'Neler yapıyorum',
  },

  /** /projects and the home page's projects section (pages/site/projects.tsx). */
  projects: {
    title: 'Yaptığım şeyler.',
    description: 'Yayında olan ürünlerim ve açıkta tuttuğum kodlar.',
    homeTitle: 'Kendi ürünlerim. En iyi referansım.',
    homeDescription: 'Yayındaki ürünlerim ve GitHub’da paylaştığım kodlar.',
    products: 'Ürünler',
    productsText: 'Kendim kurup yürüttüğüm ürünler.',
    productsDetail: 'Web siteleri, uygulamalar, temalar ve geliştiriciler için bir araç: kimi yayında, kimi yolda.',
    openSource: 'Açık kaynak',
    /** Names the row of links to the products and the repositories, for screen readers. */
    jump: 'Bir projeye git',
    openSourceText: 'GitHub’daki açık depolarım, en son güncellenen önce.',
    openSourceTitle: 'Açıkta tuttuğum kodlar.',
    openSourceDetail: 'GitHub’daki açık depolarım: öne çıkan ikisi, ardından son güncellenme sırasıyla diğerleri.',
    live: 'Yayında',
    soon: 'Yakında',
    kinds: { website: 'Web sitesi', app: 'Uygulama', theme: 'Tema', package: 'Paket', repository: 'Depo' },
    visit: 'Siteye git',
    onGitHub: 'GitHub’da gör',
    onMyBBMods: 'MyBB Mods’ta gör',
    /** The terminal on Limon's card (components/site/projects/limon-check.tsx), for screen readers. */
    limonCheck:
      'Limon bir terminalde commit’i denetliyor: dosyalar geçiyor, “feat: add a dark theme.” mesajı sondaki nokta ve “a” yüzünden geri çevriliyor, düzeltilince commit atılıyor.',
    tryAven: 'Aven’i dene',
    onMarketplace: 'VS Code’a kur',
    buy: (edition: string) => `${edition} satın al`,
    download: 'İndir',
    downloadSoon: 'Henüz çıkmadı',
    /** A button to the same product for other software ("Flarum 2 sürümü"). */
    siblingOf: (platform: string) => `${platform} sürümü`,
    visitSoon: 'Henüz açılmadı',
    allProjects: 'Tüm projeler',
    readStory: 'Hikâyesini oku',
    allOnGitHub: 'GitHub’da tümü',
    noDescription: 'Henüz açıklama yok.',
    updated: 'Güncelleme',
    language: 'Dil',
    stars: (count: number) => `${count} yıldız`,
    activity: {
      total: (count: string) => `Son bir yılda ${count} katkı`,
      day: (count: number, date: string) => (count === 0 ? `${date}: katkı yok` : `${date}: ${count} katkı`),
      label: (count: string) => `GitHub katkı takvimi: son bir yılda ${count} katkı`,
      weekdays: ['Pzt', 'Çar', 'Cum'],
      less: 'Az',
      more: 'Çok',
    },
    emptyTitle: 'GitHub’a şu an ulaşılamadı.',
    emptyDetail: 'Bu arada depoların hepsi GitHub’da.',
    version: (version: string) => `Sürüm ${version}`,
    /** The Settiny showcase on /projects (components/site/projects/settiny.tsx). */
    settiny: {
      tagline: 'Ayarlarını keşfet.',
      intro:
        'Profesyoneller neyle oynuyor? Settiny profesyonel oyuncuların ayarlarını ve ekipmanlarını bir arada tutuyor. 2.0 sürümüyle herkese açıldı: kendi oyuncu profilini oluştur, takım bul, nişan alışkanlığını bir oyundan diğerine taşı; on dilde.',
      browsePlayers: 'Oyunculara göz at',
      /**
       * Figures for the home page's Settiny block, from settiny.com's own pages (December 2026).
       * Rounded down, so they stay true as the site grows; update them now and then.
       */
      stats: [
        { value: '1.100+', label: 'oyuncu profili' },
        { value: '15+', label: 'oyun için hassasiyet dönüştürücü' },
        { value: '10', label: 'dil' },
      ],
      games: 'Oyuncu ayarları',
      /** What is on the site, as the tags of its card. */
      features: ['Oyuncu ayarları', 'Ekipman', 'Profilin ve takım bulucu', 'Araçlar'],
      calculator: {
        title: 'Küçük bir tadımlık: eDPI',
        text: 'eDPI, Settiny’de oyuncuları karşılaştırdığımız sayı. Kendi değerlerini gir, CS2’de tam bir tur için farenin ne kadar yol gittiğini gör.',
        dpi: 'Fare DPI',
        sensitivity: 'Oyun içi hassasiyet',
        edpi: 'eDPI',
        cm360: 'cm/360°',
        cm360Help: 'CS2’de tam bir tur için farenin gittiği yol.',
        moreTools: 'Settiny’deki diğer araçlar',
      },
    },
    /** `short` is the one sentence on the home page; `summary` is for /projects. */
    items: {
      settiny: {
        summary:
          'Profesyonel e-spor oyuncularının ayarları ve ekipmanları, kendi profilin ve takım bulucu: profesyonellerin neyle oynadığını gör, hassasiyetini bir oyundan diğerine taşı.',
        tags: ['E-spor', 'Oyun ayarları', 'Takım bulucu'],
      },
      defter: {
        short: 'KOBİ’ler için CRM, ön muhasebe ve stoku tek panelde toplar.',
        summary:
          'KOBİ’ler için CRM, ön muhasebe ve stok tek panelde: müşteriler, teklifler, faturalar ve depodaki ürünler; e-Fatura, e-Arşiv ve e-İrsaliye dahil.',
        tags: ['CRM', 'Ön muhasebe', 'e-Fatura'],
      },
      alpine: {
        short: 'MyBB ve Flarum forumlarına modern ve ücretsiz bir tema sunar.',
        summary:
          'MyBB\u00a01.8 ve Flarum\u00a02 için modern, hepsi bir arada bir tema: baştan tasarlanan sayfalar, açık ve koyu mod, telefona uygun düzen ve içinde gelen topluluk özellikleri. Ücretsiz; Pro sürümleriyle daha fazlası.',
        tags: ['MyBB', 'Flarum', 'Koyu mod'],
      },
      verim: {
        short: 'Tarlalarının ürün, verim ve maliyet kayıtlarını dijital bir defterde tutar.',
        summary:
          'Tarlaların dijital defteri: tapudaki ada/parselden gelen tarlalar, sezon sezon ürün geçmişi ve dekar başı verim, girdisi ve maliyetiyle her iş; ekibinle ortak.',
        tags: ['Tarım', 'Ada/parsel', 'Maliyet takibi'],
      },
      zipure: {
        short: 'Mac’inde ZIP arşivlerini macOS ve Windows artıklarından temizler.',
        summary:
          'ZIP arşivlerini `__MACOSX`, `.DS_Store`, `Thumbs.db` gibi macOS ve Windows artıklarından temizleyen bir Mac uygulaması: hiçbir şeyi yeniden sıkıştırmaz, özgün arşive dokunmaz ve her sonucu doğrular.',
        tags: ['macOS', 'Swift', 'SwiftUI'],
      },
      netwend: {
        short: 'macOS ve Windows’ta ağındaki gecikmeyi ve paket kaybını ölçüp açıklar.',
        summary:
          'macOS ve Windows için ağ tanılama: gecikme, jitter, paket kaybı, bufferbloat, rota ve DNS ölçülüp açıklanır; seçtiğin uygulamalar ya da tüm bilgisayar Cloudflare WARP veya yerel bir proxy üzerinden geçebilir.',
        tags: ['Rust', 'Tauri', 'Ağ tanılama'],
      },
      limon: {
        short: 'Hatalı commit mesajlarını ve unutulan anahtarları commit’ten önce yakalar.',
        summary:
          'Git kancaları, commit mesajı kuralları ve commit öncesi dosya denetimleri tek pakette, tek ayar dosyasıyla: hatalı mesajları, unutulan anahtarları ve çakışma işaretlerini commit’e girmeden yakalar. Bu site de onu kullanıyor.',
        tags: ['Git', 'npm', 'JavaScript'],
      },
      aven: {
        short: 'Apple Terminal ve VS Code’a sakin, su yeşili bir tema getirir.',
        summary:
          'Apple Terminal ve VS Code için sakin, su yeşili bir tema: açık ve koyu modu var. Terminal’de renklerin yanında sade bir zsh istemi ve kısa Git komutları da geliyor, görünüm macOS ile birlikte değişiyor. Ücretsiz ve açık kaynak.',
        tags: ['Terminal', 'VS Code', 'Koyu mod'],
      },
    },
  },

  /** Welcome pages, one per platform bio (pages/site/welcome.tsx, App\Enums\WelcomePlatform). */
  welcome: {
    title: (name: string) => `Hoş geldin, ben ${name}.`,
    intro: 'Web, mobil, oyun ve masaüstü için ürünler tasarlayıp geliştiriyorum.',
    below: {
      posts: 'Aşağıda son yazılarım, ürünlerim ve bana yazmanın en kısa yolu var.',
      products: 'Aşağıda ürünlerim, son yazılarım ve bana yazmanın en kısa yolu var.',
      code: 'Aşağıda son bir yıldaki GitHub katkılarım, ürünlerim ve bana yazmanın en kısa yolu var.',
    },
    from: {
      x: 'X’ten geldin',
      threads: 'Threads’ten geldin',
      bluesky: 'Bluesky’dan geldin',
      instagram: 'Instagram’dan geldin',
      github: 'GitHub’dan geldin',
    },
    now: 'Şu an üzerinde çalıştığım',
    post: {
      pinned: 'Sabitlenmiş',
      time: 'şimdi',
      minutes: (count: number) => `${count} dk`,
      follow: 'Takip et',
      text: 'Biyografimdeki bağlantıya tıkladın, hoş geldin! Burada ne yaptığımı, son yazdıklarımı ve bana nasıl ulaşacağını bulacaksın. Aklında bir fikir varsa aşağıdan yaz; her mesajı kendim okuyorum.',
      like: 'Beğen',
      star: 'Yıldızla',
      thanks: 'Teşekkürler!',
      clock: (city: string, time: string) => `${city}’da saat ${time}`,
    },
    updated: (date: string) => `Son güncelleme ${date}`,
    write: 'Bana yaz',
    products: 'Ürünlerime göz at',
    activity: {
      eyebrow: 'GitHub',
      title: 'Son bir yılda yazdığım kod.',
      description: 'Her kare bir gün: ne kadar koyuysa o gün o kadar çok katkı.',
    },
  },

  /** Product story pages (resources/js/pages/site/products). */
  productPages: {
    back: 'Tüm projeler',
    next: 'Sıradaki hikâye',
    settiny: {
      eyebrow: 'Ürün hikâyesi',
      title: 'Profesyonellerin ayarları, tek yerde.',
      lead: 'Settiny, e-spor oyuncularının ayarlarını ve ekipmanlarını bir arada tutan bir site. 2.0 ile herkese açıldı: kendi profilini kurabilir, takım bulabilir, ayarlarını bir oyundan diğerine taşıyabilirsin. Fikrinden tasarımına, kodundan sunucusuna tek başıma yapıyorum.',
      description:
        'Settiny’nin hikâyesi: profesyonel oyuncuların ayarları ve ekipmanları, 2.0 ile gelen oyuncu profilleri ve takım bulucu, ve hiçbir adresi kaybetmeden yapılan geçiş.',
      figuresLabel: 'Rakamlarla',
      problem: {
        label: 'Sorun',
        title: 'Ayarlar her yere dağılmıştı.',
        text: 'Bir profesyonelin hassasiyetini ya da nişangahını öğrenmek için videoları, yayın kayıtlarını ve forum başlıklarını tek tek gezmek gerekiyordu. Bulduğun değerin güncel olup olmadığını da bilemiyordun.',
      },
      solution: {
        label: 'Çözüm',
        title: 'Her oyuncu için tek bir sayfa.',
        text: 'Settiny her oyuncunun hassasiyetini, nişangah kodunu, görüntü ayarlarını ve ekipmanını tek sayfada, son güncelleme tarihiyle gösteriyor. İki oyuncuyu yan yana koyabilir, nişangah kodunu tek tıkla kopyalayabilirsin.',
      },
      release: {
        eyebrow: 'Sürüm 2.0',
        title: 'İzleyiciden oyuncuya.',
        description: '1.x profesyonelleri gösteriyordu. 2.0 ile siteye gelen herkes kendi yerini açabiliyor.',
        items: [
          {
            title: 'Oyuncu profilin',
            text: 'Counter-Strike ve VALORANT ayarların ve ekipmanın, profesyonellerinkiyle aynı sayfa düzeninde.',
          },
          {
            title: 'Takım bulucu',
            text: 'Oyuncu arayan takımların ve takım arayan oyuncuların ilanları; üç takıma kadar kendi takımını kur.',
          },
          {
            title: 'On dil',
            text: 'Türkçe ve İngilizcenin yanında Almanca, Fransızca, İspanyolca, Portekizce, Lehçe, Rusça, Ukraynaca ve Azerbaycanca.',
          },
          { title: 'Hesabın güvende', text: 'Passkey ile giriş ve iki adımlı doğrulama.' },
        ],
      },
      craft: {
        eyebrow: 'Nasıl yaptım',
        title: 'Hiçbir adres kaybolmadan.',
        description:
          '2.0 yeni bir sunucuda, yeni bir veritabanında çalışıyor. Google’ın bildiği her sayfa ve paylaşılmış her bağlantı geçişten sonra da çalışmalıydı.',
        items: [
          '1.x’in her adresi ya açılıyor ya da kalıcı olarak (301) yeni karşılığına gidiyor. Bunu her sayfayı tek tek açan bir komutla doğruladım.',
          'Veriler MySQL’den PostgreSQL’e, iki taraftaki satırları sayıp karşılaştıran bir komutla taşındı.',
          'Geçiş önce canlı verinin bir kopyasında prova edildi. Eski sunucuya dokunulmadı; geri dönüş yolu olarak hazırda tutuldu.',
          'Aynı kod MySQL’de de PostgreSQL’de de çalışıyor; testler ikisinde de geçiyor.',
        ],
        stackLabel: 'Yapıldığı araçlar',
      },
    },
    alpine: {
      eyebrow: 'Ürün hikâyesi',
      title: 'MyBB ve Flarum forumlarına bugünün görünümü.',
      /** The button to the showcase page, where the theme slides over the software's own look. */
      compare: (platform: string) => `Standart ${platform} ile karşılaştır`,
      lead: 'Alpine, forumlar için hepsi bir arada bir tema: MyBB\u00a01.8 için yapıldı, şimdi Flarum\u00a02’de de var. Forumun her sayfasını yeniden tasarlıyor; açık ve koyu modda, telefonda da rahat çalışıyor. Üyelerin bugün beklediği topluluk özellikleri temanın içinde. Ücretsiz; Pro sürümleriyle daha fazlası.',
      description:
        'Alpine’in hikâyesi: MyBB 1.8 ve Flarum 2 için her sayfası yeniden tasarlanan, açık ve koyu modlu, telefona uygun bir tema; ücretsiz, Pro sürümleriyle.',
      figuresLabel: 'Rakamlarla',
      figures: [
        { value: '2', label: 'forum yazılımı: MyBB\u00a01.8 ve Flarum\u00a02' },
        { value: '3.0', label: 'MyBB sürümü, Aralık 2026' },
        { value: '1.0', label: 'Flarum sürümü, Aralık 2026' },
        { value: '14 gün', label: 'MyBB’de ücretsiz Pro Max denemesi' },
      ],
      problem: {
        label: 'Sorun',
        title: 'MyBB’nin görünümü yerinde saydı.',
        text: 'MyBB sağlam ve ücretsiz bir forum yazılımı, ama 1.8’in varsayılan teması telefonda zor kullanılıyor. Bildirim, tepki ya da koyu mod gibi özellikler için forum sahipleri ayrı ayrı eklenti arayıp onları birbirine uydurmaya çalışıyordu.',
      },
      solution: {
        label: 'Çözüm',
        title: 'Tek kurulum, tutarlı bir forum.',
        text: 'Alpine bir tema ve onunla birlikte çalışan bir eklenti olarak geliyor. Forum listelerinden özel mesajlara, profillerden moderasyon araçlarına kadar her sayfa aynı tasarım dilinde; üyelerin beklediği özellikler de içinde.',
      },
      /** The forum's index at the top of the page, light and dark on the two sides of a handle. */
      split: {
        alt: 'Alpine ile forum ana sayfası: tutamacın solu açık, sağı koyu modda',
        label: 'Açık ve koyu modu karşılaştır',
        value: (light: number) => `Yüzde ${light} açık, yüzde ${100 - light} koyu`,
      },
      gallery: {
        eyebrow: 'Ekranlar',
        title: 'Açık, koyu, her ekranda.',
        description: 'Örnek üyeler ve konularla kurulmuş bir deneme forumundan, temanın kendisi.',
        light: 'Alpine ile forum ana sayfası, açık modda: son konular listesi ve kategoriler',
        phone: 'Telefonda koyu mod, alttaki gezinme çubuğuyla',
      },
      editions: {
        eyebrow: 'MyBB sürümleri',
        title: 'Ücretsiz başla, gerektikçe büyüt.',
        description:
          'MyBB’de tema ücretsiz. Pro ve Pro Max, yönetim panelinden bir lisans anahtarıyla açılıyor; forum başına bir kez 14 günlük Pro Max denemesi de var.',
        free: 'Ücretsiz',
        tiers: [
          {
            name: 'Ücretsiz',
            items: [
              'Tüm tema, açık ve koyu mod',
              'Telefon için alt gezinme çubuğu',
              'Son konular listesi',
              'Çerez onayı',
            ],
          },
          {
            name: 'Pro',
            items: ['Bildirimler', 'Emoji tepkileri', 'Çözülen konular', '@bahsetmeler', 'Etkinlik akışı'],
          },
          {
            name: 'Pro Max',
            items: [
              'Marka renkleri',
              'Profil kartları',
              'Yüklenebilir web uygulaması',
              'Rozetler ve en iyi üyeler',
              'Blog',
              'Arama ve paylaşım etiketleri',
            ],
          },
        ],
      },
      craft: {
        eyebrow: 'Nasıl yaptım',
        title: 'Yüzlerce şablon, tek bir tasarım dili.',
        description:
          'MyBB sayfalarını yüzlerce şablondan kuruyor, eklentiler de kendi şablonlarını getiriyor. Alpine’in hepsini aynı görünüme bağlaması gerekiyordu.',
        items: [
          'Her renk bir CSS değişkeni: forum sahibi temayı yeniden derlemeden, tek bir stil dosyasından baştan renklendirebiliyor.',
          'MyBB’nin kendi işaretlemesini karşılayan bir uyumluluk katmanı, eklentilerin sayfalarını da açık ve koyu modda temaya uyduruyor.',
          'Erişilebilirlik baştan düşünüldü: her sayfada tek ana başlık, etiketli alanlar, her zaman görünen klavye odağı ve “hareketi azalt” ayarına uyum.',
          'Lisans anahtarları forumun kendi sunucusunda doğrulanıyor; hiçbir yere veri gönderilmiyor.',
          'Flarum sürümü MyBB kodunun bir aktarımı değil: Flarum\u00a02 için baştan yazılmış bir eklenti, aynı tasarım dilini ve özellikleri Flarum’a taşıyor.',
        ],
        stackLabel: 'Yapıldığı araçlar',
      },
      customize: {
        title: 'Rengini tek dosyadan değiştir.',
        text: 'MyBB’de yönetim panelindeki alpine-custom.css, temanın stillerinden sonra yüklenir; bunun gibi birkaç satır yeter, yeniden derleme gerekmez. Flarum’da aynı işi Yönetim → Görünüm → Özel Stiller görür.',
      },
      flarum: {
        eyebrow: 'Flarum 2',
        title: 'Aynı tema, şimdi Flarum’da.',
        description:
          'Alpine for Flarum, aynı görünümü Flarum\u00a02’ye getiriyor: her sayfa yeniden tasarlandı, açık ve koyu mod, telefonda alt sekme çubuğu. Ücretsiz; Pro sürümüyle daha fazlası. Composer ile kuruluyor, kodu GitHub’da.',
        shot: 'Alpine for Flarum ile konu listesi, açık modda: etiketler, istatistikler ve popüler konular',
        phone: 'Telefonda koyu mod, alttaki sekme çubuğuyla',
        tiers: [
          {
            name: 'Ücretsiz',
            items: [
              'Tüm tema, açık ve koyu mod',
              'Telefonda alt sekme çubuğu',
              'Her mesajın yanında yazar sütunu',
              'Taslaklar, spoiler ve not blokları',
              'Son yanıtlar ve benzer konular',
            ],
          },
          {
            name: 'Pro',
            items: [
              'Vurgu renkleri ve başlık desenleri',
              'Duyuru çubuğu ve ana sayfa vitrini',
              'Tepkiler, en iyi yanıt, görüntülenme sayıları',
              'Üyeler sayfası, seviyeler, profil kartları',
              'İçindekiler ve okuma ilerlemesi',
            ],
          },
        ],
      },
    },
  },

  posts: {
    quote: {
      label: 'Seçimi alıntıla',
      copyLink: 'Bağlantıyı kopyala',
      copied: 'Kopyalandı',
      onX: "X'te alıntıla",
    },
    tab: {
      left: (minutes: number) => `${minutes} dk kaldı`,
      paused: 'Yarım kaldı…',
      welcome: 'Tekrar hoş geldin',
      finished: 'Bitirdin. Okuduğun için teşekkürler.',
    },
    pagination: {
      label: 'Sayfalar',
      of: '/',
      previous: 'Önceki',
      next: 'Sonraki',
      page: (number: number) => `Sayfa ${number}`,
    },
    title: 'Kafamı kurcalayanlar.',
    description: 'Bir şeyler üretirken fark ettiklerim ve daha net bir yol arayışım üzerine kısa notlar.',
    emptyTitle: 'Burada henüz yazı yok.',
    emptyDetail: 'Belki hâlâ taslakta bekliyorlar, belki de daha yazılmadılar.',
    listTitle: 'Tüm yazılar',
    breadcrumb: 'Sayfa yolu',
    postCode: 'Yazı kodu',
    morePosts: 'Diğer yazılar',
    newer: 'Daha yeni yazı',
    older: 'Daha eski yazı',
    published: 'Yayın',
    updated: 'Güncelleme',
    latest: 'Son yazı',
    readPost: 'Yazıyı oku',
    comments: (count: number) => `${count} yorum`,
    search: {
      label: 'Yazılarda ara',
      placeholder: 'Başlık ve açıklamalarda ara…',
      shortcut: 'Aramak için / tuşuna bas',
      clear: 'Aramayı temizle',
      results: (count: number, total: number) => `${count} / ${total}`,
      emptyTitle: (query: string) => `“${query}” için bir şey bulamadım.`,
      emptyText: 'Daha kısa ya da farklı bir kelime dene.',
    },
    sort: { label: 'Sırala', newest: 'En yeni', oldest: 'En eski' },
    readingTime: 'Okuma süresi',
    author: 'Yazar',
    onThisPage: 'Bu yazıda',
    openContents: (section: string) => `${section}, içindekileri aç`,
    aboutPost: 'Yazı hakkında',
    subscribe: {
      title: 'Yeni yazıları kaçırma',
      text: 'Yeni bir yazı yayımlandığında RSS okuyucuna düşsün; e-posta yok, takip yok.',
      action: 'RSS ile abone ol',
    },
    copyLink: 'Bağlantıyı kopyala',
    linkCopied: 'Bağlantı kopyalandı',
    copyCode: 'Kodu kopyala',
    codeRegion: (language: string) => `Kod: ${language}`,
    tableRegion: 'Tablo',
    codeCopied: 'Kopyalandı',
    readingProgress: 'Okuma ilerlemesi',
    jumpToComments: 'Yorumlara git',
    writtenBy: 'Yazan',
    share: {
      label: 'Paylaş',
      title: 'Bu yazıyı paylaş',
      on: (name: string) => `${name} üzerinden paylaş`,
      email: 'E-posta',
      native: 'Paylaş…',
      emailBody: (title: string, url: string) => `${title}\n\n${url}`,
    },
    rail: {
      remaining: (minutes: number) => `~${minutes} dk kaldı`,
      done: 'Bitti, sağ ol!',
      notStarted: 'Henüz başlamadın',
    },
    reads: (_count: number, formatted: string) => `${formatted} kez okundu`,
  },

  comments: {
    title: 'Yorumlar',
    count: (count: number) => `${count} yorum`,
    emptyTitle: 'Henüz yorum yok.',
    emptyText: 'İlk yorumu sen yaz. Sorular, düzeltmeler ve farklı görüşler her zaman başımın üstünde.',
    author: 'Yazar',
    reply: 'Yanıtla',
    replyTo: (name: string) => `Yanıtla: ${name}`,
    cancel: 'Vazgeç',
    form: {
      title: 'Yorum yaz',
      replyTitle: (name: string) => `${name} için yanıtın`,
      name: 'Ad',
      email: 'E-posta',
      emailHint: 'Hiçbir zaman gösterilmez. Yalnızca sana özelden yanıt vermem gerekirse kullanılır.',
      body: 'Yorum',
      bodyPlaceholder: 'Bir düşünce, soru ya da düzeltme…',
      submit: 'Yorumu gönder',
      submitReply: 'Yanıtı gönder',
      sending: 'Gönderiliyor…',
      characters: (count: number, max: number) => `${count} / ${max}`,
      notice:
        'Yorumları okuyup onayladıktan sonra yayımlıyorum. Yorum göndererek {terms}’nı kabul etmiş olursun; verilerinin nasıl işlendiği {privacy}’nda anlatılır.',
    },
    errors: {
      name: 'Adını yaz (en fazla 80 karakter).',
      email: 'Geçerli bir e-posta adresi yaz.',
      body: (max: number) => `2 ile ${max} karakter arasında bir yorum yaz.`,
      parent: 'Bu yoruma artık yanıt verilemiyor.',
      throttled: 'Biraz hızlı gittin. Birkaç dakika sonra tekrar dener misin?',
    },
    sent: {
      title: 'Teşekkürler, yorumun bana ulaştı.',
      text: 'Okuyup onayladıktan sonra burada görünecek.',
      again: 'Bir yorum daha yaz',
      close: 'Kapat',
    },
  },

  approach: {
    label: 'Yaklaşım',
    titleStart: 'Önce düşün.',
    titleEnd: 'Sonra özenle yap.',
    description: 'Yol belli olunca güzel sürprizlere yer kalır. Ben oraya genelde şöyle varıyorum.',
  },

  contact: {
    title: 'Aklında güzel bir fikir mi var?',
    description: 'Web, mobil, oyun ya da başka bir şey. Gel projeni konuşalım, birlikte iyi iş çıkarır mıyız görelim.',
    availability: 'Yeni projelere açığım',
    availabilityAway: 'Masamda değilim ama yeni projelere açığım',
    availabilityAsleep: 'Şu an uyuyorum, mesajın sabah ilk iş okunur',
    availabilityWeekend: 'Hafta sonu; mesajın pazartesi ilk iş okunur',
    replyTime: 'Genellikle 24 saat içinde yanıt veririm.',
    emailSubject: 'Proje talebi',
    getInTouch: 'Bana yaz',
    copyEmail: 'E-postayı kopyala',
    copyAddress: 'Adresi kopyala',
    copied: 'Kopyalandı',
    copiedMessage: 'E-posta adresi panoya kopyalandı',
    copyError: 'E-posta adresi kopyalanamadı. Bunun yerine e-posta bağlantısını kullanabilirsin.',
    startEmail: 'E-posta gönder',
    replyTimeLabel: 'Yanıt süresi',
    replyWithin: '24 saat',
    workingHoursLabel: 'Çalışma saatleri',
    /** The form on /contact (components/site/contact-form.tsx). */
    form: {
      eyebrow: 'Mesaj',
      title: 'Birkaç satırla anlat.',
      description: 'Formu doldur, yanıtım e-postana gelsin.',
      topic: 'Ne yapmak istiyorsun?',
      topics: {
        web: 'Web',
        mobile: 'Mobil uygulama',
        game: 'Oyun',
        desktop: 'Masaüstü',
        cad: '3D ve CAD',
        other: 'Başka bir şey',
      },
      name: 'Adın',
      email: 'E-posta',
      emailHint: 'Yanıtım bu adrese gelir.',
      message: 'Mesajın',
      messagePlaceholder: 'Ne yapmak istiyorsun, ne zamana yetişmeli, varsa örnekler…',
      characters: (count: number, max: number) => `${count}/${max}`,
      notice: 'Mesajın bana yalnızca e-posta olarak ulaşır, sitede saklanmaz. Ayrıntılar {privacy}’nda.',
      submit: 'Gönder',
      sending: 'Gönderiliyor…',
      sentTitle: 'Mesajın ulaştı.',
      sentText: 'Genellikle 24 saat içinde e-postana yanıt veririm.',
      again: 'Yeni bir mesaj yaz',
      sentThanks: (name: string) => (name ? `Teşekkürler, ${name}!` : 'Teşekkürler!'),
      ready: 'Hazır, gönderebilirsin',
      left: (count: number) => `${count} adım kaldı`,
      /** Buttons under the message, each starting a line of it. */
      starters: [
        { label: 'Ne istediğin', line: 'Yapmak istediğim: ' },
        { label: 'Ne zamana', line: 'Yetişmesi gereken tarih: ' },
        { label: 'Örnekler', line: 'Beğendiğim örnekler: ' },
      ],
      whatsappLabel: 'Daha kısası',
      whatsappText: 'Kısa bir sorun varsa WhatsApp’tan da yazabilirsin.',
      whatsapp: 'WhatsApp’tan yaz',
      errors: {
        name: 'Adını yaz.',
        email: 'Geçerli bir e-posta adresi yaz.',
        topic: 'Bir konu seç.',
        message: (min: number, max: number) => `Mesajın ${min} ile ${max} karakter arasında olmalı.`,
        throttled: 'Biraz hızlı gittin. Birkaç dakika sonra tekrar dener misin?',
        failed: (email: string) => `Mesajın şu an gönderilemedi. ${email} adresine doğrudan yazar mısın?`,
        /** No answer from the server, then one that was not expected. */
        unreachable: 'Siteye ulaşılamadı. Yazdıkların duruyor; bağlantını kontrol edip tekrar dene.',
        unexpected: (email: string) =>
          `Mesajın gönderilemedi. Yazdıkların duruyor; tekrar dene ya da ${email} adresine yaz.`,
        retry: 'Tekrar dene',
        whatsapp: 'WhatsApp açılamadı. Bağlantını kontrol edip tekrar dene.',
      },
    },
    page: {
      emailEyebrow: 'E-posta',
      emailTitle: 'En hızlı yol e-posta.',
      emailDescription: 'Her mesajı kendim okur, kendim yanıtlarım.',
      addressLabel: 'Adres',
      includeLabel: 'Yazarken şunlar işe yarar',
      statusLabel: 'Şu an',
      processEyebrow: 'Süreç',
      processTitle: 'Nasıl ilerliyoruz.',
      processDescription: 'Bir e-postayla başlar; gerisini birlikte netleştiririz.',
      steps: [
        { title: 'Yaz', text: 'Projeni, hedefini ve aklındaki takvimi birkaç cümleyle anlat.' },
        { title: 'Konuşalım', text: '24 saat içinde dönerim; gerekirse kısa bir görüşme ayarlarız.' },
        { title: 'Başlayalım', text: 'Kapsam ve takvim netleşince işe koyulurum, her adımda haberin olur.' },
      ],
      elsewhereEyebrow: 'Hesaplar',
      elsewhereTitle: 'Başka yerlerde de varım.',
    },
  },

  aboutPage: {
    atAGlance: 'Kısaca',
    role: 'Rol',
    basedIn: 'Yaşadığım yer',
    experience: 'Deneyim',
    focus: 'Odak',
    localTime: 'Yerel saat',
    onThisPage: 'Bu sayfada',
    chapters: {
      whatIDo: 'Neler yapıyorum',
      howIWork: 'Nasıl çalışıyorum',
      stack: 'Teknolojiler',
      elsewhere: 'Diğer hesaplarım',
    },
    step: (count) => `Adım ${count}`,
    nowFocus: 'Şu an odak',
    stackText:
      'Şu an odağım Rust ve Go: hızlı açılan servisler, komut satırı araçları ve yük altında da sakin kalan sistemler. Web tarafında TypeScript, React ve Laravel ile çalışmaya devam ediyorum.',
    elsewhereText: 'Beni bu platformlarda bulabilir ya da doğrudan bana yazabilirsin.',
  },

  status: {
    label: 'Durum',
    new: 'Yeni durum',
    open: 'Durumları gör',
    openNew: 'Yeni durumu gör',
    count: (count: number) => `${count} durum`,
    title: (name: string) => `${name} durumu`,
    help: 'Sağa dokununca sonraki, sola dokununca önceki; basılı tutunca durur. Ok tuşları ve boşluk da çalışır.',
    previous: 'Önceki durum',
    next: 'Sonraki durum',
    close: 'Kapat',
    hint: 'Durdurmak için basılı tut',
    paused: 'Durduruldu',
    pause: 'Durdur',
    play: 'Oynat',
    reply: 'Yanıtla',
    replySubject: 'Durumuna yanıt',
  },

  terminal: {
    minimize: 'Küçült',
    zoom: 'Büyüt',
    unzoom: 'Eski boyutuna getir',
    restore: 'Terminali geri getir',
    light: 'Açık mod',
    dark: 'Koyu mod',
    close: 'Kapat',
    title: 'Terminal',
    open: 'Terminali aç',
    inputLabel: 'Komut',
    welcome: 'Teması Aven. Komutlar için help yaz; kapatmak için exit ya da Esc.',
    help: [
      ['help', 'bu listeyi gösterir'],
      ['gs', 'kısa Git durumu'],
      ['gl [sayı]', 'son commit’ler'],
      ['p <proje>', 'projeye geçer (p aven, p tedem)'],
      ['aven', 'bu temayı anlatır, nasıl kurulduğunu gösterir'],
      ['ls', 'sayfaları listeler'],
      ['cd <sayfa>', 'sayfaya gider (cd yazilar, cd ~)'],
      ['cat hakkimda', 'kısaca beni anlatır'],
      ['ping tedem', 'şu an ulaşılabilir miyim'],
      ['date', 'İstanbul saati'],
      ['theme <light|dark|system>', 'temayı değiştirir'],
      ['lang <tr|en>', 'dili değiştirir'],
      ['copy email', 'e-posta adresimi kopyalar'],
      ['mail', 'e-posta taslağı açar'],
      ['logo', 'logoyu fırlatır'],
      ['clear', 'ekranı temizler'],
      ['exit', 'terminali kapatır'],
    ],
    notFound: (command: string) => `komut bulunamadı: ${command}. help yazmayı dene.`,
    noSuchProject: (name: string) => `Proje bulunamadı: ${name}`,
    aven: 'Bu terminalin teması Aven: Apple Terminal ve VS Code için sakin, su yeşili bir tema. Apple Terminal’e kurmak için:',
    git: {
      ahead: 'ileride',
      clean: 'değişiklik yok',
      usage: 'Kullanım: gl [sayı]',
      only: 'Burada yalnızca git status ve git log çalışıyor. Kısaları: gs ve gl.',
      ago: { now: 'şimdi', steps: [' yıl', ' ay', ' hafta', ' gün', ' saat', ' dk'] },
    },
    noSuchFile: (file: string) => `cat: ${file}: böyle bir dosya yok`,
    noSuchPage: (page: string) => `cd: böyle bir sayfa yok: ${page}`,
    going: (page: string) => `${page} açılıyor…`,
    copied: 'E-posta adresi panoya kopyalandı.',
    copyFailed: 'Kopyalanamadı; adres şu:',
    themeSet: (theme: string) => `Tema: ${theme}`,
    themeUsage: 'kullanım: theme light | dark | system',
    langUsage: 'kullanım: lang tr | en',
    mail: 'E-posta taslağı açılıyor…',
    logo: 'Fırlatıldı. Yakalayabilirsen yakala.',
    whoami: 'Bir ziyaretçi. Ama terminali bulduğuna göre meraklı olanından.',
    ping: {
      atDesk: 'tedem yanıt veriyor: masada, büyük ihtimalle bir şey yazıyor.',
      away: 'tedem yanıt veriyor, ama gecikmeli: masadan uzakta.',
      weekend: 'tedem: hafta sonu modu. Paket pazartesi teslim edilecek.',
      asleep: 'zzz… yanıt yok. tedem uyuyor; mesajın sabah ilk iş okunur.',
    },
    hire: 'Harika karar. E-posta taslağı açılıyor…',
    sudo: 'tedem bu olayı yetkililere bildirecek. (Şaka. sudo hire tedem dene.)',
    rm: 'İyi deneme.',
    hello: 'Merhaba! Buraya kadar geldiğin için teşekkürler.',
  },

  errors: {
    game: 'Logoyu deliğe sürükle, ana sayfaya düş.',
    gameLabel: 'Logoyu deliğe düşür, ana sayfaya git',
    label: (status) => `Hata ${status}`,
    403: {
      title: 'Erişim engellendi',
      message: 'Bu sayfa var ama sana kapalı.',
    },
    404: {
      title: 'Sayfa bulunamadı',
      message: 'Aradığın sayfa yok ya da başka bir yere taşınmış.',
    },
    500: {
      title: 'Bir şeyler ters gitti',
      message: 'Benim tarafımda bir şey bozuldu, sayfa açılamadı. Biraz sonra tekrar dener misin?',
    },
    503: {
      title: 'Birazdan buradayım',
      message: 'Sitede küçük bir bakım yapıyorum. Birkaç dakika sonra tekrar uğrar mısın?',
    },
    reportProblem: 'Sorun bildir',
    tryThese: 'Ya da buradan devam et',
  },
};

export default tr;
