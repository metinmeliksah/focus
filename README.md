<div align="center">
  <p>
    <a href="https://focus.meliksah.org">
      <img src="public/icon-192.png" alt="Pomodoro Tool Icon" height="58" />
    </a>
    &nbsp;&nbsp;&nbsp;
    <a href="https://meliksah.org">
      <img src="public/logo.png" alt="Melikşah" height="46" />
    </a>
  </p>
  <h1>Pomodoro Aracı ve Odak Takipçisi - Melikşah</h1>
  <p>
    <strong>Pomodoro Tool &amp; Focus Tracker</strong><br />
    Minimalist, distraction-free, offline-capable Pomodoro tool.<br />
    Minimalist, dikkat dağıtmayan, çevrimdışı çalışabilen Pomodoro aracı.
  </p>

  <p>
    <a href="https://focus.meliksah.org"><strong>Live Demo / Canlı Uygulama (focus.meliksah.org)</strong></a>
    &nbsp;&middot;&nbsp;
    <a href="https://meliksah.org"><strong>Website &amp; Info / Bilgi (meliksah.org)</strong></a>
    &nbsp;&middot;&nbsp;
    <a href="LICENSE"><strong>MIT License</strong></a>
  </p>

  <p>
    <a href="#english">English</a>
    &nbsp;|&nbsp;
    <a href="#türkçe">Türkçe</a>
  </p>
</div>

---

## English

### What is This Pomodoro Tool & Its Purpose?

**Pomodoro Tool & Focus Tracker - Melikşah** (`focus`) is an open-source, lightweight Pomodoro tool and deep-work companion built with Next.js, React, and TypeScript. Its goal is simple: eliminate friction and help you build sustainable focus habits—with zero accounts, zero tracking, zero ads, and full offline support as a Progressive Web App (PWA).

All preferences, tasks, and session statistics stay **100% local in your browser** (`localStorage` and cookies). Nothing is ever sent to a backend server.

- **Try it live**: [https://focus.meliksah.org](https://focus.meliksah.org)
- **Author & More Info**: [https://meliksah.org](https://meliksah.org)

### Features

- **Customizable Pomodoro Timer**: Focus (default 25 min), Short Break (5 min), and Long Break (15 min) modes configurable from 1 to 120 minutes, with an animated SVG progress ring and 4-session long-break cycle indicator.
- **Smart Automation & Focus Guard**:
  - **Auto switch mode**: Automatically advance between Focus and Break phases.
  - **Auto start timer**: Start the next phase automatically without extra clicks.
  - **Pause on tab/app switch (focus only)**: Optionally pause your focus session when you switch away from the tab/window and automatically resume when you return.
  - **Sound Alerts & Desktop Notifications**: Built-in Web Audio chime and browser Notification API alerts when a session completes.
- **Built-in Task Drawer**: Slide-over side panel to add, complete, delete, and track daily tasks with a live completion progress bar.
- **Progress & Session History**: View today's sessions, total completed sessions, daily streak, total focus time, and filterable session logs (*Today*, *This Week*, *This Month*, *All*), with a safe two-step reset option.
- **5 Built-in Languages (i18n)**: English (`en`), Turkish (`tr`), Spanish (`es`), Portuguese (`pt`), and German (`de`), with automatic browser language detection and instant switching.
- **Dark, Light & System Themes + Fullscreen**: Zero-flash theme initialization and distraction-free fullscreen toggle.
- **PWA & Offline-First**: Installable on desktop and mobile with a Web App Manifest and Service Worker caching.

### Tech Stack

| Layer | Technology |
| --- | --- |
| Framework | [Next.js 16](https://nextjs.org) (App Router, Static Export) |
| UI & Language | [React 19](https://react.dev), [TypeScript 5](https://www.typescriptlang.org) |
| State Management | [Zustand 5](https://zustand-demo.pmnd.rs) (`persist` middleware) |
| Animations | [Framer Motion 12](https://www.framer.com/motion/) |
| Styling | [Tailwind CSS 4](https://tailwindcss.com) + CSS Custom Properties |

### Installation & Local Development

#### Prerequisites

- [Node.js](https://nodejs.org/) **20+** (Node 22 LTS recommended)
- **npm** (included with Node.js)

#### Setup

1. **Clone the repository**

   ```bash
   git clone https://github.com/metinmeliksah/focus.git
   cd focus
   ```

2. **Install dependencies**

   ```bash
   npm install
   ```

3. **(Optional) Configure environment variables**

   If you are self-hosting on your own domain and want canonical URLs, `sitemap.xml`, and `robots.txt` to point to your domain:

   ```bash
   cp .env.example .env.local
   ```

   Then update `NEXT_PUBLIC_SITE_URL` inside `.env.local`:

   ```env
   NEXT_PUBLIC_SITE_URL=https://your-domain.com
   ```

4. **Start the development server**

   ```bash
   npm run dev
   ```

   Open [http://localhost:3000](http://localhost:3000) in your browser.

#### Available Scripts

| Command | Description |
| --- | --- |
| `npm run dev` | Starts the Next.js development server |
| `npm run build` | Builds the static production bundle into `out/` |
| `npm run preview` | Serves the generated `out/` directory on port `3000` |
| `npm run start` | Runs `build` followed by `preview` |
| `npm run lint` | Runs ESLint across the codebase |
| `npm run typecheck` | Runs TypeScript type checking (`next typegen && tsc --noEmit`) |

### Deployment / Self-Hosting

`next.config.ts` is configured with `output: "export"` and `trailingSlash: true`, meaning `npm run build` generates a pure static site inside the `out/` directory with no Node.js server required.

You can deploy `out/` directly to:
- **Cloudflare Pages**, **Vercel**, **Netlify**, or **GitHub Pages**
- **Nginx**, **Caddy**, **Apache**, or any static file host / CDN

### Project Structure

```text
focus/
├── public/                 # Static assets (favicon.png, icon-*.png, apple-touch-icon.png, logo.png, sw.js)
├── src/
│   ├── app/
│   │   ├── (root)/         # Root "/" route & layout
│   │   ├── [locale]/       # Localized routes (/en, /tr, /es, /pt, /de)
│   │   ├── globals.css     # Design tokens, dark/light themes & responsive styles
│   │   ├── manifest.ts     # Web App Manifest
│   │   ├── robots.ts       # Static robots.txt generator
│   │   └── sitemap.ts      # Static sitemap.xml generator
│   ├── components/         # UI components (PomodoroApp, CookieBanner, language helpers)
│   ├── i18n/               # Dictionaries & type-safe locale helpers
│   ├── lib/                # Shared config (site.ts, seo.ts, cookies.ts, hooks)
│   └── store/              # Zustand timer, settings & stats store
├── .env.example
├── CONTRIBUTING.md
├── LICENSE
└── package.json
```

### Contributing

Contributions, bug reports, feature suggestions, and new translations are always welcome! Please see [CONTRIBUTING.md](CONTRIBUTING.md) before opening a pull request.

### License & Author

- **License**: [MIT License](LICENSE)
- **Developer**: Metin Melikşah Dermencioğlu
- **Live App**: [https://focus.meliksah.org](https://focus.meliksah.org)
- **Website & Info**: [https://meliksah.org](https://meliksah.org)
- **Contact**: [contact@metinmeliksah.com](mailto:contact@metinmeliksah.com)

---

## Türkçe

### Pomodoro Aracı Nedir ve Amacı Nelerdir?

**Pomodoro Aracı ve Odak Takipçisi - Melikşah** (`focus`); Next.js, React ve TypeScript ile geliştirilmiş açık kaynaklı, hafif ve dikkat dağıtmayan bir odaklanma aracıdır. Temel amacı; hesap açma zorunluluğu, takip/analitik kodu veya reklam karmaşası olmadan derin çalışma (deep work) alışkanlığı kazanmanızı kolaylaştırmaktır. PWA (Progressive Web App) desteği sayesinde çevrimdışı da sorunsuz çalışır.

Tüm ayarlarınız, görevleriniz ve oturum istatistikleriniz **yalnızca kendi tarayıcınızda yerel olarak** (`localStorage` ve çerezler aracılığıyla) saklanır; hiçbir sunucuya kişisel veri gönderilmez.

- **Canlı Kullanım**: [https://focus.meliksah.org](https://focus.meliksah.org)
- **Geliştirici & Detaylı Bilgi**: [https://meliksah.org](https://meliksah.org)

### Özellikler

- **Özelleştirilebilir Pomodoro Sayacı**: Odak (varsayılan 25 dk), Kısa Mola (5 dk) ve Uzun Mola (15 dk) modları 1–120 dakika arasında ayarlanabilir; animasyonlu SVG ilerleme halkası ve 4 oturumluk uzun mola döngüsü göstergesi içerir.
- **Akıllı Davranış ve Odak Koruması**:
  - **Otomatik geçiş**: Odak ve mola aşamaları arasında otomatik geçiş yapar.
  - **Otomatik başlatma**: Sonraki oturumu tıklamaya gerek kalmadan başlatır.
  - **Sekme/uygulama değişince duraklat (sadece odak)**: İsteğe bağlı olarak odak seansı sırasında başka sekmeye veya uygulamaya geçtiğinizde sayacı otomatik duraklatır, geri döndüğünüzde devam ettirir.
  - **Sesli ve Masaüstü Bildirimleri**: Oturum bitiminde Web Audio API ile sesli uyarı ve tarayıcı Bildirim API'si ile masaüstü bildirimi gönderir.
- **Dahili Görev Paneli**: Sağdan açılan görev çekmecesi ile günlük görev ekleyebilir, tamamlandı olarak işaretleyebilir, silebilir ve ilerleme çubuğu üzerinden takibini yapabilirsiniz.
- **İstatistikler ve Oturum Geçmişi**: Bugünkü oturumlar, toplam oturum sayısı, günlük seri (streak), toplam odaklanma süresi ve filtrelenebilir geçmiş (*Bugün*, *Bu Hafta*, *Bu Ay*, *Tümü*) ile güvenli iki adımlı sıfırlama seçeneği sunar.
- **5 Dil Desteği (i18n)**: Türkçe (`tr`), İngilizce (`en`), İspanyolca (`es`), Portekizce (`pt`) ve Almanca (`de`) dillerini destekler; tarayıcı dilini otomatik algılar ve kolayca dil değiştirmeye olanak tanır.
- **Karanlık, Aydınlık ve Sistem Teması + Tam Ekran**: Sayfa yüklenmesinde renk parlaması (flash) yapmayan tema desteği ve dikkat dağıtmayan tam ekran modu bulunur.
- **PWA ve Çevrimdışı Çalışma**: Web App Manifest ve Service Worker sayesinde masaüstü ve mobil cihazlara uygulama olarak yüklenebilir.

### Kullanılan Teknolojiler

| Katman | Teknoloji |
| --- | --- |
| Çatı (Framework) | [Next.js 16](https://nextjs.org) (App Router, Static Export) |
| Arayüz ve Dil | [React 19](https://react.dev), [TypeScript 5](https://www.typescriptlang.org) |
| Durum Yönetimi | [Zustand 5](https://zustand-demo.pmnd.rs) (`persist` middleware) |
| Animasyonlar | [Framer Motion 12](https://www.framer.com/motion/) |
| Stil | [Tailwind CSS 4](https://tailwindcss.com) + CSS Değişkenleri |

### Kurulum ve Yerel Geliştirme

#### Gereksinimler

- [Node.js](https://nodejs.org/) **20+** (Node 22 LTS önerilir)
- **npm** (Node.js ile birlikte gelir)

#### Adım Adım Kurulum

1. **Depoyu klonlayın**

   ```bash
   git clone https://github.com/metinmeliksah/focus.git
   cd focus
   ```

2. **Bağımlılıkları yükleyin**

   ```bash
   npm install
   ```

3. **(İsteğe bağlı) Ortam değişkenlerini ayarlayın**

   Projeyi kendi alan adınızda (self-host) yayınlayacaksanız ve SEO / canonical URL'lerin, `sitemap.xml` ile `robots.txt` dosyalarının kendi alan adınızı göstermesini istiyorsanız:

   ```bash
   cp .env.example .env.local
   ```

   Ardından `.env.local` dosyası içindeki `NEXT_PUBLIC_SITE_URL` değerini güncelleyin:

   ```env
   NEXT_PUBLIC_SITE_URL=https://alan-adiniz.com
   ```

4. **Geliştirme sunucusunu başlatın**

   ```bash
   npm run dev
   ```

   Tarayıcınızdan [http://localhost:3000](http://localhost:3000) adresini açın.

#### Kullanılabilir Komutlar

| Komut | Açıklama |
| --- | --- |
| `npm run dev` | Next.js geliştirme sunucusunu başlatır |
| `npm run build` | Statik üretim çıktısını `out/` klasörüne derler |
| `npm run preview` | Derlenen `out/` klasörünü `3000` portunda sunar |
| `npm run start` | Önce `build`, ardından `preview` komutunu çalıştırır |
| `npm run lint` | Proje genelinde ESLint denetimi yapar |
| `npm run typecheck` | TypeScript tip kontrolünü (`next typegen && tsc --noEmit`) çalıştırır |

### Yayınlama (Deploy / Self-Hosting)

`next.config.ts` dosyası `output: "export"` ve `trailingSlash: true` ile yapılandırılmıştır. Yani `npm run build` komutu çalıştırıldığında Node.js sunucusuna ihtiyaç duymayan saf statik HTML/CSS/JS dosyaları `out/` klasöründe oluşturulur.

Oluşan `out/` klasörünü doğrudan aşağıdaki ortamlarda barındırabilirsiniz:
- **Cloudflare Pages**, **Vercel**, **Netlify** veya **GitHub Pages**
- **Nginx**, **Caddy**, **Apache** veya herhangi bir statik dosya sunucusu / CDN

### Proje Yapısı

```text
focus/
├── public/                 # Statik dosyalar (favicon.png, icon-*.png, apple-touch-icon.png, logo.png, sw.js)
├── src/
│   ├── app/
│   │   ├── (root)/         # Kök "/" rotası ve düzeni
│   │   ├── [locale]/       # Çok dilli rotalar (/en, /tr, /es, /pt, /de)
│   │   ├── globals.css     # Tasarım tokenları, karanlık/aydınlık temalar ve stiller
│   │   ├── manifest.ts     # Web App Manifest
│   │   ├── robots.ts       # Statik robots.txt üreticisi
│   │   └── sitemap.ts      # Statik sitemap.xml üreticisi
│   ├── components/         # Arayüz bileşenleri (PomodoroApp, CookieBanner, dil bileşenleri)
│   ├── i18n/               # Dil sözlükleri ve tip güvenli i18n yardımcıları
│   ├── lib/                # Ortak yapılandırmalar (site.ts, seo.ts, cookies.ts, hooks)
│   └── store/              # Zustand zamanlayıcı, ayarlar ve istatistik deposu
├── .env.example
├── CONTRIBUTING.md
├── LICENSE
└── package.json
```

### Katkıda Bulunma

Hata bildirimleri, yeni özellik önerileri, kod iyileştirmeleri ve yeni dil çevirileri için her zaman katkılarınızı bekliyoruz! Pull Request açmadan önce [CONTRIBUTING.md](CONTRIBUTING.md) dosyasını inceleyebilirsiniz.

### Lisans ve İletişim

- **Lisans**: [MIT Lisansı](LICENSE)
- **Geliştirici**: Metin Melikşah Dermencioğlu
- **Canlı Uygulama**: [https://focus.meliksah.org](https://focus.meliksah.org)
- **Web Sitesi & Bilgiler**: [https://meliksah.org](https://meliksah.org)
- **İletişim**: [contact@metinmeliksah.com](mailto:contact@metinmeliksah.com)

---

<div align="center">
  <a href="https://meliksah.org">
    <img src="public/logo.png" alt="Melikşah" height="28" />
  </a>
  <br />
  <sub>
    Built by <a href="https://meliksah.org">Metin Melikşah Dermencioğlu</a> &middot;
    <a href="https://focus.meliksah.org">focus.meliksah.org</a>
  </sub>
</div>
