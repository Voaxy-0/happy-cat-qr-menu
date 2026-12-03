/* Happy Cat — Pati Eşleştirme (hafıza oyunu)
 * window.HC_GAME.mount(rootEl). Bağımlılık yok, ES2019. CSS öneki: .hcg-
 */
(function () {
  "use strict";

  // Kafe sahibi için kampanya satırı. Örn: "Kasada bu ekranı göster: kurabiye bizden!"
  const REWARD_TEXT = null;

  const MISMATCH_MS = 800; // yanlış çiftin kapanma gecikmesi
  const LS_PREFIX = "hc:game:";
  const IMG_PATH = "assets/img/pdf-kedi-ip-yumagi.webp";
  const IMG_FALLBACK = "assets/img/eskiz-kedi-ip-yumagi.webp";
  const CARD_DIR = "assets/img/oyun/"; // <id>.webp (ön yüz) ve arka.webp (kart arkası)

  // Zorluklar: çift sayısı, sütun sayısı, yıldız eşikleri (hamle)
  const LEVELS = {
    yavru: { label: "Yavru", pairs: 6, cols: 4, three: 8, two: 12 },
    kedi: { label: "Kedi", pairs: 8, cols: 4, three: 11, two: 16 }
  };

  // Pati tipleri. toes: 4 parmak rengi, pad: ana yastık, stripes: tekir çizgisi, spot: leke
  const CATS = [
    { id: "pasa", name: "Paşa", toes: ["#EE8A36", "#EE8A36", "#EE8A36", "#EE8A36"], pad: "#EE8A36", stripe: "#C9661A", line: "#8E4510" },
    { id: "duman", name: "Duman", toes: ["#3A3A3F", "#3A3A3F", "#3A3A3F", "#3A3A3F"], pad: "#3A3A3F", line: "#15151A", shine: "#6a6a72" },
    { id: "pamuk", name: "Pamuk", toes: ["#FFFFFF", "#FFFFFF", "#FFFFFF", "#FFFFFF"], pad: "#FFFFFF", line: "#9d8f84", nose: "#F4A9A8" },
    { id: "benekli", name: "Benekli", toes: ["#EE8A36", "#2F2F33", "#FFFFFF", "#EE8A36"], pad: "#FFFFFF", spots: [["#EE8A36", 40, 70, 9], ["#2F2F33", 62, 76, 8]], line: "#6B5443" },
    { id: "gece", name: "Gece", toes: ["#8F9399", "#8F9399", "#8F9399", "#8F9399"], pad: "#8F9399", stripe: "#5F6368", line: "#3d4044" },
    { id: "smokin", name: "Smokin", toes: ["#FFFFFF", "#26262B", "#26262B", "#FFFFFF"], pad: "#26262B", spots: [["#FFFFFF", 50, 80, 8]], line: "#101014" },
    { id: "karamel", name: "Karamel", toes: ["#F3DDB8", "#F3DDB8", "#F3DDB8", "#F3DDB8"], pad: "#F3DDB8", line: "#B68F5C" },
    { id: "tarcin", name: "Tarçın", toes: ["#8A5535", "#8A5535", "#8A5535", "#8A5535"], pad: "#8A5535", stripe: "#5E3820", line: "#3E2312" }
  ];

  // Görsel yükleme sonuçları: dosya yoksa ilgili kart SVG ile çalışır
  const assets = { front: {}, back: false };

  // ---- SVG yardımcıları ----------------------------------------------------

  const TOES = [[22, 44, 9, 12, -22], [40, 27, 9.5, 13, -6], [60, 27, 9.5, 13, 6], [78, 44, 9, 12, 22]];
  const PAD = "M50 48C34 48 19 65 21 78C23 91 38 89 50 86C62 89 77 91 79 78C81 65 66 48 50 48Z";

  // Kartın ön yüzündeki pati
  function pawSVG(c) {
    let s = '<svg viewBox="0 0 100 100" aria-hidden="true" focusable="false">';
    s += '<path d="' + PAD + '" fill="' + c.pad + '" stroke="' + c.line + '" stroke-width="2.4" stroke-linejoin="round"/>';
    TOES.forEach(function (t, i) {
      s += '<ellipse cx="' + t[0] + '" cy="' + t[1] + '" rx="' + t[2] + '" ry="' + t[3] + '" transform="rotate(' + t[4] + " " + t[0] + " " + t[1] + ')" fill="' + c.toes[i] + '" stroke="' + c.line + '" stroke-width="3"/>';
    });
    (c.spots || []).forEach(function (p) {
      s += '<circle cx="' + p[1] + '" cy="' + p[2] + '" r="' + p[3] + '" fill="' + p[0] + '"/>';
    });
    if (c.stripe) { // tekir çizgileri
      s += '<g stroke="' + c.stripe + '" stroke-width="3.2" stroke-linecap="round">' +
        '<path d="M36 64l9 3M35 74l11 2M64 64l-9 3M65 74l-11 2"/>' +
        '<path d="M16 38l5 3M34 18l3 5M66 18l-3 5M84 38l-5 3" stroke-width="2.6"/></g>';
    }
    if (c.shine) s += '<ellipse cx="42" cy="66" rx="8" ry="4" fill="' + c.shine + '" opacity=".5"/>';
    if (c.nose) s += '<ellipse cx="50" cy="72" rx="9" ry="6" fill="' + c.nose + '"/>';
    return s + "</svg>";
  }

  // Kartın arkası: kağıt üstünde tek, ortalanmış, ince çizgili turuncu pati (tekrar eden id yok)
  const BACK_SVG =
    '<svg viewBox="0 0 100 100" aria-hidden="true" focusable="false">' +
    '<g fill="none" stroke="#E9822E" stroke-width="2" stroke-linejoin="round" transform="translate(50 52) scale(.62) translate(-50 -58)">' +
    '<path d="' + PAD + '"/>' +
    TOES.map(function (t) { return '<ellipse cx="' + t[0] + '" cy="' + t[1] + '" rx="' + t[2] + '" ry="' + t[3] + '" transform="rotate(' + t[4] + " " + t[0] + " " + t[1] + ')"/>'; }).join("") +
    "</g></svg>";

  // Başlık yanındaki küçük pati (yıldız puanı için)
  const STAR_PAW = '<svg viewBox="0 0 100 100" aria-hidden="true" focusable="false"><path d="' + PAD + '"/>' +
    TOES.map(function (t) { return '<ellipse cx="' + t[0] + '" cy="' + t[1] + '" rx="' + t[2] + '" ry="' + t[3] + '" transform="rotate(' + t[4] + " " + t[0] + " " + t[1] + ')"/>'; }).join("") + "</svg>";

  // Eşleşen karta basılan küçük pati damgası
  const MARK_SVG = STAR_PAW;

  // ---- Yardımcılar ----------------------------------------------------------

  function shuffle(a) {
    for (let i = a.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      const t = a[i]; a[i] = a[j]; a[j] = t;
    }
    return a;
  }
  function el(tag, cls, html) {
    const e = document.createElement(tag);
    if (cls) e.className = cls;
    if (html != null) e.innerHTML = html;
    return e;
  }
  function fmt(sec) {
    return Math.floor(sec / 60) + ":" + String(sec % 60).padStart(2, "0");
  }
  function reduced() {
    if (window.HC && typeof window.HC.prefersReducedMotion === "function") return window.HC.prefersReducedMotion();
    return !!(window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches);
  }
  function lsGet(k) { try { return window.localStorage.getItem(LS_PREFIX + k); } catch (e) { return null; } }
  function lsSet(k, v) { try { window.localStorage.setItem(LS_PREFIX + k, v); } catch (e) { /* özel mod */ } }

  function getBest(level) {
    try {
      var v = JSON.parse(lsGet("best:" + level));
      var m = v && Number(v.moves), t = v && Number(v.time);
      return m > 0 && isFinite(m) ? { moves: Math.round(m), time: isFinite(t) ? t : 0 } : null;
    } catch (e) { return null; }
  }

  // ---- Oyun ----------------------------------------------------------------

  function mount(root) {
    if (!root || root.getAttribute("data-hcg-mounted")) return; // ikinci kurulumu engelle
    root.setAttribute("data-hcg-mounted", "1");

    let level = lsGet("level");
    if (!LEVELS[level]) level = "yavru";

    let cards, first, locked, moves, matched, accMs, resumedAt, started, finished, timerId, elapsed, mismatchTimer;

    // İskelet
    root.classList.add("hcg-root");
    root.innerHTML = "";
    const head = el("header", "hcg-head");
    const titleBox = el("div", "hcg-titlebox");
    titleBox.appendChild(el("h2", "hc-title", "Pati <em>Eşleştirme</em>"));
    titleBox.appendChild(el("p", "hcg-sub hc-italic", "Paşa'nın tayfası kartların arkasına saklandı. Kahven gelmeden hepsini bul."));
    head.appendChild(titleBox);
    const img = el("img", "hcg-hero");
    img.src = IMG_PATH; img.alt = ""; img.width = 84; img.height = 84;
    img.onerror = function () {
      if (img.getAttribute("src") !== IMG_FALLBACK) img.src = IMG_FALLBACK; else img.style.display = "none";
    };
    head.appendChild(img);

    const levelBar = el("div", "hcg-levels");
    levelBar.setAttribute("role", "group");
    levelBar.setAttribute("aria-label", "Zorluk");
    const levelBtns = {};
    Object.keys(LEVELS).forEach(function (k) {
      const b = el("button", "hc-chip hcg-level", LEVELS[k].label + " · " + LEVELS[k].pairs + " çift");
      b.type = "button";
      b.addEventListener("click", function () { if (k !== level) { level = k; lsSet("level", k); start(); } });
      levelBtns[k] = b;
      levelBar.appendChild(b);
    });

    const stats = el("div", "hcg-stats");
    const movesEl = el("span", "hcg-stat");
    const timeEl = el("span", "hcg-stat");
    const bestEl = el("span", "hcg-stat hcg-stat--best");
    stats.append(movesEl, timeEl, bestEl);

    const board = el("div", "hcg-board");
    board.setAttribute("role", "group");
    board.setAttribute("aria-label", "Kartlar");

    const live = el("p", "hc-sr-only"); // kazanma duyurusu
    live.setAttribute("aria-live", "polite");

    const restart = el("button", "hc-btn hcg-restart", "Yeniden karıştır");
    restart.type = "button";
    restart.addEventListener("click", start);

    const win = el("div", "hcg-win");
    win.hidden = true;

    root.append(head, levelBar, stats, board, restart, live, win);

    // Kart görsellerini ön yükle; hepsi bitince hamle yapılmadıysa tahtayı yeniden çiz
    (function preload() {
      const names = CATS.map(function (c) { return c.id; }).concat("arka");
      let left = names.length;
      names.forEach(function (n) {
        const im = new Image();
        im.onload = function () {
          if (n === "arka") assets.back = true; else assets.front[n] = true;
          done();
        };
        im.onerror = done;
        im.src = CARD_DIR + n + ".webp";
      });
      function done() {
        if (--left > 0) return;
        const any = assets.back || Object.keys(assets.front).length > 0;
        if (any && !started && !finished) start();
      }
    })();

    function imgTag(src, cls) {
      return '<img class="' + cls + '" src="' + src + '" alt="" width="200" height="200" decoding="async" draggable="false">';
    }

    // Başlat / sıfırla
    function start() {
      clearInterval(timerId); timerId = null; clearTimeout(mismatchTimer);
      const L = LEVELS[level];
      first = null; locked = false; moves = 0; matched = 0; elapsed = 0;
      accMs = 0; resumedAt = 0; started = false; finished = false;
      win.hidden = true; win.innerHTML = ""; live.textContent = "";
      board.hidden = false; stats.hidden = false; restart.hidden = false;
      board.style.setProperty("--hcg-cols", L.cols);
      board.style.setProperty("--hcg-rows", (L.pairs * 2) / L.cols);
      board.innerHTML = "";
      Object.keys(levelBtns).forEach(function (k) { levelBtns[k].setAttribute("aria-pressed", String(k === level)); });

      const pick = CATS.slice(0, L.pairs); // Paşa her zaman dahil
      cards = shuffle(pick.concat(pick).map(function (c) { return c; })).map(function (c, i) {
        const b = el("button", "hcg-card" + (c.id === "pasa" ? " hcg-card--pasa" : ""));
        b.type = "button";
        b.style.setProperty("--hcg-tilt", ((Math.random() * 2.4 - 1.2)).toFixed(2) + "deg");
        const hasFront = !!assets.front[c.id];
        b.innerHTML = '<span class="hcg-inner"><span class="hcg-face hcg-back' + (assets.back ? " hcg-back--img" : "") + '">' +
          (assets.back ? imgTag(CARD_DIR + "arka.webp", "hcg-back-img") : BACK_SVG) + '</span>' +
          '<span class="hcg-face hcg-front' + (hasFront ? " hcg-front--img" : "") + '">' +
          (hasFront ? imgTag(CARD_DIR + c.id + ".webp", "hcg-front-img") : pawSVG(c)) +
          '<span class="hcg-name">' + c.name + "</span></span></span>";
        const card = { cat: c, btn: b, open: false, done: false, n: i + 1 };
        label(card);
        b.addEventListener("click", function () { flip(card); });
        board.appendChild(b);
        return card;
      });
      render();
    }

    // Aktif oynama süresi: accMs (biriken ms) + resumedAt (son devam anı, 0 = duraklamış)
    function totalMs() { return accMs + (resumedAt ? Date.now() - resumedAt : 0); }

    function tick() { elapsed = Math.floor(totalMs() / 1000); render(); }

    function pause() {
      if (resumedAt) { accMs += Date.now() - resumedAt; resumedAt = 0; }
      clearInterval(timerId); timerId = null;
    }

    function resume() {
      if (!started || finished || timerId || isHidden()) return;
      resumedAt = Date.now();
      timerId = setInterval(tick, 500);
    }

    // Oyun ya da üstündeki herhangi bir öğe gizliyse (hidden) görünmez say
    function isHidden() {
      for (let n = root; n && n.nodeType === 1; n = n.parentElement) {
        if (n.hidden) return true;
      }
      return !!document.hidden;
    }

    function syncVisibility() { if (isHidden()) pause(); else resume(); }

    function label(card) {
      card.btn.setAttribute("aria-label", card.done ? "Eşleşti: " + card.cat.name : card.open ? card.cat.name : "Kapalı kart " + card.n);
    }

    function render() {
      movesEl.innerHTML = "<i>Hamle</i> <b>" + moves + "</b>";
      timeEl.innerHTML = "<i>Süre</i> <b>" + fmt(elapsed) + "</b>";
      const best = getBest(level);
      bestEl.innerHTML = best ? "<i>En iyi</i> <b>" + best.moves + " hamle</b>" : "";
    }

    function flip(card) {
      if (locked || card.open || card.done) return;
      if (!started) { // ilk dokunuşta süre başlar
        started = true;
        resume();
      }
      card.open = true;
      card.btn.classList.add("is-open");
      label(card);
      if (!first) { first = card; return; }

      moves++;
      render();
      const a = first; first = null;
      if (a.cat.id === card.cat.id) {
        a.done = card.done = true;
        matched++;
        [a, card].forEach(function (c) {
          label(c);
          c.btn.setAttribute("aria-disabled", "true");
          c.btn.classList.add("is-matched");
          const mark = el("span", "hcg-mark", MARK_SVG);
          mark.style.setProperty("--hcg-mark-rot", (8 + Math.random() * 22).toFixed(0) + "deg");
          c.btn.appendChild(mark);
        });
        if (matched === LEVELS[level].pairs) setTimeout(finish, reduced() ? 300 : 800);
      } else {
        locked = true;
        [a, card].forEach(function (c) { c.btn.classList.add("is-wrong"); });
        mismatchTimer = setTimeout(function () {
          [a, card].forEach(function (c) {
            c.open = false;
            c.btn.classList.remove("is-open", "is-wrong");
            label(c);
          });
          locked = false;
        }, MISMATCH_MS);
      }
    }

    function stars(L) { return moves <= L.three ? 3 : moves <= L.two ? 2 : 1; }

    function finish() {
      pause(); finished = true;
      elapsed = Math.max(1, Math.floor(accMs / 1000));
      const L = LEVELS[level];
      const n = stars(L);
      const prev = getBest(level);
      const record = !prev || moves < prev.moves || (moves === prev.moves && elapsed < prev.time);
      if (record) lsSet("best:" + level, JSON.stringify({ moves: moves, time: elapsed }));
      render();

      let paws = "";
      for (let i = 1; i <= 3; i++) paws += '<span class="hcg-star' + (i <= n ? " is-on" : "") + '" style="--i:' + (i - 1) + '">' + STAR_PAW + "</span>";
      const stampText = n === 3 ? "kedi gibi hafıza · paşa onaylı ·" : n === 2 ? "fena değil · paşa onaylı ·" : "bitirdin · paşa onaylı ·";
      const stamp = (window.HC && typeof window.HC.stampSVG === "function") ? window.HC.stampSVG(stampText, { className: "hc-stamp--in hcg-win-stamp" }) : "";
      let crew = "";
      CATS.slice(0, L.pairs).forEach(function (c) {
        crew += '<li class="hcg-crew-cat">' + (assets.front[c.id] ? imgTag(CARD_DIR + c.id + ".webp", "hcg-crew-img") : '<span class="hcg-crew-svg">' + pawSVG(c) + "</span>") +
          '<span class="hcg-crew-name">' + c.name + "</span></li>";
      });
      const praise = n === 3 ? "Kedi gibi hafıza. Paşa bile şaşırdı." :
        n === 2 ? "Fena değil! Paşa sana bir göz kırptı." : "Bitirdin ya, önemli olan o. Bir el daha?";
      const msg = "Paşa seninle gurur duyuyor. " + moves + " hamlede, " + fmt(elapsed) + " sürede bitirdin. " + n + " pati.";
      win.innerHTML =
        '<div class="hcg-win-card hc-card" role="dialog" aria-label="Oyun bitti">' +
        '<h3 class="hcg-win-title" tabindex="-1">Paşa seninle gurur duyuyor.</h3>' +
        '<p class="hcg-praise hc-italic">' + praise + "</p>" +
        stamp +
        '<div class="hcg-stars" role="img" aria-label="' + n + ' / 3 pati">' + paws + "</div>" +
        '<p class="hcg-win-stats"><i>Hamle</i> <b>' + moves + "</b> · <i>Süre</i> <b>" + fmt(elapsed) + "</b></p>" +
        (record ? '<p class="hcg-record hc-italic">Yeni rekor! Bu masanın şampiyonu sensin.</p>' : prev ? '<p class="hcg-win-note hc-italic">En iyi: ' + prev.moves + " hamle, " + fmt(prev.time) + "</p>" : "") +
        (REWARD_TEXT ? '<p class="hcg-reward">' + String(REWARD_TEXT).replace(/[<>&]/g, "") + "</p>" : "") +
        '<p class="hcg-crew-title hc-eyebrow">Paşa\'nın tayfası</p><ul class="hcg-crew">' + crew + "</ul>" +
        '<div class="hcg-win-actions"></div></div>';

      const actions = win.querySelector(".hcg-win-actions");
      const again = el("button", "hc-btn hc-btn--primary", "Tekrar oyna");
      again.type = "button";
      again.addEventListener("click", start);
      const menu = el("button", "hc-btn", "Menüye dön");
      menu.type = "button";
      menu.addEventListener("click", function () { if (window.HC && window.HC.showTab) window.HC.showTab("menu"); });
      actions.append(again, menu);

      live.textContent = msg;
      board.hidden = true; stats.hidden = true; restart.hidden = true;
      win.hidden = false;
      const h = win.querySelector(".hcg-win-title");
      if (h) h.focus({ preventScroll: true });
    }

    // Duraklatma: sekme gizlenince ya da oyun bölümü gizlenince süre işlemez
    document.addEventListener("visibilitychange", syncVisibility);
    const viewEl = root.closest("[data-view]") || root.parentElement;
    if (viewEl && window.MutationObserver) {
      new MutationObserver(syncVisibility).observe(viewEl, { attributes: true, attributeFilter: ["hidden"] });
    }

    start();
  }

  window.HC_GAME = { mount: mount };
})();
