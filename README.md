# Kaan Emre Atmaca · portfolyo

Tek sayfalık, statik portfolyo sitesi. Astro, Three.js, GSAP, Lenis ve cannon-es.

[github.com/KaanEmresoftware](https://github.com/KaanEmresoftware)

## Çalıştırma

Node 22.12 veya üstü gerekir.

```sh
npm ci
npm run dev       # http://localhost:4321
npm run build     # güvenlik kontrolü, tip kontrolü, statik çıktı (dist/)
npm run preview   # dist/ klasörünü güvenlik başlıklarıyla sunar
npm run smoke     # çalışan sunucuya karşı duman testi (bir kez: npx playwright install chromium)
```

Docker ile:

```sh
docker compose up -d --build   # http://localhost:8080
docker compose down
```

## GitHub Pages ile yayın

1. GitHub'da boş bir depo açın.
2. `git remote add origin https://github.com/KaanEmresoftware/portfoy.git`
3. `git push -u origin main`
4. Depoda **Settings → Pages → Build and deployment → Source: GitHub Actions** seçin.
5. **Actions** sekmesinden iş akışını çalıştırın (ilk push 4. adımdan önce yapıldıysa yeniden çalıştırın).

Alt yol (`/portfoy/`) iş akışında otomatik ayarlanır. Aynı sekmede **Enforce HTTPS** açık olmalı.

## İçerik

| Ne | Nerede |
|---|---|
| Bütün metinler, projeler, bağlantılar | `src/content/copy.ts` |
| Proje ekran görüntüleri | `public/projects/01.png` … `06.png` |
| Güvenlik iletişimi ve son geçerlilik | `public/.well-known/security.txt` |
| Açılış ekranının süresi | `src/scripts/intro/Intro.ts` → `INTRO_SCALE` |

Açılış ekranı bir tuş, tıklama ya da kaydırmayla atlanır; `?intro=0` hiç göstermez.

## Güvenlik

- Statik çıktı: sunucu kodu, form, veritabanı, çerez, analitik ya da üçüncü taraf script yok.
- İçerik güvenlik politikası: `script-src 'self'`. GitHub Pages özel başlık göndermediği için politika sayfaya `meta` etiketiyle de yazılır.
- `public/_headers`, `vercel.json` ve `docker/` başlıkların tamamını uygulayabilen barındırmalar içindir. GitHub Pages'te `frame-ancestors`, `nosniff` ve `Permissions-Policy` uygulanmaz.
- `scripts/check-security.mjs` bu kurallar bozulursa build'i durdurur.
- Fontlar siteden sunulur (lisansları `public/fonts/` içinde).
