import { LEGAL_TITLES } from '@/i18n/legal/titles';
import type { LegalDocuments } from '@/i18n/legal/types';

/*
 * Turkish legal documents: the same documents and section ids as en.ts.
 */

const tr: LegalDocuments = {
  privacy: {
    title: LEGAL_TITLES.tr.privacy,
    description:
      "tedem.dev'in hangi kişisel verileri, neden ve ne kadar süreyle işlediği ve bu verilerle ilgili hakların.",
    updated: '2027-01-02',
    summary: [
      'Reklam yok, izleyici yok. Ziyaretler Cloudflare Web Analytics ile çerezsiz ve seni tanımadan sayılır; yazılar da aynı şekilde yalnızca toplam okunma sayılarını tutar.',
      'Sunucu, güvenlik için kısa süreli kayıtlar (IP adresi, sayfa, tarayıcı) tutar; bunlar 14 gün sonra silinir.',
      'Yalnızca sitenin ihtiyaç duyduğu çerezler. Kendin seçtiğin tema cihazında yaklaşık 6 ay hatırlanır; seçene kadar bunun için hiçbir şey kaydedilmez.',
      "Bana e-postayla, iletişim formuyla ya da WhatsApp'tan yazarsan mesajın yalnızca sana yanıt vermek için kullanılır; form mesajları sitede saklanmaz.",
      'Soru sayfasında adın da e-postan da isteğe bağlıdır; e-postan yalnızca sorunun yayımlanmasını istemezsen gerekir. E-postan yalnızca cevabı sana göndermek için kullanılır ve gönderilince siteden silinir.',
      'Atölye sayfasında e-postanı bırakırsan yalnızca onay bağlantısını göndermek ve seçtiğin projenin çıktığını bir kez haber vermek için kullanılır; bu haber gönderilince siteden silinir.',
    ],
    sections: [
      {
        id: 'controller',
        title: 'Veri sorumlusu',
        blocks: [
          "tedem.dev, İstanbul'da yaşayan {owner} tarafından yürütülen kişisel bir web sitesidir. Burada anlatılan kişisel veriler için 6698 sayılı Kişisel Verilerin Korunması Kanunu (KVKK) ve uygulandığı durumlarda AB Genel Veri Koruma Tüzüğü (GDPR) kapsamında veri sorumlusu {owner}'dır.",
          'Bu politika ya da verilerinle ilgili her konuda {email} adresine yazabilirsin.',
        ],
      },
      {
        id: 'data',
        title: 'Hangi veriler, neden işlenir',
        blocks: [
          {
            table: {
              head: ['Veri', 'Amaç', 'Hukuki sebep', 'Saklama süresi'],
              rows: [
                [
                  'Sunucu kayıtları: IP adresi, tarih ve saat, istenen sayfa, tarayıcı bilgisi (user agent), gelinen sayfa',
                  'Siteyi güvenli ve çalışır tutmak, hataları ve kötüye kullanımı tespit etmek',
                  'Meşru menfaat (KVKK md. 5/2-f, GDPR md. 6(1)(f))',
                  '14 gün',
                ],
                [
                  'Oturum kayıtları: her ziyaret için rastgele bir oturum numarası, IP adresin, tarayıcı bilgin (user agent) ve son isteğinin zamanı; giriş yaptıysan hesabın da',
                  'Ziyaretini bir arada tutmak: formlar, gönderimden sonraki mesajlar ve girişin',
                  'Meşru menfaat; sitenin çalışması için zorunlu',
                  'Son isteğinden sonra 2 saat; ardından 1 gün içinde silinir',
                ],
                [
                  'Zorunlu çerezler',
                  'Oturum, formları sahte isteklere karşı koruma',
                  'Meşru menfaat; sitenin çalışması için zorunlu',
                  'Aşağıdaki "Çerezler" bölümüne bak',
                ],
                [
                  'Tercih (çerez ve tarayıcının yerel depolaması): yalnızca sen seçersen tema',
                  'Seçimini ziyaretler arasında hatırlamak',
                  'Saklandığını belirten bir düğmeyle yaptığın kendi seçimin; meşru menfaat (KVKK md. 5/2-f, GDPR md. 6(1)(f))',
                  'Seçiminden sonra yaklaşık 6 ay ya da sen silene kadar',
                ],
                [
                  'Gönderdiğin e-postalar ve iletişim formu mesajları: adın, e-posta adresin, seçtiğin konu, mesajın ve sayfanın dili; bir karşılama sayfasından (örneğin tedem.dev/x) yazdıysan geldiğin platform da. Form mesajları sitede saklanmaz, bana e-posta olarak iletilir.',
                  'Mesajını okumak ve yanıtlamak',
                  'Meşru menfaat; talebin üzerine atılan adımlar (KVKK md. 5/2-c, GDPR md. 6(1)(b))',
                  'Yazışma bitene kadar, en fazla 2 yıl',
                ],
                [
                  'Yorumlar: adın, e-posta adresin ve yorumun',
                  'Yorumu incelendikten sonra adınla yayımlamak; e-posta adresi hiçbir zaman gösterilmez, yalnızca sana özelden yanıt vermek ya da kötüye kullanımla ilgilenmek için kullanılır.',
                  'Yayımlanma talebin (KVKK md. 5/2-c, GDPR md. 6(1)(b)); moderasyon için meşru menfaat',
                  'Yazı yayında kaldıkça ya da kaldırılmasını isteyene kadar',
                ],
                [
                  'Soru sayfasındaki sorular: sorun, seçtiğin kâğıt rengi, sayfanın dili, yayımlanmasını isteyip istemediğin ve verdiysen adın ile e-posta adresin',
                  'Sorunu okuyup cevaplamak, istersen cevabı bir kez e-postayla göndermek ve özel kalmasını istemediysen soruyu, varsa adını ve cevabı sitede yayımlamak; e-posta adresi hiçbir zaman gösterilmez.',
                  'Cevap talebin (KVKK md. 5/2-c, GDPR md. 6(1)(b)); moderasyon için meşru menfaat',
                  'E-posta adresi, cevap e-postası gönderilene ya da soru silinene kadar; gerisi soru silinene ya da kaldırılmasını isteyene kadar',
                ],
                [
                  'Atölye haber listesi: e-posta adresin, seçtiğin proje ve sayfanın dili',
                  'Adresini onaylaman için sana bir bağlantı göndermek ve onayladıysan projenin çıktığını bir kez e-postayla haber vermek. Onaylayana kadar adresin listeye alınmaz; yalnızca bir adrese gidecek onay e-postalarını sınırlamak için tek yönlü özeti (hash) tutulur.',
                  'Haber verilme talebin (KVKK md. 5/2-c, GDPR md. 6(1)(b))',
                  'Bu e-posta gönderilene ya da silinmesini isteyene kadar; özet 1 gün geçerlidir ve ardından 1 gün içinde silinir',
                ],
                [
                  'Sınırlar: bir formu ya da WhatsApp düğmesini kullandığında, giriş yaptığında ya da bir yazı okuduğunda IP adresin ve bunu kaç kez yaptığın; mesajınla ya da yazıyla ilişkilendirilmez. IPv6 kullanıyorsan adresin yalnızca ağ bölümü tutulur. Parola sıfırlama bağlantısı istendiğinde, yazılan e-posta adresinin tek yönlü özeti (hash) de sayılır.',
                  "Kısa sürede çok sayıda gönderimi ve spam'i engellemek",
                  'Meşru menfaat (KVKK md. 5/2-f, GDPR md. 6(1)(f))',
                  'Sayım en fazla 1 gün geçerlidir ve ardından 1 gün içinde silinir.',
                ],
                [
                  'Okunma sayısı: IP adresin ve tarayıcı bilgin, yazıyla birlikte, o güne özel ve ertesi gün silinen rastgele bir anahtarla tek yönlü özetlenir (hash); IP adresinin kendisi bununla birlikte saklanmaz. Adresin ağ bölümü de yazıyla birlikte aynı şekilde özetlenir ve sayılır.',
                  'Bir yazıyı gerçekten okuduğunda (sayfada bir süre kalıp yazının bir kısmını geçtiğinde) toplam okunma sayısını bir artırmak, aynı kişiyi aynı gün bir kez saymak ve bir ağın bir yazıya günde ekleyebileceği okumayı sınırlamak',
                  'Meşru menfaat (KVKK md. 5/2-f, GDPR md. 6(1)(f))',
                  'Özet 2 gün; ağın sayımı 1 gün geçerlidir ve ardından 1 gün içinde silinir; yazının toplam okunma sayısı kalıcıdır ama kimseyle ilişkilendirilemez.',
                ],
                [
                  'Ziyaret istatistikleri: açtığın sayfa (sorgu dizesi olmadan), geldiğin sayfa, tarayıcın, işletim sistemin ve cihaz türün, ülken ve sayfanın ne kadar hızlı yüklendiği. Çerez ya da tanımlayıcı kullanılmaz; ziyaretler seninle ilişkilendirilemez.',
                  'Siteye kaç kişinin geldiğini, hangi sayfaların okunduğunu ve sitenin ne kadar hızlı olduğunu görmek',
                  'Meşru menfaat (KVKK md. 5/2-f, GDPR md. 6(1)(f))',
                  "Cloudflare tüm kayıtları 7 gün, sonra yaklaşık %10'luk bir örneklemi tutar; istatistikler en fazla 6 ay geriye gider.",
                ],
                [
                  'Hesap verileri, yalnızca hesabın varsa: ad, e-posta, parola (özetlenmiş olarak), iki adımlı doğrulama ve geçiş anahtarı verileri; parolanı sıfırlamak istersen bunun kaydı da',
                  'Yönetim paneline giriş',
                  'Sözleşmenin kurulması ve ifası (KVKK md. 5/2-c, GDPR md. 6(1)(b))',
                  'Hesap silinene kadar; sıfırlama kaydı 1 saat geçerlidir ve ardından 1 gün içinde silinir',
                ],
              ],
            },
          },
          'Veriler elektronik ortamda toplanır: Bir kısmını formlarda ya da e-postayla sen verirsin; gerisi siteyi kullanırken sunucu kayıtları, çerezler ve yukarıdaki sayımlar yoluyla otomatik olarak oluşur.',
          'Sunucunun yedekleri en fazla 14 gün saklanır. Siteden silinen veriler o zamana kadar yedeklerde kalabilir; yedekler yalnızca bir arızadan sonra siteyi geri getirmek için kullanılır.',
          'Kişisel veriler otomatik karar verme ya da profilleme için kullanılmaz.',
          'Onaylanan bir yorum ve verdiğin ad, yazının sayfasında herkese açık olur; o zamana kadar yorumu yalnızca ben görürüm, onaylamadıklarımı silerim.',
          'Cevaplanan bir soru, varsa verdiğin ad ve cevap, soru sayfasında herkese açık olur. "Sitede yayımlama, yalnızca bana yaz" seçeneğini işaretlersen hiçbiri yayımlanmaz.',
        ],
      },
      {
        id: 'not-collected',
        title: 'Toplanmayanlar',
        blocks: [
          {
            list: [
              'Ziyaretçi profili yok, reklam yok. Tutulan istatistikler yalnızca yukarıda anlatılan ziyaret istatistikleri ve toplam okunma sayısıdır; ikisi için de çerez kullanılmaz.',
              'Başka şirketlere bilgi gönderen sosyal medya eklentisi ya da gömülü içerik yok.',
              'Fontlar ve diğer tüm dosyalar sitenin kendi adresinden (tedem.dev) sunulur. Tek istisna aşağıda anlatılan Cloudflare Web Analytics scriptidir; tarayıcın bunun dışında harici bir font, script ya da içerik servisine istek göndermez.',
              'Verilerin hiçbir şekilde satılmaz ya da kiralanmaz.',
            ],
          },
          'Diğer sitelere (GitHub, LinkedIn ve diğerleri) verilen bağlantılar düz bağlantılardır. Birine tıkladığında o sitenin kendi gizlilik politikası geçerli olur.',
        ],
      },
      {
        id: 'cookies',
        title: 'Çerezler',
        blocks: [
          'Çerez, tarayıcının bir site için sakladığı küçük bir dosyadır. tedem.dev şu çerezleri kullanır:',
          {
            table: {
              head: ['Ad', 'Tür', 'Amaç', 'Süre'],
              rows: [
                ['tedem-session', 'Zorunlu', 'Oturumunu (hesabın varsa girişini) sürdürür', '2 saat hareketsizlik'],
                ['XSRF-TOKEN', 'Zorunlu', 'Formları siteler arası sahte isteklere karşı korur', '2 saat hareketsizlik'],
                [
                  'appearance',
                  'Tercih',
                  'Seçtiğin temayı (açık ya da koyu) hatırlar',
                  'Seçiminden sonra yaklaşık 6 ay',
                ],
                [
                  'remember_web_...',
                  'Zorunlu',
                  'Yalnızca hesabın varsa ve girişte "Remember me" kutusunu işaretlersen: girişini açık tutar',
                  'Yaklaşık 13 ay ya da çıkış yapana kadar',
                ],
                [
                  'sidebar_state',
                  'Zorunlu',
                  'Yalnızca yönetim panelinde: yan menüyü bıraktığın gibi açık ya da kapalı tutar',
                  '7 gün',
                ],
              ],
            },
          },
          'Site onlarsız çalışmadığı için zorunlu çerezler kapatılamaz. Tercih çerezi yalnızca açık ya da koyu temayı kendin seçtiğinde kaydedilir ve yalnızca bu sözcüğü (light ya da dark) tutar; sunucu bununla sayfayı doğru temayla gönderir. Herhangi bir sayfanın altında "Sistem"i seçersen yerel depolamadaki kopyasıyla birlikte silinir.',
          'Seçimin, süresinin dolacağı zamanla birlikte tarayıcının yerel depolamasına da (localStorage) yazılır ve oradan sunucuya gönderilmez. Sen seçene kadar hiçbir şey yazılmaz, siteyi ziyaret etmen de süreyi uzatmaz; süre dolunca seçimin bir sonraki ziyaretinde silinir. Tarayıcın tema çerezini daha erken silerse çerez, kalan süre için buradaki kopyadan yeniden oluşturulur:',
          {
            table: {
              head: ['Ad', 'Tür', 'Amaç', 'Süre'],
              rows: [
                ['appearance', 'Tercih', 'Seçtiğin temayı hatırlar', 'Yaklaşık 6 ay ya da "Sistem"i seçene kadar'],
              ],
            },
          },
          "Bunların hepsini istediğin zaman tarayıcının ayarlarından tedem.dev'in verilerini temizleyerek de silebilirsin. Hangi durumları açtığın hiçbir yere kaydedilmez: Sayfa bunu yalnızca kapanana ya da yeniden yüklenene kadar hatırlar.",
        ],
      },
      {
        id: 'sharing',
        title: 'Verilere başka kimler erişir',
        blocks: [
          {
            list: [
              'Barındırma: Site, Google Cloud Platform üzerindeki bir sanal sunucuda çalışır; Google yukarıdaki verileri yalnızca bu sunucuyu çalıştırmak için işler.',
              "Ağ ve güvenlik: Siteye gelen her istek, sunucuya ulaşmadan önce Cloudflare'in ağından geçer. Cloudflare; IP adresini ve istek bilgilerini siteyi sana yakın bir noktadan hızlı sunmak, dosyaları önbellekte tutmak ve saldırıları engellemek için işler. Bir sayfa yüklenemezse tarayıcın bu hatayı (Network Error Logging) Cloudflare'e bildirebilir. Ziyaretleri de Cloudflare Web Analytics ile sayar: Cloudflare her sayfaya static.cloudflareinsights.com'dan yüklenen küçük bir script ekler; tarayıcın yukarıda anlatılan ziyaret istatistiklerini tedem.dev'e gönderir ve Cloudflare bunları orada alır. Cloudflare çerez eklemez ve verileri yalnızca bu hizmetler için işler.",
              'E-posta: Gönderdiğin mesajlar e-posta sağlayıcımda saklanır. İletişim formundan gelen mesajlar bana Resend üzerinden e-posta olarak iletilir, soruna verilen cevap, adresini onaylama bağlantısı, bir projenin çıktığı haberi ve hesabın varsa parola sıfırlama bağlantısı gibi hesap e-postaları da sana aynı yolla gönderilir; Resend bunları yalnızca bu gönderim için işler ve her birinin bir kopyasını, gittiği adresle birlikte, 30 gün saklar.',
              "WhatsApp: WhatsApp düğmesine basarsan WhatsApp'a (Meta) geçersin; orada yazdıkların için WhatsApp'ın kendi gizlilik politikası geçerlidir. Telefon numaran ve mesajların yalnızca sana yanıt vermek için kullanılır.",
              'Resmî makamlar: yalnızca kanunen zorunlu olduğunda',
            ],
          },
          "Bu sağlayıcılar verileri Türkiye dışında saklayabilir. Bu aktarımlar KVKK'nin 9. maddesinin ve uygulandığı durumlarda GDPR'nin V. bölümünün öngördüğü güvencelere, örneğin standart sözleşmelere dayanır.",
        ],
      },
      {
        id: 'security',
        title: 'Güvenlik',
        blocks: [
          'Site yalnızca HTTPS üzerinden sunulur. Parolalar özetlenerek saklanır, oturumlar şifrelenir, giriş denemeleri sınırlandırılır; hesaplarda iki adımlı doğrulama ve geçiş anahtarı kullanılabilir. Hiçbir sistem kusursuz değildir; bir sorun bulursan lütfen {email} adresine bildir.',
        ],
      },
      {
        id: 'rights',
        title: 'Hakların',
        blocks: [
          "KVKK'nin 11. maddesi ve uygulandığı durumlarda GDPR uyarınca:",
          {
            list: [
              'kişisel verilerinin işlenip işlenmediğini öğrenme, işlenmişse bilgi talep etme;',
              'işlenme amacını ve amacına uygun kullanılıp kullanılmadığını öğrenme;',
              'yurt içinde ya da yurt dışında aktarıldığı üçüncü kişileri bilme;',
              'eksik ya da yanlış işlenmişse düzeltilmesini, silinmesini ya da yok edilmesini isteme;',
              'bu düzeltme ve silme işlemlerinin verilerin aktarıldığı üçüncü kişilere bildirilmesini isteme;',
              'yalnızca otomatik sistemlerle analiz edilmesi sonucu aleyhine bir sonuç çıkmasına itiraz etme;',
              'kanuna aykırı işleme nedeniyle zarara uğrarsan zararın giderilmesini talep etme;',
              'GDPR kapsamında ayrıca işlemenin kısıtlanmasını isteme, işlemeye itiraz etme, verilerini taşınabilir biçimde alma ve rızanı istediğin zaman geri alma haklarına sahipsin.',
            ],
          },
          "Başvurularını {email} adresine gönderebilirsin; ücretsiz ve en geç 30 gün içinde yanıtlanır. Ayrıca Kişisel Verileri Koruma Kuruluna ya da AB'de bulunuyorsan kendi ülkendeki veri koruma otoritesine şikâyette bulunabilirsin.",
        ],
      },
      {
        id: 'children',
        title: 'Çocuklar',
        blocks: [
          'Site çocuklara yönelik değildir. Bir çocuğun kişisel veri gönderdiğini düşünüyorsan {email} adresine yaz; veriler silinir.',
        ],
      },
      {
        id: 'changes',
        title: 'Bu politikadaki değişiklikler',
        blocks: [
          'Bu politika site değiştikçe güncellenir. En üstteki tarih son sürümü gösterir; önemli değişiklikler ayrıca burada belirtilir:',
          {
            list: [
              '1 Ocak 2027: Site artık çerezler için izin sormuyor. Yalnızca kendin seçtiğin temayı yaklaşık 6 ay hatırlıyor; terminalin görünümünü ve hangi durumları gördüğünü artık kaydetmiyor. Bunlar için daha önce sakladıkları, örneğin çerez sorusuna verdiğin yanıt, bir sonraki ziyaretinde siliniyor.',
              "26 Aralık 2026: Atölyeye bırakılan bir adres, ancak sen onaylayınca listeye alınıyor. Politika artık oturum kayıtlarını, yedekleri, Resend'in sakladığı kopyaları ve yönetim panelinin iki çerezini de anlatıyor; teman bir yıl yerine yaklaşık altı ay hatırlanıyor.",
            ],
          },
        ],
      },
    ],
  },

  terms: {
    title: LEGAL_TITLES.tr.terms,
    description: "tedem.dev'i kullanma kuralları: içerik sahipliği, kabul edilebilir kullanım, hesaplar ve sorumluluk.",
    updated: '2027-01-01',
    summary: [
      'Siteyi okumak ücretsiz; lütfen adil kullan.',
      'Yazılar ve tasarım bana ait; alıntı yaparken bağlantı ver.',
      'Yazılardaki kod parçalarını kendi projelerinde kullanabilirsin.',
      'Her şey olduğu gibi, kişisel görüş olarak ve garantisiz paylaşılır.',
    ],
    sections: [
      {
        id: 'about',
        title: 'Bu koşullar hakkında',
        blocks: [
          'Bu koşullar, {owner} tarafından yürütülen tedem.dev ve tüm sayfaları ("site") için geçerlidir. Siteyi kullanarak bu koşulları kabul etmiş olursun; kabul etmiyorsan lütfen siteyi kullanma.',
          'Kişisel verilerin nasıl işlendiğini anlatan {privacy} bu koşulların bir parçasıdır.',
        ],
      },
      {
        id: 'content',
        title: 'İçerik ve fikrî haklar',
        blocks: [
          "Aksi belirtilmedikçe sitedeki yazılar, metinler, tasarım ve görseller {owner}'a aittir ve 5846 sayılı Fikir ve Sanat Eserleri Kanunu başta olmak üzere telif hukuku ile korunur.",
          {
            list: [
              'Kaynak göstererek ve özgün sayfaya bağlantı vererek kısa alıntılar yapabilirsin.',
              'Yazıların tamamını yeniden yayımlamak, çevirmek ya da ticari amaçla kullanmak yazılı izin gerektirir.',
              'Yazılardaki kod parçalarını, yazıda aksi belirtilmedikçe, kendi projelerinde ücretsiz ve garantisiz olarak kullanabilirsin.',
              'Diğer ürünlerin ad ve logoları sahiplerine aittir ve yalnızca onlara atıf için kullanılır.',
            ],
          },
        ],
      },
      {
        id: 'acceptable-use',
        title: 'Kabul edilebilir kullanım',
        blocks: [
          'Siteyi kullanırken şunları yapma:',
          {
            list: [
              'izinsiz olarak siteye sızmaya, işleyişini bozmaya ya da güvenliğini test etmeye çalışmak (güvenlik bildirimlerini {email} adresine memnuniyetle beklerim);',
              'sunucuyu yoran otomatik istekler göndermek ya da istek sınırlarını aşmaya çalışmak;',
              'içeriği insanları yanıltmak ya da kendini {owner} gibi göstermek için kullanmak.',
            ],
          },
          'Bu kurallara uymayanların erişimi engellenebilir.',
        ],
      },
      {
        id: 'accounts',
        title: 'Hesaplar',
        blocks: [
          'Yönetim paneli siteyi yönetmek için vardır; sitede üyelik yoktur. Hesabın varsa giriş bilgilerini güvende tutmak senin sorumluluğundadır. Bu koşullara uymayan ya da kullanılmayan hesaplar bildirim yapılmadan askıya alınabilir veya silinebilir.',
        ],
      },
      {
        id: 'comments',
        title: 'Yorumlar',
        blocks: [
          'Yorumlar yayımlanmadan önce incelenir; gerekçe gösterilmeden reddedilebilir ya da istendiği zaman kaldırılabilir. Yorum yazarken:',
          {
            list: [
              'Saygılı ol ve yazının konusundan uzaklaşma.',
              'Reklam, spam, hukuka aykırı içerik ya da başkalarının kişisel verilerini paylaşma.',
              'Kendini başkası gibi gösterme.',
            ],
          },
          'Yazdıkların üzerindeki haklar sende kalır ve içeriğinden sen sorumlusun. Yorum göndererek yorumunun verdiğin adla sitede gösterilmesine izin vermiş olursun. Yorumlarından birinin kaldırılmasını istersen {email} adresine yaz.',
        ],
      },
      {
        id: 'questions',
        title: 'Sorular',
        blocks: [
          'Soru sayfasında yorumlar için geçerli kurallar geçerlidir. Sorular cevaplanmayabilir, gerekçe gösterilmeden silinebilir; yayımlanmadan önce yazım hataları düzeltilebilir ya da kişisel bilgiler çıkarılabilir.',
          'Soru göndererek, özel kalmasını istemediysen, sorunun ve verdiysen adının cevabıyla birlikte sitede gösterilmesine izin vermiş olursun. Kaldırılmasını istersen {email} adresine yaz.',
        ],
      },
      {
        id: 'links',
        title: 'Diğer sitelere bağlantılar',
        blocks: [
          "Site, kolaylık olsun diye başka sitelere bağlantı verir. Bu siteler {owner}'ın kontrolünde değildir; içeriklerinden ve uygulamalarından {owner} sorumlu değildir.",
        ],
      },
      {
        id: 'warranty',
        title: 'Garanti yoktur',
        blocks: [
          'İçerik kişisel görüş ve deneyimdir, zamanla güncelliğini yitirebilir ve profesyonel tavsiye niteliği taşımaz. Site, doğru, eksiksiz ya da her zaman erişilebilir olduğuna dair hiçbir garanti verilmeden "olduğu gibi" ve "erişilebildiği ölçüde" sunulur.',
        ],
      },
      {
        id: 'liability',
        title: 'Sorumluluğun sınırlandırılması',
        blocks: [
          'Kanunun izin verdiği ölçüde {owner}, sitenin ya da içeriğinin kullanımından veya kullanılamamasından doğan zararlardan sorumlu değildir. Bu koşullardaki hiçbir hüküm, kasıt ya da ağır ihmal gibi kanunen sınırlandırılamayan sorumlulukları sınırlamaz.',
        ],
      },
      {
        id: 'changes',
        title: 'Bu koşullardaki değişiklikler',
        blocks: [
          'Bu koşullar güncellenebilir; en üstteki tarih son sürümü gösterir. Bir değişiklikten sonra siteyi kullanmaya devam etmen yeni sürümü kabul ettiğin anlamına gelir.',
        ],
      },
      {
        id: 'law',
        title: 'Uygulanacak hukuk',
        blocks: [
          'Bu koşullar Türkiye Cumhuriyeti kanunlarına tabidir. Uyuşmazlıklarda, tüketici olarak sahip olduğun emredici haklar saklı kalmak kaydıyla, İstanbul mahkemeleri ve icra daireleri yetkilidir.',
        ],
      },
      {
        id: 'contact',
        title: 'İletişim',
        blocks: ['Bu koşullarla ilgili soruların için: {email}.'],
      },
    ],
  },
};

export default tr;
