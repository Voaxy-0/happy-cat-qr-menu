/* Happy Cat Menü Yönetimi — saf mantık (tarayıcı + Node testi için ortak). */
(function (root) {
  'use strict';

  var TAG_GROUPS = [
    { id: 'tur', title: 'Tür', hint: 'en az biri şart', tags: [
      ['icecek', 'İçecek'], ['yiyecek', 'Yiyecek'], ['tatli', 'Tatlı'], ['kahvalti', 'Kahvaltı']] },
    { id: 'sicaklik', title: 'Sıcaklık', hint: '', tags: [['sicak', 'Sıcak'], ['soguk', 'Soğuk']] },
    { id: 'lezzet', title: 'Lezzet', hint: '', tags: [
      ['kahve', 'Kahve'], ['cay', 'Çay'], ['cikolata', 'Çikolata'], ['meyveli', 'Meyveli'],
      ['sutlu', 'Sütlü'], ['bitki', 'Bitkisel'], ['tuzlu', 'Tuzlu'], ['sekerli', 'Şekerli']] },
    { id: 'his', title: 'His', hint: '', tags: [
      ['enerji', 'Enerji (kafeinli)'], ['sakin', 'Sakin (kafeinsiz)'], ['hafif', 'Hafif'],
      ['doyurucu', 'Doyurucu'], ['ozel', 'Özel (imza ürün)'], ['vejetaryen', 'Vejetaryen'],
      ['romantik', 'Romantik'], ['nostaljik', 'Nostaljik'], ['egzotik', 'Egzotik']] }
  ];
  var TUR_TAGS = ['icecek', 'yiyecek', 'tatli', 'kahvalti'];

  /* menu.js metnini güvenle ayrıştırır (yalnızca window.HC_MENU atanmasını bekler). */
  function parseMenuJs(text) {
    /* Kod çalıştırmaz: 'window.HC_MENU = {...};' içindeki JSON gövdesini alıp JSON.parse eder. */
    var body = String(text).replace(/^﻿/, '');
    var eq = body.indexOf('window.HC_MENU'), a = body.indexOf('{', eq), b = body.lastIndexOf('}');
    if (eq === -1 || a === -1 || b < a) throw new Error('menu.js beklenen biçimde değil.');
    var m = JSON.parse(body.slice(a, b + 1));
    if (!m || !Array.isArray(m.pages)) throw new Error('menu.js beklenen biçimde değil.');
    return m;
  }

  function detectFormat(text) {
    var bom = text.charCodeAt(0) === 0xFEFF;
    var body = bom ? text.slice(1) : text;
    var eol = body.indexOf('\r\n') !== -1 ? '\r\n' : '\n';
    var first = body.split(/\r?\n/)[0];
    var header = /^\/\*.*\*\/$/.test(first) ? first : '/* Happy Cat QR Menü verisi — basılı menüden aktarıldı. */';
    return { bom: bom, eol: eol, header: header };
  }

  function serializeMenuJs(menu, fmt) {
    var json = JSON.stringify(menu, null, 2).replace(/\n/g, fmt.eol);
    return (fmt.bom ? '\uFEFF' : '') + fmt.header + fmt.eol + 'window.HC_MENU = ' + json + ';' + fmt.eol;
  }

  var TR = { 'ş': 's', 'Ş': 's', 'ç': 'c', 'Ç': 'c', 'ğ': 'g', 'Ğ': 'g', 'ı': 'i', 'İ': 'i', 'I': 'i',
             'ö': 'o', 'Ö': 'o', 'ü': 'u', 'Ü': 'u' };
  function slugify(name) {
    var s = String(name || '').replace(/[şŞçÇğĞıİIöÖüÜ]/g, function (c) { return TR[c]; }).toLowerCase();
    s = s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '');
    return s || 'urun';
  }
  function uniqueId(name, takenIds) {
    var base = slugify(name), id = base, n = 2;
    while (takenIds.has(id)) { id = base + '-' + n; n++; }
    return id;
  }
  function allIds(menu) {
    var set = new Set();
    menu.pages.forEach(function (p) { p.categories.forEach(function (c) { c.items.forEach(function (i) { set.add(i.id); }); }); });
    return set;
  }

  /* index.html içindeki tüm ?v=N değerlerini N+1 yapar; başka hiçbir şeye dokunmaz. */
  function bumpVersions(html) {
    var count = 0;
    var out = html.replace(/\?v=(\d+)/g, function (_, n) { count++; return '?v=' + (parseInt(n, 10) + 1); });
    return { html: out, count: count };
  }

  function pad(n) { return (n < 10 ? '0' : '') + n; }
  function backupName(d) {
    return 'menu-' + d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate()) + '-' +
      pad(d.getHours()) + '-' + pad(d.getMinutes()) + '.js';
  }

  /* '170', '170,5', '170 ₺' -> sayı; boş -> null; geçersiz -> hata. */
  function parsePrice(str) {
    var s = String(str == null ? '' : str).trim().replace(/\s*(₺|tl)$/i, '').trim();
    if (s === '') return { ok: true, value: null };
    if (!/^\d+([.,]\d{1,2})?$/.test(s)) return { ok: false, error: 'Fiyat için sadece rakam yazın (ör. 170) ya da boş bırakın.' };
    return { ok: true, value: Number(s.replace(',', '.')) };
  }

  /* Taslak -> hata nesnesi. Taslak: {name, desc, price, badge, comboLabel, comboPrice, tags:[...]}. */
  function validateDraft(d) {
    var e = {};
    if (!String(d.name || '').trim()) e.name = 'Ürün adı boş olamaz.';
    var p = parsePrice(d.price); if (!p.ok) e.price = p.error;
    var cl = String(d.comboLabel || '').trim(), cp = String(d.comboPrice || '').trim();
    if (cl || cp) {
      if (!cl) e.comboLabel = 'Kombinasyon için bir açıklama yazın (ör. "Filtre kahve ile").';
      var q = parsePrice(cp);
      if (!q.ok) e.comboPrice = q.error;
      else if (q.value === null) e.comboPrice = 'Kombinasyon fiyatını yazın.';
    }
    if (!d.tags.some(function (t) { return TUR_TAGS.indexOf(t) !== -1; })) e.tags = 'En az bir Tür etiketi seçin (içecek, yiyecek, tatlı ya da kahvaltı).';
    return e;
  }

  /* Geçerli taslaktan ürün alanlarını üretir (anahtar sırası menu.js ile aynı). */
  function draftToFields(d) {
    var cl = String(d.comboLabel || '').trim();
    return {
      name: d.name.trim(),
      desc: String(d.desc || '').trim() || null,
      price: parsePrice(d.price).value,
      combo: cl ? { label: cl, price: parsePrice(d.comboPrice).value } : null,
      badge: String(d.badge || '').trim() || null
    };
  }

  var Core = { TAG_GROUPS: TAG_GROUPS, TUR_TAGS: TUR_TAGS, parseMenuJs: parseMenuJs, detectFormat: detectFormat,
    serializeMenuJs: serializeMenuJs, slugify: slugify, uniqueId: uniqueId, allIds: allIds,
    bumpVersions: bumpVersions, backupName: backupName, parsePrice: parsePrice,
    validateDraft: validateDraft, draftToFields: draftToFields };
  if (typeof module !== 'undefined' && module.exports) module.exports = Core; else root.HCCore = Core;
})(typeof window !== 'undefined' ? window : globalThis);
