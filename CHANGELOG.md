# Değişiklik Günlüğü

## [0.11.3] – 2026-12-26

### Değişenler
- **Yeni uygulama simgesi biçimi:** bütün Renstek uygulamalarının simgesi aynı yuvarlak köşeli biçimde

## [0.11.2] – 2026-12-26

### Değişenler
- **Yeni sürüm numarası:** uygulama artık yeni sıradaki numarasını gösteriyor. Yeni özellik yok

## [0.11.1] – 2026-12-26

### Değişenler
- **Yeni sürüm numaralarına hazırlık:** sürümler bundan sonra 0.1.0'dan başlayan sırayla numaralanacak. Uygulama bu sürümle yeni numaraları da güncelleme olarak tanır; bu yüzden bu sürümü atlamadan kurun

## [0.11.0] – 2026-12-15

### Eklenenler
- **Ingenico yazarkasa POS:** kurulumda Ingenico cihazı tanımlıysa kartla ödemede seçilebilir. Adisyonun tamamı mali fişe yazılır, kalan tutar karttan alınır; onaylanınca mali fiş cihazdan çıkar ve masa **Ödendi** olur
  - Daha önce alınan nakit ödemeler fişe nakit olarak yazılır
  - Cihaz cevap vermezse "Ödeme sonucu bilinmiyor" görünür; kasiyer cihaz ekranına bakıp **Ödeme alındı / Alınmadı** der

## [0.10.0] – 2026-12-15

### Eklenenler
- **Hesabı yazdır:** masa menüsünden ara hesap kasadaki fiş yazıcısından çıkar
- **Kartla öde:** tutar (tamamı ya da kişinin payı) POS cihazına gönderilir. Klasik POS'ta tutar ekranda gösterilir ve sonuç işaretlenir; Android POS'a istek gider. Ödenen masa kasada **Ödendi** görünür ve kasadan kapatılır
- **Ödeme cihazı modu:** POSM bir Android POS cihazına kurulup **Bu cihaz ödeme (POS) cihazı** seçilince kasadan ve garsonlardan gelen tutarları ekranında gösterir (sesli ve titreşimli uyarı); ödeme alınınca kasaya bildirir

## [0.9.1] – 2026-12-15

### Değişenler
- Android uygulaması artık kalıcı imza anahtarıyla imzalanır: bundan sonraki her sürüm, telefondaki uygulamanın üzerine güncelleme olarak kurulur. Daha önce kurulmuş POSM'u bir kereliğine silip bu sürümü kurun

## [0.9.0] – 2026-12-15

### Eklenenler
- **Demo sürüm:** Renstek Server'da lisans yoksa uygulama demo olarak çalışır. Ekranın sol kenarında **DEMO** etiketi görünür; dokununca kalan gün ve sınırlar açılır
  - 30 günlük deneme; süre dolunca kayıtlar görüntülenebilir, yeni kayıt girilemez
  - En fazla 10 oda, 5 masa, 3 personel ve aynı anda 2 cihaz
  - Yazdırılan belgelerde "DEMO SÜRÜM — geçerli belge değildir" yazar
  - Yedek alma, dışa ve içe aktarma kapalıdır
  - Sınıra gelince "Tam sürüm için Renstek ile iletişime geçin" uyarısı çıkar
- Sunucuya lisans kodu girilince demo kısıtları kendiliğinden kalkar

## [0.8.0] – 2026-12-15

> Sürüm numaraları baştan sıralı hale getirildi (1.0.0 → 1.0.9 → 1.1.0 …). Bu sürüm önce v1.3.2 olarak yayımlanmıştı.

### Eklenenler
- **Yeni sürüm bildirimi her cihazda:** Renstek Server güncellenince açık ekranlarda (tarayıcı, ana ekran uygulaması, iPhone/iPad dahil) "Yeni sürüm yüklendi · **Yenile**" bildirimi çıkar; uzun süre açık kalan kasa ve telefonlar da yeni sürüme geçer
- Android uygulamasında sunucuda yeni kurulum dosyası varsa "**Güncelle**" bildirimi; uygulama kendini günceller
## [0.7.0] – 2026-12-15

### Eklenenler
- **Uygulama içinden güncelleme:** sunucuya yeni sürüm gelince (sunucuda `update.sh`) uygulama açılışta **Yeni sürüm bulundu** der; **Güncelle**'ye dokununca yeni APK uygulamanın içinde indirilir ve Android'in kurulum ekranı açılır, ayarlar ve kayıtlı sunucu korunur. Uygulama açıkken de yarım saatte bir denetlenir, üstte bildirim çıkar
- Profil → Sunucu ayarları → **Güncellemeleri kontrol et**

## [0.6.0] – 2026-12-15

### Eklenenler
- **Porsiyon:** ürüne dokununca açılan pencerede **½, 1, 1,5, 2 porsiyon** seçilir, fiyat porsiyona göre hesaplanır; birden fazla adetli satırda yalnızca 1 adedinin porsiyonu değiştirilebilir
- **Android uygulaması:** `renstek-posm-<sürüm>.apk` ile POSM telefona uygulama olarak kurulur (Rust/Tauri). İlk açılışta sunucu Wi-Fi'da otomatik aranır ya da IP adresi yazılır; adres saklanır. Dosya Renstek Server ana sayfasındaki **Cihaz uygulamaları** bölümünden indirilebilir
- Profil → **Sunucu ayarları**: bağlı sunucuyu değiştirir

## [0.5.0] – 2026-12-15

### Eklenenler
- **Kişilere yazma:** masada **Kişilere ayır** ile isim eklenir (ya da kişi sayısı kadar "Kişi 1, Kişi 2…" oluşturulur). Ürün eklerken **Kime** çipinden kişi seçilir; bir ürüne dokunup başka kişiye aktarılabilir, birden fazla adetli üründe yalnızca 1 adedi ayrılabilir. Kişiye yazılmayan ürünler ortaktır
- **Ara hesap:** ürünler kişilere göre gruplanır, her kişinin ödeyeceği tutar (ortak ürünlerin eşit payı dahil) ya da kişi başı eşit pay gösterilir. Ödeme kasada kişi kişi veya eşit bölünerek alınır

## [0.4.0] – 2026-12-15

### Eklenenler
- **Renstek Server kurulumu:** satış noktaları, masalar ve garson listesi sunucudaki işletme kurulumundan gelir. Garsonlar kurulumda verilen **kendi PIN'leriyle** girer (demo PIN 1234 yalnızca kurulum yokken geçerlidir); kurulumdan çıkarılan garsonun oturumu kapanır
- **Ek masa:** Masalar ekranındaki **Ek masa** ile isim ve kişi sayısı verip telefondan anında yeni masa açılır; alan seçilebilir, geçici masalar hesap kapanınca kalkar

## [0.3.2] – 2026-12-14

### Düzeltilenler
- **Yükleme penceresi düzeltmesi artık hemen geçerli:** önceki sürümde düzeltilen “her tıklamada yükleme penceresi açılması” sorunu, tarayıcının önbelleğindeki eski dosya yüzünden bazı bilgisayarlarda sürmeye devam ediyordu. Uygulama dosyaları artık her açılışta önce ağdan alınır (bağlantı yoksa önbellekten), güncellemeler ilk açılışta gelir

## [0.3.1] – 2026-12-14

### Değişenler
- Mutfağa gönderilen siparişler, mutfak yazıcısı olarak ayarlanmış kasadan (Renstek POS 0.4.0) otomatik olarak mutfak fişine basılır

### Düzeltilenler
- **Tarayıcıda kullanım:** sayfa tarayıcıda açıldığında hangi düğmeye basılırsa basılsın uygulamayı yükleme penceresi açılıyordu; artık yalnızca **Yükle** düğmesi yükleme penceresini açar. Yüklemek isteğe bağlıdır, uygulama tarayıcıda da normal çalışır

## [0.3.0] – 2026-12-14

### Eklenenler
- **Çeşit seçimi:** çeşidi seçilmesi gereken ürünlerde (ör. dondurma aroması, Türk kahvesi şekeri) ekranın ortasında, arkası bulanık bir seçim penceresi açılır; seçim zorunludur, çok çeşitli ürünlerde üst sınır vardır
- **Malzeme çıkarma:** hamburger gibi ürünler yine tek dokunuşla eklenir (pencere açılmaz). Ürüne dokununca açılan sayfada **Not**'un yanında **Malzemeler** seçeneği vardır; dokunulan malzeme çıkarılır ve mutfağa “Soğansız, turşusuz” olarak gider. Birden fazla adet varsa yalnızca birine ya da hepsine uygulanabilir
- Siparişte, ara hesapta ve kasadaki adisyonda çeşit ve çıkarılan malzemeler görünür

## [0.2.0] – 2026-12-14

### Eklenenler
- **Uygulama olarak yükleme (PWA):** Android'de Chrome ile **Telefona yükle** düğmesi (Masalar ekranındaki şerit ve Profil), iPhone'da Safari → Paylaş → **Ana Ekrana Ekle**; ana ekrandan tam ekran açılır
- **Çevrimdışı açılış:** uygulama bir kez açıldıktan sonra internet ya da sunucu bağlantısı olmadan da açılır; bağlantı gelince en güncel sürüm kendiliğinden yüklenir
- Uygulama simgeleri (192, 512 px ve Android için uyarlanabilir simge)

### Düzeltmeler
- Sürüm yükseltmelerinde kayıtlı adisyonlar ve ayarlar artık sıfırlanmıyor (veri biçimi sürümü uygulama sürümünden ayrıldı)

## [0.1.0] – 2026-12-14

İlk sürüm.

### Eklenenler
- **Renstek Server ile yerel ağda çalışma:** [Renstek Server](https://github.com/tunagirit/renstek-server) (ör. Raspberry Pi) üzerinden açıldığında veriler sunucuda saklanır ve cihazlar arasında anında eşitlenir; bağlantı koparsa değişiklikler cihazda bekler
- PIN ile garson girişi
- Satış noktası ve alana göre masa listesi, “benim masalarım” filtresi
- Masa açma, kişi sayısı, tek dokunuşla ürün ekleme, kategori ve arama
- Hızlı mutfak notları, ürün silme / iptal, mutfağa gönderme
- Ara hesap gösterme ve kasaya hesap isteği
- Masa taşıma ve masa devralma
- Renstek PMS'teki konaklayan misafirlere oda servisi
- Renstek POS ile canlı eşitleme
- Açık ve karanlık tema, telefon güvenli alan desteği
