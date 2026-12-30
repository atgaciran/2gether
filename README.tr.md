# 2gether

[English](README.md) | **Türkçe**

**2gether**, yalnızca **2 kişinin** kullanması için geliştirilmiş; hesap/kayıt akışı olmayan, **uçtan uca şifreli (E2EE)**, çevrimiçi sohbette **veritabanına tek satır bile yazmayan (Sıfır-DB)**, çevrimdışı bırakılan mesajları ise görüldükten sonra çıkıldığı anda **kalıcı olarak silen** gizlilik odaklı mesajlaşma uygulamasıdır.

> **Kendi Supabase Projenle Çalışma Modeli:** Merkezi bir sunucuya bağımlı olmadan herkes kendi ücretsiz Supabase projesini kurup kendi `.env` dosyasıyla yalnızca 2 kişilik özel uygulamasını lokalde çalıştırabilir veya derleyebilir.

---

## Öne Çıkan Özellikler

- **Uçtan Uca Şifreleme (E2EE):** Mesajlar, yanıtlar ve görseller cihazdan çıkmadan önce **Web Crypto API (`PBKDF2 / 310.000 iterasyon` + `roomSecret` tuzu + `AES-256-GCM`)** ile şifrelenir. Parola asla diske veya sunucuya gönderilmez; veritabanında yalnızca şifreli metin (`ciphertext` + `iv`) bulunur.
- **Çevrimiçi Sıfır-DB / Sıfır-HTTP Modu:**
  - İki kişi de çevrimiçiyken şifreli mesajlar, görseller, görüldü bilgisi (`✓✓`) ve silme olayları **Postgres'e hiç yazılmadan** ve **HTTP `GET`/`POST`/`DELETE` isteği oluşturmadan** doğrudan gizli WebSocket Broadcast kanalıyla iletilir.
  - Teslim onayı (`ACK`) 1.8 saniye içinde gelmezse veya partner çevrimdışıysa, mesaj kaybını önlemek için şifreli olarak Supabase bekleme kutusuna kaydedilir.
- **Görüldü & Çıkışta Kalıcı Silme + Tekil Mesaj Yakma (Ephemeral):**
  - Çevrimdışı bırakılan mesajlar partner tarafından görüldüğünde `seen_at` ile işaretlenir; uygulama kapatıldığında (`Tauri onCloseRequested` / tarayıcı `beforeunload`), kilitlendiğinde (`Ctrl+L` dahil), AFK süresi dolduğunda veya **Temizle** butonuna basıldığında veritabanından kalıcı olarak silinir (`DELETE`).
  - **Tekil mesaj silme:** Herhangi bir mesajı tek tıkla iki taraftan da anında silebilirsin.
  - Mesajlar yalnızca RAM'de yaşar; diske **asla** önbelleklenmez.
- **Şifreli Görsel Paylaşımı:**
  - Dosya seçme, `Ctrl+V` ile panodan yapıştırma veya sürükle-bırak ile görsel ekleme.
  - Görseller istemcide otomatik sıkıştırılır (max 1280px, ~180 KB WebP/JPEG) ve E2EE zarf içinde gönderilir; partner çevrimiçiyken görseller de Sıfır-DB WebSocket üzerinden iletilir, tıklayınca tam ekran önizleme (lightbox) açılır.
- **Yanıtla (Reply), Kopyala & Dayanıklı Arayüz:**
  - Mesajlara alıntı yaparak yanıt verme (alıntıya tıklayınca orijinal mesaja kaydırma), metin kopyalama, otomatik uzayan mesaj kutusu, bağlantı durumu ve otomatik/manuel yeniden bağlanma, hata durumunda taslak kaybetmeden tekrar deneme ve sekme arka plandayken içerik göstermeyen `(1) 2gether` okunmamış sayacı.
- **Girişsiz Güvenlik & AFK Otomatik Kilit:**
  - Hesap/e-posta/telefon kaydı yoktur. Yalnızca cihaz rolü (`Partner A` / `Partner B`) ve **Ortak Şifreleme Parolası** (256-bit rastgele parola üretici ve PBKDF2 doğrulama hash'i dahil) ile çalışır.
  - Ayarlanabilir **AFK Otomatik Kilit** (*Kapalı / 1 / 3 / 5 / 15 / 30 dk*, varsayılan 5 dk) ve anlık temizle-kilitle (`Ctrl + L`).
- **5 Sekmeli Tam Kapsamlı Tema Stüdyosu & Çevrimdışı Emoji Seçici:**
  - Role göre otomatik gelen özel temalar + 6 hazır tema + **Kayıtlı Temalarım** (cihaz sıfırlamada korunur).
  - 11 renk alanı (renk seçici + HEX + WCAG düşük kontrast uyarısı), düz/açılı gradyan arka plan, 6 SVG deseni + opaklık, 5 yazı tipi, yazı boyutu, 3 balon tarzı, köşe yuvarlaklığı, yoğunluk, **JSON tema paylaşımı** ve çevrimdışı aramalı emoji seçici.

---

## Teknoloji Yığını

- **Arayüz:** React 19 + TypeScript + Vite + Tailwind CSS v4 + Lucide Icons
- **Masaüstü (Opsiyonel):** Tauri v2 (Rust + `@tauri-apps/plugin-store`)
- **Altyapı:** Supabase (PostgreSQL + RLS + Realtime Broadcast & Presence)
- **Şifreleme:** Web Crypto API (`AES-256-GCM`, `PBKDF2`, `SHA-256`)

---

## Sıfırdan Kurulum Rehberi (Adım Adım)

Bu projeyi indirip kendi 2 kişilik özel kurulumunu yapmak için aşağıdaki 6 adımı sırayla izle.

### Ön Gereksinimler

- **Node.js** (v20 veya üzeri) ve **npm**
- Ücretsiz bir [Supabase](https://supabase.com/) hesabı
- *(Yalnızca masaüstü `.exe` / `.msi` / `.dmg` derlemek için)* **Rust** ([rustup.rs](https://rustup.rs/)) ve Windows'ta **Visual Studio C++ Build Tools** *(Tarayıcıda `npm run dev` ile çalıştırmak için Rust gerekmez.)*

---

### Adım 1: Kendi Supabase Projeni Oluştur

1. [Supabase Dashboard](https://supabase.com/dashboard) üzerinden yeni bir proje oluştur.
2. Proje oluşturma ekranındaki 3 güvenlik seçeneğini şu şekilde ayarla:
   - **Enable Data API:** ✅ Açık
   - **Grant API access to new tables automatically:** ❌ Kapalı *(En az yetki prensibi)*
   - **Enable RLS on new tables automatically:** ✅ Açık *(Varsayılan olarak tüm erişimi reddeder)*

---

### Adım 2: Veritabanı Şemasını ve Oda Sırrını Kur

1. Önce en az **32 karakterlik rastgele bir oda sırrı** (`ROOM_SECRET`) üret (ör. terminalde `node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"`).
2. Repodaki `supabase/schema.sql` dosyasının içeriğini kopyala ve Supabase Dashboard → **SQL Editor** ekranına yapıştır.
3. Script içindeki `'REPLACE_WITH_YOUR_ROOM_SECRET'` metnini ürettiğin rastgele sırla değiştir ve **Run** butonuna bas.

> **Önemli:** Gerçek oda sırrını hiçbir zaman `supabase/schema.sql` dosyasına kaydedip Git'e commit etme.

---

### Adım 3: Projeyi İndir ve Paketleri Yükle

```bash
git clone https://github.com/atgaciran/2gether.git
cd 2gether
npm install
```

---

### Adım 4: Yerel `.env` Dosyasını Hazırla

1. `.env.example` dosyasını `.env` olarak kopyala:
   ```bash
   # macOS / Linux / Git Bash
   cp .env.example .env

   # Windows PowerShell
   Copy-Item .env.example .env
   ```
2. Supabase Dashboard → **Project Settings → API** ekranından **Project URL** ve **`anon` (public)** anahtarını al, `.env` dosyasını doldur:
   ```env
   VITE_SUPABASE_URL=https://PROJE-ID.supabase.co
   VITE_SUPABASE_ANON_KEY=SUPABASE-ANON-PUBLIC-KEY
   VITE_ROOM_SECRET=ADIM-2DE-URETTIGIN-64-KARAKTERLIK-SIR
   ```

> **Neden `sb_secret` (`service_role`) Değil de `anon` Kullanıyoruz?**
> - `sb_secret` anahtarı tüm RLS kurallarını bypass eden tam admin anahtarıdır ve Supabase tarayıcı/WebView isteklerinde `sb_secret` kullanımını **`401 Forbidden`** ile doğrudan engeller.
> - Bu uygulamada güvenlik 3 katmanlıdır: `anon` (dış kapı) + `VITE_ROOM_SECRET` (`is_valid_room()` RLS kilidi) + **Ortak E2EE Parolası** (`.env`'de asla yer almaz, yalnızca RAM'de mesajları çözer).

- `.env` dosyası `.gitignore` içindedir ve Git'e asla eklenmez.

---

### Adım 5: Uygulamayı Çalıştır veya Masaüstü Paketi Derle

**Hızlı test / tarayıcı geliştirme modu:**
```bash
npm run dev
```
Tarayıcıda `http://localhost:1420` adresini aç. Test etmek için iki ayrı pencere (ör. normal + gizli sekme) açıp birinde `Partner A`, diğerinde `Partner B` seçip **aynı Ortak Şifreleme Parolasını** gir.

**Tauri masaüstü penceresi olarak çalıştırma (Rust gerekir):**
```bash
npm run tauri dev
```

**İki cihaz için kurulum paketi üretme (`.exe` / `.msi` / `.dmg`):**
```bash
npm run tauri build
```
Oluşan kurulum dosyasını (`src-tauri/target/release/bundle/` altında) partnerine gönder. İkiniz de aynı **Ortak Şifreleme Parolasını** girerek hemen kullanmaya başlayabilirsiniz.

> **Güvenlik Uyarısı:** `.env` gömülü kişisel kurulum paketlerini **her zaman kendi bilgisayarında (lokalde)** derle. Public bir fork'ta GitHub Actions ile `.env` gömülü build alınırsa oluşan dosya herkese açık olur.

---

### Adım 6 (Opsiyonel): Supabase Keep-Alive Otomasyonu

Supabase ücretsiz planındaki projeler 7 gün işlem görmezse otomatik duraklatılır (*pause*). Bunu önlemek için repoda `.github/workflows/supabase-keepalive.yml` hazırdır.

Kendi GitHub fork'unda/repoda aktifleştirmek için **Settings → Secrets and variables → Actions** yolunu izle:

1. **Secrets** sekmesine ekle:
   - `SUPABASE_URL` → Supabase Proje URL'in
   - `SUPABASE_ANON_KEY` → Supabase `anon` public anahtarın
2. **Variables** sekmesine ekle:
   - `ENABLE_KEEPALIVE` → `true` *(Public repolarda secret tanımlamayan fork'ların hata almaması için koruma)*
3. **Actions → Supabase Keep-Alive → Run workflow** ile ilk testi yap (`HTTP Status: 200` dönmelidir). Bundan sonra her gün **16:00 (TRT / 13:00 UTC)** saatinde otomatik çalışacaktır.

---

## Kısayollar

| Kısayol | İşlev |
| :--- | :--- |
| `Enter` | Mesaj gönder |
| `Shift + Enter` | Alt satıra geç |
| `Ctrl + V` / `Cmd + V` | Panodan görsel yapıştır |
| `Ctrl + L` / `Cmd + L` | Görülenleri temizle, RAM'i boşalt ve ekranı anında kilitle |
| `Esc` | Açık emoji penceresini veya görsel önizlemeyi kapat |
