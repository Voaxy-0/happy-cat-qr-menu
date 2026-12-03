/* Happy Cat Menü Yönetimi — arayüz. Mantık: cekirdek.js */
(function () {
  'use strict';
  var Core = window.HCCore;
  /* İnternette (canlı sitede) açılınca kayıtlar sunucudaki api.php ile doğrudan siteye yazılır.
     api.php yoksa (Netlify vb.) otomatik DENEME moduna düşer. ?test=1 her yerde deneme modudur.
     Yayında site kökte, yönetim gizli klasördedir; bilgisayarda ise proje kökünden qr-menu/ altındadır. */
  var ONLINE = location.protocol !== 'file:' && !/^(localhost|127\.0\.0\.1|\[::1\])$/.test(location.hostname);
  var TEST = /[?&]test=1/.test(location.search);
  var SITE = ONLINE ? '../' : '../qr-menu/';
  var IMG_MAX = 480, IMG_Q = 0.85;

  /* ---------- küçük yardımcılar ---------- */
  function h(tag, attrs) {
    var el = document.createElement(tag);
    if (attrs) Object.keys(attrs).forEach(function (k) {
      var v = attrs[k];
      if (v === null || v === undefined || v === false) return;
      if (k === 'class') el.className = v;
      else if (k === 'text') el.textContent = v;
      else if (k.slice(0, 2) === 'on') el.addEventListener(k.slice(2), v);
      else if (v === true) el.setAttribute(k, '');
      else el.setAttribute(k, v);
    });
    for (var i = 2; i < arguments.length; i++) {
      var c = arguments[i];
      if (c === null || c === undefined || c === false) continue;
      el.appendChild(typeof c === 'string' ? document.createTextNode(c) : c);
    }
    return el;
  }
  function $(id) { return document.getElementById(id); }
  function fmtPrice(n) { return n === null || n === undefined ? '' : String(n).replace('.', ','); }

  /* ---------- saklama katmanı (gerçek klasör / test) ---------- */
  var dec = new TextDecoder('utf-8', { ignoreBOM: true });
  function fsAdapter(root) {
    async function sub(parts, create) {
      var d = root;
      for (var i = 0; i < parts.length; i++) d = await d.getDirectoryHandle(parts[i], { create: !!create });
      return d;
    }
    async function readText(parts, name) {
      var d = await sub(parts, false);
      var f = await (await d.getFileHandle(name)).getFile();
      return dec.decode(await f.arrayBuffer());
    }
    async function write(parts, name, data) {
      var d = await sub(parts, true);
      var w = await (await d.getFileHandle(name, { create: true })).createWritable();
      await w.write(data); await w.close();
    }
    return {
      test: false,
      readMenu: function () { return readText(['qr-menu', 'data'], 'menu.js'); },
      readIndex: function () { return readText(['qr-menu'], 'index.html'); },
      writeMenu: function (t) { return write(['qr-menu', 'data'], 'menu.js', t); },
      writeIndex: function (t) { return write(['qr-menu'], 'index.html', t); },
      backup: function (name, t) { return write(['yedekler', 'menu-js'], name, t); },
      writeImage: function (name, blob) { return write(['qr-menu', 'assets', 'img'], name, blob); },
      imageUrl: function (p) { return '../qr-menu/' + p; }
    };
  }
  function testAdapter() {
    var mem = { menu: null, index: null, backups: {}, images: {} };
    var fetchText = function (u) { return fetch(u).then(function (r) { return r.arrayBuffer(); }).then(function (b) { return dec.decode(b); }); };
    return {
      test: true, mem: mem,
      readMenu: async function () { if (mem.menu === null) mem.menu = await fetchText(SITE + 'data/menu.js'); return mem.menu; },
      readIndex: async function () { if (mem.index === null) mem.index = await fetchText(SITE + 'index.html'); return mem.index; },
      writeMenu: async function (t) { mem.menu = t; },
      writeIndex: async function (t) { mem.index = t; },
      backup: async function (n, t) { mem.backups[n] = t; },
      writeImage: async function (n, b) { mem.images[n] = b; },
      imageUrl: function (p) { return mem.images[p.split('/').pop()] ? URL.createObjectURL(mem.images[p.split('/').pop()]) : SITE + p; }
    };
  }

  /* Canlı site: api.php (gizli klasörde, şifre korumalı) üzerinden okur ve yazar. */
  async function api(fields, files) {
    var fd = new FormData();
    Object.keys(fields).forEach(function (k) { fd.append(k, fields[k]); });
    (files || []).forEach(function (f) { fd.append('resim[]', f[1], f[0]); });
    var r, j = null;
    try { r = await fetch('api.php', { method: 'POST', body: fd, credentials: 'same-origin', cache: 'no-store', headers: { 'X-HC-Istek': 'yonetim' } }); }
    catch (e) { throw new Error('Sunucuya ulaşılamadı. İnternet bağlantını kontrol et.'); }
    try { j = await r.json(); } catch (e) { /* JSON değil */ }
    if (!r.ok || !j || !j.ok) {
      var err = new Error(j && j.hata ? j.hata : 'Sunucu hatası (' + r.status + ').');
      err.status = r.status; err.cakisma = !!(j && j.cakisma); throw err;
    }
    return j;
  }
  function serverAdapter() {
    var ad = {
      test: false, server: true, hash: '', surum: 0,
      readMenu: async function () { var j = await api({ islem: 'oku' }); ad.hash = j.ozet; ad.surum = j.surum; return j.menu; },
      saveAll: function (o) {
        return api({ islem: 'kaydet', menu: o.text, taban: o.base, zorla: o.force ? '1' : '0' }, o.images);
      },
      imageUrl: function (p) { return '../' + p; }
    };
    return ad;
  }

  /* ---------- IndexedDB: klasör tutamacı ---------- */
  function idb() {
    return new Promise(function (res, rej) {
      var r = indexedDB.open('hc-yonetim', 1);
      r.onupgradeneeded = function () { r.result.createObjectStore('kv'); };
      r.onsuccess = function () { res(r.result); };
      r.onerror = function () { rej(r.error); };
    });
  }
  async function idbGet(k) {
    var db = await idb();
    return new Promise(function (res, rej) { var q = db.transaction('kv').objectStore('kv').get(k); q.onsuccess = function () { res(q.result); }; q.onerror = function () { rej(q.error); }; });
  }
  async function idbSet(k, v) {
    var db = await idb();
    return new Promise(function (res, rej) { var t = db.transaction('kv', 'readwrite'); t.objectStore('kv').put(v, k); t.oncomplete = res; t.onerror = function () { rej(t.error); }; });
  }

  /* ---------- durum ---------- */
  var S = {
    adapter: null, menu: null, fmt: null, loadedText: '', baseJson: '',
    pageId: null, catId: null, query: '', pending: new Map(), editing: null, flashId: null, handle: null
  };

  function curPage() { return S.menu.pages.filter(function (p) { return p.id === S.pageId; })[0]; }
  function curCat() { var p = curPage(); return p.categories.filter(function (c) { return c.id === S.catId; })[0]; }
  function isDirty() { return JSON.stringify(S.menu) !== S.baseJson; }

  function refreshDirty() {
    var d = isDirty();
    var b = $('btn-kaydet'); b.disabled = !d; b.classList.toggle('kirli', d);
    b.textContent = d ? 'Kaydet' : 'Kaydedildi';
    var s = $('durum'); s.classList.toggle('kirli', d);
    s.textContent = d ? 'Kaydedilmemiş değişiklik var' : 'Her şey kayıtlı';
  }
  window.addEventListener('beforeunload', function (e) {
    if (S.menu && isDirty()) { e.preventDefault(); e.returnValue = ''; return ''; }
  });

  function notify(msg, kind, extra) {
    var box = $('bildirim'); box.textContent = ''; box.className = 'bildirim' + (kind === 'hata' ? ' hata' : '');
    var p = h('p', null, h('strong', { text: msg }));
    if (extra) { p.appendChild(document.createElement('br')); p.appendChild(document.createTextNode(extra)); }
    box.appendChild(p);
    box.appendChild(h('button', { type: 'button', class: 'btn', onclick: function () { box.hidden = true; } }, 'Tamam'));
    box.hidden = false;
  }

  /* ---------- görünüm: sol sütun ---------- */
  function renderSidebar() {
    var sp = $('sayfalar'); sp.textContent = '';
    S.menu.pages.forEach(function (p) {
      sp.appendChild(h('button', { type: 'button', class: 'sayfa-btn', 'aria-pressed': String(p.id === S.pageId),
        onclick: function () { S.pageId = p.id; S.catId = p.categories[0].id; S.query = ''; $('ara').value = ''; renderAll(); } }, p.title));
    });
    var nav = $('kategoriler'); nav.textContent = '';
    curPage().categories.forEach(function (c) {
      var cur = !S.query && c.id === S.catId;
      nav.appendChild(h('button', { type: 'button', class: 'kat-btn', 'aria-current': cur ? 'true' : null,
        onclick: function () { S.catId = c.id; S.query = ''; $('ara').value = ''; renderAll(); } },
        h('span', { text: c.title }), h('span', { text: String(c.items.length) })));
    });
  }

  /* ---------- görünüm: ürün listesi ---------- */
  function thumb(item) {
    if (!item.img) return h('div', { class: 'satir__resim satir__resim--yok' }, 'Resim yok');
    var url = S.pending.has(item.img) ? URL.createObjectURL(S.pending.get(item.img)) : S.adapter.imageUrl(item.img);
    return h('img', { class: 'satir__resim', src: url, alt: item.name + ' resmi', loading: 'lazy' });
  }

  function priceCell(item) {
    var id = 'fiyat-' + item.id, eid = 'fiyat-hata-' + item.id;
    var err = h('p', { class: 'hata-metin', id: eid, hidden: true });
    var inp = h('input', { type: 'text', inputmode: 'decimal', class: 'girdi', id: id, value: fmtPrice(item.price),
      placeholder: 'Sorunuz', 'aria-label': item.name + ' fiyatı (₺), boş bırakılırsa "Sorunuz" yazar', 'aria-describedby': eid, autocomplete: 'off' });
    inp.addEventListener('change', function () {
      var r = Core.parsePrice(inp.value);
      if (!r.ok) { err.textContent = r.error; err.hidden = false; inp.setAttribute('aria-invalid', 'true'); return; }
      err.hidden = true; inp.removeAttribute('aria-invalid');
      inp.value = fmtPrice(r.value);
      if (item.price !== r.value) { item.price = r.value; refreshDirty(); }
    });
    inp.addEventListener('keydown', function (e) {
      if (e.key === 'Escape') { inp.value = fmtPrice(item.price); err.hidden = true; inp.removeAttribute('aria-invalid'); }
    });
    return h('div', { class: 'satir__fiyat' }, inp, err);
  }

  function row(item, cat, canMove, idx, total) {
    var li = h('li', { class: 'satir' + (S.flashId === item.id ? ' vurgu' : ''), 'data-id': item.id });
    var notes = [item.badge ? 'Rozet: ' + item.badge : '', item.combo ? 'Kombo: ' + item.combo.label + ' ' + fmtPrice(item.combo.price) + '₺' : ''].filter(Boolean).join(' · ');
    li.appendChild(thumb(item));
    li.appendChild(h('div', null, h('div', { class: 'satir__ad', text: item.name }), notes ? h('div', { class: 'satir__not', text: notes }) : null));
    li.appendChild(priceCell(item));
    var b = h('div', { class: 'satir__butonlar' });
    b.appendChild(h('button', { type: 'button', class: 'btn', 'aria-label': item.name + ' ürününü düzenle', onclick: function () { openEditor(item, cat); } }, 'Düzenle'));
    if (canMove) {
      b.appendChild(h('button', { type: 'button', class: 'btn btn--kare', 'data-act': 'up', 'aria-label': item.name + ' yukarı taşı', disabled: idx === 0, onclick: function () { move(cat, item, -1, 'up'); } }, '↑'));
      b.appendChild(h('button', { type: 'button', class: 'btn btn--kare', 'data-act': 'down', 'aria-label': item.name + ' aşağı taşı', disabled: idx === total - 1, onclick: function () { move(cat, item, 1, 'down'); } }, '↓'));
    }
    b.appendChild(h('button', { type: 'button', class: 'btn btn--tehlike', 'aria-label': item.name + ' ürününü sil', onclick: function () { removeItem(cat, item); } }, 'Sil'));
    li.appendChild(b);
    return li;
  }

  function renderList() {
    var ul = $('liste'); ul.textContent = '';
    var q = S.query.trim().toLocaleLowerCase('tr');
    var title = $('liste-baslik'), note = $('liste-not');
    if (q) {
      title.textContent = '"' + S.query.trim() + '" araması';
      $('btn-ekle').hidden = true;
      var n = 0;
      S.menu.pages.forEach(function (p) {
        p.categories.forEach(function (c) {
          var hits = c.items.filter(function (i) { return i.name.toLocaleLowerCase('tr').indexOf(q) !== -1; });
          if (!hits.length) return;
          ul.appendChild(h('li', { class: 'grup-baslik', text: p.title + ' › ' + c.title }));
          hits.forEach(function (i) { ul.appendChild(row(i, c, false)); n++; });
        });
      });
      note.textContent = n ? n + ' ürün bulundu. Sıralamayı değiştirmek için aramayı temizle.' : 'Bu ada uyan ürün yok.';
    } else {
      var c = curCat();
      title.textContent = c.title;
      $('btn-ekle').hidden = false;
      $('btn-ekle').textContent = '+ ' + c.title + ' kategorisine ürün ekle';
      note.textContent = c.items.length ? '' : 'Bu kategoride henüz ürün yok.';
      c.items.forEach(function (it, i) { ul.appendChild(row(it, c, true, i, c.items.length)); });
    }
  }

  function renderAll() { renderSidebar(); renderList(); refreshDirty(); }

  function move(cat, item, dir, act) {
    var i = cat.items.indexOf(item), j = i + dir;
    if (j < 0 || j >= cat.items.length) return;
    cat.items.splice(i, 1); cat.items.splice(j, 0, item);
    renderAll();
    var el = document.querySelector('[data-id="' + item.id + '"] [data-act="' + act + '"]:not([disabled])') ||
             document.querySelector('[data-id="' + item.id + '"] [data-act]:not([disabled])');
    if (el) el.focus();
  }
  function removeItem(cat, item) {
    if (!window.confirm('"' + item.name + '" silinsin mi?\n\n(Kaydet düğmesine basana kadar dosyada değişmez; eski menü yedeklenir.)')) return;
    cat.items.splice(cat.items.indexOf(item), 1);
    renderAll();
    $('liste').scrollIntoView({ block: 'nearest' });
  }

  /* ---------- resim işleme ---------- */
  async function toWebp(file) {
    var bmp;
    try { bmp = await createImageBitmap(file); }
    catch (e) { throw new Error('Bu resim açılamadı. Lütfen jpg, png ya da webp bir dosya seç (iPhone/HEIC resimleri çalışmaz).'); }
    var s = Math.min(1, IMG_MAX / Math.max(bmp.width, bmp.height));
    var w = Math.max(1, Math.round(bmp.width * s)), hh = Math.max(1, Math.round(bmp.height * s));
    var cv = document.createElement('canvas'); cv.width = w; cv.height = hh;
    var ctx = cv.getContext('2d'); ctx.imageSmoothingQuality = 'high'; ctx.drawImage(bmp, 0, 0, w, hh);
    if (bmp.close) bmp.close();
    var blob = await new Promise(function (r) { cv.toBlob(r, 'image/webp', IMG_Q); });
    if (!blob || blob.type !== 'image/webp') throw new Error('Resim WebP\'ye çevrilemedi. Başka bir resim dene.');
    return { blob: blob, w: w, h: hh };
  }

  /* ---------- düzenleme kutusu ---------- */
  function openEditor(item, cat) {
    var isNew = !item;
    var d = {
      name: item ? item.name : '', desc: item && item.desc ? item.desc : '', price: item ? fmtPrice(item.price) : '',
      badge: item && item.badge ? item.badge : '', comboLabel: item && item.combo ? item.combo.label : '',
      comboPrice: item && item.combo ? fmtPrice(item.combo.price) : '', tags: item ? item.tags.slice() : [],
      img: item ? item.img : null, blob: null, blobUrl: null
    };
    var dlg = $('duzenle'); dlg.textContent = '';
    var errs = {};
    function field(key, label, input, hint) {
      var eid = 'e-' + key, err = h('p', { class: 'hata-metin', id: eid, hidden: true, role: 'alert' });
      errs[key] = { err: err, input: input };
      input.id = 'f-' + key; input.setAttribute('aria-describedby', eid);
      return h('div', { class: 'alan' }, h('label', { class: 'etiket', for: 'f-' + key, text: label }), input, hint ? h('p', { class: 'ipucu', text: hint }) : null, err);
    }
    var iName = h('input', { type: 'text', class: 'girdi', value: d.name, autocomplete: 'off' });
    var iDesc = h('textarea', { class: 'girdi' }); iDesc.value = d.desc;
    var iPrice = h('input', { type: 'text', inputmode: 'decimal', class: 'girdi', value: d.price, placeholder: 'Sorunuz', autocomplete: 'off' });
    var iBadge = h('input', { type: 'text', class: 'girdi', value: d.badge, placeholder: 'ör. 5 adet', autocomplete: 'off' });
    var iCL = h('input', { type: 'text', class: 'girdi', value: d.comboLabel, placeholder: 'ör. Filtre kahve ya da americano ile', autocomplete: 'off' });
    var iCP = h('input', { type: 'text', inputmode: 'decimal', class: 'girdi', value: d.comboPrice, autocomplete: 'off' });

    var idNote = h('p', { class: 'ipucu' });
    function updIdNote() { idNote.textContent = isNew ? 'Ürün kodu otomatik verilir: ' + Core.uniqueId(iName.value, Core.allIds(S.menu)) : 'Ürün kodu: ' + item.id + ' (ad değişse de değişmez)'; }
    iName.addEventListener('input', updIdNote); updIdNote();

    /* etiketler */
    var tagErr = h('p', { class: 'hata-metin', id: 'e-tags', hidden: true, role: 'alert' });
    errs.tags = { err: tagErr, input: null };
    var tagBox = h('div', { id: 'f-tags' });
    Core.TAG_GROUPS.forEach(function (g) {
      var fs = h('fieldset', null, h('legend', { text: g.title + (g.hint ? ' (' + g.hint + ')' : '') }));
      var list = h('div', { class: 'onay-liste' });
      g.tags.forEach(function (t) {
        var cb = h('input', { type: 'checkbox', value: t[0], id: 'tag-' + t[0] }); cb.checked = d.tags.indexOf(t[0]) !== -1;
        cb.addEventListener('change', function () {
          var i = d.tags.indexOf(t[0]);
          if (cb.checked && i === -1) d.tags.push(t[0]); else if (!cb.checked && i !== -1) d.tags.splice(i, 1);
        });
        list.appendChild(h('label', { class: 'onay', for: 'tag-' + t[0] }, cb, t[1]));
        if (g.id === 'tur') errs.tags.input = errs.tags.input || cb;
      });
      fs.appendChild(list); tagBox.appendChild(fs);
    });

    /* resim */
    var prevBox = h('div', { class: 'resim-onizleme', 'aria-live': 'polite' });
    var imgMsg = h('p', { class: 'hata-metin', role: 'alert', hidden: true });
    var btnRemove = h('button', { type: 'button', class: 'btn', onclick: function () { d.img = null; d.blob = null; if (d.blobUrl) URL.revokeObjectURL(d.blobUrl); d.blobUrl = null; renderPrev(); } }, 'Resmi kaldır');
    var fileIn = h('input', { type: 'file', id: 'f-dosya', class: 'gizli-dosya', accept: 'image/jpeg,image/png,image/webp', tabindex: '-1' });
    function renderPrev() {
      prevBox.textContent = '';
      var src = d.blobUrl || (d.img ? (S.pending.has(d.img) ? URL.createObjectURL(S.pending.get(d.img)) : S.adapter.imageUrl(d.img)) : null);
      if (src) prevBox.appendChild(h('img', { src: src, alt: 'Ürün resmi önizlemesi' })); else prevBox.textContent = 'Resim yok';
      btnRemove.hidden = !src;
    }
    fileIn.addEventListener('change', async function () {
      var f = fileIn.files && fileIn.files[0]; if (!f) return;
      imgMsg.hidden = true;
      try {
        var r = await toWebp(f);
        if (d.blobUrl) URL.revokeObjectURL(d.blobUrl);
        d.blob = r.blob; d.blobUrl = URL.createObjectURL(r.blob); renderPrev();
        imgMsg.textContent = 'Resim hazır (' + r.w + '×' + r.h + ', ' + Math.round(r.blob.size / 1024) + ' KB). Uygula + Kaydet ile yazılır.';
        imgMsg.classList.remove('hata-metin'); imgMsg.classList.add('ipucu'); imgMsg.hidden = false;
      } catch (e) {
        imgMsg.textContent = e.message; imgMsg.classList.add('hata-metin'); imgMsg.classList.remove('ipucu'); imgMsg.hidden = false;
      }
      fileIn.value = '';
    });
    renderPrev();
    var imgBlock = h('fieldset', null, h('legend', { text: 'Resim' }),
      h('div', { class: 'resim-alani' }, prevBox,
        h('div', { class: 'resim-butonlar' },
          h('button', { type: 'button', class: 'btn', onclick: function () { fileIn.click(); } }, 'Resim seç…'), btnRemove)),
      fileIn, imgMsg);

    var title = h('h2', { id: 'duzenle-baslik', class: 'baslik baslik--orta', text: isNew ? 'Yeni ürün · ' + cat.title : 'Ürünü düzenle' });
    var form = h('form', { class: 'form', novalidate: true });
    var inner = h('div', { class: 'form__ic' },
      field('name', 'Ürün adı', iName), idNote,
      field('desc', 'Açıklama (isteğe bağlı)', iDesc),
      h('div', { class: 'cift' }, field('price', 'Fiyat (₺)', iPrice, 'Boş bırakırsan menüde "Sorunuz" yazar.'), field('badge', 'Rozet (isteğe bağlı)', iBadge)),
      h('fieldset', null, h('legend', { text: 'Kombinasyon fiyatı (isteğe bağlı)' }),
        field('comboLabel', 'Açıklama', iCL), field('comboPrice', 'Kombinasyon fiyatı (₺)', iCP)),
      h('fieldset', null, h('legend', { text: 'Etiketler' }), h('p', { class: 'ipucu', text: 'Menüdeki "Ne içsem?" önerileri bunları kullanır.' }), tagBox, tagErr),
      imgBlock);
    form.appendChild(h('div', { class: 'form__ust' }, title));
    form.appendChild(inner);
    form.appendChild(h('div', { class: 'form__alt' },
      h('button', { type: 'button', class: 'btn', onclick: function () { closeEditor(); } }, 'Vazgeç'),
      h('button', { type: 'submit', class: 'btn btn--birincil' }, isNew ? 'Ürünü ekle' : 'Uygula')));
    dlg.appendChild(form);

    form.addEventListener('submit', function (e) {
      e.preventDefault();
      d.name = iName.value; d.desc = iDesc.value; d.price = iPrice.value; d.badge = iBadge.value; d.comboLabel = iCL.value; d.comboPrice = iCP.value;
      var v = Core.validateDraft(d), first = null;
      Object.keys(errs).forEach(function (k) {
        var o = errs[k], msg = v[k];
        o.err.textContent = msg || ''; o.err.hidden = !msg;
        if (o.input && o.input.setAttribute) { if (msg) o.input.setAttribute('aria-invalid', 'true'); else o.input.removeAttribute('aria-invalid'); }
        if (msg && !first) first = o.input;
      });
      if (first) { first.focus(); return; }
      var f = Core.draftToFields(d), target = item;
      if (isNew) { target = { id: Core.uniqueId(f.name, Core.allIds(S.menu)), name: '', desc: null, price: null, combo: null, badge: null, img: null, tags: [] }; }
      var imgPath = d.img;
      if (d.blob) { imgPath = 'assets/img/urun-' + target.id + '-' + Date.now() + '.webp'; S.pending.set(imgPath, d.blob); }
      target.name = f.name; target.desc = f.desc; target.price = f.price; target.combo = f.combo; target.badge = f.badge;
      target.img = imgPath;
      /* etiket sırası: kalanlar eski sırada, yeniler sona */
      var keep = target.tags.filter(function (t) { return d.tags.indexOf(t) !== -1; });
      d.tags.forEach(function (t) { if (keep.indexOf(t) === -1) keep.push(t); });
      target.tags = keep;
      if (isNew) { cat.items.push(target); S.flashId = target.id; }
      closeEditor(true);
      renderAll();
      if (isNew) {
        var li = document.querySelector('[data-id="' + target.id + '"]'); if (li) li.scrollIntoView({ block: 'center' });
        setTimeout(function () { S.flashId = null; var l = document.querySelector('[data-id="' + target.id + '"]'); if (l) l.classList.remove('vurgu'); }, 2500);
      }
    });
    dlg.addEventListener('cancel', function () { cleanup(); }, { once: true });
    function cleanup() { if (d.blobUrl) { URL.revokeObjectURL(d.blobUrl); d.blobUrl = null; } }
    S.editing = { cleanup: cleanup, opener: document.activeElement };
    dlg.showModal();
    iName.focus();
  }
  function closeEditor() {
    var dlg = $('duzenle');
    if (S.editing) { S.editing.cleanup(); var o = S.editing.opener; S.editing = null; if (dlg.open) dlg.close(); if (o && o.focus && document.contains(o)) o.focus(); }
    else if (dlg.open) dlg.close();
  }

  /* ---------- kaydet ---------- */
  var saving = false;
  async function save() {
    if (saving || !isDirty()) return;
    saving = true; $('btn-kaydet').disabled = true; $('btn-kaydet').textContent = 'Kaydediliyor…';
    try {
      if (S.adapter.server) { await saveOnline(); return; }
      var disk = await S.adapter.readMenu();
      if (disk !== S.loadedText && !window.confirm('menu.js dosyası sen düzenlerken başka yerde değişmiş görünüyor.\nYine de üzerine yazılsın mı? (Eski hali yedeklenecek.)')) {
        saving = false; refreshDirty(); return;
      }
      var used = new Set(); S.menu.pages.forEach(function (p) { p.categories.forEach(function (c) { c.items.forEach(function (i) { if (i.img) used.add(i.img); }); }); });
      var written = 0;
      for (var pair of S.pending) {
        if (used.has(pair[0])) { await S.adapter.writeImage(pair[0].split('/').pop(), pair[1]); written++; }
      }
      var bname = Core.backupName(new Date());
      await S.adapter.backup(bname, disk);
      var text = Core.serializeMenuJs(S.menu, S.fmt);
      Core.parseMenuJs(text); /* yazmadan önce son güvenlik: çıktı ayrıştırılabilmeli */
      await S.adapter.writeMenu(text);
      var back = await S.adapter.readMenu();
      if (back !== text) throw new Error('Yazılan dosya doğrulanamadı. Yedek: ' + bname);
      var idx = await S.adapter.readIndex(), bump = Core.bumpVersions(idx);
      if (bump.count) await S.adapter.writeIndex(bump.html);
      S.loadedText = text; S.baseJson = JSON.stringify(S.menu); S.pending.clear();
      refreshDirty();
      if (S.adapter.test) {
        notify('Deneme modu: değişiklik kaydedilmiş gibi gösterildi, gerçek menü değişmedi.', 'iyi',
          ONLINE ? 'Bu çevrimiçi önizleme sadece göz atmak için. Gerçek düzenleme bilgisayardaki yönetim sayfasından yapılır.'
                 : 'Test modu (?test=1): diske hiçbir şey yazılmadı.');
        return;
      }
      notify('Kaydedildi. Siteyi yayına yüklemeyi unutma.', 'iyi',
        'Eski menü yedeklendi: yedekler\\menu-js\\' + bname + (written ? ' · ' + written + ' yeni resim yazıldı' : '') +
        (bump.count ? ' · telefonların eski menüyü göstermemesi için sürüm numarası artırıldı.' : ' · (index.html içinde sürüm numarası bulunamadı.)'));
    } catch (e) {
      console.error(e);
      notify('Kaydedilemedi: ' + (e && e.message ? e.message : e), 'hata', 'Değişikliklerin ekranda duruyor; tekrar Kaydet\'i dene. Sorun sürerse klasör izni için sayfayı yenile.');
      refreshDirty();
    } finally { saving = false; }
  }

  /* Canlı sitede kayıt: tek istekte menü + yeni resimler; sunucu yedekler ve ?v sürümünü artırır. */
  async function saveOnline() {
    var ad = S.adapter;
    var used = new Set(); S.menu.pages.forEach(function (p) { p.categories.forEach(function (c) { c.items.forEach(function (i) { if (i.img) used.add(i.img); }); }); });
    var images = [];
    S.pending.forEach(function (blob, path) { if (used.has(path)) images.push([path.split('/').pop(), blob]); });
    var text = Core.serializeMenuJs(S.menu, S.fmt);
    Core.parseMenuJs(text); /* göndermeden önce son güvenlik: çıktı ayrıştırılabilmeli */
    var res;
    try { res = await ad.saveAll({ text: text, base: ad.hash, images: images, force: false }); }
    catch (e) {
      if (!e.cakisma) throw e;
      if (!window.confirm('Menü sen düzenlerken başka bir yerden (başka bir telefon/bilgisayar) değiştirilmiş.\n\nSeninkiyle üzerine yazılsın mı? (Sitedeki hali yedeklenecek.)\n\n"İptal" dersen hiçbir şey değişmez; sayfayı yenileyip güncel menüyle yeniden düzenleyebilirsin.')) { refreshDirty(); return; }
      res = await ad.saveAll({ text: text, base: ad.hash, images: images, force: true });
    }
    var back = await ad.readMenu();
    if (back !== text) throw new Error('Sitedeki menü doğrulanamadı. Sayfayı yenileyip kontrol et. (Yedek: ' + res.yedek + ')');
    S.loadedText = text; S.baseJson = JSON.stringify(S.menu); S.pending.clear();
    refreshDirty();
    notify('Kaydedildi! Menü sitede güncellendi.', 'iyi',
      'Müşteriler yeni menüyü hemen görür (sayfayı yenileyince).' + (res.resim ? ' · ' + res.resim + ' yeni resim yüklendi' : '') +
      ' · Eski menü sunucuda yedeklendi: ' + res.yedek);
  }

  /* ---------- açılış ---------- */
  function showWelcome(opts) {
    $('uygulama').hidden = true; $('karsilama').hidden = false;
    $('btn-sec').hidden = !!opts.resume || !!opts.noApi;
    $('btn-devam').hidden = !opts.resume;
    $('btn-baska').hidden = !opts.resume;
    if (opts.text) $('karsilama-metin').textContent = opts.text;
    var w = $('karsilama-uyari'); w.hidden = !opts.warn; w.textContent = opts.warn || '';
  }

  async function startWith(adapter) {
    var text = await adapter.readMenu();
    S.menu = Core.parseMenuJs(text); S.fmt = Core.detectFormat(text); S.loadedText = text; S.baseJson = JSON.stringify(S.menu);
    S.adapter = adapter; S.pending.clear();
    S.pageId = S.menu.pages[0].id; S.catId = S.menu.pages[0].categories[0].id;
    $('karsilama').hidden = true; $('uygulama').hidden = false;
    $('onizle').href = ONLINE ? new URL('../', location.href).href : location.origin + '/qr-menu/';
    var rz = $('test-rozet'), not = document.querySelector('.alt-not');
    rz.hidden = false; rz.classList.toggle('rozet--canli', !!adapter.server);
    if (adapter.server) {
      rz.textContent = 'CANLI SİTE: kaydedince menü hemen değişir';
      if (not) not.textContent = 'Fiyatları ve ürünleri düzenle, sonra üstteki Kaydet düğmesine bas: değişiklik sitede hemen yayına girer. Her kayıtta eski menü sunucuda yedeklenir.';
    } else if (adapter.test) {
      rz.textContent = ONLINE ? 'DENEME MODU: değişiklikler kaydedilmez' : 'TEST MODU: diske yazılmaz';
    } else {
      rz.hidden = true;
      if (not) not.textContent = 'Not: Canlı menü artık web sitesindeki yönetim sayfasından düzenleniyor. Buradaki kayıt yalnızca bilgisayardaki kopyayı değiştirir; siteyi yeniden yüklemeden önce canlı menüyü çek (tools\\canli_cek.py).';
    }
    renderAll();
  }

  async function adoptHandle(handle) {
    var ad = fsAdapter(handle);
    try { await ad.readMenu(); }
    catch (e) { throw new Error('Yanlış klasör seçtin: içinde qr-menu\\data\\menu.js bulunamadı. "Happy Cat Menü" ana klasörünü seç (içinde qr-menu, Tasarım, yonetim klasörleri olan).'); }
    S.handle = handle; await idbSet('root', handle);
    await startWith(ad);
  }
  async function pick() {
    try {
      var hnd = await window.showDirectoryPicker({ mode: 'readwrite', id: 'happycat' });
      await adoptHandle(hnd);
    } catch (e) {
      if (e && e.name === 'AbortError') return;
      showWelcome({ warn: e.message || String(e) });
    }
  }

  async function init() {
    $('btn-sec').addEventListener('click', pick);
    $('btn-baska').addEventListener('click', pick);
    $('btn-devam').addEventListener('click', async function () {
      try {
        var p = await S.handle.requestPermission({ mode: 'readwrite' });
        if (p !== 'granted') { showWelcome({ resume: true, warn: 'İzin verilmedi. Devam etmek için "İzin ver" seçeneğini seçmelisin.' }); return; }
        await adoptHandle(S.handle);
      } catch (e) { showWelcome({ warn: e.message || String(e) }); }
    });
    $('ara').addEventListener('input', function (e) { S.query = e.target.value; renderSidebar(); renderList(); });
    $('btn-ekle').addEventListener('click', function () { openEditor(null, curCat()); });
    $('btn-kaydet').addEventListener('click', save);
    $('duzenle').addEventListener('close', function () {
      if (S.editing) { var o = S.editing.opener; S.editing.cleanup(); S.editing = null; if (o && o.focus && document.contains(o)) o.focus(); }
    });

    if (location.protocol === 'file:') { showWelcome({ noApi: true, text: 'Bu sayfa doğrudan açılamaz.', warn: 'Lütfen "Menü Yönetimi.bat" dosyasına çift tıklayarak aç.' }); return; }
    if (ONLINE && !TEST) {
      var sa = serverAdapter();
      try { await startWith(sa); return; }
      catch (e) {
        console.warn('api.php kullanılamıyor, deneme moduna geçiliyor:', e);
        if (e.status === 401 || e.status === 403) { showWelcome({ noApi: true, text: 'Giriş gerekli.', warn: 'Sayfayı yenileyip kullanıcı adı ve şifreyle giriş yap.' }); return; }
      }
    }
    if (TEST || ONLINE) {
      var ta = testAdapter(); window.HCAdmin = { S: S, adapter: ta, Core: Core, save: save };
      try { await startWith(ta); } catch (e) { showWelcome({ warn: e.message }); }
      return;
    }
    if (!window.showDirectoryPicker) {
      showWelcome({ noApi: true, text: 'Bu tarayıcıda menü düzenlenemiyor.', warn: 'Lütfen bu sayfayı Google Chrome ya da Microsoft Edge ile aç. (Menü Yönetimi.bat bunu varsayılan tarayıcında açar; varsayılan tarayıcın Chrome/Edge değilse adresi kopyalayıp onlarda aç: ' + location.href + ')' });
      return;
    }
    try {
      var hnd = await idbGet('root');
      if (hnd) {
        S.handle = hnd;
        var perm = await hnd.queryPermission({ mode: 'readwrite' });
        if (perm === 'granted') { try { await adoptHandle(hnd); return; } catch (e) { /* klasör taşınmış olabilir */ } }
        showWelcome({ resume: true, text: 'Hoş geldin! Daha önce seçtiğin klasörle devam edebilirsin (tarayıcı bir kez izin soracak).' });
        return;
      }
    } catch (e) { /* IndexedDB kapalı olabilir; normal akışa devam */ }
    showWelcome({});
  }
  init();
})();
