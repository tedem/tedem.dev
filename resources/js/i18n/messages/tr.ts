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
    posts: 'Yazılar',
    contact: 'İletişim',
    main: 'Ana menü',
    menu: 'Gezinme menüsü',
    admin: 'Yönetim',
    getInTouch: 'Bana yaz',
    switchLabel: 'This page in English',
  },

  paths: {
    about: 'hakkımda',
    posts: 'yazılar',
    contact: 'iletişim',
    approach: 'yaklaşım',
  },

  common: {
    opensInNewTab: '(yeni sekmede açılır)',
    elsewhere: 'Diğer hesaplarım',
    showMore: 'Daha fazla göster',
    showLess: 'Daha az göster',
    backHome: 'Ana sayfaya dön',
    allPosts: 'Tüm yazılar',
    readAboutMe: 'Hakkımda',
    minutes: (count) => `${count} dk`,
    minutesRead: (count) => `${count} dk okuma`,
    read: 'okuma',
  },

  footer: {
    sayHello: 'merhaba-de',
    sayHelloText: 'Yeni projelere, sorulara ve iyi fikirlere açığım.',
    elsewhere: 'diğer-hesaplar',
    rights: 'Tüm hakları saklıdır.',
    backToTop: 'Başa dön',
    theme: { label: 'Tema', light: 'Açık', dark: 'Koyu', system: 'Sistem' },
    cookieSettings: 'Çerez ayarları',
    feed: 'RSS akışı',
    legal: 'Yasal',
  },

  legal: {
    updated: 'Son güncelleme',
    contents: 'bu-sayfada',
    summary: 'Kısaca',
    summaryNote: 'Kısa ve anlaşılır hâli. Bağlayıcı olan, aşağıdaki metnin tamamı.',
    cookieSettings: 'çerez ayarları',
    readAlso: 'Bunlara da göz at',
    questions: 'Aklına takılan bir şey mi var?',
    questionsText: 'Bu sayfadaki her konuda bana yazabilirsin.',
  },

  cookies: {
    path: 'çerezler',
    region: 'Çerez izni',
    title: 'Birkaç çerez, izleme yok',
    text: 'Bu site çalışmak için ve izin verirsen temanı hatırlamak için çerez kullanır. Analitik yok, reklam yok, üçüncü taraflarla paylaşılan bir şey yok.',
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
        text: 'Seçtiğin temayı (açık, koyu ya da sistem) ziyaretler arasında hatırlar.',
      },
    },
  },

  profile: {
    lead: 'Web ürünlerini baştan sona geliştiriyorum: veritabanından ve API’den, insanların her gün dokunduğu arayüze kadar.',
    body: 'Herkesin rahatça kullanabildiği, hızlı açılan ve yıllar sonra da okunabilen işler çıkarmaya önem veriyorum; bir özelliği ilk fikirden yayına kadar sahiplenmeyi seviyorum.',
    role: 'Full stack geliştirici',
    location: 'İstanbul, Türkiye',
    focus: 'Uçtan uca ürünler',
    city: 'İstanbul',
    aboutDescription: 'Kimim, ne yapıyorum, hangi araçlarla çalışıyorum.',
    focusAreas: [
      { label: 'Frontend', value: 'React ve Next.js ile erişilebilir, hızlı arayüzler.' },
      { label: 'Backend', value: 'Node.js, PHP ve Laravel ile API’ler ve veri modelleri.' },
      { label: 'Mobil', value: 'Swift ve SwiftUI ile native iOS uygulamaları.' },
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
          'Etkileşimleri ince ayarla, insanı yoran her şeyi ayıkla ve en küçük ayrıntıya da hak ettiği özeni göster.',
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
    sameTime: 'Seninle aynı saatteyiz',
    difference: (hours, minutes, ahead) =>
      `Senden ${[hours && `${hours} sa`, minutes && `${minutes} dk`].filter(Boolean).join(' ')} ${ahead ? 'ileride' : 'geride'}`,
    timeIn: (city) => `${city} saati`,
    localTimeIn: (city) => `${city} yerel saati`,
    atDesk: 'Büyük ihtimalle masamdayım',
    awayFromDesk: 'Büyük ihtimalle masamda değilim',
    workingHours: (start, end, city) => `Hafta içi genellikle ${city} saatiyle ${start}–${end} arası çalışıyorum.`,
    weekdays: (city) => `Hafta içi, ${city} saatiyle`,
  },

  hero: {
    eyebrow: 'Ayrıntıya düşkün, merakı bitmeyen.',
    // Short on purpose: "Merhaba, ben" wraps the hero heading onto three lines.
    greeting: 'Ben',
    intro:
      'Fikirleri ilk taslaktan son dokunuşa kadar özenle işleyip insanların severek kullandığı ürünlere dönüştürüyorum.',
    exploreWork: 'İşlerime göz at',
    aboutMe: 'Biraz benden',
  },

  aboutSection: {
    tagline: 'Biraz benden',
    title: 'Veritabanından ekrana, baştan sona.',
    bio: 'Biyografi',
    details: 'Ayrıntılar',
    role: 'Rol',
    location: 'Konum',
    experience: 'Deneyim',
    years: (count) => `${count}+ yıl`,
    focus: 'Odak',
    timezone: 'Saat dilimi',
    whatIDo: 'Neler yapıyorum',
    stack: 'Teknolojiler',
    stackIntro: 'Web uygulamalarından native iOS’a, her gün kullandığım diller, framework’ler ve araçlar.',
    stackContinued: 'Teknolojiler, devamı',
    play: 'Oynat',
    pause: 'Duraklat',
    playScrolling: 'Kaydırmayı oynat',
    pauseScrolling: 'Kaydırmayı duraklat',
    moreSections: '(2 bölüm daha: Neler yapıyorum ve Teknolojiler)',
  },

  postsSection: {
    tagline: 'Son yazdıklarım',
  },

  posts: {
    title: 'Kafamı kurcalayanlar.',
    description: 'Bir şeyler üretirken fark ettiklerim ve daha net bir yol arayışım üzerine kısa notlar.',
    emptyTitle: 'Burada henüz yazı yok.',
    emptyDetail: 'Belki hâlâ taslakta bekliyorlar, belki de daha yazılmadılar.',
    listTitle: 'Tüm yazılar',
    columns: { date: 'Tarih', title: 'Başlık', read: 'Süre' },
    breadcrumb: 'Sayfa yolu',
    morePosts: 'Diğer yazılar',
    newer: 'Daha yeni yazı',
    older: 'Daha eski yazı',
    published: 'Yayın',
    updated: 'Güncelleme',
    stats: {
      label: 'Sayılarla arşiv',
      posts: (count: number) => `${count} yazı`,
      minutes: (count: number) => `${count} dk okuma`,
      since: (year: number) => `${year} yılından beri`,
    },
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
    yearCount: (count: number) => `${count} yazı`,
    archive: 'Arşiv',
    readingTime: 'Okuma süresi',
    author: 'Yazar',
    onThisPage: 'Bu yazıda',
    aboutPost: 'Yazı hakkında',
    subscribe: {
      title: 'Yeni yazıları kaçırma',
      text: 'Yeni bir yazı yayımlandığında RSS okuyucuna düşsün; e-posta yok, takip yok.',
      action: 'RSS ile abone ol',
    },
    postCode: 'Yazı kodu',
    copyLink: 'Bağlantıyı kopyala',
    linkCopied: 'Bağlantı kopyalandı',
    copyCode: 'Kodu kopyala',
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
    path: 'yorumlar',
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
    tagline: 'Küçük adımlar, özenli sonuçlar',
    titleStart: 'Önce düşün.',
    titleEnd: 'Sonra özenle yap.',
    description: 'Yol belli olunca güzel sürprizlere yer kalır. Ben oraya genelde şöyle varıyorum.',
  },

  contact: {
    title: 'Aklında güzel bir fikir mi var?',
    description: 'Gel projeni konuşalım, birlikte iyi iş çıkarır mıyız görelim.',
    tagline: 'Güzel şeyler bir sohbetle başlar',
    availability: 'Yeni projelere açığım',
    replyTime: 'Genellikle 24 saat içinde yanıt veririm.',
    emailSubject: 'Proje talebi',
    getInTouch: 'Bana yaz',
    copyEmail: 'E-postayı kopyala',
    copyAddress: 'Adresi kopyala',
    copied: 'Kopyalandı',
    copiedMessage: 'E-posta adresi panoya kopyalandı',
    copyError: 'E-posta adresi kopyalanamadı. Bunun yerine e-posta bağlantısını kullanabilirsin.',
    moreLinks: (count) => `(${count} bağlantı daha)`,
    writeToMe: 'Bana yaz',
    startEmail: 'E-posta gönder',
    whenToExpect: 'Ne zaman dönerim',
    replyTimeLabel: 'Yanıt süresi',
    workingHoursLabel: 'Çalışma saatleri',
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
    elsewhereText: 'Beni bu platformlarda bulabilir ya da doğrudan bana yazabilirsin.',
  },

  errors: {
    label: (status) => `Hata ${status}`,
    403: {
      title: 'Erişim engellendi',
      message: 'Bu sayfa var ama sana kapalı.',
      shell: (path) => `cd: ${path}: Erişim engellendi`,
    },
    404: {
      title: 'Sayfa bulunamadı',
      message: 'Aradığın sayfa yok ya da başka bir yere taşınmış.',
      shell: (path) => `cd: ${path}: Böyle bir dosya ya da dizin yok`,
    },
    500: {
      title: 'Bir şeyler ters gitti',
      message: 'Benim tarafımda bir şey bozuldu, sayfa açılamadı. Biraz sonra tekrar dener misin?',
      shell: (path) => `${path}: süreç 1 koduyla sonlandı`,
    },
    503: {
      title: 'Birazdan buradayım',
      message: 'Sitede küçük bir bakım yapıyorum. Birkaç dakika sonra tekrar uğrar mısın?',
      shell: (path) => `${path}: hizmet kullanılamıyor`,
    },
    reportProblem: 'Sorun bildir',
    tryThese: 'Ya da buradan devam et',
  },
};

export default tr;
