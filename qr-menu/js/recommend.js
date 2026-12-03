/* Happy Cat — "Paşa Önersin" modülü
 * window.HC_RECOMMEND = { mount(rootEl), _engine: { recommend(sign, mood, opts) } }
 * Öneri tamamen etiket puanlamasıyla yapılır; ürün id'leri koda sabitlenmez. */
(function () {
  'use strict';

  var W = typeof window !== 'undefined' ? window : globalThis;
  var LS_KEY = 'hc:rec:last';

  /* ------------------------------------------------------------------ */
  /* Veri: burçlar                                                       */
  /* ------------------------------------------------------------------ */

  var ELEMENTS = {
    ates:   { name: 'ateş',   w: { enerji: 0.5, kahve: 0.4, ozel: 0.3 } },
    toprak: { name: 'toprak', w: { doyurucu: 0.5, nostaljik: 0.4, tuzlu: 0.3 } },
    hava:   { name: 'hava',   w: { egzotik: 0.5, hafif: 0.4, meyveli: 0.3 } },
    su:     { name: 'su',     w: { sakin: 0.5, sutlu: 0.4, romantik: 0.3, cikolata: 0.3 } }
  };

  var SIGNS = [
    { id: 'koc', name: 'Koç', sym: '♈', range: '21 Mar – 19 Nis', el: 'ates',
      w: { enerji: 1, kahve: 0.8, ozel: 0.6, tuzlu: 0.4 },
      line: 'Koç ateşli başlar, sabırsız biter; Paşa seni görünce kuyruğunu dik tuttu.' },
    { id: 'boga', name: 'Boğa', sym: '♉', range: '20 Nis – 20 May', el: 'toprak',
      w: { doyurucu: 1, cikolata: 0.8, sutlu: 0.5, nostaljik: 0.5 },
      line: 'Boğa keyfini bilir; güzel yemeği de rahat koltuğu da kedilerden iyi anlar.' },
    { id: 'ikizler', name: 'İkizler', sym: '♊', range: '21 May – 20 Haz', el: 'hava',
      w: { meyveli: 1, egzotik: 0.8, hafif: 0.6, soguk: 0.4 },
      line: 'İkizler\'in kafasında hep on sekme açıktır; Paşa bunu bildiği için sana tek ve net bir öneri hazırladı.' },
    { id: 'yengec', name: 'Yengeç', sym: '♋', range: '21 Haz – 22 Tem', el: 'su',
      w: { sutlu: 1, nostaljik: 0.8, sakin: 0.7, sicak: 0.4 },
      line: 'Yengeç sıcak ve tanıdık şeyleri sever; Paşa seni kucağında mırıldanacak biri olarak görüyor.' },
    { id: 'aslan', name: 'Aslan', sym: '♌', range: '23 Tem – 22 Ağu', el: 'ates',
      w: { ozel: 1.2, tatli: 0.6, cikolata: 0.5, enerji: 0.5 },
      line: 'Aslan ışığı sever; Paşa da güneşli pencere kenarını senden başka kimseye vermez.' },
    { id: 'basak', name: 'Başak', sym: '♍', range: '23 Ağu – 22 Eyl', el: 'toprak',
      w: { bitki: 1, hafif: 0.8, vejetaryen: 0.6, sakin: 0.5 },
      line: 'Başak her şeyin dengesini arar; Paşa tabağın ölçüsünü bile kontrol edeceğini tahmin etti.' },
    { id: 'terazi', name: 'Terazi', sym: '♎', range: '23 Eyl – 22 Eki', el: 'hava',
      w: { romantik: 0.8, tatli: 0.7, meyveli: 0.6, ozel: 0.5 },
      line: 'Terazi güzel olanı seçmeyi sever ama karar vermek zor; Paşa bu yükü senden aldı.' },
    { id: 'akrep', name: 'Akrep', sym: '♏', range: '23 Eki – 21 Kas', el: 'su',
      w: { cikolata: 1, kahve: 0.8, ozel: 0.6, egzotik: 0.4 },
      line: 'Akrep derindir ve biraz gizemli; Paşa gözlerini kısıp seni uzun uzun inceledi.' },
    { id: 'yay', name: 'Yay', sym: '♐', range: '22 Kas – 21 Ara', el: 'ates',
      w: { egzotik: 1, meyveli: 0.6, enerji: 0.6, soguk: 0.4 },
      line: 'Yay\'ın aklı hep bir sonraki maceradadır; Paşa kuyruğunu bir soru işareti gibi kıvırdı.' },
    { id: 'oglak', name: 'Oğlak', sym: '♑', range: '22 Ara – 19 Oca', el: 'toprak',
      w: { kahve: 1, doyurucu: 0.7, tuzlu: 0.5, enerji: 0.4 },
      line: 'Oğlak her şeyi planlar; Paşa takvimine bakıp ciddi ciddi başını salladı.' },
    { id: 'kova', name: 'Kova', sym: '♒', range: '20 Oca – 18 Şub', el: 'hava',
      w: { egzotik: 0.8, bitki: 0.6, hafif: 0.6, ozel: 0.5 },
      line: 'Kova sıradan olanı sevmez; Paşa da sana sıradan bir şey önermeye utanır.' },
    { id: 'balik', name: 'Balık', sym: '♓', range: '19 Şub – 20 Mar', el: 'su',
      w: { sakin: 1, romantik: 0.8, sutlu: 0.5, cikolata: 0.5, bitki: 0.4 },
      line: 'Balık hayal kurmayı sever; Paşa pencereden bakıp daldığını fark etti.' }
  ];
  // Burç sembolleri emoji değil, mürekkep renginde metin glifi olarak çizilsin (VS15)
  SIGNS.forEach(function (s) { s.sym += '︎'; });
  // Ekranda takvim sırası: yıl içinde başlangıç tarihine göre (Kova 20 Ocak → Oğlak 22 Aralık)
  var CAL_ORDER = ['kova', 'balik', 'koc', 'boga', 'ikizler', 'yengec', 'aslan', 'basak', 'terazi', 'akrep', 'yay', 'oglak'];
  SIGNS.sort(function (a, b) { return CAL_ORDER.indexOf(a.id) - CAL_ORDER.indexOf(b.id); });

  /* Gün/ay -> burç (her ayın başlangıç günü, o ayda başlayan burç) */
  var CUTOFFS = [
    /* ay: [başlangıç günü, burç id] */
    null,
    [20, 'kova'], [19, 'balik'], [21, 'koc'], [20, 'boga'], [21, 'ikizler'], [21, 'yengec'],
    [23, 'aslan'], [23, 'basak'], [23, 'terazi'], [23, 'akrep'], [22, 'yay'], [22, 'oglak']
  ];
  var MONTHS = ['Ocak', 'Şubat', 'Mart', 'Nisan', 'Mayıs', 'Haziran', 'Temmuz', 'Ağustos', 'Eylül', 'Ekim', 'Kasım', 'Aralık'];
  var MONTH_DAYS = [31, 29, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31];

  function signFromDate(day, month) {
    var c = CUTOFFS[month];
    if (!c) return null;
    if (day >= c[0]) return c[1];
    var prev = CUTOFFS[month === 1 ? 12 : month - 1];
    return prev[1];
  }

  /* ------------------------------------------------------------------ */
  /* Veri: keyifler                                                      */
  /* ------------------------------------------------------------------ */

  var MOODS = [
    { id: 'uykulu', name: 'Uykulu', desc: 'Gözlerim kapanıyor',
      w: { enerji: 5, kahve: 4, sicak: 0.5, sakin: -3 },
      lines: [
        'Bugün gözlerin yarı kapalı; Paşa uyku konusunda uzman olsa da seni ayağa kaldırmak şart.',
        'Esneyişini duyan Paşa kulaklarını dikti: bu kafayla ders de, sohbet de yürümez, önce bir uyanış lazım.'
      ] },
    { id: 'enerjik', name: 'Enerjik', desc: 'Tavan arasında koşasım var',
      w: { soguk: 1.5, meyveli: 2, enerji: 2, hafif: 2, ozel: 1 },
      lines: [
        'Enerjin tavan yapmış; Paşa bile koşmaya hazırlanıyor ama önce karnını ve bardağını doldurmak gerek.',
        'Bu hızla gidersen Paşa seni yakalayamaz, o yüzden hafif ve ferah bir şeyle yola devam.'
      ] },
    { id: 'stresli', name: 'Stresli', desc: 'Sınav haftası, kuyruğum kabarık',
      w: { sakin: 4, bitki: 3.5, cikolata: 3, sutlu: 1.5, enerji: -2 },
      lines: [
        'Sınav haftasında kuyruğun kabarmış gibi duruyor; Paşa derin bir nefes alıp seni sakinleştirmeye karar verdi.',
        'Her şey üst üste geldiyse bile hepsi bir bardağın başında hafifler; Paşa yanında mırıldanıyor.'
      ] },
    { id: 'mutlu', name: 'Mutlu', desc: 'Dünya güzel, mırıl mırılım',
      w: { ozel: 3, tatli: 2.5, meyveli: 2.5, sekerli: 2, soguk: 1 },
      lines: [
        'Yüzündeki gülümsemeyi Paşa uzaktan gördü; bu keyfi bir de lezzetle taçlandırmak lazım.',
        'Mırıltın buradan duyuluyor; mutluluğa küçük bir kutlama yakışır.'
      ] },
    { id: 'romantik', name: 'Romantik', desc: 'Biriyle geldim',
      w: { romantik: 5, tatli: 3, ozel: 3, cikolata: 2, sekerli: 1 },
      lines: [
        'Yanında biri olduğunu fark eden Paşa gözünü kırptı ve masayı gözetlememeye çalışıyor.',
        'İki kişilik masada kediler bile sessizleşir; Paşa ortalığı romantik bir ikiliyle toparladı.'
      ] },
    { id: 'ackurt', name: 'Aç Kurt', desc: 'Karnım zil çalıyor',
      w: { doyurucu: 5, kahvalti: 3, tuzlu: 2.5, yiyecek: 1, sutlu: 0.5 },
      lines: [
        'Karnının gurultusunu Paşa mutfaktan duydu ve mama kabını hatırladı; bu iş ciddi bir tabak ister.',
        'Aç Kurt modunda kimseyle pazarlık olmaz; Paşa doyurucu işlere odaklandı.'
      ] },
    { id: 'huzunlu', name: 'Hüzünlü', desc: 'Kendimi şımartmak istiyorum',
      w: { cikolata: 4, tatli: 4, sekerli: 3, sutlu: 2, sicak: 1.5, nostaljik: 2 },
      lines: [
        'Bugün biraz buruksun; Paşa yanına yaklaşıp başını dizine yasladı ve şımartma vakti geldiğine karar verdi.',
        'Moralin düşükse tatlı bir şey iyi gelir; Paşa bu konuda tecrübeli, kendisi her gün şımartılıyor.'
      ] },
    { id: 'odak', name: 'Odaklanmalıyım', desc: 'Ders çalışıyorum, kafam dağınık',
      w: { kahve: 4, enerji: 3.5, hafif: 3, sakin: 0.5, tatli: -1, doyurucu: -1 },
      lines: [
        'Kafan dağınıksa Paşa\'nın yumak kovaladığı hali gibi; toparlayıp tek bir noktaya bakma zamanı.',
        'Ders başında bir kedi gibi sabırla bekleyeceksin; Paşa dikkatini toplatacak hafif bir takviye seçti.'
      ] }
  ];

  var BRIDGES = [
    function (d, f) { return 'Paşa kuyruğunu salladı ve ' + d + ' ile ' + f + ' ikilisini ayırdı.'; },
    function (d, f) { return 'Kararı verdi: ' + d + ' ile başla, yanına ' + f + ' gelsin.'; },
    function (d, f) { return 'Paşa\'nın listesi hazır: ' + d + ' ve ' + f + '.'; }
  ];

  /* ------------------------------------------------------------------ */
  /* Yardımcılar                                                         */
  /* ------------------------------------------------------------------ */

  function find(list, id) {
    for (var i = 0; i < list.length; i++) if (list[i].id === id) return list[i];
    return null;
  }
  // "Kaşarlı" + kategori "Omlet" -> "Kaşarlı Omlet" (yalnızca kısa, tek kelimelik yemek kategorileri)
  function displayName(it) {
    var c = it.categoryTitle;
    if (!c || !hasTag(it, 'yiyecek') || /\s/.test(c) || c.length > 9 || /(lar|ler)$/i.test(c)) return it.name;
    if (it.name.toLocaleLowerCase('tr').indexOf(c.toLocaleLowerCase('tr')) !== -1) return it.name;
    return it.name + ' ' + c;
  }
  function isAddon(it) { return /ekstra/i.test(it.categoryId || '') || /ekstra/i.test(it.categoryTitle || ''); }
  function hasTag(item, t) { return !!item.tags && item.tags.indexOf(t) !== -1; }

  function hashStr(s) {
    var h = 2166136261;
    for (var i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); }
    return h >>> 0;
  }
  function mulberry32(a) {
    return function () {
      a |= 0; a = (a + 0x6D2B79F5) | 0;
      var t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }
  function pad2(n) { return (n < 10 ? '0' : '') + n; }
  function dateKey(d) { return d.getFullYear() + '-' + pad2(d.getMonth() + 1) + '-' + pad2(d.getDate()); }

  function flattenMenu(menu) {
    var out = [];
    if (!menu || !menu.pages) return out;
    menu.pages.forEach(function (p) {
      (p.categories || []).forEach(function (c) {
        (c.items || []).forEach(function (it) {
          var o = {};
          for (var k in it) o[k] = it[k];
          o.pageId = p.id; o.categoryId = c.id; o.categoryTitle = c.title;
          out.push(o);
        });
      });
    });
    return out;
  }
  function getItems() {
    if (W.HC && typeof W.HC.allItems === 'function') return W.HC.allItems();
    return flattenMenu(W.HC_MENU);
  }
  function fmtPrice(n) {
    if (W.HC && typeof W.HC.formatPrice === 'function') return W.HC.formatPrice(n);
    return n == null ? 'Sorunuz' : n + '₺';
  }

  /* ------------------------------------------------------------------ */
  /* Motor                                                               */
  /* ------------------------------------------------------------------ */

  var JITTER = 3;       // eşit/yakın puanlar için tohumlu karışım genliği
  var NO_PRICE_PENALTY = 1.5;
  var ROTATE_MAX = 6;     // "başka öner" en iyi bu kadar adayı döner

  function mergeWeights(sign, mood) {
    var out = {};
    function add(src) { for (var k in src) out[k] = (out[k] || 0) + src[k]; }
    add(ELEMENTS[sign.el].w);
    add(sign.w);
    add(mood.w);   // keyif zaten daha büyük katsayılarla tanımlı: baskın olan o
    return out;
  }

  function rank(list, wsum, ctx, rng, isFood) {
    var scored = list.map(function (it) {
      var s = 0;
      var tg = it.tags || [];
      tg.forEach(function (t) { if (wsum[t]) s += wsum[t]; });
      // çok etiketli ürünler (ör. 7 etiketli imza ürünler) sürekli öne çıkmasın
      s = s > 0 ? s / Math.pow(Math.max(tg.length, 3) / 4, 0.8) : s;
      if (it.price == null) s -= NO_PRICE_PENALTY;
      if (isFood) {
        if (ctx.hour < 11.5 && hasTag(it, 'kahvalti')) s += 1.0;
        if (ctx.hour >= 15 && hasTag(it, 'tatli')) s += 1.2;
      } else {
        if (ctx.warm && hasTag(it, 'sicak')) s += 0.5;
        if (ctx.hot && hasTag(it, 'soguk')) s += 0.5;
      }
      s += rng() * JITTER;
      return { item: it, score: s };
    });
    scored.sort(function (a, b) { return b.score - a.score; });
    return scored.map(function (x) { return x.item; });
  }

  function describeItems(drink, food, rng) {
    function dPhrase(it) {
      if (/sıcak|soğuk|ice|buz/i.test(it.name)) return it.name;
      if (hasTag(it, 'sicak')) return 'sıcacık ' + it.name;
      if (hasTag(it, 'soguk')) return 'buz gibi ' + it.name;
      return it.name;
    }
    function fPhrase(it) {
      return displayName(it);
    }
    var tpl = BRIDGES[Math.floor(rng() * BRIDGES.length)];
    if (drink && food) return tpl(dPhrase(drink), fPhrase(food));
    var one = drink || food;
    return one ? 'Paşa şimdilik sadece ' + displayName(one) + ' seçti, gerisini sana bırakıyor.' : 'Paşa menüye bakıp düşünüyor; biraz sonra tekrar dene.';
  }

  /**
   * recommend(signId, moodId, opts)
   * opts: { offset, date: Date, hour: number, items: Array }
   */
  function recommend(signId, moodId, opts) {
    opts = opts || {};
    var sign = find(SIGNS, signId), mood = find(MOODS, moodId);
    if (!sign || !mood) return null;

    var date = opts.date || new Date();
    var hour = typeof opts.hour === 'number' ? opts.hour : date.getHours() + date.getMinutes() / 60;
    var mo = date.getMonth();
    var ctx = { hour: hour, warm: mo === 11 || mo <= 1, hot: mo >= 5 && mo <= 7 };

    var items = (opts.items || getItems()).filter(function (it) { return it && it.tags && !isAddon(it); });
    var drinks = items.filter(function (it) { return hasTag(it, 'icecek'); });
    var foods = items.filter(function (it) {
      return !hasTag(it, 'icecek') && (hasTag(it, 'yiyecek') || hasTag(it, 'tatli') || hasTag(it, 'kahvalti'));
    });

    var seed = hashStr(sign.id + '|' + mood.id + '|' + dateKey(date));
    var wsum = mergeWeights(sign, mood);
    var drinkRank = rank(drinks, wsum, ctx, mulberry32(seed), false);
    var foodRank = rank(foods, wsum, ctx, mulberry32(seed ^ 0x9E3779B9), true);

    var offset = Math.max(0, opts.offset | 0);
    function pick(list) {
      if (!list.length) return null;
      var n = Math.min(list.length, ROTATE_MAX);
      return list[offset % n];
    }
    var drink = pick(drinkRank), food = pick(foodRank);
    var textRng = mulberry32(seed ^ (offset * 2654435761));
    var moodLine = mood.lines[Math.floor(textRng() * mood.lines.length)];
    var text = sign.line + ' ' + moodLine + ' ' + describeItems(drink, food, textRng);

    return {
      sign: sign, mood: mood, drink: drink, food: food, text: text,
      altCount: Math.max(1, Math.min(Math.max(drinkRank.length, foodRank.length), ROTATE_MAX)),
      drinkRank: drinkRank, foodRank: foodRank
    };
  }

  /* ------------------------------------------------------------------ */
  /* Kalıcılık                                                           */
  /* ------------------------------------------------------------------ */

  function loadLast() {
    try {
      var v = JSON.parse(W.localStorage.getItem(LS_KEY));
      if (v && find(SIGNS, v.sign) && find(MOODS, v.mood)) return v;
    } catch (e) { /* yok say */ }
    return null;
  }
  function saveLast(sign, mood) {
    try { W.localStorage.setItem(LS_KEY, JSON.stringify({ sign: sign, mood: mood })); } catch (e) { /* yok say */ }
  }

  /* ------------------------------------------------------------------ */
  /* Arayüz                                                              */
  /* ------------------------------------------------------------------ */

  function h(tag, attrs, kids) {
    var n = document.createElement(tag);
    if (attrs) for (var k in attrs) {
      if (attrs[k] == null || attrs[k] === false) continue;
      if (k === 'text') n.textContent = attrs[k];
      else if (k === 'class') n.className = attrs[k];
      else if (k.slice(0, 2) === 'on') n.addEventListener(k.slice(2), attrs[k]);
      else n.setAttribute(k, attrs[k] === true ? '' : attrs[k]);
    }
    (kids || []).forEach(function (c) { if (c != null) n.appendChild(typeof c === 'string' ? document.createTextNode(c) : c); });
    return n;
  }

  function mount(root, opts) {
    if (!root || root.getAttribute('data-hcr-mounted') === '1') return;
    root.setAttribute('data-hcr-mounted', '1');

    var state = { step: 'sign', sign: null, mood: null, offset: 0 };
    var last = loadLast();
    var showLastBanner = !!last;

    root.classList.add('hcr-root');
    var stage = h('div', { class: 'hcr-stage' });
    root.appendChild(stage);

    function goto(step, focus) {
      state.step = step;
      render(focus !== false);
    }

    function stepShell(eyebrow, titleParts, hint) {
      var head = h('h2', { class: 'hc-title hcr-title', tabindex: '-1' }, [
        titleParts[0], h('em', { text: titleParts[1] })
      ]);
      var sec = h('section', { class: 'hcr-step' }, [
        h('p', { class: 'hc-eyebrow', text: eyebrow }),
        head,
        hint ? h('p', { class: 'hcr-hint', text: hint }) : null
      ]);
      sec._head = head;
      return sec;
    }

    /* ---- Birinci adım: burç ---- */
    function renderSign() {
      var sec = stepShell('Birinci adım', ['Burcun ', 'ne?'], 'Paşa yıldızlara bakıp mırıldanıyor. Burcunu seç.');
      var status = h('p', { class: 'hcr-status', 'aria-live': 'polite' });
      var next = h('button', { type: 'button', class: 'hc-btn hc-btn--primary hcr-next', text: 'Devam' });
      var chips = {};

      function sync() {
        Object.keys(chips).forEach(function (id) { chips[id].setAttribute('aria-pressed', state.sign === id ? 'true' : 'false'); });
        next.disabled = !state.sign;
      }

      if (showLastBanner && last) {
        var s = find(SIGNS, last.sign), m = find(MOODS, last.mood);
        sec.appendChild(h('div', { class: 'hcr-last' }, [
          h('p', { class: 'hcr-last-text', text: 'Geçen sefer: ' + s.name + ' · ' + m.name + '.' }),
          h('div', { class: 'hcr-last-actions' }, [
            h('button', { type: 'button', class: 'hc-link', text: 'Tekrar bakalım', onclick: function () {
              state.sign = last.sign; state.mood = last.mood; state.offset = 0; goto('result');
            } }),
            h('button', { type: 'button', class: 'hc-link', text: 'Yeni seçim', onclick: function () {
              showLastBanner = false; render(true);
            } })
          ])
        ]));
      }

      var grid = h('div', { class: 'hcr-signs', role: 'group', 'aria-label': 'Burç seçimi' });
      SIGNS.forEach(function (sg) {
        var b = h('button', { type: 'button', class: 'hc-chip hcr-sign', 'aria-pressed': 'false' }, [
          h('span', { class: 'hcr-sign-sym', 'aria-hidden': 'true', text: sg.sym }),
          h('span', { class: 'hcr-sign-name', text: sg.name }),
          h('span', { class: 'hcr-sign-range', text: sg.range })
        ]);
        b.addEventListener('click', function () { state.sign = sg.id; status.textContent = ''; sync(); });
        chips[sg.id] = b;
        grid.appendChild(b);
      });
      sec.appendChild(grid);

      /* Burcumu bilmiyorum */
      var dayId = 'hcr-day-' + Math.random().toString(36).slice(2, 7);
      var monId = 'hcr-mon-' + Math.random().toString(36).slice(2, 7);
      var daySel = h('select', { id: dayId, class: 'hcr-select' }, [h('option', { value: '', text: 'Gün' })]);
      for (var d = 1; d <= 31; d++) daySel.appendChild(h('option', { value: String(d), text: String(d) }));
      var monSel = h('select', { id: monId, class: 'hcr-select' }, [h('option', { value: '', text: 'Ay' })]);
      MONTHS.forEach(function (n, i) { monSel.appendChild(h('option', { value: String(i + 1), text: n })); });

      function onDob() {
        var dd = parseInt(daySel.value, 10), mm = parseInt(monSel.value, 10);
        if (!dd || !mm) { status.textContent = ''; return; }
        if (dd > MONTH_DAYS[mm - 1]) { status.textContent = MONTHS[mm - 1] + ' ayı ' + dd + ' gün çekmez, Paşa saydı.'; return; }
        var id = signFromDate(dd, mm), sg = find(SIGNS, id);
        state.sign = id;
        sync();
        status.textContent = 'Burcun ' + sg.name + ' çıktı, Paşa başını salladı.';
      }
      daySel.addEventListener('change', onDob);
      monSel.addEventListener('change', onDob);

      sec.appendChild(h('details', { class: 'hcr-dob' }, [
        h('summary', { class: 'hc-link', text: 'Burcumu bilmiyorum' }),
        h('div', { class: 'hcr-dob-body' }, [
          h('label', { class: 'hcr-field', for: dayId }, [h('span', { text: 'Doğum günün' }), daySel]),
          h('label', { class: 'hcr-field', for: monId }, [h('span', { text: 'Doğum ayın' }), monSel])
        ])
      ]));
      sec.appendChild(status);

      next.addEventListener('click', function () { if (state.sign) goto('mood'); });
      sec.appendChild(h('div', { class: 'hcr-row hcr-actions' }, [next]));
      sync();
      return sec;
    }

    /* ---- İkinci adım: keyif ---- */
    function renderMood() {
      var sg = find(SIGNS, state.sign);
      var sec = stepShell('İkinci adım', ['Keyfin ', 'nasıl?'], sg.name + ' not edildi. Şimdi hâlini söyle.');
      var chips = {};
      var go = h('button', { type: 'button', class: 'hc-btn hc-btn--primary hcr-next', text: 'Paşa Önersin' });

      function sync() {
        Object.keys(chips).forEach(function (id) { chips[id].setAttribute('aria-pressed', state.mood === id ? 'true' : 'false'); });
        go.disabled = !state.mood;
      }

      var grid = h('div', { class: 'hcr-moods', role: 'group', 'aria-label': 'Keyif seçimi' });
      MOODS.forEach(function (m) {
        var b = h('button', { type: 'button', class: 'hc-chip hcr-mood', 'aria-pressed': 'false' }, [
          h('span', { class: 'hcr-mood-name', text: m.name }),
          h('span', { class: 'hcr-mood-desc', text: m.desc })
        ]);
        b.addEventListener('click', function () { state.mood = m.id; sync(); });
        chips[m.id] = b;
        grid.appendChild(b);
      });
      sec.appendChild(grid);

      go.addEventListener('click', function () { if (state.mood) { state.offset = 0; goto('result'); } });
      sec.appendChild(h('div', { class: 'hcr-row hcr-actions' }, [
        h('button', { type: 'button', class: 'hc-btn', text: 'Geri', onclick: function () { goto('sign'); } }),
        go
      ]));
      sync();
      return sec;
    }

    /* ---- Sonuç: adisyon fişi ---- */
    var SHORT_MONTHS = ['Oca', 'Şub', 'Mar', 'Nis', 'May', 'Haz', 'Tem', 'Ağu', 'Eyl', 'Eki', 'Kas', 'Ara'];
    function receiptDate(d) {
      return d.getDate() + ' ' + SHORT_MONTHS[d.getMonth()] + ' ' + d.getFullYear() + ' · ' + pad2(d.getHours()) + ':' + pad2(d.getMinutes());
    }
    function infoRow(label, value) {
      return h('div', { class: 'hcr-info-row' }, [
        h('span', { class: 'hcr-info-k', text: label }),
        h('span', { class: 'hcr-info-v', text: value })
      ]);
    }

    function itemRow(kind, it) {
      if (!it) return null;
      var canGo = !!(W.HC && typeof W.HC.goToItem === 'function');
      var thumb = null;
      if (it.img) {
        thumb = h('img', { class: 'hcr-item-img', src: it.img, alt: '', width: '56', height: '56', loading: 'lazy', decoding: 'async' });
        thumb.onerror = function () { thumb.remove(); };
      }
      var kids = [
        thumb,
        h('span', { class: 'hcr-item-body' }, [
          h('span', { class: 'hcr-item-kind', text: kind }),
          h('span', { class: 'hcr-item-line' }, [
            h('span', { class: 'hcr-item-name', text: displayName(it) }),
            h('span', { class: 'hcr-item-leader', 'aria-hidden': 'true' }),
            h('span', { class: 'hcr-item-price', text: fmtPrice(it.price == null ? null : it.price) })
          ]),
          it.desc ? h('span', { class: 'hcr-item-desc', text: it.desc }) : null
        ])
      ];
      if (!canGo) return h('div', { class: 'hcr-item' }, kids);
      return h('button', { type: 'button', class: 'hcr-item hcr-item--go',
        'aria-label': displayName(it) + ' ürününü menüde göster',
        onclick: function () { W.HC.goToItem(it.id); } }, kids);
    }

    function renderResult() {
      var sec = h('section', { class: 'hcr-step hcr-result' });
      // Başlık h2 kalır (odak buraya verilir); görünür hali fişin "Happy Cat" künyesi
      var head = h('h2', { class: 'hcr-says', tabindex: '-1' }, [
        'Happy Cat',
        h('span', { class: 'hc-sr-only', text: ' · Paşa diyor ki' })
      ]);
      sec._head = head;
      var live = h('div', { class: 'hcr-live', 'aria-live': 'polite' });
      var info = h('div', { class: 'hcr-info' });
      var peek = h('img', { class: 'hcr-peek', src: 'assets/img/pdf-kedi-bakan.webp', alt: '', width: '150', height: '90' });
      peek.onerror = function () { peek.remove(); };

      var paper = h('div', { class: 'hcr-paper' }, [
        h('div', { class: 'hcr-paper-in' }, [
          head,
          h('p', { class: 'hcr-sub', text: 'Paşa\'nın Yeri' }),
          h('hr', { class: 'hc-handline' }),
          info,
          h('hr', { class: 'hc-handline' }),
          live
        ])
      ]);

      // Damga: kağıdın dışında (maske kırpmasın diye), sağ altta hafif taşar
      var stampBox = h('div', { class: 'hcr-stamp', 'aria-hidden': 'true' });
      var stampEl = null;
      if (W.HC && typeof W.HC.stampSVG === 'function') {
        stampBox.innerHTML = W.HC.stampSVG('paşa onaylı · afiyet olsun ·', { className: 'hcr-stamp-svg' });
        stampEl = stampBox.firstChild;
      }
      var reduce = (W.HC && typeof W.HC.prefersReducedMotion === 'function') ? W.HC.prefersReducedMotion()
        : !!(W.matchMedia && W.matchMedia('(prefers-reduced-motion: reduce)').matches);
      function press() {
        if (!stampEl) return;
        stampEl.classList.add('hc-stamp--in');
        stampBox.classList.add('is-on');
      }
      if (stampEl) {
        if (reduce || !('IntersectionObserver' in W)) press();
        else {
          var io = new IntersectionObserver(function (es) {
            if (es[0] && es[0].isIntersecting) { io.disconnect(); press(); }
          }, { threshold: 0.35 });
          io.observe(stampBox);
        }
      }

      var sheet = h('div', { class: 'hcr-sheet' }, [peek, paper, stampBox]);
      var actions = h('div', { class: 'hcr-row hcr-actions hcr-result-actions' });

      function fill() {
        var r = recommend(state.sign, state.mood, { offset: state.offset });
        live.textContent = '';
        info.textContent = '';
        if (!r) { live.appendChild(h('p', { class: 'hcr-note', text: 'Paşa bir şeyleri karıştırdı, baştan başlayalım.' })); return; }
        info.appendChild(infoRow('Masa', 'Paşa\'nın köşesi'));
        info.appendChild(infoRow('Tarih', receiptDate(new Date())));
        info.appendChild(infoRow('Garson', 'Paşa'));
        info.appendChild(infoRow('Burç / keyif', r.sign.name + ' · ' + r.mood.name));
        live.appendChild(h('div', { class: 'hcr-items' }, [itemRow('İçecek', r.drink), itemRow('Yanına', r.food)]));
        if (r.drink && r.food && r.drink.price != null && r.food.price != null) {
          live.appendChild(h('p', { class: 'hcr-total' }, [
            h('span', { text: 'Toplam' }),
            h('strong', { text: fmtPrice(r.drink.price + r.food.price) })
          ]));
        }
        live.appendChild(h('p', { class: 'hcr-note hc-hand', text: r.text }));
        again.hidden = r.altCount <= 1;
        saveLast(state.sign, state.mood);
      }

      var again = h('button', { type: 'button', class: 'hc-btn hc-btn--primary', text: 'Başka öner', onclick: function () {
        state.offset += 1; fill();
      } });
      var restart = h('button', { type: 'button', class: 'hc-link', text: 'Baştan başla', onclick: function () {
        state.sign = null; state.mood = null; state.offset = 0; showLastBanner = false; goto('sign');
      } });
      actions.appendChild(again);
      actions.appendChild(restart);

      sec.appendChild(sheet);
      sec.appendChild(actions);
      fill();
      return sec;
    }

    function render(focus) {
      var sec = state.step === 'sign' ? renderSign() : state.step === 'mood' ? renderMood() : renderResult();
      stage.textContent = '';
      stage.appendChild(sec);
      if (focus && sec._head) {
        try { sec._head.focus({ preventScroll: false }); } catch (e) { sec._head.focus(); }
      }
    }

    // Test/derin bağlantı: mount(root, { start: { sign, mood } }) doğrudan sonucu açar
    if (opts && opts.start && find(SIGNS, opts.start.sign) && find(MOODS, opts.start.mood)) {
      state.sign = opts.start.sign; state.mood = opts.start.mood; state.step = 'result';
    }
    render(false);
  }

  W.HC_RECOMMEND = {
    mount: mount,
    _engine: { recommend: recommend, signFromDate: signFromDate, SIGNS: SIGNS, MOODS: MOODS }
  };
})();
