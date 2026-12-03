# Happy Cat QR Menü — Ortak Kontrat

Bu dosya tüm modüllerin (ve alt ajanların) uyması gereken tek kaynaktır.
Statik site: derleme adımı yok, framework yok, saf HTML/CSS/JS (ES2019, `type="module"` YOK —
düz `<script defer>`; böylece `file://` ile çift tıklayınca da çalışır).

## Klasör yapısı

```
qr-menu/
  index.html            # iskelet (yönetici)
  css/base.css          # tasarım tokenları + ortak bileşenler (yönetici)
  css/menu.css          # menü görünümü (yönetici)
  css/game.css          # oyun (oyun ajanı)
  css/recommend.css     # öneri (öneri ajanı)
  js/app.js             # sekmeler, menü render, HC yardımcıları (yönetici)
  js/game.js            # pati eşleştirme oyunu (oyun ajanı)
  js/recommend.js       # burç + keyif önerisi (öneri ajanı)
  data/menu.js          # window.HC_MENU (veri ajanı)
  assets/img/*.webp     # optimize görseller (görsel ajanı)
  docs/KONTRAT.md
```

**Kural:** Her ajan yalnızca kendi dosyalarına yazar. Başka dosyaya dokunmak gerekiyorsa
raporunda yöneticiye önerir.

## v5 — FOTOĞRAFLI MENÜ (1 Aralık 2026) — aşağıdaki eski kuralların ÜSTÜNDEDİR

Bu klasör (`Fotoğraflı QrMenü`) menünün fotoğraflı sürümüdür; eskiz sürümü `../Eskizler ile QrMenü`'de arşivde.
Kullanıcı eskiz çizimler yerine ChatGPT ile üretilmiş **gerçekçi ürün fotoğrafları** istedi.

- **Fotoğraf tarzı (hepsi aynı):** açık meşe kafe masası, soldan pencere gün ışığı, ~45° açı, sığ alan derinliği,
  sıcak krem/turuncu tonlar, mat, doğal renk; krem/kırık beyaz seramik. Yazı, logo, el, insan YOK.
  Parlak/aşırı doygun "reklam" görüntüsü YOK.
- **v5.1 (kullanıcı kararı, 1 Aralık 2026): YALNIZCA ÜRÜN GÖRSELLERİ FOTOĞRAF.** Geri kalan her şey v4 eskiz
  dilinde kalır: kategori çizimleri (`kat-*`), Paşa ve kedi çizimleri (`pdf-*`, `eskiz-*`), oyun kartları
  (`oyun/*.webp` eskiz), damga, el yazısı notlar. Hero fotoğrafı ve Paşa fotoğrafı YOK (dosyalar silindi).
- Ürün fotoğrafı nerede görünür: ürün satırı küçük resmi, ürün detay penceresi, vitrinlerdeki ürünler
  (Pankek, Happy Cat Special), öneri fişindeki ürün küçük resimleri. Bunların dışında fotoğraf kullanma.
- Logo (`logo-seffaf.webp`), damga (`HC.stampSVG`), el yazısı notlar, renkler ve fontlar kalır.
- Gölge/gradyan/hap yasakları aynen geçerli. Fotoğraf köşesi `--hc-radius` (6px), 1.5px mürekkep çerçeve yok
  (fotoğraf kendi başına durur), üstüne yazı bindirilecekse düz mürekkep şerit kullan, gradyan değil.

### Fotoğraf dosyaları
| Yol | Ölçü | Not |
|---|---|---|
| `assets/img/urun/<item-id>.webp` | 640×640 kare | `menu.js` içinde ilgili ürünün `img` alanı bunu gösterir. Fotoğrafı olmayan üründe `img: null`. |
| `assets/img/oyun/<kedi-id>.webp`, `arka.webp` | 360×360 | Oyun kartları — v4 ESKİZ (fotoğraf değil). |

Kedi/Paşa/hero fotoğraflarının ham hali `Görseller/foto/ham/` (g18, g19, g20, hero) arşivde durur; araç onları artık işlemez.

Kaynak PNG'ler `Görseller/foto/ham/` (ChatGPT 2×2 ızgara çıktıları); kesme/dönüştürme `python tools\foto_gorselleri.py`.
İstemler: `ChatGPT-foto-istemleri.md`.

## Tasarım dili (basılı menüyle aynı) — v1–v4, eskiz sürümü

**v2 (30 Kasım 2026) — "basılı kafe menüsü" dili.** Kullanıcı ilk sürümü "yapay zeka hissiyatı" verdiği için reddetti.
Hedef: el yapımı, matbaadan çıkmış bir menü. Şablon/SaaS görünümü yasak.

- Krem kağıt zemin, koyu kahve mürekkep, turuncu yalnızca vurgu ve düz renk blok. Paşa = turuncu tekir maskot;
  çizimler (`assets/img/pdf-*.webp`, `eskiz-*.webp`) süs değil kimlik — ölçülü kullan.
- Tipografi **v3** (Google Fonts, index.html yükler; kullanıcı "daha doğal" istedi):
  - `--hc-font-display` **Young Serif** — sadece başlıklar. Tek ağırlık (400). **Asla italik/bold verme.**
  - `--hc-font-text` **Lora** — gövde, ürün/seçenek adları (600), açıklamalar ve vurgu için *italik*.
  - `--hc-font-ui` **Lora** — fiyat, buton, sayaç (sans-serif font YOK).
  - `--hc-font-hand` **Kalam** — yalnızca küçük el yazısı notlar (`.hc-eyebrow`, `.hc-hand`, kicker'lar). Gövde metninde kullanma.
- **Çizimler:** yalnızca iki renkli el çizimi eskiz seti (`pdf-*.webp`, `eskiz-*.webp`). Parlak/kalın kontürlü
  "sticker" görseller (`kedi-fincan`, `kedi-yatan`, `latte`, `pancake` vb.) kullanıcı tarafından "yapay zeka hissi"
  diye reddedildi — sitede KULLANMA. (`eskiz-kedi-ip-yumagi` zemininde gürültü var; `pdf-kedi-ip-yumagi` kullan.)
- **YASAKLAR:** offset/sticker gölge (`box-shadow: Npx Npx 0`), text-shadow, hap (999px) buton/çip, gradyan,
  backdrop-filter, emoji ve kaomoji süsleri, parlak AI illüstrasyonları, BÜYÜK HARF + açık harf aralıklı küçük etiketler, konfeti/parıltı abartısı.
- Bunların yerine: 1.5px mürekkep çizgisi (`--hc-rule`), ince ayırıcılar (`--hc-line`), 6px köşe (`--hc-radius`),
  bol beyaz alan, düz turuncu ya da mürekkep renkli bloklar, italik serif ara başlıklar.
- CSS değişkenleri (`css/base.css` içinde tanımlı, yeniden tanımlamayın, kullanın):

```
--hc-cream #F3EADC  --hc-paper #FAF5EC  --hc-orange #E9822E  --hc-orange-deep #B85E16  --hc-orange-soft #F5DCC0
--hc-ink #2A1C13  --hc-ink-soft #6E5847  --hc-line rgba(42,28,19,.18)  --hc-rule 1.5px solid ink
--hc-font-display  --hc-font-text  --hc-font-ui  --hc-radius 6px  --hc-ease
```
- Ortak sınıflar (base.css): `.hc-btn` (çerçeveli), `.hc-btn--primary` (mürekkep dolgu), `.hc-link` (italik altı çizili
  metin butonu), `.hc-card` (kağıt + 1.5px çizgi), `.hc-chip` (ince çerçeveli seçim kutusu, seçilince mürekkep dolgu),
  `.hc-title` (Gloock büyük başlık; içindeki `<em>` turuncu italik Newsreader), `.hc-eyebrow` (italik serif küçük üst
  etiket), `.hc-italic`, `.hc-sr-only`.
- Mobil öncelikli: 360px genişlikte kusursuz, max içerik genişliği 680px. Dokunma hedefleri ≥ 44px.
- `prefers-reduced-motion` saygı gösterilir.
- Tüm metinler Türkçe, samimi, kedili esprili ama abartısız.

## Veri: `window.HC_MENU` (data/menu.js)

```js
window.HC_MENU = {
  meta: { name: "Happy Cat", tagline: "Breakfast & Coffee · Paşa'nın Yeri", currency: "₺",
          notes: { allergen: "...", catRule: "Kediler masaya çıkmaz. Paşa hariç.", priceNote: "..." } },
  pages: [
    {
      id: "kahvalti-tatli", title: "Kahvaltı & Tatlı", subtitle: "Bütün yemeklerimizin yanında bir bardak çay ikramımızdır.",
      featured: { eyebrow: "Paşa'nın Önerisi", categoryId: "pasanin-onerisi" },
      categories: [
        { id: "omlet", title: "Omlet", note: "Anne patatesi, ... ile gelmektedir", img: "assets/img/xxx.webp" | null,
          items: [
            { id: "omlet-kasarli", name: "Kaşarlı", desc: null, price: 170,
              combo: null,               // ya da { label: "Filtre kahve ya da americano ile", price: 200 }
              badge: null,               // ya da "5 adet"
              img: null,                 // ürün görseli varsa assets/img/...webp
              tags: ["yiyecek","kahvalti","sicak","tuzlu","doyurucu"] }
          ] }
      ]
    },
    { id: "kahve-cay", title: "Kahve & Çay", ... }
  ]
};
```
- `price`: sayı ya da `null` (menüde "–" olanlar → arayüz "Sorunuz" gösterir).
- `id`: benzersiz, küçük harf, Türkçe karakter yok, tire ile (`sicak-cikolata`, `pembe-patiler`).
- Öne çıkan bloklar normal birer kategoridir; `featured.categoryId` onu gösterir, arayüz o kategoriyi
  turuncu vitrin olarak çizer ve normal listede tekrar etmez:
  - Sayfa 1: `{ id: "pasanin-onerisi", title: "Pankek", items: [pankek] }`, `featured: { eyebrow: "Paşa'nın Önerisi", categoryId: "pasanin-onerisi" }`
  - Sayfa 2: `{ id: "happy-cat-special", title: "Happy Cat Special", items: [4 special] }`, `featured: { eyebrow: "Sadece Burada", categoryId: "happy-cat-special" }`

### Etiket sözlüğü (`tags`) — yalnızca bunlar kullanılır

| Grup | Etiketler |
|---|---|
| Tür | `icecek`, `yiyecek`, `tatli`, `kahvalti` |
| Sıcaklık | `sicak`, `soguk` |
| Lezzet | `kahve`, `cay`, `cikolata`, `meyveli`, `sutlu`, `bitki`, `tuzlu`, `sekerli` |
| His | `enerji` (kafeinli/canlandırıcı), `sakin` (kafeinsiz/rahatlatıcı), `hafif`, `doyurucu`, `ozel` (imza ürün), `vejetaryen`, `romantik`, `nostaljik`, `egzotik` |

## Global yardımcılar (js/app.js sağlar)

```js
window.HC = {
  menu: window.HC_MENU,
  allItems(),                // düz dizi: [{...item, pageId, categoryId, categoryTitle}]
  getItem(id),               // item ya da undefined
  formatPrice(n),            // 170 -> "170₺", null -> "Sorunuz"
  goToItem(id),              // Menü sekmesine geçer, ürüne kaydırır ve kısa süre vurgular
  showTab(name),             // "menu" | "oyun" | "oneri". Site menüyle açılır; öneri ve oyun menünün başındaki
                             // iki karttan girilen alt sayfalardır (geri tuşu menüde kalınan yere döner).
                             // Açılıştaki "üçe bölünmüş ekran" kullanıcı isteğiyle kaldırıldı — geri getirme.
  prefersReducedMotion(),    // boolean
  stampSVG(text, {className})// yuvarlak mürekkep damgası SVG string'i (Kalam yazı + ortada pati, mürekkebi yer yer eksik).
                             // text ~22-26 karakter, küçük harf, " · " ile bitsin: "paşa onaylı · happy cat ·"
};
```

### Ortak süsler (v4, base.css) — basılı menü dilini zenginleştirmek için
- `.hc-stamp` damga (HC.stampSVG üretir): 92px, -12° eğik, turuncu-koyu, multiply. Varyantlar:
  `.hc-stamp--light` (koyu/mürekkep zemin üstünde), `.hc-stamp--ink` (mürekkep rengi), `.hc-stamp--in` (basılma animasyonu).
  Boyutu kendi önekli sınıfınla `width/height` vererek değiştir. Bir ekranda en fazla bir damga — süs, gürültü değil.
- `.hc-handline` kalemle çekilmiş ayırıcı çizgi (`<hr class="hc-handline">`).
- İzinli "basılı/kağıt" efektleri: tırtıklı/yırtık kağıt kenarı (CSS `mask`/`clip-path`), bant (washi) parçası,
  hafif rastgele eğim (±1.5°). Gölge yine yok.

## Modül bağlama

- `js/game.js` → `window.HC_GAME = { mount(rootEl) }`
- `js/recommend.js` → `window.HC_RECOMMEND = { mount(rootEl) }`
- `app.js`, sekme ilk açıldığında `mount(document.getElementById("game-root"))` /
  `"recommend-root"` çağırır (bir kez). Modüller tüm DOM’larını kendi root’larının içinde üretir,
  global CSS seçicileri kendi önekleriyle yazılır: `.hcg-` (oyun), `.hcr-` (öneri).
- `localStorage` anahtarları önekli: `hc:game:*`, `hc:rec:*`.

## Görseller (assets/img)

Görseller/ klasöründeki her PNG aynı ad ile `.webp` olur (ör. `Görseller/latte.png` → `assets/img/latte.webp`,
`eskiz-pankek.png` → `assets/img/eskiz-pankek.webp`, `logo-seffaf.png` → `assets/img/logo-seffaf.webp`).
`_tum-*.png` kolaj dosyaları dönüştürülmez. PDF'ten çıkarılan ek çizimler `pdf-*.webp` adını alır
ve `assets/img/MANIFEST.md` içinde listelenir.
Kedi görselleri: `kedi-bakis`, `kedi-fincan`, `kedi-uyku`, `kedi-yatan`, `eskiz-kedi-ip-yumagi`.

**Kategori çizimleri** (`assets/img/kat-<kategori-id>.webp`): ChatGPT'de aynı risograf tarzında üretildi; kaynak
`Görseller/kategori/*.png`, dönüştürme `python tools\kategori_gorselleri.py --onizle`. `menu.js` kategorilerinin `img` alanı bunları gösterir.

**Oyun kartları** (`assets/img/oyun/<kedi-id>.webp` + `arka.webp`): ChatGPT'de risograf tarzında üretildi
(30 Kasım 2026, istemler `ChatGPT-oyun-gorselleri.md`). Kaynak PNG'ler `Görseller/oyun/`; dönüştürme
`python tools\oyun_gorselleri.py --onizle`. Kart yüzünde görsel `scale(1.32)` ile büyütülür (bıyık uçları kırpılır).
