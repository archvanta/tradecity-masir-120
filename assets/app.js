/* مسیر ۱۲۰ — داده‌های کاربر فقط در همین مرورگر می‌ماند. تنها درخواست‌های بیرونی: تصویر و پخش‌کنندهٔ یوتیوب. */
(function () {
'use strict';
var C = window.CURRICULUM;
var V = window.VIDEOS;
var ALL = [];
V.playlists.forEach(function (p) { p.videos.forEach(function (v) { ALL.push({ i: ALL.length + 1, id: v.id, title: v.title, pl: p }); }); });
var OLD_KEY = 'masir120-local-v1';
var THEME_KEY = 'masir120-theme-v1';
var KEY = 'masir120.v2';
var main = document.getElementById('main');
var dlg = document.getElementById('dlg');
var storageOK = true;

/* ---------- ابزارها ---------- */
var nf = new Intl.NumberFormat('fa-IR', { useGrouping: false, maximumFractionDigits: 1 });
function fa(n) { return nf.format(n); }
function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
function today() { var d = new Date(); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); }
function faDate(iso) { if (!iso) return ''; var p = iso.split('-'); return new Intl.DateTimeFormat('fa-IR-u-ca-persian', { year: 'numeric', month: 'long', day: 'numeric' }).format(new Date(+p[0], p[1] - 1, +p[2])); }
function toEnDigits(s) { return String(s).replace(/[۰-۹]/g, function (c) { return '۰۱۲۳۴۵۶۷۸۹'.indexOf(c); }).replace(/[٠-٩]/g, function (c) { return '٠١٢٣٤٥٦٧٨٩'.indexOf(c); }); }
var toastTimer;
function toast(msg) { var t = document.querySelector('.toast'); t.textContent = msg; t.classList.add('show'); clearTimeout(toastTimer); toastTimer = setTimeout(function () { t.classList.remove('show'); t.textContent = ''; }, 3200); }

/* ---------- وضعیت ---------- */
function blank() { return { v: 1, day: 1, dates: {}, budget: 150, tasks: {}, watched: {}, practice: {}, journal: {}, rules: [], quiz: {}, marks: {}, final: {}, lastRoute: '' }; }
function isObj(x) { return x && typeof x === 'object' && !Array.isArray(x); }
function sanitize(raw) {
  var s = blank();
  if (!isObj(raw)) return s;
  Object.keys(s).forEach(function (k) {
    var v = raw[k];
    if (v === undefined || v === null) return;
    if (Array.isArray(s[k])) { if (Array.isArray(v)) s[k] = v.filter(isObj); }
    else if (isObj(s[k])) { if (isObj(v)) s[k] = v; }
    else if (typeof v === typeof s[k]) s[k] = v;
  });
  s.day = Math.min(120, Math.max(1, Math.round(s.day) || 1));
  return s;
}
/* دادهٔ نسخهٔ قبلی خود کاربر (مسیر ۱۲۰ تک‌فایل) را به ساختار تازه می‌برد. */
function migrate(o) {
  var s = blank();
  if (!isObj(o)) return s;
  var videos = isObj(o.videos) ? o.videos : {}, days = isObj(o.days) ? o.days : {}, journal = isObj(o.journal) ? o.journal : {}, answers = isObj(o.answers) ? o.answers : {};
  ALL.forEach(function (v) { if (videos[v.id]) s.watched[v.i] = today(); });
  if (o.started && /^\d{4}-\d{2}-\d{2}$/.test(o.startDate)) {
    var diff = Math.round((new Date(today() + 'T00:00:00') - new Date(o.startDate + 'T00:00:00')) / 86400000) + 1;
    s.day = Math.min(120, Math.max(1, diff || 1));
  }
  var map = { chart: 'practice', finance: 'finance', journal: 'journal', review: 'review' };
  Object.keys(days).forEach(function (d) {
    var t = (days[d] && days[d].tasks) || {};
    Object.keys(map).forEach(function (k) { if (t[k]) { s.tasks[d] = s.tasks[d] || {}; s.tasks[d][map[k]] = true; } });
    if (days[d] && days[d].bookmarked) s.marks[d] = true;
  });
  Object.keys(journal).forEach(function (d) {
    var j = journal[d] || {};
    if (j.scenario || j.asset || j.invalidation) s.practice[d] = { main: j.scenario || '', asset: j.asset || '', tf: '', concept: j.concept || '', invalid: j.invalidation || '', notes: j.timeframe || '', savedAt: today() };
    s.journal[d] = { traded: 'no', video: j.video || '', minutes: j.duration || '', concept: j.concept || '', clear: j.notes || '', savedAt: today() };
  });
  Object.keys(answers).forEach(function (d) { if (answers[d]) { var x = s.journal[d] || { traded: 'no', savedAt: today() }; x.private = 'پاسخ پرسش روز: ' + answers[d]; s.journal[d] = x; } });
  return s;
}
function load() {
  try { var t = localStorage.getItem(KEY); localStorage.setItem(KEY + '.probe', '1'); localStorage.removeItem(KEY + '.probe'); if (t) return sanitize(JSON.parse(t));
    var old = localStorage.getItem(OLD_KEY); return old ? migrate(JSON.parse(old)) : blank(); }
  catch (e) { storageOK = false; return blank(); }
}
var S = load();
function save() { try { localStorage.setItem(KEY, JSON.stringify(S)); return true; } catch (e) { storageOK = false; toast('ذخیره نشد. حافظهٔ مرورگر پر یا غیرفعال است؛ از «تنظیمات» پشتیبان بگیر.'); return false; } }
/* حداکثر یک روزِ جدید در هر روز تقویمی؛ روز ازدست‌رفته رد نمی‌شود. */
function syncDay() { if (S.day < 120 && S.dates[S.day] && today() > S.dates[S.day]) { S.day++; save(); } }
function touch(d) { if (d === S.day && !S.dates[d]) S.dates[d] = today(); }

/* تصویرها در IndexedDB */
var dbp;
function db() {
  if (!dbp) dbp = new Promise(function (ok, no) {
    if (!window.indexedDB) return no(new Error('no-idb'));
    var r = indexedDB.open('c120img', 1);
    r.onupgradeneeded = function () { r.result.createObjectStore('img'); };
    r.onsuccess = function () { ok(r.result); };
    r.onerror = function () { no(r.error); };
  });
  return dbp;
}
function idb(mode, fn) { return db().then(function (d) { return new Promise(function (ok, no) { var tx = d.transaction('img', mode), rq = fn(tx.objectStore('img')); tx.oncomplete = function () { ok(rq && rq.result); }; tx.onerror = function () { no(tx.error); }; }); }); }
var imgGet = function (k) { return idb('readonly', function (s) { return s.get(k); }); };
var imgPut = function (k, v) { return idb('readwrite', function (s) { return s.put(v, k); }); };
var imgDel = function (k) { return idb('readwrite', function (s) { return s.delete(k); }); };
var imgClear = function () { return idb('readwrite', function (s) { return s.clear(); }); };
function shrink(file) {
  return new Promise(function (ok, no) {
    var url = URL.createObjectURL(file), im = new Image();
    im.onload = function () {
      var k = Math.min(1, 1400 / Math.max(im.width, im.height)), c = document.createElement('canvas');
      c.width = Math.round(im.width * k); c.height = Math.round(im.height * k);
      c.getContext('2d').drawImage(im, 0, 0, c.width, c.height);
      URL.revokeObjectURL(url); ok(c.toDataURL('image/jpeg', 0.82));
    };
    im.onerror = function () { URL.revokeObjectURL(url); no(new Error('bad-image')); };
    im.src = url;
  });
}

/* ---------- برنامه ---------- */
function weekOf(d) { return Math.ceil(d / 7); }
function chapterOf(d) { return C.chapters.filter(function (c) { return c.days.indexOf(d) > -1; })[0]; }
function videoFor(d) {
  if (d > 119) return null;
  var w = weekOf(d), dow = (d - 1) % 7 + 1, per = w <= 13 ? 6 : 5;
  if (dow > per) return null;
  var i = w <= 13 ? (w - 1) * 6 + dow : 78 + (w - 14) * 5 + dow;
  return ALL[i - 1] || null;
}
function ytUrl(v) { return 'https://www.youtube.com/watch?v=' + v.id + '&list=' + v.pl.url.split('list=')[1]; }
function thumb(v) { return '<img src="https://i.ytimg.com/vi/' + v.id + '/hqdefault.jpg" alt="" loading="lazy" data-thumb>'; }
var PLAY = '<span class="play"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8 5l11 7-11 7z"/></svg></span>';
function tasksFor(d) {
  var v = videoFor(d), dow = (d - 1) % 7 + 1, short = S.budget <= 60, list = [];
  if (d === 120) list.push({ k: 'final', title: 'جمع‌بندی و خودارزیابی', m: 40, src: 'برآورد ما', desc: 'مرور ۱۷ هفته، ژورنال و قوانینت.', href: '#/final', cta: 'بازکردن جمع‌بندی' });
  if (v) list.push({ k: 'video', title: 'ویدیوی ' + fa(v.i) + ' از ۹۸', m: 30, src: 'هر ویدیو ۲۰ تا ۴۰ دقیقه (گفتهٔ سازنده)', desc: v.title, ext: ytUrl(v) });
  else if (d < 120) list.push({ k: 'review', title: dow === 7 ? 'مرور هفته و قوانین ریسک' : 'روز جبران و مرور', m: short ? 15 : 30, src: 'برآورد ما', desc: 'ویدیوی تازه‌ای نداری. ویدیوهای مانده را ببین، ژورنال هفته را بخوان و یک قانون را بازبینی کن.', href: '#/risk', cta: 'قوانین من' });
  list.push({ k: 'practice', title: 'تمرین مفهوم روی یک نمودار', m: short ? 10 : 40, src: 'برآورد ما', desc: 'همان مفهوم ویدیو را روی یک نمودار نقدشونده پیدا کن. معاملهٔ واقعی لازم نیست.' });
  list.push({ k: 'analysis', title: 'تحلیل مکتوب و سناریو', m: short ? 10 : 20, src: 'برآورد ما', desc: 'سناریوی اصلی، جایگزین و شرط بی‌اعتباری.', href: '#/practice/' + d, cta: 'نوشتن تحلیل' });
  list.push({ k: 'journal', title: 'ژورنال و گزارش روز', m: short ? 5 : 15, src: 'برآورد ما', desc: 'حتی اگر معامله‌ای نکرده‌ای.', href: '#/journal/' + d, cta: 'نوشتن ژورنال', noTrade: true });
  list.push({ k: 'finance', title: 'مفهوم مالی روز ' + fa(d), m: short ? 3 : 6, src: short ? 'نسخهٔ خلاصه' : '۵ تا ۷ دقیقه (گفتهٔ سازنده)', desc: 'یک مفهوم کوتاه با پرسش اختیاری.', href: '#/lesson/' + d, cta: 'خواندن درس' });
  if (d >= 90 && d < 120) list.push({ k: 'defi', title: 'دیفای: یک گام با بررسی ریسک', m: 20, src: 'برآورد ما؛ اختیاری', desc: defiStage(d).title, href: '#/defi', cta: 'بخش دیفای', optional: true });
  return list;
}
function isDone(d, k) { if (k === 'video') { var v = videoFor(d); return !!(v && S.watched[v.i]); } return !!(S.tasks[d] && S.tasks[d][k]); }
function setDone(d, k, val) {
  if (k === 'video') { var v = videoFor(d); if (v) { if (val) S.watched[v.i] = today(); else delete S.watched[v.i]; } }
  else { S.tasks[d] = S.tasks[d] || {}; if (val) S.tasks[d][k] = true; else delete S.tasks[d][k]; }
  if (val) touch(d);
}
function dayState(d) {
  var list = tasksFor(d).filter(function (t) { return !t.optional; }), n = list.filter(function (t) { return isDone(d, t.k); }).length;
  return n === 0 ? 'open' : n === list.length ? 'full' : 'part';
}
/* تقسیم کارها بر زمان در دسترس */
function fitPlan(list) {
  var order = S.budget <= 30 ? ['final', 'journal', 'finance', 'practice', 'analysis', 'video', 'review', 'defi'] : ['final', 'video', 'review', 'journal', 'finance', 'practice', 'analysis', 'defi'];
  var left = S.budget, core = {};
  order.forEach(function (k) { list.forEach(function (t) { if (t.k === k && !t.optional && t.m <= left) { core[k] = true; left -= t.m; } }); });
  return core;
}
function backlog() { var out = []; for (var d = 1; d < S.day; d++) { var v = videoFor(d); if (v && !S.watched[v.i]) out.push({ d: d, v: v }); } return out; }

/* ---------- تکه‌های مشترک ---------- */
function ledger() {
  var cells = '', full = 0, part = 0;
  for (var d = 1; d <= 120; d++) {
    var c = d <= S.day ? dayState(d) : 'future';
    if (c === 'full') full++; if (c === 'part') part++;
    cells += '<span class="cell ' + (c === 'future' ? '' : c) + (d === S.day ? ' now' : '') + '"></span>';
  }
  return '<div class="ledger" role="img" aria-label="نقشهٔ ۱۲۰ روز: روز فعلی ' + fa(S.day) + '، ' + fa(full) + ' روز کامل و ' + fa(part) + ' روز نیمه‌کاره">' + cells + '</div>' +
    '<div class="legend" aria-hidden="true"><span><i class="cell full"></i>کامل</span><span><i class="cell part"></i>بخشی</span><span><i class="cell open now"></i>امروز</span><span><i class="cell"></i>پیش‌رو</span></div>';
}
function dayPicker(base, d) {
  var o = '';
  for (var i = S.day; i >= 1; i--) o += '<option value="' + i + '"' + (i === d ? ' selected' : '') + '>روز ' + fa(i) + (i === S.day ? ' (امروز)' : '') + '</option>';
  return '<label class="f">روز<select data-daypick="' + base + '">' + o + '</select></label>';
}
function field(name, label, val, opts) {
  opts = opts || {};
  var hint = opts.hint ? '<small>' + opts.hint + '</small>' : '';
  if (opts.area) return '<label class="f">' + label + hint + '<textarea name="' + name + '">' + esc(val) + '</textarea></label>';
  if (opts.options) return '<label class="f">' + label + hint + '<select name="' + name + '">' + opts.options.map(function (o) { return '<option value="' + esc(o[0]) + '"' + (String(val || '') === o[0] ? ' selected' : '') + '>' + esc(o[1]) + '</option>'; }).join('') + '</select></label>';
  return '<label class="f">' + label + hint + '<input type="' + (opts.type || 'text') + '" name="' + name + '" value="' + esc(val) + '"' + (opts.ph ? ' placeholder="' + esc(opts.ph) + '"' : '') + (opts.ltr ? ' dir="ltr"' : ' dir="auto"') + '></label>';
}

function vrow(v, d) {
  var done = !!S.watched[v.i], future = d > S.day;
  return '<li class="vrow' + (done ? ' is-done' : '') + '" data-q="' + esc((v.title + ' ' + v.i + ' ' + fa(v.i)).toLowerCase()) + '">' +
    '<label class="tickbox"><input type="checkbox" data-watch="' + v.i + '" data-d="' + d + '"' + (done ? ' checked' : '') + '><span class="sr">دیدم: ویدیوی ' + fa(v.i) + '</span></label>' +
    '<a class="vthumb" href="' + ytUrl(v) + '" target="_blank" rel="noopener noreferrer" tabindex="-1" aria-hidden="true">' + thumb(v) + '</a>' +
    '<div><a class="title" href="' + ytUrl(v) + '" target="_blank" rel="noopener noreferrer">' + esc(v.title) + '</a><small>ویدیوی ' + fa(v.i) + '، برنامهٔ روز ' + fa(d) + (done ? '، دیده‌شده' : future ? '، پیش‌رو' : '') + '</small></div></li>';
}
function dayOfVideo(i) { return i <= 78 ? Math.floor((i - 1) / 6) * 7 + (i - 1) % 6 + 1 : 91 + Math.floor((i - 79) / 5) * 7 + (i - 79) % 5 + 1; }
function weekStrip() {
  var w = weekOf(S.day), a = (w - 1) * 7 + 1, h = '<ul class="weekstrip">';
  var names = { full: 'کامل', part: 'بخشی', open: 'انجام‌نشده' };
  for (var d = a; d <= Math.min(a + 6, 120); d++) {
    var st = d <= S.day ? dayState(d) : 'future';
    var inner = '<strong>' + fa(d) + '</strong><small>' + (videoFor(d) ? 'ویدیو' : d === 120 ? 'پایان' : 'مرور') + '</small>';
    h += '<li>' + (d <= S.day ? '<a class="box ' + st + (d === S.day ? ' now' : '') + '" href="#/today/' + d + '" aria-label="روز ' + fa(d) + '، ' + names[st] + '">' + inner + '</a>' : '<span class="box future">' + inner + '</span>') + '</li>';
  }
  return h + '</ul>';
}

/* ---------- صفحه‌ها ---------- */
function viewToday(arg) {
  var d = clampDay(arg), isNow = d === S.day, list = tasksFor(d), core = fitPlan(list), ch = chapterOf(d), v = videoFor(d);
  var total = list.filter(function (t) { return !t.optional; }).reduce(function (a, t) { return a + t.m; }, 0);
  var done = list.filter(function (t) { return isDone(d, t.k); }).length;
  var w = weekOf(d), next = list.filter(function (t) { return !isDone(d, t.k) && core[t.k]; })[0], bl = backlog();
  var h = '<h1>' + (isNow ? 'امروز' : 'مرور روز ' + fa(d)) + '</h1>' +
    '<div class="dayline"><span class="daymark">' + fa(d) + '</span><span class="muted">از ۱۲۰<br>' + (d === 120 ? 'روز جمع‌بندی' : 'هفتهٔ ' + fa(w) + '، ' + esc(ch.title)) + '</span><div class="meter" role="progressbar" aria-label="کارهای این روز" aria-valuemin="0" aria-valuemax="' + list.length + '" aria-valuenow="' + done + '"><span style="width:' + Math.round(done / list.length * 100) + '%"></span></div><span class="small muted">' + fa(done) + ' از ' + fa(list.length) + ' کار</span></div>';
  if (!storageOK) h += '<div class="note danger"><p>این مرورگر اجازهٔ ذخیره نمی‌دهد؛ با بستن صفحه نوشته‌ها پاک می‌شوند.</p></div>';
  if (isNow && S.day === 1 && !S.dates[1]) h += '<div class="note"><p><strong>از همین‌جا شروع کن.</strong> با اولین تیک، امروز روز ۱ ثبت می‌شود و روز بعد فردا باز می‌شود. اگر روزی نیامدی، چیزی رد نمی‌شود. <a href="' + C.mainVideo + '" target="_blank" rel="noopener noreferrer">ویدیوی معرفی چالش را ببین</a>.</p></div>';
  var resume = next ? '<button class="btn primary" data-act="resume" data-d="' + d + '">ادامه از آخرین فعالیت</button>' : '<span class="status done">کارهای اصلی این روز تمام شد</span>';
  if (v) {
    var media = location.protocol === 'file:'
      ? '<a class="hero-media" href="' + ytUrl(v) + '" target="_blank" rel="noopener noreferrer" aria-label="تماشای ویدیو در یوتیوب">' + thumb(v) + PLAY + '</a>'
      : '<button type="button" class="hero-media" data-act="play" data-v="' + v.i + '" aria-label="پخش ویدیوی امروز همین‌جا">' + thumb(v) + PLAY + '</button>';
    h += '<section class="hero">' + media + '<div class="hero-body"><p class="small muted">ویدیوی ' + fa(v.i) + ' از ۹۸</p><h2 dir="auto">' + esc(v.title) + '</h2><div class="row">' + resume + '<a class="btn" href="' + ytUrl(v) + '" target="_blank" rel="noopener noreferrer">تماشا در یوتیوب</a></div></div></section>';
  } else h += '<div class="row">' + resume + '</div>';
  h += '<h2>کارهای این روز</h2><label class="f">چقدر وقت داری؟<select data-budget>' + [[150, '۲ تا ۲٫۵ ساعت (پیشنهاد سازندهٔ ویدئو)'], [90, 'حدود ۹۰ دقیقه'], [60, 'حدود ۱ ساعت'], [30, 'حدود ۳۰ دقیقه']].map(function (o) { return '<option value="' + o[0] + '"' + (S.budget === o[0] ? ' selected' : '') + '>' + o[1] + '</option>'; }).join('') + '</select><small>جمع کارها حدود ' + fa(total) + ' دقیقه است. زمان ویدیو و درس از گفتهٔ سازنده است؛ بقیه برآورد.</small></label>';
  h += '<ul class="tasks">' + list.map(function (t) {
    var dn = isDone(d, t.k);
    return '<li class="task' + (dn ? ' is-done' : '') + '" id="task-' + t.k + '"><label class="tick"><input type="checkbox" data-task="' + t.k + '" data-d="' + d + '"' + (dn ? ' checked' : '') + '><span class="sr">انجام شد: ' + esc(t.title) + '</span></label><div>' +
      '<h3>' + esc(t.title) + '</h3><p class="small muted">حدود ' + fa(t.m) + ' دقیقه' + (!core[t.k] ? ' <span class="status opt">اگر وقت داشتی</span>' : '') + '</p><p' + (t.k === 'video' ? ' dir="auto"' : '') + '>' + esc(t.desc) + '</p><div class="row">' +
      (t.ext ? '<a class="btn" href="' + t.ext + '" target="_blank" rel="noopener noreferrer">بازکردن ویدیو</a>' : '') +
      (t.href ? '<a class="btn" href="' + t.href + '">' + t.cta + '</a>' : '') +
      (t.noTrade && !dn ? '<button class="btn" data-act="notrade" data-d="' + d + '">امروز معامله نکردم</button>' : '') +
      '</div></div></li>';
  }).join('') + '</ul>';
  h += '<h2>این هفته</h2>' + weekStrip();
  if (bl.length) h += '<p class="small"><a href="#/videos">' + fa(bl.length) + ' ویدیو از روزهای قبل مانده</a>؛ هر وقت فرصت شد ببین.</p>';
  h += '<h2>دفتر ۱۲۰ روز</h2>' + ledger() + dayPicker('today', d);
  return h;
}

function viewPath() {
  var h = '<h1>مسیر ۱۲۰ روزه</h1><p class="muted">هفته‌های ۱ تا ۱۳ شش ویدیو، هفته‌های ۱۴ تا ۱۷ پنج ویدیو، و روز ۱۲۰ جمع‌بندی.</p>';
  for (var w = 1; w <= 18; w++) {
    var a = (w - 1) * 7 + 1, b = Math.min(w * 7, 120), tot = 0, seen = 0, rows = '', titles = [];
    for (var d = a; d <= b; d++) { var v = videoFor(d); if (v) { tot++; if (S.watched[v.i]) seen++; rows += vrow(v, d); } }
    var cur = w === weekOf(S.day);
    var last = Math.min(b, S.day), open = a <= S.day;
    h += '<details class="week" data-week="' + w + '"' + (cur ? ' open' : '') + '><summary><strong>' + (w === 18 ? 'روز پایانی' : 'هفتهٔ ' + fa(w)) + '</strong><span class="muted small">روز ' + fa(a) + (b > a ? ' تا ' + fa(b) : '') + (tot ? '، ' + fa(seen) + ' از ' + fa(tot) + ' ویدیو' : '') + '</span>' + (cur ? '<span class="status">هفتهٔ فعلی</span>' : '') + '</summary>' +
      (rows ? '<ul class="vlist">' + rows + '</ul>' : '<p>خودارزیابی و جمع‌بندی دوره.</p>') +
      (open ? '<div class="row">' + Array.apply(null, Array(last - a + 1)).map(function (_, i) { return '<a class="btn" href="#/today/' + (a + i) + '">روز ' + fa(a + i) + '</a>'; }).join('') + '</div>' : '') + '</details>';
  }
  h += '<h2>فصل‌های درس مالی</h2><ol>' + C.chapters.map(function (c) { return '<li>' + esc(c.title) + ' <span class="muted small">(روز ' + fa(c.days[0]) + ' تا ' + fa(c.days[c.days.length - 1]) + ')</span></li>'; }).join('') + '</ol>';
  return h;
}

var SOCIAL = [['یوتیوب Trade City Pro', 'https://youtube.com/@TradeCityPro'], ['اینستاگرام', 'https://instagram.com/TradeCityPro'], ['کانال تلگرام', 'https://t.me/tradecity_pro'], ['صفحهٔ چالش در لیمینال', 'https://leemeenal.app/video/120-day-trading-challenge/'], ['TradingView برای تمرین', 'https://www.tradingview.com/']];
function viewVideos() {
  var h = '<h1>ویدیوها</h1><p class="muted">' + fa(Object.keys(S.watched).length) + ' از ۹۸ ویدیو دیده شده.</p>' +
    '<label class="f">جست‌وجو در عنوان‌ها<input type="search" data-search placeholder="مثلاً فیبوناچی یا RSI" dir="auto"></label>';
  V.playlists.forEach(function (p, k) {
    var list = ALL.filter(function (v) { return v.pl === p; });
    var cur = videoFor(S.day), isCur = cur ? cur.pl === p : k === 0;
    h += '<details class="week"' + (isCur ? ' open' : '') + '><summary><strong>تحلیل تکنیکال ' + p.name + '</strong><span class="muted small">' + fa(list.length) + ' ویدیو</span></summary><ul class="vlist">' + list.map(function (v) { return vrow(v, dayOfVideo(v.i)); }).join('') + '</ul><p><a href="' + p.url + '" target="_blank" rel="noopener noreferrer">بازکردن کل پلی‌لیست</a></p></details>';
  });
  h += '<h2>پیوندها</h2><div class="cards">' + SOCIAL.map(function (x) { return '<a class="card" href="' + x[1] + '" target="_blank" rel="noopener noreferrer"><strong>' + x[0] + '</strong><span class="small muted">پیوند بیرونی</span></a>'; }).join('') + '</div>';
  return h;
}

var lessonCache = window.LESSONS = window.LESSONS || {};
function loadLesson(n) {
  if (lessonCache[n]) return Promise.resolve(lessonCache[n]);
  return new Promise(function (ok, no) {
    var s = document.createElement('script');
    s.src = 'content/lessons/lesson-' + String(n).padStart(3, '0') + '.js';
    s.onload = function () { lessonCache[n] ? ok(lessonCache[n]) : no(new Error('empty')); };
    s.onerror = function () { s.remove(); no(new Error('load')); };
    document.head.appendChild(s);
  });
}
function viewLesson(arg) {
  var d = clampDay(arg);
  return loadLesson(d).then(function (l) {
    var short = S.budget <= 60, ans = S.quiz[d], done = isDone(d, 'finance'), ch = chapterOf(d);
    var h = '<article class="lesson"><p class="muted">روز ' + fa(d) + ' از ۱۲۰ — ' + esc(ch.title) + '</p><h1>' + esc(l.fa) + '</h1><p><span class="en" lang="en">' + esc(l.en) + '</span></p>' +
      '<div class="row"><button class="btn" data-act="mark" data-d="' + d + '" aria-pressed="' + !!S.marks[d] + '">' + (S.marks[d] ? 'نشان‌شده' : 'نشان کردن') + '</button></div>' +
      '<blockquote><strong>خلاصه:</strong> ' + esc(l.summary) + '</blockquote>';
    var full = l.body.map(function (p) { return '<p>' + esc(p) + '</p>'; }).join('') +
      '<h2>مثال</h2><p>' + esc(l.example) + '</p><h2>کجا به کار می‌آید</h2><p>' + esc(l.use) + '</p><h2>عمیق‌تر</h2><p>' + esc(l.deep) + '</p>';
    h += short ? '<details class="panel"><summary>خواندن متن کامل</summary>' + full + '</details>' : full;
    h += '<div class="note"><p><strong>نکتهٔ امروز:</strong> ' + esc(l.tip) + '</p></div>';
    h += '<form class="panel" data-form="quiz" data-d="' + d + '"><fieldset><legend>پرسش فهم (اختیاری)</legend><p>' + esc(l.q) + '</p>' +
      l.options.map(function (o, i) { return '<label class="choice"><input type="radio" name="a" value="' + i + '"' + (ans === i ? ' checked' : '') + '>' + esc(o) + '</label>'; }).join('') +
      '</fieldset><button class="btn">بررسی پاسخ</button><div role="status">' + (ans === undefined ? '' : '<p><strong>' + (ans === l.answer ? 'درست است.' : 'این گزینه دقیق نیست. پاسخ: ' + esc(l.options[l.answer])) + '</strong> ' + esc(l.why) + '</p>') + '</div></form>';
    h += '<h2>یک کار کوچک</h2><p>' + esc(l.action) + '</p>';
    h += '<div class="row"><button class="btn primary" data-act="read" data-d="' + d + '" aria-pressed="' + done + '">' + (done ? 'خوانده شد (برای برداشتن بزن)' : 'این درس را خواندم') + '</button><a class="btn" href="#/today/' + d + '">بازگشت به کارهای روز</a></div>';
    h += '<h2>منبع برای مطالعهٔ بیشتر</h2><ul>' + l.src.map(function (k) { var s = C.sources[k]; return '<li><a href="' + s.u + '" target="_blank" rel="noopener noreferrer">' + esc(s.t) + '</a> <span class="small muted">' + (s.seen ? 'بررسی پیوند: ' + faDate(C.checked) : 'پیوند در این بررسی باز نشده') + '</span></li>'; }).join('') + '</ul><p class="small muted">منبع‌ها مرجع موضوعی‌اند؛ تک‌تک جمله‌های درس با آن‌ها تطبیق داده نشده است. مثال‌ها فرضی‌اند.</p></article>';
    h += dayPicker('lesson', d);
    var mk = Object.keys(S.marks).map(Number).filter(function (n) { return n <= S.day; });
    if (mk.length) h += '<h2>درس‌های نشان‌شده</h2><div class="row">' + mk.map(function (n) { return '<a class="btn" href="#/lesson/' + n + '">روز ' + fa(n) + '</a>'; }).join('') + '</div>';
    return h;
  }).catch(function () { return '<h1>درس باز نشد</h1><p>فایل این درس پیدا نشد. مطمئن شو پوشهٔ <span class="en">content/lessons</span> کنار برنامه است (فایل zip را کامل باز کن).</p>'; });
}

function viewPractice(arg) {
  var d = clampDay(arg), p = S.practice[d] || {}, v = videoFor(d);
  var h = '<h1>تمرین تحلیل نمودار</h1><div class="note"><p><strong>این تمرین است، نه معامله.</strong> برای تکمیلش هیچ پوزیشنی باز نکن.</p></div>' + dayPicker('practice', d) +
    (v ? '<p class="muted">ویدیوی این روز: <span dir="auto">' + esc(v.title) + '</span></p>' : '') +
    '<form data-form="practice" data-d="' + d + '">' +
    field('asset', 'دارایی', p.asset, { ph: 'مثلاً BTC/USDT', ltr: true, hint: 'سازنده برای تمرین، دارایی پرمعامله‌ای مثل بیت‌کوین را پیشنهاد می‌کند.' }) +
    field('tf', 'بازهٔ زمانی', p.tf, { options: [['', 'انتخاب کن'], ['15m', '۱۵ دقیقه'], ['1h', '۱ ساعته'], ['4h', '۴ ساعته'], ['1d', 'روزانه'], ['1w', 'هفتگی']] }) +
    field('concept', 'مفهوم تمرین‌شده', p.concept, {}) +
    field('main', 'سناریوی اصلی', p.main, { area: true, hint: 'اگر چه اتفاقی بیفتد، چه انتظاری داری؟' }) +
    field('alt', 'سناریوی جایگزین', p.alt, { area: true }) +
    field('reason', 'دلیل و شواهد', p.reason, { area: true }) +
    field('invalid', 'شرط بی‌اعتبار شدن تحلیل', p.invalid, { area: true, hint: 'چه چیزی ببینی می‌فهمی اشتباه کرده‌ای؟' }) +
    field('link', 'پیوند نمودار (اختیاری)', p.link, { type: 'url', ltr: true }) +
    field('notes', 'یادداشت', p.notes, { area: true }) +
    '<label class="f">تصویر نمودار (اختیاری)<small>روی همین دستگاه و با اندازهٔ کوچک‌شده ذخیره می‌شود.</small><input type="file" name="img" accept="image/*"></label><div id="imgbox"></div>' +
    '<div class="row"><button class="btn primary">ذخیرهٔ تحلیل</button></div></form>';
  var keys = Object.keys(S.practice).map(Number).sort(function (a, b) { return b - a; });
  h += '<h2>تحلیل‌های قبلی</h2>' + (keys.length ? '<ul>' + keys.map(function (k) { var x = S.practice[k]; return '<li><a href="#/practice/' + k + '">روز ' + fa(k) + '</a> <span class="muted">' + esc([x.asset, x.concept].filter(Boolean).join(' — ')) + '</span></li>'; }).join('') + '</ul>' : '<p class="muted">هنوز تحلیلی ذخیره نکرده‌ای. فرم بالا را پر کن تا این‌جا بیاید.</p>');
  return h;
}
function showImage(d) {
  var box = document.getElementById('imgbox'); if (!box) return;
  imgGet(String(d)).then(function (src) {
    if (!src || !/^data:image\//.test(src) || !document.body.contains(box)) return;
    box.innerHTML = '<img class="thumb" alt="تصویر نمودار روز ' + fa(d) + '"><div class="row"><button type="button" class="btn danger" data-act="delimg" data-d="' + d + '">حذف تصویر</button></div>';
    box.querySelector('img').src = src;
  }).catch(function () { box.innerHTML = '<p class="muted">ذخیرهٔ تصویر در این مرورگر در دسترس نیست؛ از پیوند یا یادداشت استفاده کن.</p>'; });
}

function viewJournal(arg) {
  var d = clampDay(arg), j = S.journal[d] || {}, v = videoFor(d), yes = j.traded === 'yes';
  var h = '<h1>ژورنال و گزارش روز</h1><p class="muted">خصوصی است و فقط روی همین دستگاه می‌ماند. به هیچ‌جا ارسال نمی‌شود.</p>' + dayPicker('journal', d) +
    '<form data-form="journal" data-d="' + d + '"><fieldset><legend>امروز معامله داشتی؟</legend>' +
    '<label class="choice"><input type="radio" name="traded" value="no"' + (!yes ? ' checked' : '') + '>امروز معامله نکردم</label>' +
    '<label class="choice"><input type="radio" name="traded" value="yes"' + (yes ? ' checked' : '') + '>معامله داشتم (آزمایشی یا واقعی)</label></fieldset>' +
    '<div id="tradefields"' + (yes ? '' : ' hidden') + '>' +
    field('kind', 'نوع', j.kind, { options: [['paper', 'کاغذی یا آزمایشی'], ['real', 'واقعی']] }) +
    field('tasset', 'دارایی', j.tasset, { ltr: true }) +
    field('why', 'دلیل ورود', j.why, { area: true }) +
    field('risk', 'ریسک برنامه‌ریزی‌شده و حد ضرر', j.risk, { area: true }) +
    field('result', 'نتیجه', j.result, { options: [['open', 'هنوز باز'], ['win', 'سود'], ['loss', 'زیان'], ['even', 'سربه‌سر']] }) +
    field('rules', 'به قوانین خودت پایبند بودی؟', j.rules, { options: [['', 'انتخاب کن'], ['yes', 'بله'], ['part', 'تا حدی'], ['no', 'نه']] }) + '</div>' +
    '<h2>گزارش کوتاه</h2>' +
    field('video', 'امروز چه ویدیویی دیدم؟', j.video !== undefined ? j.video : (v && S.watched[v.i] ? 'ویدیوی ' + fa(v.i) + ' — ' + v.title : ''), {}) +
    field('concept', 'چه مفهومی تمرین شد؟', j.concept !== undefined ? j.concept : (S.practice[d] || {}).concept, {}) +
    field('minutes', 'چند دقیقه وقت گذاشتم؟', j.minutes, { type: 'text', ltr: true }) +
    field('clear', 'چه چیزی روشن شد؟', j.clear, { area: true }) +
    field('unclear', 'چه چیزی هنوز نامعلوم است؟', j.unclear, { area: true }) +
    field('private', 'یادداشت خصوصی', j.private, { area: true }) +
    '<div class="row"><button class="btn primary">ذخیرهٔ ژورنال</button></div></form>';
  var keys = Object.keys(S.journal).map(Number).sort(function (a, b) { return b - a; }), c = { win: 0, loss: 0, even: 0, open: 0 }, nt = 0;
  keys.forEach(function (k) { var x = S.journal[k]; if (x.traded === 'yes') c[x.result] = (c[x.result] || 0) + 1; else nt++; });
  h += '<h2>سابقه</h2>' + (keys.length ? '<p>' + fa(nt) + ' روز بدون معامله. معامله‌ها: ' + fa(c.win) + ' سود، ' + fa(c.loss) + ' زیان، ' + fa(c.even) + ' سربه‌سر، ' + fa(c.open) + ' باز.</p><p class="small muted">تعداد برد و باخت به‌تنهایی کیفیت روش را نشان نمی‌دهد؛ اندازهٔ سود و زیان و هزینه هم مهم است.</p><ul>' + keys.map(function (k) { var x = S.journal[k]; return '<li><a href="#/journal/' + k + '">روز ' + fa(k) + '</a> <span class="muted">' + (x.traded === 'yes' ? 'با معامله' : 'بدون معامله') + (x.savedAt ? '، ' + faDate(x.savedAt) : '') + '</span></li>'; }).join('') + '</ul>' : '<p class="muted">اولین گزارشت را بالا بنویس؛ روز بدون معامله هم گزارش دارد.</p>');
  return h;
}

var RULE_Q = ['پیش از هر تصمیم چه چیزی را باید نوشته باشم؟', 'در چه شرایطی اصلاً وارد نمی‌شوم؟', 'کجا می‌فهمم سناریوام باطل است؟', 'چه افتی باعث مکث و بازبینی من می‌شود؟', 'وقتی عصبانی، خسته یا هیجان‌زده‌ام چه می‌کنم؟', 'چه پولی هرگز وارد ریسک نمی‌شود؟'];
function viewRisk() {
  var h = '<h1>قوانین ریسک من</h1><p>قانون‌ها را خودت می‌نویسی و در طول دوره اصلاح می‌کنی. عدد مشترکی وجود ندارد که برای همه مناسب باشد.</p>' +
    '<form data-form="rule"><label class="f">قانون تازه<small>می‌توانی از این پرسش‌ها شروع کنی.</small><textarea name="text" required></textarea></label><div class="row"><button class="btn primary">افزودن قانون</button></div></form>' +
    '<details class="panel"><summary>پرسش‌های کمکی</summary><ul>' + RULE_Q.map(function (q) { return '<li>' + q + '</li>'; }).join('') + '</ul></details>';
  h += S.rules.length ? '<ol>' + S.rules.map(function (r, i) { return '<li><p>' + esc(r.text) + '</p><div class="row"><span class="small muted">' + faDate(r.at) + '</span><button class="btn" data-act="editrule" data-i="' + i + '">ویرایش</button><button class="btn danger" data-act="delrule" data-i="' + i + '">حذف</button></div></li>'; }).join('') + '</ol>' : '<p class="muted">هنوز قانونی نداری. اولی می‌تواند دربارهٔ «چه پولی هرگز وارد ریسک نمی‌شود» باشد.</p>';
  h += '<h2>چهار چیزی که باید بشناسی</h2><h3>اهرم</h3><p>سود و زیان را روی کل موقعیت حساب می‌کند. با اهرم بالا یک حرکت کوچک می‌تواند سرمایهٔ درگیر را از بین ببرد.</p>' +
    '<h3>افت سرمایه (Drawdown)</h3><p>هرچه افت بزرگ‌تر باشد، رشد لازم برای برگشت نامتناسب‌تر می‌شود:</p><div class="table-wrap"><table><thead><tr><th scope="col">افت</th><th scope="col">رشد لازم برای برگشت</th></tr></thead><tbody><tr><td>۱۰٪</td><td>حدود ۱۱٪</td></tr><tr><td>۲۰٪</td><td>۲۵٪</td></tr><tr><td>۵۰٪</td><td>۱۰۰٪</td></tr><tr><td>۸۰٪</td><td>۴۰۰٪</td></tr></tbody></table></div>' +
    '<h3>اندازهٔ موقعیت</h3><p>رابطهٔ پایه: تعداد ≈ مبلغی که حاضری ببازی ÷ فاصلهٔ ورود تا حد ضرر. لغزش و هزینه می‌توانند زیان را بیشتر کنند.</p>' +
    '<h3>تحمل زیان</h3><p>دو چیز است: وضع مالی‌ات چقدر تاب می‌آورد و خودت چقدر آرام می‌مانی. محتاطانه‌ترِ این دو را ملاک بگیر.</p>';
  return h;
}

var DEFI = [
  { from: 90, title: 'پایه: دیفای چیست و دارایی کجا نگه داشته می‌شود', body: ['دیفای یعنی خدمات مالی مثل مبادله و وام که با قراردادهای هوشمند روی بلاکچین اجرا می‌شوند، بدون اینکه بانک واسط باشد.', 'در کیف پول غیرامانی کلید دست خودت است؛ گم شدنش معمولاً برگشت ندارد. در سرویس امانی، ریسک شرکت نگه‌دارنده را داری.', 'عبارت بازیابی و کلید خصوصی را هیچ‌جا وارد نکن و به هیچ‌کس نده. این برنامه هرگز آن‌ها را نمی‌خواهد.'], ask: ['کلید دست کیست؟', 'اگر دستگاهم گم شود چه می‌شود؟'] },
  { from: 97, title: 'استیبل‌کوین و خطر جدا شدن از قیمت مرجع', body: ['استیبل‌کوین هدفش ثبات است، نه تضمین ثبات. ممکن است از مرجع جدا شود (depeg).', 'پشتوانه، امکان بازخرید، مسدود شدن آدرس و وضعیت قانونی را جدا بررسی کن.', 'گزارش نهاد بانکداری اروپا در نوامبر ۲۰۲۶ (به نقل منبع خبری) کاربرد استیبل‌کوین در دیفای را با احتمال زیان دارایی و افشای ناکافی همراه دانسته است.'], ask: ['پشتوانه‌اش چیست و چه کسی تأییدش کرده؟', 'اگر ۱۰٪ جدا شود چه بر سرم می‌آید؟'] },
  { from: 104, title: 'ریسک قرارداد هوشمند، دستکاری و نقدشوندگی', body: ['کد ممکن است خطا داشته باشد و حسابرسی همهٔ خطاها را پیدا نمی‌کند. پل‌های بین شبکه‌ای ریسک اضافه دارند.', 'قیمت مرجع (اوراکل) یا بازار کم‌عمق ممکن است دستکاری شود. در وام‌دهی، افت وثیقه می‌تواند به فروش اجباری برسد.', 'تأمین نقدشوندگی ممکن است نسبت به نگه داشتن ساده نتیجهٔ بدتری بدهد (زیان ناپایدار). برداشت هم همیشه فوری نیست.'], ask: ['بازده از کجا می‌آید؟', 'اگر همه همزمان بخواهند خارج شوند چه می‌شود؟'] },
  { from: 111, title: 'کلاهبرداری و ارزیابی شخصی', body: ['درصد سالانهٔ نمایش‌داده‌شده متغیر است و وعده نیست. «سود ثابت و بی‌خطر» زنگ خطر است.', 'سایت جعلی، توکن هم‌نام، درخواست امضای نامفهوم و سپردن پول به یک «مدیر سرمایه» از دام‌های رایج‌اند.', 'تصمیم معتبر می‌تواند این باشد: فعلاً هیچ پولی وارد نمی‌کنم.'], ask: ['بیشترین زیان ممکن چقدر است؟ (اغلب: همهٔ مبلغ)', 'آیا بدون این کار هم هدفم را دنبال می‌کنم؟'] }
];
function defiStage(d) { var s = DEFI[0]; DEFI.forEach(function (x) { if (d >= x.from) s = x; }); return s; }
function viewDefi() {
  var h = '<h1>دیفای با بررسی ریسک</h1><div class="note danger"><p>این‌جا کیف پولی وصل نمی‌شود و تراکنشی امضا نمی‌کنی. هیچ بازدهی تضمین‌شده نیست و ممکن است تمام مبلغ از دست برود.</p></div>';
  if (S.day < 90) return h + '<p>مرحله‌های دیفای از روز ۹۰ باز می‌شوند. الان روز ' + fa(S.day) + ' هستی. تا آن موقع فقط یک قاعده را به خاطر بسپار: عبارت بازیابی و کلید خصوصی را به هیچ‌کس نده.</p>';
  DEFI.forEach(function (s) {
    h += '<section class="panel"><h2>' + s.title + '</h2>' + (S.day < s.from ? '<p class="muted">از روز ' + fa(s.from) + ' باز می‌شود.</p>' : s.body.map(function (p) { return '<p>' + p + '</p>'; }).join('') + '<h3>از خودت بپرس</h3><ul>' + s.ask.map(function (q) { return '<li>' + q + '</li>'; }).join('') + '</ul>') + '</section>';
  });
  var pl = C.playlists[3];
  h += '<h2>ویدیوها و منابع</h2><p>پلی‌لیست دیفای سازنده ' + fa(pl.count) + ' ویدیو دارد؛ دیدن همه‌اش جزو برنامهٔ ۱۲۰ روز نیست. ممکن است برخی مطالبش قدیمی یا تبلیغاتی باشند.</p><ul><li><a href="' + pl.url + '" target="_blank" rel="noopener noreferrer">پلی‌لیست دیفای در یوتیوب</a></li>' +
    ['ethdefi', 'eba', 'esma'].map(function (k) { var s = C.sources[k]; return '<li><a href="' + s.u + '" target="_blank" rel="noopener noreferrer">' + s.t + '</a></li>'; }).join('') + '</ul><p class="small muted">تاریخ بررسی منابع: ' + faDate(C.checked) + '. وضعیت پلتفرم‌ها و قوانین تغییر می‌کند.</p>';
  return h;
}

var ASSESS = [['routine', 'با روتین روزانه سازگار بودم'], ['learn', 'مفاهیم اصلی را می‌توانم توضیح بدهم'], ['journal', 'ژورنالم دلیل و اشتباه‌ها را صادقانه نشان می‌دهد'], ['risk', 'اهرم، افت سرمایه و اندازهٔ موقعیت را می‌فهمم'], ['like', 'به ادامهٔ این کار علاقه دارم']];
function viewFinal() {
  var f = S.final, days = 0, i;
  for (i = 1; i <= S.day; i++) if (dayState(i) !== 'open') days++;
  var h = '<h1>روز ۱۲۰: جمع‌بندی</h1>';
  if (S.day < 120) h += '<div class="note"><p>این صفحه برای روز ۱۲۰ است (الان روز ' + fa(S.day) + '). می‌توانی پرسش‌ها را ببینی و بعداً پرشان کنی.</p></div>';
  h += '<div class="panel"><p>روزهای دارای فعالیت: ' + fa(days) + '<br>ویدیوهای دیده‌شده: ' + fa(Object.keys(S.watched).length) + ' از ۹۸<br>تحلیل‌های مکتوب: ' + fa(Object.keys(S.practice).length) + '<br>گزارش‌های ژورنال: ' + fa(Object.keys(S.journal).length) + '<br>قوانین شخصی: ' + fa(S.rules.length) + '</p></div>' +
    '<p>این خودارزیابی است، نه حکمی دربارهٔ استعداد یا سودآوری آینده. ۱۲۰ روز برای چنین حکمی کافی نیست.</p><form data-form="final">' +
    ASSESS.map(function (a) { return field(a[0], a[1], f[a[0]], { options: [['', 'انتخاب کن'], ['1', 'هنوز نه'], ['2', 'کمی'], ['3', 'تا حدی'], ['4', 'بیشتر وقت‌ها'], ['5', 'کاملاً']] }); }).join('') +
    field('learned', 'مهم‌ترین چیزی که یاد گرفتم', f.learned, { area: true }) + field('hard', 'سخت‌ترین بخش', f.hard, { area: true }) +
    field('next', 'مسیر ادامه', f.next, { area: true, hint: 'مثلاً مرور، تمرین کاغذی بیشتر، تمرکز روی سواد مالی یا توقف. همه انتخاب‌های معتبرند.' }) +
    '<div class="row"><button class="btn primary">ذخیرهٔ جمع‌بندی</button></div></form>';
  return h;
}

function viewData() {
  return '<h1>تنظیمات و پشتیبان</h1><p>همهٔ داده‌ها فقط در همین مرورگر و همین دستگاه‌اند. همگام‌سازی ابری، حساب کاربری و یادآور خودکار وجود ندارد. با پاک کردن دادهٔ مرورگر، نوشته‌ها هم پاک می‌شوند.</p>' +
    '<h2>پشتیبان</h2><div class="row"><button class="btn primary" data-act="exp-json">دانلود پشتیبان کامل (JSON)</button><button class="btn" data-act="exp-journal">ژورنال (CSV)</button><button class="btn" data-act="exp-practice">تحلیل‌ها (CSV)</button></div>' +
    '<label class="f">بازیابی از فایل JSON<small>داده‌های فعلی جایگزین می‌شوند. پشتیبان نسخهٔ قبلی مسیر ۱۲۰ هم پذیرفته می‌شود.</small><input type="file" accept=".json,application/json" data-import></label>' +
    '<h2>روز فعلی</h2><p>برنامه خودش جلو می‌رود. اگر قبلاً دوره را جای دیگری شروع کرده‌ای، روزت را دستی تنظیم کن.</p><form data-form="setday">' + field('day', 'شمارهٔ روز (۱ تا ۱۲۰)', S.day, { ltr: true }) + '<div class="row"><button class="btn">تنظیم روز</button></div></form>' +
    '<h2>دربارهٔ برنامه</h2><p>محصول آموزشی مستقل است و محصول رسمی Trade City Pro یا Leemeenal نیست. تصویر و پخش ویدیوها از یوتیوب بارگذاری می‌شود. ساختار چالش از <a href="' + C.mainVideo + '" target="_blank" rel="noopener noreferrer">این ویدیو</a> گرفته شده. سیگنال خرید و فروش، وعدهٔ سود و تبلیغ سرویس پولی ندارد.</p>' +
    '<h2>پاک کردن پیشرفت</h2><p>تیک‌ها، ژورنال، تحلیل‌ها، تصویرها و قوانین برای همیشه پاک می‌شوند. اول پشتیبان بگیر.</p><button class="btn danger" data-act="wipe">پاک کردن همهٔ داده‌ها…</button>';
}
function viewMore() {
  return '<h1>بیشتر</h1><div class="cards">' + [['videos', 'ویدیوها'], ['practice', 'تمرین نمودار'], ['risk', 'قوانین ریسک'], ['defi', 'دیفای'], ['final', 'روز ۱۲۰'], ['data', 'تنظیمات و پشتیبان']].map(function (x) { return '<a class="card" href="#/' + x[0] + '"><strong>' + x[1] + '</strong></a>'; }).join('') + '</div>';
}

/* ---------- مسیریابی ---------- */
var VIEWS = { today: viewToday, videos: viewVideos, path: viewPath, lesson: viewLesson, practice: viewPractice, journal: viewJournal, risk: viewRisk, defi: viewDefi, final: viewFinal, data: viewData, more: viewMore };
function clampDay(a) { var n = parseInt(a, 10); return n >= 1 && n <= S.day ? n : S.day; }
function parse() { var p = location.hash.replace(/^#\/?/, '').split('/'); return { name: VIEWS[p[0]] ? p[0] : 'today', arg: p[1] }; }
var renderSeq = 0, firstRender = true;
function render(keep) {
  syncDay();
  var r = parse(), seq = ++renderSeq, y = window.scrollY;
  var open = [].map.call(main.querySelectorAll('details'), function (x) { return x.open; });
  var active = keep && document.activeElement, sel = null;
  var q = keep && main.querySelector('[data-search]') ? main.querySelector('[data-search]').value : '';
  if (active && main.contains(active)) ['data-task', 'data-watch', 'data-act', 'data-budget', 'data-daypick'].some(function (a) { if (active.hasAttribute(a)) { sel = '[' + a + '="' + active.getAttribute(a) + '"]'; return true; } });
  Promise.resolve(VIEWS[r.name](r.arg)).then(function (html) {
    if (seq !== renderSeq) return;
    main.innerHTML = html;
    var h1 = main.querySelector('h1');
    document.title = (h1 ? h1.textContent + ' — ' : '') + 'مسیر ۱۲۰';
    chrome();
    [].forEach.call(document.querySelectorAll('[data-nav]'), function (a) {
      var more = ['videos', 'practice', 'risk', 'defi', 'final', 'data'].indexOf(r.name) > -1 && a.dataset.nav === 'more' && window.innerWidth < 960;
      if (a.dataset.nav === r.name || more) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current');
    });
    if (r.name === 'practice') showImage(clampDay(r.arg));
    if (q) { var sb = main.querySelector('[data-search]'); sb.value = q; filter(q); }
    if (keep) { [].forEach.call(main.querySelectorAll('details'), function (x, i) { if (open[i] !== undefined) x.open = open[i]; }); window.scrollTo(0, y); var el = sel && main.querySelector(sel); if (el) el.focus({ preventScroll: true }); }
    else { window.scrollTo(0, 0); if (!firstRender) main.focus({ preventScroll: true }); }
    firstRender = false;
  });
}
window.addEventListener('hashchange', function () { var r = parse(); if (/^(lesson|practice|journal)$/.test(r.name)) { S.lastRoute = location.hash; save(); } render(false); });
document.addEventListener('visibilitychange', function () { if (!document.hidden) { var d = S.day; syncDay(); if (d !== S.day) render(false); } });
window.addEventListener('storage', function (e) { if (e.key === KEY) { S = load(); render(true); } });

/* ---------- قاب صفحه ---------- */
function chrome() {
  var n = 0; for (var d = 1; d <= S.day; d++) if (dayState(d) === 'full') n++;
  document.querySelector('.side-progress').innerHTML = '<strong>' + fa(n) + ' از ۱۲۰ روز کامل</strong><div class="meter"><span style="width:' + (n / 1.2) + '%"></span></div>روز فعلی: ' + fa(S.day);
  document.querySelector('.date').textContent = new Intl.DateTimeFormat('fa-IR-u-ca-persian', { weekday: 'long', day: 'numeric', month: 'long' }).format(new Date());
}
var themeBtn = document.querySelector('[data-theme-toggle]');
function isDark() { var t = document.documentElement.dataset.theme; return t ? t === 'dark' : matchMedia('(prefers-color-scheme: dark)').matches; }
function applyTheme(t) {
  document.documentElement.dataset.theme = t;
  document.querySelector('meta[name=theme-color]').content = t === 'dark' ? '#10131c' : '#f4f6fb';
  themeBtn.setAttribute('aria-label', t === 'dark' ? 'پوستهٔ روشن' : 'پوستهٔ تیره');
  themeBtn.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true">' + (t === 'dark' ? '<circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M2 12h2M20 12h2M5 5l1.500 1.500M17.500 17.500L19 19M19 5l-1.500 1.500M6.500 17.500L5 19"/>' : '<path d="M20 14.500A8 8 0 0 1 9.500 4a8 8 0 1 0 10.500 10.500z"/>') + '</svg>';
}
applyTheme(isDark() ? 'dark' : 'light');
themeBtn.addEventListener('click', function () { var t = isDark() ? 'light' : 'dark'; applyTheme(t); try { localStorage.setItem(THEME_KEY, t); } catch (e) {} });
function filter(q) {
  q = q.trim().toLowerCase();
  [].forEach.call(main.querySelectorAll('.vrow'), function (r) { r.hidden = !!q && r.dataset.q.indexOf(q) < 0; });
  [].forEach.call(main.querySelectorAll('details.week'), function (x) { var any = !!x.querySelector('.vrow:not([hidden])'); x.hidden = !!q && !any; if (q && any) x.open = true; });
}
main.addEventListener('input', function (e) { if (e.target.hasAttribute('data-search')) filter(e.target.value); });
document.addEventListener('error', function (e) { if (e.target.hasAttribute && e.target.hasAttribute('data-thumb')) e.target.remove(); }, true);

/* ---------- رویدادها ---------- */
document.querySelector('.skip').addEventListener('click', function (e) { e.preventDefault(); main.focus(); });
function ask(title, body, okLabel, extra) {
  return new Promise(function (resolve) {
    dlg.innerHTML = '<form method="dialog"><h2 id="dlg-title">' + title + '</h2><p>' + body + '</p>' + (extra || '') + '<div class="row"><button class="btn" value="no">انصراف</button><button class="btn danger" value="yes">' + okLabel + '</button></div></form>';
    dlg.returnValue = '';
    dlg.onclose = function () { resolve(dlg.returnValue === 'yes'); };
    dlg.showModal();
  });
}
main.addEventListener('change', function (e) {
  var t = e.target;
  if (t.dataset.task) { setDone(+t.dataset.d, t.dataset.task, t.checked); save(); render(true); }
  else if (t.dataset.watch) { setDone(+t.dataset.d, 'video', t.checked); save(); render(true); }
  else if (t.hasAttribute('data-budget')) { S.budget = +t.value; save(); render(true); }
  else if (t.dataset.daypick) location.hash = '#/' + t.dataset.daypick + '/' + t.value;
  else if (t.name === 'traded') document.getElementById('tradefields').hidden = t.value !== 'yes';
  else if (t.hasAttribute('data-import')) importFile(t);
});
main.addEventListener('click', function (e) {
  var b = e.target.closest('[data-act]'); if (!b) return;
  var a = b.dataset.act, d = +b.dataset.d, i = +b.dataset.i;
  if (a === 'play') {
    var vid = ALL[+b.dataset.v - 1], box = document.createElement('div'); box.className = 'hero-media';
    box.innerHTML = '<iframe title="' + esc(vid.title) + '" src="https://www.youtube-nocookie.com/embed/' + vid.id + '?rel=0" allow="encrypted-media; picture-in-picture; fullscreen" allowfullscreen referrerpolicy="strict-origin-when-cross-origin"></iframe>';
    b.replaceWith(box); box.querySelector('iframe').focus();
  }
  else if (a === 'resume') {
    var list = tasksFor(d), core = fitPlan(list), t = list.filter(function (x) { return !isDone(d, x.k) && core[x.k]; })[0];
    var draft = S.lastRoute.match(/^#\/(lesson|practice|journal)\/(\d+)/);
    var map = { lesson: 'finance', practice: 'analysis', journal: 'journal' };
    if (draft && +draft[2] === d && !isDone(d, map[draft[1]])) location.hash = S.lastRoute;
    else if (t && t.href) location.hash = t.href;
    else if (t) { var li = document.getElementById('task-' + t.k); li.scrollIntoView({ block: 'center' }); li.querySelector('input').focus(); }
  }
  else if (a === 'notrade') { var j = S.journal[d] || {}; j.traded = 'no'; j.savedAt = today(); S.journal[d] = j; setDone(d, 'journal', true); if (save()) toast('ثبت شد: روز بدون معامله.'); render(true); }
  else if (a === 'read') { setDone(d, 'finance', !isDone(d, 'finance')); save(); render(true); }
  else if (a === 'mark') { if (S.marks[d]) delete S.marks[d]; else S.marks[d] = true; save(); render(true); }
  else if (a === 'delimg') ask('حذف تصویر', 'تصویر این روز پاک شود؟', 'حذف تصویر').then(function (ok) { if (ok) imgDel(String(d)).then(function () { render(true); }); });
  else if (a === 'delrule') ask('حذف قانون', esc(S.rules[i].text), 'حذف قانون').then(function (ok) { if (ok) { S.rules.splice(i, 1); save(); render(true); } });
  else if (a === 'editrule') ask('ویرایش قانون', '', 'ذخیرهٔ تغییر', '<label class="f">متن قانون<textarea id="ruletext">' + esc(S.rules[i].text) + '</textarea></label>').then(function (ok) { var v = ok && dlg.querySelector('#ruletext').value.trim(); if (v) { S.rules[i] = { text: v, at: today() }; save(); render(true); } });
  else if (a === 'exp-json') exportJson();
  else if (a === 'exp-journal') exportCsv('journal', ['traded', 'kind', 'tasset', 'why', 'risk', 'result', 'rules', 'video', 'concept', 'minutes', 'clear', 'unclear', 'private', 'savedAt']);
  else if (a === 'exp-practice') exportCsv('practice', ['asset', 'tf', 'concept', 'main', 'alt', 'reason', 'invalid', 'link', 'notes', 'savedAt']);
  else if (a === 'wipe') ask('پاک کردن همهٔ داده‌ها', 'این کار برگشت ندارد. برای تأیید، عبارت «پاک کن» را بنویس.', 'پاک کن', '<label class="f">عبارت تأیید<input type="text" id="confirmword" autocomplete="off"></label>').then(function (ok) {
    if (!ok) return;
    if (dlg.querySelector('#confirmword').value.trim().replace(/ك/g, 'ک') !== 'پاک کن') { toast('عبارت تأیید درست نبود؛ چیزی پاک نشد.'); return; }
    imgClear().catch(function () {}).then(function () { S = blank(); try { localStorage.removeItem(KEY); localStorage.removeItem(OLD_KEY); } catch (err) {} toast('همهٔ داده‌ها پاک شد.'); location.hash = '#/today'; render(false); });
  });
});
main.addEventListener('submit', function (e) {
  var f = e.target; if (!f.dataset.form) return;
  e.preventDefault();
  var type = f.dataset.form, d = +f.dataset.d, o = {};
  new FormData(f).forEach(function (v, k) { if (typeof v === 'string') o[k] = v.trim(); });
  if (type === 'quiz') { if (o.a === undefined) return toast('اول یک گزینه را انتخاب کن.'); S.quiz[d] = +o.a; save(); render(true); }
  else if (type === 'practice') {
    var file = f.elements.img.files[0];
    if (!file && !Object.keys(o).some(function (k) { return o[k]; })) return toast('فرم خالی است؛ دست‌کم سناریوی اصلی را بنویس.');
    o.savedAt = today(); S.practice[d] = o; if (o.main) setDone(d, 'analysis', true); touch(d);
    if (!save()) return;
    var msg = o.main ? 'تحلیل ذخیره شد.' : 'پیش‌نویس ذخیره شد. با نوشتن سناریوی اصلی، کار تیک می‌خورد.';
    if (file) shrink(file).then(function (url) { return imgPut(String(d), url); }).then(function () { toast(msg + ' تصویر هم ذخیره شد.'); render(true); }).catch(function () { toast('متن ذخیره شد، ولی تصویر ذخیره نشد. فایل دیگری امتحان کن.'); });
    else { toast(msg); render(true); }
  }
  else if (type === 'journal') { o.savedAt = today(); if (o.minutes) o.minutes = toEnDigits(o.minutes); S.journal[d] = o; setDone(d, 'journal', true); if (save()) toast('ژورنال ذخیره شد.'); render(true); }
  else if (type === 'rule') { if (!o.text) return; S.rules.push({ text: o.text, at: today() }); if (save()) toast('قانون افزوده شد.'); render(true); }
  else if (type === 'final') { S.final = o; if (S.day === 120) setDone(120, 'final', true); if (save()) toast('جمع‌بندی ذخیره شد.'); render(true); }
  else if (type === 'setday') {
    var n = parseInt(toEnDigits(o.day), 10);
    if (!(n >= 1 && n <= 120)) return toast('عددی بین ۱ تا ۱۲۰ بنویس.');
    ask('تنظیم روز فعلی', 'روز فعلی ' + fa(n) + ' شود؟ درس‌ها تا این روز باز می‌شوند. نوشته‌هایت پاک نمی‌شوند.', 'تنظیم روز').then(function (ok) { if (ok) { S.day = n; delete S.dates[n]; save(); location.hash = '#/today'; } });
  }
});

/* ---------- خروجی و بازیابی ---------- */
function download(name, type, text) {
  var a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([text], { type: type })); a.download = name;
  document.body.appendChild(a); a.click(); setTimeout(function () { URL.revokeObjectURL(a.href); a.remove(); }, 1000);
}
function exportJson() {
  var images = {};
  Promise.all(Object.keys(S.practice).map(function (k) { return imgGet(k).then(function (v) { if (v) images[k] = v; }); }))
    .catch(function () { toast('تصویرها در پشتیبان نیامدند.'); })
    .then(function () { download('masir120-backup-' + today() + '.json', 'application/json', JSON.stringify({ app: 'challenge120', state: S, images: images }, null, 1)); });
}
function exportCsv(kind, cols) {
  function cell(v) { var s = String(v == null ? '' : v); if (/^[=+\-@\t\r]/.test(s)) s = "'" + s; return '"' + s.replace(/"/g, '""') + '"'; }
  var rows = [['day'].concat(cols).map(cell).join(',')];
  Object.keys(S[kind]).map(Number).sort(function (a, b) { return a - b; }).forEach(function (d) { rows.push([d].concat(cols.map(function (c) { return S[kind][d][c]; })).map(cell).join(',')); });
  download('masir120-' + kind + '-' + today() + '.csv', 'text/csv;charset=utf-8', '\ufeff' + rows.join('\r\n'));
}
function importFile(input) {
  var file = input.files[0]; if (!file) return;
  file.text().then(function (t) {
    var data = JSON.parse(t);
    if (data && data.course === 'مسیر ۱۲۰' && isObj(data.data)) data = { app: 'challenge120', state: migrate(data.data), images: {} };
    if (!data || data.app !== 'challenge120' || !isObj(data.state)) throw new Error('format');
    return ask('بازیابی پشتیبان', 'داده‌های فعلی با این فایل جایگزین شوند؟', 'جایگزین کن').then(function (ok) {
      if (!ok) return;
      S = sanitize(data.state); save();
      var imgs = isObj(data.images) ? data.images : {};
      return imgClear().then(function () { return Promise.all(Object.keys(imgs).filter(function (k) { return /^data:image\//.test(imgs[k]); }).map(function (k) { return imgPut(k, imgs[k]); })); })
        .catch(function () {}).then(function () { toast('پشتیبان بازیابی شد.'); location.hash = '#/today'; });
    });
  }).catch(function () { toast('این فایل پشتیبان معتبر این برنامه نیست.'); }).then(function () { input.value = ''; });
}

render(false);
})();
