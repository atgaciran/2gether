# 2gether

**2gether**, yalnızca **2 kişinin** kullanması için tasarlanmış; kayıt/giriş (auth) akışı olmayan, **uçtan uca şifreli (E2EE)**, görülen mesajları uygulamadan çıkıldığı anda **kalıcı olarak silen** ve baştan sona özelleştirilebilir tema motoruna sahip, gizlilik odaklı bir masaüstü mesajlaşma uygulamasıdır.

> **BYOS (Bring Your Own Supabase) Modeli:** Merkezi bir sunucuya güvenmek zorunda kalmadan herkes kendi ücretsiz Supabase projesini kurup kendi `.env` bilgileriyle yalnızca 2 kişilik özel uygulamasını derleyebilir.

---

## Özellikler

- **Uçtan Uca Şifreleme (E2EE):** Mesajlar cihazdan çıkmadan önce **Web Crypto API (AES-256-GCM + PBKDF2 / 310.000 iterasyon)** ile şifrelenir. Veritabanı yöneticisi bile mesaj içeriğini okuyamaz.
- **Görüldü & Çıkışta Kalıcı Silme (Ephemeral):**
  - Alıcı mesajı gördüğünde `seen_at` işaretlenir.
  - Uygulama kapatıldığında (`Tauri CloseRequested` / tarayıcı `beforeunload`), görülen tüm mesajlar veritabanından kalıcı olarak silinir (`DELETE`).
  - Beklenmedik kapanmalara karşı bir sonraki açılışta kalan görülmüş mesajlar otomatik temizlenir.
  - Mesajlar ve E2EE parolası **asla diske yazılmaz**; yalnızca RAM içinde yaşar.
- **Girişsiz & Hızlı Kilit:** E-posta, telefon veya hesap kaydı yoktur. Cihaz rolü (`Partner A` / `Partner B`), ortak E2EE parolası ve isteğe bağlı yerel PIN ile çalışır. `Ctrl+L` ile anında kilitlenebilir.
- **Gerçek Zamanlı Deneyim:** Şifreli anlık mesajlaşma, çevrimiçi durumu (*Presence*), "Yazıyor..." göstergesi (*Broadcast*) ve görüldü işareti (`✓✓`).
- **Tam Kapsamlı Tema Stüdyosu:**
  - 6 hazır tema (*Midnight*, *Rose Quartz*, *Forest*, *Ocean*, *Minimal Light*, *AMOLED Black*) + kendi özel temalarını isim vererek kaydetme.
  - 11 arayüz/balon rengi için renk seçici + HEX düzenleme ve WCAG düşük kontrast uyarısı.
  - Düz renk veya açılı **çift renkli gradyan** arka plan + 6 SVG deseni (*Noktalar*, *Izgara*, *Kalpler*, *Yıldızlar*, *Çapraz*) ve opaklık ayarı.
  - 5 yazı tipi, yazı boyutu (`12px–18px`), balon yuvarlaklığı (`4px–24px`), balon tarzı (*Klasik*, *Tam Yuvarlak*, *Çerçeveli*), mesaj aralığı ve **JSON ile tema paylaşımı**.

---

## Teknoloji Yığını

- **Masaüstü:** Tauri v2 (Rust + `@tauri-apps/plugin-store`)
- **Arayüz:** React 19 + TypeScript + Vite + Tailwind CSS v4
- **Veritabanı & Realtime:** Supabase (PostgreSQL + RLS + Realtime Broadcast/Presence)
- **Şifreleme:** Web Crypto API (`AES-256-GCM`, `PBKDF2`, `SHA-256`)

---

## Kurulum Rehberi (Adım Adım)

### Gereksinimler

- **Node.js** (v20+ önerilir) ve **npm**
- Masaüstü penceresi ve `.exe` / `.msi` / `.dmg` derlemesi için **Rust** ([rustup.rs](https://rustup.rs/)) ve Windows'ta **Visual Studio C++ Build Tools** *(Sadece tarayıcıda `npm run dev` ile geliştirmek için Rust gerekmez.)*
- Ücretsiz bir [Supabase](https://supabase.com/) hesabı

---

### Adım 1: Kendi Supabase Projeni Oluştur

1. [Supabase Dashboard](https://supabase.com/dashboard) üzerinden yeni bir proje oluştur.
2. Proje oluşturma ekranındaki güvenlik seçeneklerini şu şekilde işaretle:
   - **Enable Data API:** ✅ Açık
   - **Grant API access to new tables automatically:** ❌ Kapalı *(En az yetki prensibi)*
   - **Enable RLS on new tables automatically:** ✅ Açık *(Varsayılan olarak tüm erişimi reddeder)*

---

### Adım 2: Veritabanı Şemasını Uygula

1. Repodaki `supabase/schema.sql` dosyasının içeriğini kopyala.
2. Supabase Dashboard -> **SQL Editor** ekranına yapıştır.
3. Script içindeki `'REPLACE_WITH_YOUR_ROOM_SECRET'` kısmını **en az 32 karakterlik rastgele, güçlü bir gizli anahtarla** değiştir ve **Run** butonuna bas.

> **Önemli:** Gerçek gizli anahtarını hiçbir zaman `supabase/schema.sql` dosyasına kaydedip Git'e commit etme.

---

### Adım 3: Projeyi İndir ve Bağımlılıkları Kur

```bash
git clone https://github.com/atgaciran/2gether.git
cd 2gether
npm install
```

---

### Adım 4: Yerel `.env` Dosyasını Hazırla

1. `.env.example` dosyasını `.env` olarak kopyala:
   ```bash
   cp .env.example .env
   ```
2. `.env` içini kendi Supabase bilgilerinle doldur:
   ```env
   VITE_SUPABASE_URL=https://PROJE-ID.supabase.co
   VITE_SUPABASE_ANON_KEY=SUPABASE-ANON-PUBLIC-KEY
   VITE_ROOM_SECRET=SQL-ICINDE-BELIRLEDIGIN-32-KARAKTERLIK-SIR
   ```

- `.env` dosyası `.gitignore` içinde tanımlıdır; Git'e kesinlikle eklenmez.
- **Not:** İki kişinin mesajlarını şifreleyen **Ortak E2EE Parolasını** `.env` içine yazma; bu parola her zaman uygulama açıldığında arayüzden girilir.
- `.env` doldurulmadan derlenirse uygulama ilk açılışta Supabase bilgilerini arayüzden girmenizi isteyen **BYOS kurulum ekranı** ile açılır.

---

### Adım 5: Çalıştırma ve Paketleme (Build)

**Tarayıcıda geliştirme / hızlı test:**
```bash
npm run dev
```

**Tauri masaüstü uygulaması olarak çalıştırma (Rust gerekir):**
```bash
npm run tauri dev
```

**İki cihaz için kurulum paketi üretme (`.exe` / `.msi` / `.dmg`):**
```bash
npm run tauri build
```
Oluşan kurulum dosyasını partnerine gönder. Biriniz **Partner A**, diğeriniz **Partner B** olarak giriş yapıp aynı **Ortak Şifreleme Parolasını** girdiğinde sohbet başlar.

> **Güvenlik Uyarısı:** `.env` gömülü kişisel kurulum paketlerini **her zaman kendi bilgisayarında (lokalde)** derle. Public bir GitHub reposunda/fork'unda GitHub Actions ile `.env` gömülü build alınırsa oluşan dosya herkese açık olur.

---

### Adım 6 (Opsiyonel): Supabase Keep-Alive Otomasyonu

Supabase ücretsiz planındaki projeler 7 gün işlem görmezse otomatik olarak duraklatılır (*pause*). Bunu önlemek için repoda `.github/workflows/supabase-keepalive.yml` hazırdır.

Kendi GitHub fork'unda/repoda aktifleştirmek için **Settings -> Secrets and variables -> Actions** yolunu izle:

1. **Secrets** sekmesine ekle:
   - `SUPABASE_URL` -> Supabase Proje URL'in
   - `SUPABASE_ANON_KEY` -> Supabase `anon` anahtarın
2. **Variables** sekmesine ekle:
   - `ENABLE_KEEPALIVE` -> `true`
3. **Actions -> Supabase Keep-Alive -> Run workflow** ile ilk testi yap. Her gün **16:00 (TRT / UTC+3)** saatinde otomatik çalışacaktır.

---

## Hızlı Kısayollar

| Kısayol | İşlev |
| :--- | :--- |
| `Enter` | Mesaj gönder |
| `Shift + Enter` | Alt satıra geç |
| `Ctrl + L` / `Cmd + L` | Ekranı anında kilitle (RAM'deki anahtarı sıfırlar) |
