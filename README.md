<p align="center">
  <img src="qr-menu/assets/img/logo-512.png" width="120" alt="Happy Cat logosu" />
</p>

<h1 align="center">Happy Cat · QR Menü</h1>

<p align="center">
  <b>Happy Cat Breakfast &amp; Coffee — "Paşa'nın Yeri"</b> için yaptığım dijital QR menü.<br/>
  Masadaki QR'ı okut, fotoğraflı menü telefonda açılsın.
</p>

<p align="center">
  <a href="https://happycatcoffee.online"><img src="https://img.shields.io/badge/CANLI-happycatcoffee.online-ee8a36?style=for-the-badge&labelColor=2a1c13" alt="Canlı site" /></a>
  <img src="https://img.shields.io/badge/derleme-yok-f4ebdf?style=for-the-badge&labelColor=2a1c13" alt="Derleme adımı yok" />
  <img src="https://img.shields.io/badge/vanilla-JS-f7df1e?style=for-the-badge&labelColor=2a1c13&logo=javascript&logoColor=f7df1e" alt="Vanilla JS" />
</p>

<p align="center">
  <img src="docs/ekran/1-ana-sayfa.jpg" width="24%" alt="Ana sayfa" />
  <img src="docs/ekran/2-urunler.jpg" width="24%" alt="Fotoğraflı ürün listesi" />
  <img src="docs/ekran/3-pasa-onerisi.jpg" width="24%" alt="Paşa'nın önerisi" />
  <img src="docs/ekran/4-pati-oyunu.jpg" width="24%" alt="Pati oyunu" />
</p>

## Neler var?

- **Fotoğraflı menü** — Kahvaltı & Tatlı / Kahve & Çay sayfaları, kategoriler, fiyatlar, kombinasyon fiyatları.
  Ürün fotoğrafları yapay zekâ ile üretilip WebP'ye dönüştürüldü; geri kalan her şey el çizimi eskiz.
- **"Ne yesem, ne içsem? Paşa önersin"** — burcunu ve keyfini seçiyorsun, kafenin kedisi Paşa sana menüden öneri yapıyor
  (ürün etiketlerine göre çalışan küçük bir öneri motoru).
- **"Siparişin yolda" pati oyunu** — kahve gelene kadar Paşa'nın tayfasını eşleştirdiğin bir hafıza oyunu, en iyi skor cihazda saklanır.
- **Menü yönetimi** — fiyat değiştir, ürün ekle/sil/sırala, resim yükle (tarayıcıda WebP'ye küçültülür),
  kaydedince eski menü yedeklenir ve telefonlar eski sürümü göstermesin diye `?v=N` önbellek numarası artar.
- **Güvenlik odaklı yayın** — sıkı CSP (satır içi script yok), güvenlik başlıkları, HTTPS yönlendirmesi,
  şifre korumalı yönetim ve `/admin` gibi yolları yoklayanları karşılayan bir "Paşa seni gördü" sayfası.

<p align="center">
  <img src="docs/ekran/5-yonetim.jpg" width="80%" alt="Menü yönetimi (test modu)" />
</p>

## Yapı

```
qr-menu/            yayınlanan statik site
  index.html
  data/menu.js      tüm menü verisi (window.HC_MENU = {...})
  js/               app.js (menü), recommend.js (Paşa önerisi), game.js (pati oyunu)
  css/  assets/     stiller, logo, eskizler, ürün fotoğrafları
  docs/KONTRAT.md   veri şeması, etiket sözlüğü, mimari kurallar
yonetim/            menü yönetimi arayüzü (cekirdek.js = mantık, yonetim.js = arayüz)
```

Framework, paket yöneticisi veya derleme adımı yok: düz HTML + CSS + JavaScript.

## Yerelde çalıştırma

```bash
python -m http.server 8000
```

- Menü: <http://localhost:8000/qr-menu/>
- Yönetim (deneme modu, hiçbir şey kaydetmez): <http://localhost:8000/yonetim/?test=1>

## Not

Bu depo sitenin vitrin kopyasıdır. Sunucu ayarları, sunucu tarafı kayıt kodu, yönetim adresi ve
giriş bilgileri bilerek bu depoya konmadı. Menü içeriği, fiyatlar, logo ve görseller Happy Cat'e aittir.
