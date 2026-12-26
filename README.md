<p align="center">
  <img src="docs/afis.png" alt="Renstek POSM">
</p>

<p align="center">
  <a href="https://tunagirit.github.io/renstek-posm/"><img src="https://img.shields.io/badge/▶_Live_demo-F26B1F?style=for-the-badge" alt="▶ Live demo"></a>
  &nbsp;
  <a href="https://github.com/tunagirit/renstek-posm/releases/latest"><img src="https://img.shields.io/badge/⬇_Download-111827?style=for-the-badge" alt="⬇ Download"></a>
</p>

<p align="center">
  <img src="https://img.shields.io/badge/HTML5-E34F26?style=for-the-badge&logo=html5&logoColor=white" alt="HTML5">
  <img src="https://img.shields.io/badge/CSS-663399?style=for-the-badge&logo=css&logoColor=white" alt="CSS">
  <img src="https://img.shields.io/badge/JavaScript-F7DF1E?style=for-the-badge&logo=javascript&logoColor=black" alt="JavaScript">
  <img src="https://img.shields.io/badge/Rust-000000?style=for-the-badge&logo=rust&logoColor=white" alt="Rust">
  <img src="https://img.shields.io/badge/Tauri-24C8DB?style=for-the-badge&logo=tauri&logoColor=white" alt="Tauri">
  <img src="https://img.shields.io/badge/Kotlin-7F52FF?style=for-the-badge&logo=kotlin&logoColor=white" alt="Kotlin">
</p>

<p align="center">
  <a href="https://github.com/tunagirit/renstek-posm/releases/latest"><img src="https://img.shields.io/github/v/release/tunagirit/renstek-posm?label=version&color=F26B1F" alt="Latest version"></a>
  <img src="https://img.shields.io/badge/Android_%7C_iPhone_%7C_Web-455a64" alt="Android | iPhone | Web">
  <img src="https://img.shields.io/badge/license-All%20rights%20reserved-b71c1c" alt="All rights reserved">
</p>

<p align="center"><a href="#english">English</a> · <a href="#türkçe">Türkçe</a></p>

<p align="center">
  <img src="docs/masalar.png" width="24%" alt="Tables">
  <img src="docs/urun-ekle.png" width="24%" alt="Add items">
  <img src="docs/siparis.png" width="24%" alt="Order">
  <img src="docs/giris.png" width="24%" alt="Login">
</p>

---

<a id="english"></a>

## 🇬🇧 English

### What is it?
**Renstek POSM** (M = mobile) is the waiter app of **[Renstek POS](https://github.com/tunagirit/renstek-pos)**. Staff log in with a PIN, open tables, add items with one tap, add kitchen notes and send the order to the kitchen. Tables, items and bill requests appear on the Renstek POS till instantly; payment is taken at the till.

Demo PIN: **1234**. Data stays in your own browser.

### 🧩 Features
| | |
|---|---|
| 🔐 **Login** | Pick the waiter, enter a 4-digit PIN. |
| 🪑 **Tables** | Restaurant, Lobby Bar, Pool Bar and Room Service; areas, “my tables”, open amount and time seated; open an **extra table** with a name and seat count from the phone. |
| ➕ **Ordering** | Category chips, search, one-tap +/−, **half, 1.5 and double portions**, quick kitchen notes (rare, no onion, no ice…). Write items to guests **by name** within one table; the interim bill shows what each guest pays, so the till can take payment person by person. |
| 🍦 **Options** | Required choices (ice-cream flavours, coffee sugar) in a centred pop-up; tap a line → **Ingredients** to remove items (“no onion”). |
| 🍳 **Kitchen** | New items stay pending until sent; sent items are marked. |
| 🔔 **Bill** | Show the pre-bill to the guest and send a bill request to the till. |
| 🔁 **Table actions** | Covers, move table, take over a colleague's table. |
| 🛎️ **Room service** | Pick an in-house guest from Renstek PMS and take the order. |

### ▶️ Live demo
**https://tunagirit.github.io/renstek-posm/** — best on a phone; on a desktop it opens in a phone-sized frame.

### 📲 Install as an app
**Android app (APK):** download `renstek-posm-<version>.apk` from the Renstek Server home page (*Cihaz uygulamaları*) or from [Releases](https://github.com/tunagirit/renstek-posm/releases/latest) and install it. On first start the app finds the server on the Wi-Fi by itself (*Ağda ara*) or you type its IP address; Profile → *Sunucu ayarları* changes it later.

**Without installing:** open it in Chrome and tap **Yükle** (or Profile → *Telefona yükle*). **iPhone:** in Safari tap Share → **Add to Home Screen**.

### 🖥️ Local server
Install **[Renstek Server](https://github.com/tunagirit/renstek-server)** on a small in-house server (mini PC, Raspberry Pi, Linux or Windows) and open the app from it: data is stored on the server and every device on the same Wi-Fi sees changes instantly.

Design your business on the server's **setup** page (`http://<server>:3000/kurulum`): outlets, tables and waiters are defined there and the app picks it up automatically.

---

<a id="türkçe"></a>

## 🇹🇷 Türkçe

### Nedir?
**Renstek POSM** (M = mobil), **[Renstek POS](https://github.com/tunagirit/renstek-pos)**'un garson uygulamasıdır. Personel PIN ile giriş yapar, masa açar, ürünleri tek dokunuşla ekler, mutfak notu yazar ve siparişi mutfağa gönderir. Masalar, ürünler ve hesap istekleri Renstek POS kasasında anında görünür; ödeme kasada alınır.

Demo PIN: **1234**. Veriler yalnızca senin tarayıcında saklanır.

### 🧩 Özellikler
| | |
|---|---|
| 🔐 **Giriş** | Garsonu seç, 4 haneli PIN gir. |
| 🪑 **Masalar** | Restoran, Lobi Bar, Havuz Bar ve Oda servisi; alanlar, “benim masalarım”, açık tutar ve oturma süresi; telefondan isim ve kişi sayısıyla **ek masa**. |
| ➕ **Sipariş** | Kategori çipleri, arama, tek dokunuşla +/−, **yarım, 1,5 ve 2 porsiyon**, hızlı mutfak notları (az pişmiş, soğansız, buzsuz…). Bir masada ürünleri **isimle kişilere** yazma; ara hesapta kimin ne ödeyeceği görünür, kasada kişi kişi ödenir. |
| 🍦 **Seçenekler** | Zorunlu çeşit seçimi (dondurma aroması, kahve şekeri) ekranın ortasında açılır; satıra dokun → **Malzemeler** ile malzeme çıkar (“soğansız”). |
| 🍳 **Mutfak** | Yeni ürünler gönderilene kadar bekler; gönderilenler işaretlenir. |
| 🔔 **Hesap** | Misafire ara hesabı göster, kasaya hesap isteği gönder. |
| 🔁 **Masa işlemleri** | Kişi sayısı, masa taşıma, başka garsonun masasını devralma. |
| 🛎️ **Oda servisi** | Renstek PMS'ten konaklayan misafiri seç, siparişi al. |

### 🛣️ Yol haritası
- Sunucu ile cihazlar arası gerçek zamanlı eşitleme
- Ana ekrana eklenebilir uygulama (PWA) ve çevrimdışı çalışma
- Mutfaktan “hazır” bildirimi

### 📲 Uygulama olarak yükleme
**Android uygulaması (APK):** `renstek-posm-<sürüm>.apk` dosyasını Renstek Server ana sayfasından (*Cihaz uygulamaları*) ya da [Releases](https://github.com/tunagirit/renstek-posm/releases/latest) sayfasından indirip kurun. İlk açılışta uygulama sunucuyu Wi-Fi'da kendisi bulur (*Ağda ara*) ya da IP adresini yazarsınız; sonradan Profil → *Sunucu ayarları* ile değiştirilir.

**Kurmadan:** Chrome ile açıp **Yükle**'ye dokunun (veya Profil → *Telefona yükle*). **iPhone:** Safari'de Paylaş → **Ana Ekrana Ekle**.

### 🖥️ Yerel sunucu
**[Renstek Server](https://github.com/tunagirit/renstek-server)**'ı işletmedeki küçük bir sunucuya (mini PC, Raspberry Pi; Linux veya Windows) kurup uygulamayı oradan açın: veriler sunucuda saklanır, aynı Wi-Fi ağındaki tüm cihazlar değişiklikleri anında görür.

İşletmenizi sunucunun **kurulum** sayfasında (`http://<sunucu>:3000/kurulum`) tasarlayın: satış noktalarını, masaları ve garsonları oradan tanımlarsınız; uygulama kurulumu kendiliğinden alır.

### ▶️ Canlı demo
**https://tunagirit.github.io/renstek-posm/** — en iyi telefonda; bilgisayarda telefon boyutunda bir çerçevede açılır.

---

<p align="center">
  © 2026 Renstek · <b>All rights reserved / Tüm hakları saklıdır.</b><br/>
  The source is public for viewing only — see <a href="LICENSE">LICENSE</a>. · Kaynak kodu yalnızca incelenmek için açıktır — <a href="LICENSE">LICENSE</a>.
</p>
