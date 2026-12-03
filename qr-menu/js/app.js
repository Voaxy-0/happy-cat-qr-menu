/* Happy Cat QR Menü — çekirdek: yönlendirme, menü görünümü, ortak yardımcılar (bkz. docs/KONTRAT.md) */
(function () {
  "use strict";

  var MENU = window.HC_MENU;
  if (!MENU) {
    document.getElementById("menu-root").innerHTML =
      '<p class="hc-empty">Menü yüklenemedi. Sayfayı yenilemeyi dener misin?</p>';
    return;
  }

  // Site menüyle açılır; öneri ve oyun menüden girilen alt sayfalardır.
  var ROUTES = ["menu", "oneri", "oyun"];
  var MOUNTS = { oyun: ["HC_GAME", "game-root"], oneri: ["HC_RECOMMEND", "recommend-root"] };
  var mounted = {};
  var route = "menu";
  var menuScrollY = 0;   // alt sayfadan dönünce menüde kalınan yer
  var currentPage = MENU.pages[0].id;
  var reduceMotion = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)");

  /* ---------- yardımcılar ---------- */

  // Yüklenemeyen görseli sessizce kaldır. Satır içi onerror yerine tek dinleyici:
  // sunucudaki sıkı güvenlik kuralı (CSP) satır içi olay kodlarını çalıştırmaz.
  document.addEventListener("error", function (e) {
    var t = e.target;
    if (t && t.tagName === "IMG" && t.hasAttribute("data-hc-kaldir")) t.remove();
  }, true);

  function esc(s) {
    return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
    });
  }

  var flat = [];
  var byId = {};
  MENU.pages.forEach(function (page) {
    page.categories.forEach(function (cat) {
      cat.items.forEach(function (item) {
        var full = Object.assign({}, item, { pageId: page.id, categoryId: cat.id, categoryTitle: cat.title });
        flat.push(full);
        byId[item.id] = full;
      });
    });
  });

  function formatPrice(n) {
    return typeof n === "number" ? n + (MENU.meta.currency || "₺") : "Sorunuz";
  }

  function prefersReducedMotion() { return !!(reduceMotion && reduceMotion.matches); }

  // Mürekkep damgası: yuvarlak, el yazısı yazı + ortada pati. Yer yer mürekkebi eksik (gürültü maskesi).
  // Rengi currentColor'dan alır; .hc-stamp (base.css) boyut/eğim verir. Süs olduğu için aria-hidden.
  var stampN = 0;
  function stampSVG(text, opts) {
    opts = opts || {};
    var n = ++stampN, id = "hcst" + n;
    var t = esc(text || "paşa onaylı · happy cat ·");
    return '<svg class="hc-stamp' + (opts.className ? " " + esc(opts.className) : "") +
      '" viewBox="0 0 120 120" aria-hidden="true" focusable="false">' +
      '<defs><path id="' + id + 'p" d="M60,60 m-41,0 a41,41 0 1,1 82,0 a41,41 0 1,1 -82,0"/>' +
      '<filter id="' + id + 'f" x="0" y="0" width="100%" height="100%">' +
        '<feTurbulence type="fractalNoise" baseFrequency=".75" numOctaves="2" seed="' + (n * 7) + '" result="n"/>' +
        '<feColorMatrix in="n" type="matrix" values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 -4.2 3.5" result="m"/>' +
        '<feComposite in="SourceGraphic" in2="m" operator="in"/></filter></defs>' +
      '<g filter="url(#' + id + 'f)">' +
        '<g fill="none" stroke="currentColor"><circle cx="60" cy="60" r="55" stroke-width="3.2"/>' +
        '<circle cx="60" cy="60" r="29.5" stroke-width="1.6"/></g>' +
        '<text fill="currentColor" font-family="Kalam, cursive" font-size="16" textLength="252" lengthAdjust="spacingAndGlyphs">' +
          '<textPath href="#' + id + 'p">' + t + "</textPath></text>" +
        '<g fill="currentColor"><ellipse cx="60" cy="66.5" rx="10" ry="8.3"/>' +
          '<ellipse cx="47.6" cy="56" rx="3.7" ry="4.9" transform="rotate(-22 47.6 56)"/>' +
          '<ellipse cx="55" cy="49.5" rx="3.8" ry="5.1" transform="rotate(-6 55 49.5)"/>' +
          '<ellipse cx="65" cy="49.5" rx="3.8" ry="5.1" transform="rotate(6 65 49.5)"/>' +
          '<ellipse cx="72.4" cy="56" rx="3.7" ry="4.9" transform="rotate(22 72.4 56)"/></g>' +
      "</g></svg>";
  }

  // "Kahvaltı & Tatlı" -> "Kahvaltı <em>&</em> Tatlı"
  function ampTitle(s) { return esc(s).replace("&amp;", '<em class="hc-amp">&amp;</em>'); }

  /* ---------- menü render ---------- */

  var root = document.getElementById("menu-root");
  var pageSwitch = document.getElementById("page-switch");

  function priceHTML(p) {
    return p == null
      ? '<span class="hc-item__price hc-item__price--ask">sorunuz</span>'
      : '<span class="hc-item__price">' + esc(formatPrice(p)) + "</span>";
  }

  // Paşa'nın menü kenarına kalemle düştüğü notlar (basılı menüde elle yazılmış gibi). Az ve seçici.
  var PASA_NOTES = {
    "omlet-pisi-pisi": "Paşa'nın favorisi",
    "tost-happy-cat": "Paşa'nın imzası",
    "tatli-happy-cat-cake": "tarçın sevene",
    "sarman-enerji": "uykuyu kaçırır",
    "dibek-kahvesi": "yavaş içilir",
    "blue-butterfly-pea": "rengi şaşırtır"
  };
  // Not ile ürün adını bağlayan kalem oku
  var NOTE_ARROW = '<svg class="hc-pasa__arrow" viewBox="0 0 34 18" aria-hidden="true" focusable="false">' +
    '<path d="M32 15c-9 1.5-19-.5-27-9.6M5 5.4l.6 6M5 5.4l6 .9" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/></svg>';

  function itemHTML(item) {
    var thumb = item.img
      ? '<img class="hc-item__img" src="' + esc(item.img) + '" alt="" width="76" height="76" loading="lazy" decoding="async" data-hc-kaldir>'
      : "";
    var badge = item.badge ? ' <span class="hc-item__badge">' + esc(item.badge) + "</span>" : "";
    var desc = item.desc ? '<p class="hc-item__desc">' + esc(item.desc) + "</p>" : "";
    var combo = item.combo
      ? '<p class="hc-item__combo">' + esc(item.combo.label) + " <b>" + esc(formatPrice(item.combo.price)) + "</b></p>"
      : "";
    var note = PASA_NOTES[item.id]
      ? '<p class="hc-pasa">' + NOTE_ARROW + "<span>" + esc(PASA_NOTES[item.id]) + "</span></p>"
      : "";
    return '<li class="hc-item" id="item-' + esc(item.id) + '">' + thumb +
      '<div class="hc-item__body">' +
        '<div class="hc-item__row"><h4 class="hc-item__name">' + openBtn(item) + badge + "</h4>" +
        '<span class="hc-item__dots" aria-hidden="true"></span>' + priceHTML(item.price) + "</div>" +
        desc + combo + note +
      "</div></li>";
  }

  // Ürün adı = detay penceresini açan düğme; ::after ile tüm satırı kaplar (satıra/fotoğrafa dokunmak da açar)
  function openBtn(item) {
    return '<button class="hc-open" type="button" data-open="' + esc(item.id) + '">' + esc(item.name) + "</button>";
  }

  // Saate göre küçük el yazısı selam (yalnızca menünün ilk sayfa başlığında)
  function greeting() {
    var h = new Date().getHours();
    if (h >= 5 && h < 12) return "Günaydın! Kahvaltının yanında çay bizden.";
    if (h >= 12 && h < 17) return "Tünaydın. Bir kahve molası?";
    if (h >= 17 && h < 22) return "İyi akşamlar. Tatlıya yer var mı?";
    return "Gece kuşu musun? Paşa da.";
  }

  // Vitrin bloklarının süsü: Pankek'e çizimi (ürün fotoğrafı yoksa), imza içeceklere damga
  var FEAT_ART = { "pasanin-onerisi": "assets/img/pdf-pankek-yigini.webp" };
  var FEAT_STAMP = { "happy-cat-special": "sadece burada · happy cat ·" };

  function photoImg(item, cls, w, h) {
    return item.img
      ? '<img class="' + cls + '" src="' + esc(item.img) + '" alt="" width="' + w + '" height="' + h + '" loading="lazy" decoding="async" data-hc-kaldir>'
      : "";
  }

  function featuredHTML(page) {
    var f = page.featured;
    if (!f) return "";
    var cat = page.categories.filter(function (c) { return c.id === f.categoryId; })[0];
    if (!cat) return "";
    var single = cat.items.length === 1;
    var body;
    if (single) {
      var it = cat.items[0];
      body =
        '<div class="hc-feat__single" id="item-' + esc(it.id) + '">' +
          photoImg(it, "hc-feat__photo", 640, 512) +
          '<div class="hc-feat__main"><h3 class="hc-feat__name">' + openBtn(it) + "</h3>" +
          (it.desc ? '<p class="hc-feat__desc">' + esc(it.desc) + "</p>" : "") + "</div>" +
          '<div class="hc-feat__side">' +
            (!it.img && FEAT_ART[cat.id] ? '<img class="hc-feat__art" src="' + FEAT_ART[cat.id] + '" alt="" loading="lazy" data-hc-kaldir>' : "") +
            '<p class="hc-feat__price">' + esc(formatPrice(it.price)) +
            (it.badge ? "<small>" + esc(it.badge) + "</small>" : "") + "</p></div>" +
        "</div>";
    } else {
      body = '<h3 class="hc-feat__name">' + esc(cat.title) + "</h3>" +
        '<ul class="hc-feat__grid">' + cat.items.map(function (it) {
          return '<li id="item-' + esc(it.id) + '">' + photoImg(it, "hc-feat__thumb", 320, 320) +
            '<div class="hc-feat__row"><b>' + openBtn(it) + "</b><span>" + esc(formatPrice(it.price)) + "</span></div>" +
            (it.desc ? "<p>" + esc(it.desc) + "</p>" : "") + "</li>";
        }).join("") + "</ul>";
    }
    var stamp = FEAT_STAMP[cat.id] ? stampSVG(FEAT_STAMP[cat.id], { className: "hc-stamp--ink hc-feat__stamp" }) : "";
    return '<section class="hc-feat' + (stamp ? " hc-feat--stamped" : "") + '" aria-label="' + esc(f.eyebrow) + '">' +
      stamp + '<p class="hc-feat__eyebrow">' + esc(f.eyebrow) + "</p>" + body + "</section>";
  }

  // Basılı menüdeki gibi sayfa başında bir Paşa çizimi
  var PAGE_ART = {
    "kahvalti-tatli": "assets/img/pdf-kedi-uyuyan.webp",
    "kahve-cay": "assets/img/pdf-kedi-gerinen.webp"
  };

  function pageHTML(page) {
    var featId = page.featured && page.featured.categoryId;
    var cats = page.categories.filter(function (c) { return c.id !== featId; });
    var art = PAGE_ART[page.id];
    return '<div class="hc-page" data-page="' + esc(page.id) + '"' + (page.id === currentPage ? "" : " hidden") + ">" +
      '<header class="hc-page__head">' +
        (page === MENU.pages[0] ? '<p class="hc-page__hello">' + esc(greeting()) + "</p>" : "") +
        '<h2 class="hc-title">' + ampTitle(page.title) + "</h2>" +
        (page.subtitle ? '<p class="hc-page__sub">' + esc(page.subtitle) + "</p>" : "") +
        (art ? '<img class="hc-page__art" src="' + art + '" alt="" loading="lazy" data-hc-kaldir>' : "") +
      "</header>" +
      featuredHTML(page) +
      cats.map(function (cat) {
        return '<section class="hc-cat" aria-labelledby="cat-' + esc(cat.id) + '">' +
          '<header class="hc-cat__head">' +
            '<h3 class="hc-cat__title" id="cat-' + esc(cat.id) + '">' + esc(cat.title) + "</h3>" +
            (cat.img ? '<img class="hc-cat__img" src="' + esc(cat.img) + '" alt="" loading="lazy" data-hc-kaldir>' : "") +
          "</header>" +
          (cat.note ? '<p class="hc-cat__note">' + esc(cat.note) + "</p>" : "") +
          '<ul class="hc-list">' + cat.items.map(itemHTML).join("") + "</ul>" +
        "</section>";
      }).join("") +
    "</div>";
  }

  function footerHTML() {
    var n = MENU.meta.notes || {};
    return '<footer class="hc-foot">' +
      '<section class="hc-undecided" aria-labelledby="undecided-q">' +
        '<h3 class="hc-undecided__q" id="undecided-q">Hâlâ karar <em>veremedin mi?</em></h3>' +
        '<p class="hc-undecided__sub">Olur öyle. Paşa da her sabah mama kabının başında beş dakika düşünüyor.</p>' +
        '<nav class="hc-tiles" aria-label="Kararsızlara">' +
          '<a class="hc-tile hc-tile--oneri" href="#oneri" data-go="oneri">' +
            '<img class="hc-tile__img" src="assets/img/pdf-kedi-gulen.webp" alt="" width="240" height="180" loading="lazy">' +
            '<span class="hc-tile__label">Bırak Paşa <em>seçsin</em></span>' +
            '<span class="hc-tile__hint">Burcuna göre bir fincan</span>' +
          "</a>" +
          '<a class="hc-tile hc-tile--oyun" href="#oyun" data-go="oyun">' +
            '<img class="hc-tile__img" src="assets/img/pdf-pati-izleri.webp" alt="" width="240" height="90" loading="lazy">' +
            '<span class="hc-tile__label">Bir el <em>pati oyunu</em></span>' +
            '<span class="hc-tile__hint">Kahven gelene kadar</span>' +
          "</a>" +
        "</nav>" +
      "</section>" +
      (n.story ? '<aside class="hc-note"><span class="hc-note__tape" aria-hidden="true"></span>' +
        '<p class="hc-note__title">Bir not</p><p class="hc-note__text">' + esc(n.story) + "</p>" +
        '<p class="hc-note__sign">— Happy Cat ekibi ve Paşa</p></aside>' : "") +
      (n.allergen ? '<p class="hc-foot__line">' + esc(n.allergen) + "</p>" : "") +
      (n.catRule ? '<p class="hc-foot__line">' + esc(n.catRule) + "</p>" : "") +
      '<div class="hc-foot__end">' +
        '<p class="hc-foot__sign">Afiyet olsun.</p>' +
        stampSVG("afiyet olsun · paşa onaylı ·", { className: "hc-foot__stamp" }) +
      "</div>" +
    "</footer>";
  }

  function renderMenu() {
    // Basit iki seçenekli geçiş: tab rolü yerine aria-pressed (tam tab kalıbı gereksiz karmaşa)
    pageSwitch.innerHTML = MENU.pages.map(function (p) {
      return '<button class="hc-pagetabs__btn" type="button" data-page="' + esc(p.id) + '" aria-pressed="' + (p.id === currentPage) + '">' + ampTitle(p.title) + "</button>";
    }).join("");
    root.innerHTML = MENU.pages.map(pageHTML).join("") + footerHTML();
  }

  function setPage(id, opts) {
    if (!MENU.pages.some(function (p) { return p.id === id; })) return;
    var changed = currentPage !== id;
    currentPage = id;
    Array.prototype.forEach.call(root.querySelectorAll(".hc-page"), function (el) {
      var on = el.getAttribute("data-page") === id;
      el.hidden = !on;
      // Sayfa değişince yeni sayfa yumuşakça belirsin (sayfa çevirmek gibi)
      if (on && changed) { el.classList.remove("is-turn"); void el.offsetWidth; el.classList.add("is-turn"); }
    });
    observeArt();
    Array.prototype.forEach.call(pageSwitch.children, function (b) {
      b.setAttribute("aria-pressed", String(b.getAttribute("data-page") === id));
    });
    if (opts && opts.keepScroll) return;
    // Yeni sayfanın başına git; üstteki Paşa kartlarını tekrar gösterme (sekmeler başlığın altına yapışsın)
    // (sekme çubuğu yapışkan olduğu için konumu, hemen üstündeki kart bloğunun altından hesaplanır)
    var headerH = document.querySelector(".hc-header").offsetHeight;
    var extras = document.querySelector(".hc-extras");
    var top = Math.max(0, extras.getBoundingClientRect().bottom + window.scrollY - headerH);
    if (window.scrollY > top) window.scrollTo(0, top);
  }

  // Kategori çizimleri ekrana girerken hafifçe yerine oturur. JS/IO yoksa çizimler zaten görünür.
  var artIO = null;
  function observeArt() {
    if (!("IntersectionObserver" in window) || prefersReducedMotion()) return;
    if (!artIO) {
      document.documentElement.classList.add("hc-reveal");
      artIO = new IntersectionObserver(function (entries) {
        entries.forEach(function (en) {
          if (en.isIntersecting) { en.target.classList.add("is-in"); artIO.unobserve(en.target); }
        });
      }, { rootMargin: "0px 0px -8% 0px" });
    }
    Array.prototype.forEach.call(root.querySelectorAll(".hc-page:not([hidden]) .hc-cat__img:not(.is-in)"), function (el) {
      artIO.observe(el);
    });
  }

  // Uzun menüde başa dönüş: yalnızca menüdeyken ve epey aşağı inince görünür
  var topBtn = document.getElementById("to-top");
  var topTick = false;
  function updateTopBtn() {
    topTick = false;
    if (topBtn) topBtn.classList.toggle("is-on", route === "menu" && window.scrollY > window.innerHeight * 1.4);
  }
  window.addEventListener("scroll", function () {
    if (!topTick) { topTick = true; requestAnimationFrame(updateTopBtn); }
  }, { passive: true });
  if (topBtn) topBtn.addEventListener("click", function () {
    var head = document.querySelector(".hc-pagetabs");
    var y = Math.max(0, head.getBoundingClientRect().top + window.scrollY - document.querySelector(".hc-header").offsetHeight);
    window.scrollTo({ top: y, behavior: prefersReducedMotion() ? "auto" : "smooth" });
  });

  pageSwitch.addEventListener("click", function (e) {
    var b = e.target.closest("[data-page]");
    if (b) setPage(b.getAttribute("data-page"));
  });

  /* ---------- yönlendirme ---------- */

  var DOC_TITLES = { menu: "Happy Cat · Menü", oneri: "Paşa önersin · Happy Cat", oyun: "Pati oyunu · Happy Cat" };
  var navigatingBack = false;   // history.back() asenkron; çift dokunuşta siteden çıkmayı engeller
  var pendingItem = null;       // öneri ekranından "menüde göster" — geri dönüş bitince kaydırılır
  if ("scrollRestoration" in history) history.scrollRestoration = "manual";

  function routeFromHash() {
    var h = location.hash.replace("#", "");
    return ROUTES.indexOf(h) !== -1 ? h : "menu";
  }

  // Ekranı verilen rotaya göre çizer (geçmişe dokunmaz)
  function render(name, opts) {
    if (name === route && !(opts && opts.force)) return;
    if (route === "menu" && name !== "menu") menuScrollY = window.scrollY;
    route = name;
    ROUTES.forEach(function (r) { document.getElementById("view-" + r).hidden = r !== name; });
    document.body.setAttribute("data-route", name);
    document.title = DOC_TITLES[name];
    var m = MOUNTS[name];
    if (m && !mounted[name]) {
      var mod = window[m[0]], el = document.getElementById(m[1]);
      try {
        if (!mod || typeof mod.mount !== "function") throw new Error("modül yok");
        mod.mount(el); mounted[name] = true;
      } catch (err) {
        console.error("[HC] " + name + " yüklenemedi:", err);
        el.innerHTML = '<p class="hc-empty">Bu bölüm yüklenemedi. Sayfayı yenilemeyi dener misin?</p>';
      }
    }
    // Klavye/ekran okuyucu kullanıcıları için odağı yeni görünüme taşı (kaydırmadan)
    var view = document.getElementById("view-" + name);
    var focusTarget = name === "menu" ? null : view.querySelector("h2, h1");
    if (focusTarget) {
      if (!focusTarget.hasAttribute("tabindex")) focusTarget.setAttribute("tabindex", "-1");
      try { focusTarget.focus({ preventScroll: true }); } catch (e) { /* eski tarayıcı */ }
    }
    if (!(opts && opts.keepScroll)) window.scrollTo(0, name === "menu" ? menuScrollY : 0);
    updateTopBtn();
  }

  // Rotaya git. Menüden alt sayfaya geçiş geçmişe eklenir: telefonun "geri" tuşu menüye döner.
  function showTab(name, opts) {
    if (ROUTES.indexOf(name) === -1) name = "menu";
    // Alt sayfadan menüye dönüş: geçmişte geri git ki "geri" tuşu siteden çıkarmasın
    if (name === "menu" && route !== "menu" && history.state && history.state.hcFromMenu) {
      if (!navigatingBack) { navigatingBack = true; history.back(); }
      return;
    }
    if (name !== routeFromHash()) {
      var url = location.pathname + location.search + (name === "menu" ? "" : "#" + name);
      if (name !== "menu" && route === "menu") history.pushState({ hcFromMenu: true }, "", url);
      else history.replaceState(null, "", url);
    }
    render(name, opts);
  }

  // Yalnızca data-go taşıyan bağlantı/butonlar gezinme yapar
  document.addEventListener("click", function (e) {
    var t = e.target.closest("a[data-go], button[data-go]");
    if (!t) return;
    e.preventDefault();
    var to = t.getAttribute("data-go");
    // Menüdeyken logoya basmak başa sarar
    if (to === "menu" && route === "menu") {
      window.scrollTo({ top: 0, behavior: prefersReducedMotion() ? "auto" : "smooth" });
      return;
    }
    showTab(to);
  });

  // Hash değişimi modern tarayıcılarda popstate de tetikler; tek dinleyici yeter
  window.addEventListener("popstate", function () {
    navigatingBack = false;
    if (sheetOpen) { hideSheet(); return; }   // telefonun geri tuşu önce ürün penceresini kapatır
    var to = routeFromHash();
    if (pendingItem && to === "menu") {
      var id = pendingItem; pendingItem = null;
      render("menu", { keepScroll: true });
      revealItem(id);
      return;
    }
    render(to);
  });

  /* ---------- ürüne git ---------- */

  function revealItem(id) {
    var item = byId[id];
    if (currentPage !== item.pageId) setPage(item.pageId, { keepScroll: true });
    var el = document.getElementById("item-" + id);
    if (!el) return;
    requestAnimationFrame(function () {
      el.scrollIntoView({ behavior: prefersReducedMotion() ? "auto" : "smooth", block: "center" });
      if (!el.hasAttribute("tabindex")) el.setAttribute("tabindex", "-1");
      try { el.focus({ preventScroll: true }); } catch (e) { /* eski tarayıcı */ }
      el.classList.remove("is-flash");
      void el.offsetWidth;
      el.classList.add("is-flash");
      setTimeout(function () { el.classList.remove("is-flash"); }, 2400);
    });
  }

  function goToItem(id) {
    if (!byId[id]) return;
    // Menüden gelindiyse geçmişte geri dön, dönüş bitince ürünü göster (fazladan geçmiş girdisi olmasın)
    if (route !== "menu" && history.state && history.state.hcFromMenu) {
      pendingItem = id;
      if (!navigatingBack) { navigatingBack = true; history.back(); }
      return;
    }
    showTab("menu", { keepScroll: true });
    revealItem(id);
  }

  /* ---------- ürün detay penceresi (alttan açılan) ---------- */

  var sheetEl = null, sheetPanel, sheetPhoto, sheetImg, sheetBody, sheetClose;
  var sheetOpen = false, sheetOpener = null, sheetTimer = 0;
  var INERT_SEL = ".hc-header, main, #to-top";

  function buildSheet() {
    if (sheetEl) return;
    sheetEl = document.createElement("div");
    sheetEl.className = "hc-sheet";
    sheetEl.hidden = true;
    sheetEl.innerHTML =
      '<div class="hc-sheet__backdrop" data-sheet-close></div>' +
      '<div class="hc-sheet__panel" role="dialog" aria-modal="true" aria-labelledby="hc-sheet-title" tabindex="-1">' +
        '<button class="hc-sheet__close" type="button" aria-label="Kapat" data-sheet-close>' +
          '<svg aria-hidden="true" viewBox="0 0 24 24" width="22" height="22"><path d="M6 6l12 12M18 6L6 18" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/></svg>' +
        "</button>" +
        '<div class="hc-sheet__photo"><img alt="" width="640" height="640" decoding="async"></div>' +
        '<div class="hc-sheet__body"></div>' +
      "</div>";
    document.body.appendChild(sheetEl);
    sheetPanel = sheetEl.querySelector(".hc-sheet__panel");
    sheetPhoto = sheetEl.querySelector(".hc-sheet__photo");
    sheetImg = sheetPhoto.firstChild;
    sheetBody = sheetEl.querySelector(".hc-sheet__body");
    sheetClose = sheetEl.querySelector(".hc-sheet__close");
    sheetImg.addEventListener("error", function () { sheetPhoto.hidden = true; sheetPanel.classList.add("no-photo"); });
    sheetEl.addEventListener("click", function (e) {
      if (e.target.closest("[data-sheet-close]")) closeSheet();
    });
  }

  function setInert(on) {
    Array.prototype.forEach.call(document.querySelectorAll(INERT_SEL), function (n) {
      if (on) n.setAttribute("inert", ""); else n.removeAttribute("inert");
    });
  }

  function openSheet(id, opener) {
    var it = byId[id];
    if (!it) return;
    buildSheet();
    clearTimeout(sheetTimer);
    sheetOpener = opener || null;
    var hasImg = !!it.img;
    sheetPhoto.hidden = !hasImg;
    sheetPanel.classList.toggle("no-photo", !hasImg);
    if (hasImg) { sheetImg.removeAttribute("src"); sheetImg.src = it.img; } else { sheetImg.removeAttribute("src"); }
    sheetBody.innerHTML =
      '<p class="hc-sheet__kicker">' + esc(it.categoryTitle) + (it.badge ? " · " + esc(it.badge) : "") + "</p>" +
      '<div class="hc-sheet__head"><h2 class="hc-sheet__title" id="hc-sheet-title">' + esc(it.name) + "</h2>" +
        (it.price == null ? '<span class="hc-sheet__price hc-sheet__price--ask">sorunuz</span>' : '<span class="hc-sheet__price">' + esc(formatPrice(it.price)) + "</span>") + "</div>" +
      (it.desc ? '<p class="hc-sheet__desc">' + esc(it.desc) + "</p>" : "") +
      (it.combo ? '<p class="hc-sheet__combo">' + esc(it.combo.label) + " <b>" + esc(formatPrice(it.combo.price)) + "</b></p>" : "") +
      (PASA_NOTES[it.id] ? '<p class="hc-sheet__note hc-hand">Paşa: ' + esc(PASA_NOTES[it.id]) + "</p>" : "");
    sheetEl.hidden = false;
    sheetPanel.scrollTop = 0;
    document.documentElement.classList.add("hc-lock");
    setInert(true);
    sheetOpen = true;
    try { history.pushState({ hcSheet: true }, "", location.href); } catch (e) { /* yok say */ }
    void sheetEl.offsetWidth;
    sheetEl.classList.add("is-open");
    try { sheetClose.focus({ preventScroll: true }); } catch (e) { sheetClose.focus(); }
  }

  function hideSheet() {
    if (!sheetOpen) return;
    sheetOpen = false;
    sheetEl.classList.remove("is-open");
    setInert(false);
    document.documentElement.classList.remove("hc-lock");
    var op = sheetOpener; sheetOpener = null;
    if (op && document.contains(op)) { try { op.focus({ preventScroll: true }); } catch (e) { /* eski tarayıcı */ } }
    sheetTimer = setTimeout(function () { sheetEl.hidden = true; }, prefersReducedMotion() ? 0 : 260);
  }

  function closeSheet() {
    if (!sheetOpen) return;
    var ours = history.state && history.state.hcSheet;
    hideSheet();
    if (ours) history.back();   // pencere için eklenen geçmiş girdisini geri al
  }

  document.addEventListener("keydown", function (e) {
    if (!sheetOpen) return;
    if (e.key === "Escape") { e.preventDefault(); closeSheet(); }
    else if (e.key === "Tab") { e.preventDefault(); sheetClose.focus(); }   // tek odaklanabilir öğe: kapat
  });

  root.addEventListener("click", function (e) {
    var b = e.target.closest("[data-open]");
    if (b) openSheet(b.getAttribute("data-open"), b);
  });

  /* ---------- dışa açılan API ---------- */

  window.HC = {
    menu: MENU,
    allItems: function () { return flat.slice(); },
    getItem: function (id) { return byId[id]; },
    formatPrice: formatPrice,
    goToItem: goToItem,
    showTab: showTab,
    prefersReducedMotion: prefersReducedMotion,
    stampSVG: stampSVG
  };

  /* ---------- başlat ---------- */

  renderMenu();
  observeArt();
  // Modül scriptleri defer ile bu dosyadan sonra yüklenir; ilk çizimi onlardan sonra yap.
  window.addEventListener("DOMContentLoaded", function () {
    var h = location.hash.replace("#", "");
    if (h.indexOf("item-") === 0) { goToItem(h.slice(5)); return; }
    render(routeFromHash());
  });
})();
