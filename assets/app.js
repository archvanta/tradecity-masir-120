(() => {
  "use strict";
  const curriculum = Array.isArray(window.TC_CURRICULUM) ? window.TC_CURRICULUM : [];
  const playlists = Array.isArray(window.TRADECITY_PLAYLISTS) ? window.TRADECITY_PLAYLISTS : [];
  const allVideos = playlists.flatMap((list, listIndex) => (list.videos || []).map((video) => ({
    id: video.id, title: video.title, url: video.url, listTitle: list.title, listIndex
  })));
  const STORAGE_KEY = "masir120-local-v1";
  const main = document.getElementById("main-view");
  const toast = document.getElementById("toast");
  const titleNode = document.getElementById("page-title");
  const dateNode = document.getElementById("today-date");
  const titles = { landing: "مسیر ۱۲۰", dashboard: "امروز", path: "مسیر ۱۲۰ روزه", journal: "ژورنال من", resources: "منابع آموزشی", settings: "تنظیمات" };
  function localDateString(date) {
    date = date || new Date();
    return date.getFullYear() + "-" + String(date.getMonth() + 1).padStart(2, "0") + "-" + String(date.getDate()).padStart(2, "0");
  }
  function defaults() {
    return { started: false, startDate: localDateString(), activeDay: 1, view: "landing", hasSeenIntro: false, days: {}, videos: {}, journal: {}, answers: {}, quiz: {}, embedVisible: false, profile: { name: "", mode: "demo" } };
  }
  function load() {
    try { return Object.assign(defaults(), JSON.parse(localStorage.getItem(STORAGE_KEY) || "{}")); }
    catch (error) { return defaults(); }
  }
  let state = load();
  if (!state.hasSeenIntro) state.view = "landing";
  function applyLanguage() {
    document.documentElement.lang = "fa";
    document.documentElement.dir = "rtl";
    document.title = "مسیر ۱۲۰ | دفتر یادگیری مالی و ترید";
  }
  const THEME_KEY = "masir120-theme-v1";
  function applyTheme(theme) {
    const value = theme === "dark" ? "dark" : "light";
    document.documentElement.dataset.theme = value;
    try { localStorage.setItem(THEME_KEY, value); } catch (error) {}
    const button = document.querySelector(".theme-toggle");
    if (button) {
      const dark = value === "dark";
      button.setAttribute("aria-label", dark ? "تغییر به پوستهٔ روشن" : "تغییر به پوستهٔ تیره");
      button.title = dark ? "پوستهٔ روشن" : "پوستهٔ تیره";
      button.innerHTML = '<img src="assets/icons/' + (dark ? "sun" : "moon") + '.svg" alt="">';
      if (button.dataset.themeReady === "true") {
        button.classList.remove("is-changing");
        void button.offsetWidth;
        button.classList.add("is-changing");
        window.setTimeout(() => button.classList.remove("is-changing"), 520);
      }
      button.dataset.themeReady = "true";
    }
    const meta = document.querySelector('meta[name="theme-color"]');
    if (meta) meta.content = value === "dark" ? "#10131c" : "#f4f6fb";
    applyLanguage();
  }
  let savedTheme = "light";
  try { savedTheme = localStorage.getItem(THEME_KEY) || "light"; } catch (error) {}
  applyTheme(savedTheme);
  let toastTimer = 0;
  let saveTimer = 0;
  function save(show) {
    clearTimeout(saveTimer);
    saveTimer = setTimeout(() => {
      try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
        if (show) notify("تغییراتت روی همین دستگاه ذخیره شد.");
      } catch (error) {
        if (show) notify("ذخیرهٔ مرورگر در دسترس نیست؛ از خروجی پشتیبان استفاده کن.");
      }
      updateSidebar();
    }, 100);
  }
  function notify(message) {
    toast.textContent = message;
    toast.dataset.state = /در دسترس نیست|تنظیم نشده|مسیر ۱۲۰ نیست/.test(message) ? "info" : "success";
    toast.classList.add("is-visible");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => toast.classList.remove("is-visible"), 2300);
  }
  function openAccountModal() {
    if (document.querySelector(".auth-overlay")) return;
    const profileName = state.profile && state.profile.name ? state.profile.name : "";
    const overlay = document.createElement("div");
    overlay.className = "auth-overlay";

    overlay.innerHTML = '<section class="auth-dialog" role="dialog" aria-modal="true" aria-labelledby="account-title"><div class="auth-glow" aria-hidden="true"></div><button class="auth-close" type="button" data-action="close-account" aria-label="بستن پنجره">×</button><div class="auth-heading"><img src="assets/icons/masir120-mark.svg" alt=""><div><span class="eyebrow">حساب یادگیری</span><h2 id="account-title">ورود و ساخت حساب</h2></div></div><div class="auth-status"><span class="auth-status-dot"></span><div><strong>حالت دمو فعال</strong><small>پیشرفت فعلاً فقط روی همین دستگاه ذخیره می‌شود.</small></div></div><label class="auth-label" for="demo-profile-name">نام نمایشی</label><input class="input auth-name-input" id="demo-profile-name" maxlength="32" placeholder="مثلاً امین" value="' + esc(profileName) + '"><button class="btn btn-primary auth-demo-button" type="button" data-action="save-demo-account">ادامه با حساب دمو</button><button class="btn btn-quiet auth-google-button" type="button" data-action="google-signin">ورود با Gmail <span>نیازمند تنظیمات</span></button><p class="auth-note">ورود واقعی گوگل هنوز فعال نیست؛ برای آن باید پروژهٔ Supabase و OAuth گوگل تنظیم شود. با دمو می‌توانی همین حالا از برنامه استفاده کنی.</p><div class="auth-security"><span>محلی</span> بدون ارسال اطلاعات به سرویس بیرونی</div></section>';
    document.body.appendChild(overlay);
    applyLanguage();
    const input = document.getElementById("demo-profile-name");
    if (input) input.focus({ preventScroll: true });
  }
  function closeAccountModal() {
    const overlay = document.querySelector(".auth-overlay");
    if (overlay) overlay.remove();
  }
  function esc(value) {
    return String(value == null ? "" : value).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  }
  function fa(value) { return Number(value).toLocaleString("fa-IR"); }
  function formatDate(date) {
    try { return new Intl.DateTimeFormat("fa-IR-u-ca-persian", { weekday: "long", day: "numeric", month: "long" }).format(date || new Date()); }
    catch (error) { return new Intl.DateTimeFormat("fa-IR", { day: "numeric", month: "long" }).format(date || new Date()); }
  }
  function currentDay() {
    if (!state.started) return 1;
    const start = new Date(state.startDate + "T00:00:00");
    const now = new Date();
    const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    const base = new Date(start.getFullYear(), start.getMonth(), start.getDate());
    return Math.max(1, Math.min(120, Math.floor((today - base) / 86400000) + 1));
  }
  function selectedDay() { return Math.max(1, Math.min(currentDay(), Number(state.activeDay) || currentDay())); }
  function topic(day) { return curriculum.find((x) => x.day === day) || curriculum[day - 1] || null; }
  function dayState(day) {
    if (!state.days[day]) state.days[day] = { tasks: {}, complete: false };
    if (!state.days[day].tasks) state.days[day].tasks = {};
    return state.days[day];
  }
  function weekOf(day) { return Math.min(17, Math.max(1, Math.ceil(day / 7))); }
  function weekCount(week) {
    if (!allVideos.length) return 0;
    const base = Math.floor(allVideos.length / 17);
    const extra = allVideos.length % 17;
    return base + (week <= extra ? 1 : 0);
  }
  function videoOffset(week) {
    let count = 0;
    for (let i = 1; i < week; i++) count += weekCount(i);
    return count;
  }
  function videosInWeek(week) { return allVideos.slice(videoOffset(week), videoOffset(week) + weekCount(week)); }
  function videoDue(day) {
    if (day > 119) return false;
    return ((day - 1) % 7) + 1 <= weekCount(weekOf(day));
  }
  function doneDays() { return Object.values(state.days).filter((x) => x && x.complete).length; }
  function journalDays() {
    return Object.values(state.journal).filter((x) => x && (x.scenario || x.notes || x.concept || x.asset || x.timeframe || x.video || x.duration)).length;
  }
  function videoDone(week) { return videosInWeek(week).filter((x) => state.videos[x.id]).length; }
  function updateSidebar() {
    const n = doneDays();
    const pct = Math.round(n / 120 * 100);
    document.getElementById("side-progress-label").textContent = fa(n) + " از ۱۲۰ روز";
    document.getElementById("side-progress-pct").textContent = fa(pct) + "٪";
    document.getElementById("side-progress-bar").style.width = pct + "%";
    const meter = document.querySelector(".sidebar-progress .meter");
    if (meter) meter.setAttribute("aria-valuenow", String(n));
    const ring = document.querySelector(".topbar-actions .hero-progress");
    if (ring) {
      ring.title = fa(n) + " روز ثبت‌شده · " + fa(pct) + "٪";
      ring.querySelector(".progress-ring").style.background = "conic-gradient(#7672ff " + pct + "%,rgba(118,114,255,.2) 0)";
      ring.querySelector(".progress-ring-inner strong").textContent = fa(n);
    }
  }
  function nav(view) {
    if (!titles[view]) return;
    if (view !== "landing") state.hasSeenIntro = true;
    state.view = view;
    save(false);
    render();
    main.focus({ preventScroll: true });
    window.scrollTo({ top: 0, behavior: "smooth" });
  }
  function taskRow(day, key, heading, detail, time, href) {
    const link = href ? ' · <a href="' + esc(href) + '" target="_blank" rel="noopener noreferrer">تماشا در یوتیوب</a>' : "";
    const checked = Boolean(dayState(day).tasks[key]);
    const id = "task-" + day + "-" + key;
    return '<div class="task-row"><input id="' + id + '" type="checkbox" data-task-day="' + day + '" data-task-key="' + key + '"' + (checked ? " checked" : "") + '><label for="' + id + '"><strong>' + esc(heading) + '</strong><small>' + esc(detail) + link + '</small></label><span class="task-time">' + esc(time) + "</span></div>";
  }
  function weekVideosHtml(week) {
    const entries = videosInWeek(week);
    if (!entries.length) return '<div class="mini-note">فهرست ویدئوها بارگذاری نشد.</div>';
    return entries.map((video) => {
      const checked = Boolean(state.videos[video.id]);
      return '<div class="video-row"><input type="checkbox" id="video-' + esc(video.id) + '" data-video-id="' + esc(video.id) + '"' + (checked ? " checked" : "") + '><label for="video-' + esc(video.id) + '"><a href="' + esc(video.url) + '" target="_blank" rel="noopener noreferrer">' + esc(video.title) + '</a></label><small>' + (checked ? "دیده شد" : "بازکردن") + "</small></div>";
    }).join("");
  }
  function lessonMore(l) {
    const ps = l.body.map((text) => "<p>" + esc(text) + "</p>").join("");
    const sources = l.sources.map((x) => '<li><a href="' + esc(x.u) + '" target="_blank" rel="noopener noreferrer">' + esc(x.t) + "</a></li>").join("");
    return ps + '<p class="lesson-example"><strong>مثال:</strong> ' + esc(l.example) + '</p><div class="takeaway"><strong>نکتهٔ امروز:</strong> ' + esc(l.summary) + '</div><details class="lesson-more"><summary>بیشتر بخوان: کاربرد، دام رایج و تمرین</summary><p><strong>کاربرد:</strong> ' + esc(l.use) + "</p><p><strong>حواست باشد:</strong> " + esc(l.tip) + "</p><p>" + esc(l.deep) + "</p><p><strong>تمرین:</strong> " + esc(l.action) + '</p><p class="form-hint">منابع برای مطالعهٔ بیشتر</p><ul>' + sources + "</ul></details>";
  }
  function quizHtml(day, l) {
    const chosen = state.quiz[day];
    const done = chosen !== undefined;
    const options = l.options.map((text, i) => {
      const mark = !done ? "" : i === l.answer ? " is-right" : i === chosen ? " is-wrong" : "";
      const label = mark === " is-right" ? " ✓" : mark === " is-wrong" ? " ✗" : "";
      return '<button type="button" class="quiz-option' + mark + '" data-quiz-day="' + day + '" data-quiz-option="' + i + '" aria-pressed="' + (chosen === i) + '">' + esc(text) + label + "</button>";
    }).join("");
    const result = done ? '<p class="quiz-result">' + (chosen === l.answer ? "درست بود. " : "این‌بار نه. ") + esc(l.why) + "</p>" : "";
    return '<div class="quiz" id="quiz-' + day + '"><strong>' + esc(l.q) + "</strong>" + options + '<div role="status">' + result + "</div></div>";
  }
  function lessonHtml(day) {
    const item = topic(day);
    if (!item) return "";
    const answer = state.answers[day] || "";
    const more = (window.LESSONS || {})[day];
    const tag = day >= 90 ? '<span class="badge badge-warning">از روز ۹۰ به بعد · مسیر DeFi</span>' : '<span class="badge">مفهوم مالی روزانه</span>';
    return '<article class="lesson-card" aria-labelledby="lesson-title"><div class="lesson-top"><div><div class="lesson-tag">روز ' + fa(day) + " از ۱۲۰ · " + esc(item.chapterTitle) + '</div><h3 id="lesson-title">' + esc(item.title) + "</h3></div>" + tag + '</div><div class="lesson-body"><p>' + esc(item.lesson) + '</p>' + (more ? lessonMore(more) : "") + '<div class="question-box"><label for="answer-' + day + '">پرسش یادآوری · اختیاری و بدون نمره</label><div class="form-hint">' + esc(item.question) + '</div><textarea class="textarea" id="answer-' + day + '" data-answer-day="' + day + '" placeholder="اگر دوست داشتی، پاسخ کوتاهت را اینجا نگه دار…">' + esc(answer) + '</textarea></div>' + (more ? quizHtml(day, more) : "") + '</div><div class="lesson-actions"><button class="btn btn-primary" type="button" data-toggle-task="' + day + '" data-task-key="finance">' + (dayState(day).tasks.finance ? "درس امروز ثبت شد" : "درس امروز را خواندم") + '</button><button class="btn btn-quiet" type="button" data-bookmark="' + day + '">' + (state.days[day] && state.days[day].bookmarked ? "حذف نشانک" : "ذخیره برای مرور") + "</button></div></article>";
  }
  function weeklyProgressStats() {
    return Array.from({ length: 8 }, (_, index) => {
      const first = index * 7 + 1;
      const last = Math.min(120, first + 6);
      let active = 0;
      let finished = 0;
      for (let d = first; d <= last; d++) {
        const record = state.days[d];
        const journal = state.journal[d];
        const hasTask = Boolean(record && (record.complete || Object.values(record.tasks || {}).some(Boolean)));
        const hasJournal = Boolean(journal && Object.values(journal).some((value) => typeof value === "string" && value.trim()));
        if (hasTask || hasJournal) active++;
        if (record && record.complete) finished++;
      }
      return { label: "هفته " + fa(index + 1), active, finished };
    });
  }
  function progressChartMarkup(weeklyStats) {
    const chartX = (index) => Math.round(58 + index * 91.4);
    const chartY = (value) => Math.round(181 - (value / 7) * 136);
    function smoothPath(key) {
      const points = weeklyStats.map((point, index) => ({ x: chartX(index), y: chartY(point[key]) }));
      if (!points.length) return "";
      if (points.length === 1) return "M " + points[0].x + " " + points[0].y;
      const slopes = points.slice(0, -1).map((point, index) => (points[index + 1].y - point.y) / (points[index + 1].x - point.x));
      const tangents = points.map((point, index) => {
        if (index === 0) return slopes[0];
        if (index === points.length - 1) return slopes[slopes.length - 1];
        const before = slopes[index - 1];
        const after = slopes[index];
        return before * after <= 0 ? 0 : (2 * before * after) / (before + after);
      });
      return points.reduce((path, point, index) => {
        if (index === 0) return "M " + point.x + " " + point.y;
        const previous = points[index - 1];
        const dx = point.x - previous.x;
        const slope = slopes[index - 1];
        let startTangent = tangents[index - 1];
        let endTangent = tangents[index];
        if (slope === 0) {
          startTangent = 0;
          endTangent = 0;
        } else {
          const alpha = startTangent / slope;
          const beta = endTangent / slope;
          const magnitude = alpha * alpha + beta * beta;
          if (magnitude > 9) {
            const scale = 3 / Math.sqrt(magnitude);
            startTangent = scale * alpha * slope;
            endTangent = scale * beta * slope;
          }
        }
        const control1 = { x: previous.x + dx / 3, y: previous.y + startTangent * dx / 3 };
        const control2 = { x: point.x - dx / 3, y: point.y - endTangent * dx / 3 };
        return path + " C " + control1.x + " " + control1.y + ", " + control2.x + " " + control2.y + ", " + point.x + " " + point.y;
      }, "");
    }
    const activePath = smoothPath("active");
    const donePath = smoothPath("finished");
    const baselineY = chartY(0);
    const areaPath = activePath + " L " + chartX(weeklyStats.length - 1) + " " + baselineY + " L " + chartX(0) + " " + baselineY + " Z";
    const grid = [0, 2, 4, 6].map((value) => '<g class="chart-gridline"><line x1="48" y1="' + chartY(value) + '" x2="710" y2="' + chartY(value) + '"></line><text x="33" y="' + (chartY(value) + 4) + '">' + fa(value) + '</text></g>').join("");
    const xLabels = weeklyStats.map((point, index) => '<text class="chart-x-label" x="' + chartX(index) + '" y="207">' + fa(index + 1) + '</text>').join("");
    return '<svg class="progress-chart" viewBox="0 0 740 220" role="img" aria-label="نمودار منحنی هفتگی روزهای دارای ثبت و روزهای کامل‌شده"><defs><linearGradient id="chart-area-gradient" x1="0" x2="0" y1="0" y2="1"><stop offset="0%" stop-color="#625eff" stop-opacity=".2"></stop><stop offset="100%" stop-color="#625eff" stop-opacity="0"></stop></linearGradient></defs>' + grid + '<path class="chart-area" d="' + areaPath + '"></path><path class="chart-line chart-active" d="' + activePath + '"></path><path class="chart-line chart-finished" d="' + donePath + '"></path>' + weeklyStats.map((point, index) => '<circle class="chart-point chart-point-active" cx="' + chartX(index) + '" cy="' + chartY(point.active) + '" r="3.5"></circle><circle class="chart-point chart-point-finished" cx="' + chartX(index) + '" cy="' + chartY(point.finished) + '" r="3.5"></circle>').join("") + xLabels + '</svg>';
  }
  function completionButtonMarkup(complete) {
    if (!complete) return "روز را کامل علامت بزن";
    return '<svg class="success-state-icon" viewBox="0 0 24 24" aria-hidden="true"><circle class="success-state-ring" cx="12" cy="12" r="9"></circle><path class="success-state-check" d="m7.5 12.2 3 3 6-6.5"></path></svg><span>روز ثبت شد</span>';
  }
  function updateDashboardLive() {
    updateSidebar();
    if (state.view !== "dashboard") return;
    const cards = main.querySelectorAll(".dashboard-stats .stat-card strong");
    const day = selectedDay();
    const week = weekOf(day);
    const values = [fa(day) + ' <small>از ۱۲۰</small>', fa(doneDays()) + ' <small>روز</small>', fa(videoDone(week)) + ' <small>از ' + fa(weekCount(week)) + '</small>', fa(journalDays()) + ' <small>روز</small>'];
    cards.forEach((card, index) => { if (values[index]) card.innerHTML = values[index]; });
    const completionButton = main.querySelector('[data-action="complete-day"]');
    if (completionButton) {
      const complete = Boolean(dayState(day).complete);
      completionButton.innerHTML = completionButtonMarkup(complete);
      completionButton.classList.toggle("btn-light", complete);
      completionButton.classList.toggle("btn-primary", !complete);
    }
    const chartWrap = main.querySelector(".chart-wrap");
    if (chartWrap) {
      const stats = weeklyProgressStats();
      chartWrap.innerHTML = progressChartMarkup(stats) + (!stats.some((point) => point.active || point.finished) ? '<div class="chart-empty">با ثبت کارهای روزانه، روند اینجا ساخته می‌شود.</div>' : "");
    }
    applyLanguage();
  }
  function renderDashboard() {
    const day = selectedDay();
    const week = weekOf(day);
    const completed = doneDays();
    const pct = Math.round(completed / 120 * 100);
    const due = videoDue(day);
    const dayInWeek = ((day - 1) % 7) + 1;
    const today = due ? videosInWeek(week)[dayInWeek - 1] : null;
    const title = today ? "ویدئوی امروز: " + today.title : "مرور آموزش و تمرین هفتگی";
    const detail = today ? "جلسهٔ " + fa(dayInWeek) + " از " + fa(weekCount(week)) + " این هفته" : "اگر جلسه‌ای باقی مانده، جبرانش کن؛ در غیر این صورت مفهوم را مرور کن";
    const weekText = fa(videoDone(week)) + " از " + fa(weekCount(week)) + " ویدئوی این هفته";
    const ds = dayState(day);
    const intro = state.started ? "امروز روز " + fa(day) + " است؛ مسیر را با یک کار روشن ادامه بده." : "یک دورهٔ ۱۲۰روزه برای یادگیری، تمرین و ساختن روتین شخصی.";
    const dayButton = state.started ? "ادامهٔ روز " + fa(day) : "شروع روز اول";
    const dayAction = state.started ? "continue" : "start";
    const recent = [];
    Object.keys(state.days).map(Number).forEach((d) => {
      const record = state.days[d];
      if (record && record.complete) recent.push({ day: d, icon: "today.svg", title: "روز " + fa(d) + " کامل شد", detail: topic(d) ? topic(d).title : "ثبت برنامهٔ روزانه" });
    });
    Object.keys(state.journal).map(Number).forEach((d) => {
      const entry = state.journal[d] || {};
      const snippet = entry.scenario || entry.notes || entry.concept || entry.video;
      if (snippet) recent.push({ day: d, icon: "report.svg", title: "ژورنال روز " + fa(d), detail: String(snippet).slice(0, 84) });
    });
    recent.sort((a, b) => b.day - a.day);
    const recentMarkup = recent.length ? recent.slice(0, 4).map((item) => '<div class="activity-row"><span class="activity-icon"><img src="assets/icons/' + item.icon + '" alt=""></span><div><strong>' + esc(item.title) + '</strong><small>' + esc(item.detail) + '</small></div></div>').join("") : '<div class="empty-state activity-empty"><span class="empty-mark">۱</span><strong>شروع مسیر از امروز</strong><p>اولین کار یا ژورنالت که ثبت شود، اینجا می‌بینی.</p><button class="text-link" type="button" data-nav="journal">ثبت گزارش روز</button></div>';
    const weeklyStats = weeklyProgressStats();
    const chart = progressChartMarkup(weeklyStats);
    const hasChartData = weeklyStats.some((point) => point.active || point.finished);
    const defi = day >= 90 ? '<div class="callout" style="margin-top:14px"><span class="callout-mark" aria-hidden="true">۹۰</span><div><strong>مسیر DeFi از روز ۹۰</strong><p>ویدئو شروع یادگیری DeFi را از حوالی روز ۹۰ مطرح می‌کند. منابع این بخش همراه با توضیح ریسک‌ها ارائه می‌شوند.</p></div></div>' : "";
    main.innerHTML =
      `<section class="hero"><div class="hero-copy"><div class="eyebrow">${state.started ? "هفتهٔ " + fa(week) + " · روز " + fa(dayInWeek) : "شروع آرام و پیوسته"}</div><h2>${state.started ? "نظم، با قدم‌های کوچک ساخته می‌شود." : "یک مسیر روشن برای ۱۲۰ روز یادگیری."}</h2><p>${esc(intro)} مسیر اصلی شامل ویدئو، تمرین نمودار و ژورنال است؛ مفهوم مالی روزانه هم در بخش همراه قرار دارد.</p><div class="hero-actions"><button class="btn btn-primary" type="button" data-action="${dayAction}">${dayButton}</button><button class="btn btn-secondary" type="button" data-nav="path">دیدن برنامهٔ مسیر</button></div></div><div class="hero-progress"><div class="progress-ring" style="background:conic-gradient(var(--lime) ${pct}%,rgba(255,255,255,.14) 0)"><div class="progress-ring-inner"><strong>${fa(completed)}</strong><span>روز ثبت‌شده</span></div></div><small>${fa(pct)}٪ از مسیر ثبت شده</small></div></section>` +
      '<section class="grid stats-grid dashboard-stats" aria-label="خلاصهٔ پیشرفت"><article class="stat-card"><div class="stat-top"><span>روز جاری</span><span class="stat-marker"><img src="assets/icons/today.svg" alt=""></span></div><strong>' + fa(day) + ' <small>از ۱۲۰</small></strong><p>از شروع چالش</p></article><article class="stat-card"><div class="stat-top"><span>روزهای کامل‌شده</span><span class="stat-marker"><img src="assets/icons/path.svg" alt=""></span></div><strong>' + fa(completed) + ' <small>روز</small></strong><p>از ۱۲۰ روز مسیر</p></article><article class="stat-card"><div class="stat-top"><span>ویدئوهای این هفته</span><span class="stat-marker"><img src="assets/icons/video.svg" alt=""></span></div><strong>' + fa(videoDone(week)) + ' <small>از ' + fa(weekCount(week)) + '</small></strong><p>جلسه‌های ثبت‌شده</p></article><article class="stat-card"><div class="stat-top"><span>روزهای ژورنال</span><span class="stat-marker"><img src="assets/icons/report.svg" alt=""></span></div><strong>' + fa(journalDays()) + ' <small>روز</small></strong><p>یادداشت‌های شخصی</p></article></section>' +
      '<section class="panel chart-panel"><div class="panel-head"><div><h2>روند یادگیری</h2><p>روزهای دارای فعالیت و روزهای کامل‌شده در هشت هفتهٔ نخست</p></div><span class="badge badge-soft">هفته ۱ تا ۸</span></div><div class="chart-wrap">' + chart + (!hasChartData ? '<div class="chart-empty">با ثبت کارهای روزانه، روند اینجا ساخته می‌شود.</div>' : '') + '</div><div class="chart-legend"><span><i class="legend-dot legend-active"></i>روزهای دارای ثبت</span><span><i class="legend-dot legend-finished"></i>روزهای کامل‌شده</span></div></section>' +
      '<div class="dashboard-grid"><section><div class="section-head"><div><h2>برنامهٔ امروز</h2><p>کارها را می‌توانی تیک بزنی و بعداً برگردی.</p></div><span class="badge">' + weekText + '</span></div><div class="panel"><div class="panel-head"><div><h2>کارهای فعال</h2><p>تمرین آموزشی است؛ لازم نیست معاملهٔ واقعی انجام بدهی.</p></div><span class="badge badge-soft">' + (state.started ? "روز " + fa(day) : "پیش‌نمایش روز اول") + '</span></div><div class="task-list">' +
      taskRow(day, due ? "video" : "review", title, detail, due ? "۶۰–۹۰ دقیقه" : "مرور کوتاه", today && today.url) +
      taskRow(day, "chart", "تمرین تحلیل روی یک نمودار", "فقط سناریو را ثبت کن؛ بازکردن پوزیشن لازم نیست.", "حدود ۳۰ دقیقه") +
      taskRow(day, "finance", "مفهوم مالی روز", "یک مفهوم، یک مثال و یک پرسش یادآوری اختیاری", "حدود ۵–۷ دقیقه") +
      taskRow(day, "journal", "ژورنال و گزارش روز", "روز بدون معامله را هم می‌توانی ثبت کنی.", "حدود ۲۰ دقیقه") +
      '</div><div class="lesson-actions dashboard-actions"><button class="btn ' + (ds.complete ? "btn-light" : "btn-primary") + '" type="button" data-action="complete-day">' + completionButtonMarkup(ds.complete) + '</button><button class="btn btn-quiet" type="button" data-nav="journal">بازکردن ژورنال</button></div></div><div class="section-head"><div><h2>مفهوم مالی امروز</h2><p>پرسش روزانه برای یادآوری است، نه آزمون اجباری.</p></div><button class="text-link" type="button" data-nav="path">همهٔ مسیر</button></div>' + lessonHtml(day) + defi + '</section><aside><section class="panel"><div class="panel-head"><div><h2>ویدئوهای هفتهٔ ' + fa(week) + '</h2><p>از ' + fa(allVideos.length) + ' ویدئوی ثبت‌شده</p></div><span class="badge">' + weekText + '</span></div><div class="week-video-list">' + weekVideosHtml(week) + '</div><button class="text-link panel-link" type="button" data-nav="resources">مشاهدهٔ همهٔ منابع</button></section><section class="panel recent-panel"><div class="panel-head"><div><h2>فعالیت‌های اخیر</h2><p>آخرین روزهایی که ثبت کرده‌ای</p></div><button class="text-link" type="button" data-nav="journal">ژورنال</button></div><div class="activity-list">' + recentMarkup + '</div></section><div class="callout"><span class="callout-mark" aria-hidden="true">!</span><div><strong>تحلیل تمرینی با معامله فرق دارد.</strong><p>این وب‌اپ سیگنال نمی‌دهد و به صرافی یا حساب کاربری وصل نمی‌شود.</p></div></div><a class="dashboard-feature" href="https://www.youtube.com/playlist?list=PLRZx7LpGZLGnXABmisKijEhwotw2uejyn" target="_blank" rel="noopener noreferrer"><img src="assets/images/playlist-03-advanced.jpg" alt="کاور آموزش تحلیل تکنیکال ۶۰ تا ۱۰۰ از Trade City Pro"><span class="dashboard-feature-content"><small>ویدئوی منتخب · Trade City Pro</small><strong>آموزش تحلیل تکنیکال ۶۰ تا ۱۰۰</strong><em>ادامه در پلی‌لیست ↗</em></span></a></aside></div>';
    const progress = main.querySelector(".hero-progress");
    if (progress) {
      const visual = document.createElement("div");
      visual.className = "hero-visual";
      visual.innerHTML = '<img src="assets/images/challenge-120-days-youtube.jpg" alt="thumbnail اصلی چالش ۱۲۰روزهٔ Trade City Pro"><a class="hero-brand-chip" href="https://leemeenal.app/video/120-day-trading-challenge/" target="_blank" rel="noopener noreferrer">TRADE CITY PRO <span>×</span> LEEMEENAL ↗</a>';
      const topbarActions = document.querySelector(".topbar-actions");
      if (topbarActions) {
        const existingProgress = topbarActions.querySelector(".hero-progress");
        if (existingProgress) existingProgress.replaceWith(progress);
        else topbarActions.insertBefore(progress, topbarActions.firstChild);
      }
      main.querySelector(".hero").appendChild(visual);
    }
  }
  function journalPage() {
    const day = selectedDay();
    const entry = state.journal[day] || {};
    const keys = Object.keys(state.journal).map(Number).filter((d) => {
      const value = state.journal[d] || {};
      return value.scenario || value.notes || value.concept || value.asset || value.timeframe || value.video || value.duration;
    }).sort((a, b) => b - a).slice(0, 10);
    const history = keys.length ? keys.map((d) => {
      const note = state.journal[d] || {};
      const item = topic(d);
      const snippet = note.scenario || note.notes || note.concept || note.video || note.duration || "ثبت روزانه";
      return '<button class="task-row journal-history" type="button" data-open-day="' + d + '"><span class="chapter-number">' + fa(d) + '</span><span><strong>روز ' + fa(d) + " · " + esc(item ? item.title : "گزارش روز") + '</strong><small>' + esc(String(snippet).slice(0, 95)) + "</small></span></button>";
    }).join("") : '<div class="empty-state"><div class="chapter-number" style="margin:auto">ژ</div><h3>هنوز گزارشی ثبت نکرده‌ای</h3><p>ثبت معامله‌نکردن هم بخشی از ژورنال است.</p></div>';
    function field(key, label, placeholder, full, textarea) {
      const value = esc(entry[key] || "");
      const id = "journal-" + key;
      const chartReference = key === "scenario" ? '<a class="analysis-reference" href="https://www.tradingview.com/" target="_blank" rel="noopener noreferrer"><img src="assets/images/tradingview-workspace.png" alt="نمونهٔ فضای نموداری TradingView"><span><strong>نمونهٔ محیط TradingView</strong><small>برای تمرین روی نمودار؛ این وب‌اپ به TradingView وصل نیست.</small><em>بازکردن TradingView ↗</em></span></a>' : "";
      return '<div class="form-field ' + (full ? "full" : "") + '"><label for="' + id + '">' + label + "</label>" + chartReference + (textarea ?
        '<textarea class="textarea" id="' + id + '" data-journal-field="' + key + '" placeholder="' + placeholder + '">' + value + "</textarea>" :
        '<input class="input" id="' + id + '" data-journal-field="' + key + '" value="' + value + '" placeholder="' + placeholder + '">') + "</div>";
    }
    main.innerHTML = '<div class="page-intro"><div><h2>گزارش کار روزانه</h2><p>ویدئو، زمان، تحلیل و نتیجه را ثبت کن؛ داده‌ها در همین مرورگر می‌مانند.</p></div><span class="badge">' + fa(journalDays()) + " روز دارای یادداشت</span></div>" +
      '<div class="journal-grid"><section class="panel"><div class="panel-head"><div><h2>گزارش روز ' + fa(day) + '</h2><p>' + esc(topic(day) ? topic(day).title : "") + '</p></div><span class="badge badge-soft">خصوصی · محلی</span></div><div class="form-grid">' +
      field("video", "ویدئو", "عنوان یا پیوند ویدئوی امروز", true, false) +
      field("duration", "زمان", "مثلاً ۹۰ دقیقه برای آموزش و تمرین", false, false) +
      field("scenario", "تحلیل", "چه چیزی دیدی؟ سناریو و دلیلش را بنویس.", true, true) +
      field("notes", "نتیجه", "چه یاد گرفتی؟ روز بدون معامله را هم می‌توانی ثبت کنی.", true, true) +
      '<details class="journal-extra"><summary>جزئیات تکمیلی تحلیل</summary><div class="form-grid journal-extra-grid">' +
      field("asset", "دارایی یا نمودار", "مثلاً BTC یا دارایی دیگر", true, false) +
      field("timeframe", "بازهٔ زمانی", "مثلاً روزانه یا ۴ ساعته", true, false) +
      field("concept", "مفهوم تمرین‌شده", "امروز کدام ایده را بررسی کردی؟", true, false) +
      field("invalidation", "شرط بی‌اعتبارشدن تحلیل", "چه نشانه‌ای فرضیه‌ات را رد می‌کند؟", true, true) +
      '</div></details><div class="form-field full"><label class="check-line"><input type="checkbox" data-no-trade="' + day + '"' + (entry.noTrade ? " checked" : "") + '> امروز معامله‌ای انجام ندادم</label><p class="form-hint">برای تکمیل ژورنال لازم نیست معاملهٔ واقعی انجام داده باشی.</p></div></div><div class="settings-actions"><button class="btn btn-quiet" type="button" data-action="save-journal">ذخیرهٔ گزارش</button><button class="btn btn-primary" type="button" data-nav="path">یادگیری</button><button class="btn btn-quiet" type="button" data-action="export">گرفتن نسخهٔ پشتیبان</button></div></section>' +
      '<aside class="panel"><div class="panel-head"><div><h2>یادداشت‌های اخیر</h2><p>آخرین روزهایی که چیزی ثبت کرده‌ای</p></div></div><div class="task-list">' + history + "</div></aside></div>";
  }
  function resourcesPage() {
    const coverNames = ["playlist-01-youtube.jpg", "playlist-02-youtube.jpg", "playlist-03-youtube.jpg"];
    const coverTitles = ["شروع مسیر", "تحلیل تکنیکال", "مرحلهٔ پیشرفته"];
    const cards = playlists.map((list, i) => '<article class="resource-card playlist-card"><a class="playlist-cover" href="' + esc(list.url) + '" target="_blank" rel="noopener noreferrer" aria-label="بازکردن ' + esc(list.title) + '"><img src="assets/images/' + coverNames[i % coverNames.length] + '" alt="تصویر کاور پلی‌لیست ' + esc(coverTitles[i % coverTitles.length]) + '" loading="lazy"><span class="playlist-cover-title">' + esc(coverTitles[i % coverTitles.length]) + '</span><span class="playlist-play" aria-hidden="true"><img src="assets/icons/play.svg" alt=""></span></a><div class="playlist-card-copy"><div class="lesson-tag">پلی‌لیست ' + fa(i + 1) + " · " + fa((list.videos || []).length) + ' ویدئو</div><h3>' + esc(list.title.replace(/^🎓\s*/, "")) + '</h3><p>جلسه‌های این مسیر در بخش هفتگی برنامه پیگیری می‌شوند.</p><a href="' + esc(list.url) + '" target="_blank" rel="noopener noreferrer">بازکردن پلی‌لیست</a></div></article>').join("");
    const embed = state.embedVisible ? '<div class="video-frame"><iframe title="ویدئوی معرفی چالش ۱۲۰روزه" src="https://www.youtube-nocookie.com/embed/PxKafLQh3hs?rel=0" allow="accelerometer; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share" referrerpolicy="strict-origin-when-cross-origin" allowfullscreen></iframe></div>' : "";
    main.innerHTML = '<div class="page-intro"><div><h2>ویدئو، ابزار و لینک‌ها</h2><p>پیوندهای آموزشی و ابزارهایی که در مسیر یادگیری به کار می‌آیند.</p></div><span class="badge badge-soft">لینک‌های بیرونی</span></div><div class="resource-grid">' +
      '<article class="resource-card"><div class="resource-card-copy resource-main-copy"><div class="lesson-tag">منبع اصلی · Trade City Pro × لیمینال</div><h3>چالش ۱۲۰ روزه ترید از صفر تا صد از مبتدی تا پیشرفته</h3><p>ویدئوی معرفی چالش و روتین یادگیری، تمرین و ژورنال‌نویسی.</p><a class="video-cover-link" href="https://leemeenal.app/video/120-day-trading-challenge/" target="_blank" rel="noopener noreferrer"><img class="video-cover" src="assets/images/challenge-120-days-youtube.jpg" alt="thumbnail اصلی چالش ۱۲۰روزهٔ Trade City Pro"></a><div class="source-links"><button class="btn btn-light" type="button" data-action="toggle-embed">' + (state.embedVisible ? "پنهان‌کردن ویدئو" : "نمایش ویدئو") + '</button> <a href="https://www.youtube.com/watch?v=PxKafLQh3hs" target="_blank" rel="noopener noreferrer">YouTube</a> <a href="https://leemeenal.app/video/120-day-trading-challenge/" target="_blank" rel="noopener noreferrer">صفحه در لیمینال</a></div>' + embed + "</div></article>" + cards +
      '<article class="resource-card"><a class="resource-art resource-art-photo" href="https://www.youtube.com/playlist?list=PLRZx7LpGZLGnOO3BnSEqQJZlRPSWJvsca" target="_blank" rel="noopener noreferrer"><img src="assets/images/playlist-02-market.png" alt="تصویر آموزشی دربارهٔ ارز دیجیتال و دارایی‌های رمزارزی"><span>DEFI · WEB3</span></a><div class="resource-card-copy"><div class="lesson-tag">از روز ۹۰ به بعد</div><h3>آموزش DeFi</h3><p>مفاهیم غیرمتمرکز را همراه با ریسک قرارداد هوشمند، استیبل‌کوین، نگه‌داری و نقدشوندگی بررسی کن.</p><a href="https://www.youtube.com/playlist?list=PLRZx7LpGZLGnOO3BnSEqQJZlRPSWJvsca" target="_blank" rel="noopener noreferrer">بازکردن پلی‌لیست DeFi</a></div></article>' +
      '<article class="resource-card"><a class="resource-art resource-art-chart" href="https://www.tradingview.com/" target="_blank" rel="noopener noreferrer" aria-label="بازکردن TradingView"><img class="resource-chart-cover" src="assets/images/tradingview-workspace.png" alt="تصویر محیط نموداری TradingView"><span>نمونهٔ محیط تمرین</span></a><div class="resource-card-copy"><div class="lesson-tag">ابزار تمرین</div><h3>TradingView</h3><p>برای مشاهدهٔ نمودار و تمرین تحلیلی. این وب‌اپ وارد حساب تو نمی‌شود و سفارشی ثبت نمی‌کند.</p><a href="https://www.tradingview.com/" target="_blank" rel="noopener noreferrer">بازکردن TradingView</a></div></article></div>' +
      '<section class="social-section"><div class="section-head"><div><h2>شبکه‌های رسمی Trade City Pro</h2><p>ویدئوها، خبرها و مسیرهای ارتباطی مرتبط با برنامهٔ یادگیری</p></div><span class="badge badge-soft">کانال‌های رسمی</span></div><div class="social-grid">' +
      '<a class="social-card social-youtube" href="https://youtube.com/@TradeCityPro" target="_blank" rel="noopener noreferrer"><span class="social-icon"><svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3" y="5" width="18" height="14" rx="4" fill="currentColor"/><path d="m10 8.5 5.5 3.5-5.5 3.5z" fill="#fff"/></svg></span><span class="social-copy"><small>YouTube</small><strong>@TradeCityPro</strong><em>ویدئوها و آموزش‌ها ↗</em></span></a>' +
      '<a class="social-card social-instagram" href="https://instagram.com/TradeCityPro" target="_blank" rel="noopener noreferrer"><span class="social-icon"><svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3.5" y="3.5" width="17" height="17" rx="5" fill="none" stroke="currentColor" stroke-width="2"/><circle cx="12" cy="12" r="4" fill="none" stroke="currentColor" stroke-width="2"/><circle cx="17.7" cy="6.6" r="1.2" fill="currentColor"/></svg></span><span class="social-copy"><small>Instagram</small><strong>TradeCityPro</strong><em>پست‌ها و اطلاع‌رسانی ↗</em></span></a>' +
      '<a class="social-card social-telegram" href="https://t.me/tradecity_pro" target="_blank" rel="noopener noreferrer"><span class="social-icon"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="m21 4-3.1 16-6.1-4.7-3.4 3.2.6-5.7L18 6.4 7.4 12.7 3 11.2 21 4Z" fill="currentColor" stroke="currentColor" stroke-linejoin="round"/><path d="m8.9 12.8 9.2-6.4-6.3 8.9" fill="none" stroke="#fff" stroke-width="1.1" stroke-linecap="round" stroke-linejoin="round"/></svg></span><span class="social-copy"><small>Telegram</small><strong>tradecity_pro</strong><em>کانال تلگرام ↗</em></span></a>' +
      '<a class="social-card social-bot" href="https://t.me/Leemeenal_bot" target="_blank" rel="noopener noreferrer"><span class="social-icon"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8 5.5h8a3 3 0 0 1 3 3v7a3 3 0 0 1-3 3H8a3 3 0 0 1-3-3v-7a3 3 0 0 1 3-3Z" fill="none" stroke="currentColor" stroke-width="1.8"/><path d="M12 2.5v3M5 10H3.5v4H5m14-4h1.5v4H19" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/><circle cx="9" cy="11" r="1" fill="currentColor"/><circle cx="15" cy="11" r="1" fill="currentColor"/><path d="M9 14.5h6" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"/></svg></span><span class="social-copy"><small>ربات LEEMEENAL</small><strong>@Leemeenal_bot</strong><em>گفت‌وگو با ربات ↗</em></span></a>' +
      '<a class="social-card social-linktree" href="https://linktr.ee/tradecitypro" target="_blank" rel="noopener noreferrer"><span class="social-icon"><svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="5" r="2" fill="currentColor"/><circle cx="6" cy="11" r="2" fill="currentColor"/><circle cx="18" cy="11" r="2" fill="currentColor"/><circle cx="12" cy="19" r="2" fill="currentColor"/><path d="M12 7v10M7.5 9.5l3 2M16.5 9.5l-3 2" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/></svg></span><span class="social-copy"><small>همهٔ مسیرها</small><strong>Linktree</strong><em>راه‌های ارتباطی کانال ↗</em></span></a>' +
      '</div></section>' +
      '<div class="section-head"><div><h2>یادداشت دربارهٔ پیوندها</h2><p>این نسخه از فهرست عمومی پلی‌لیست‌ها snapshot گرفته است.</p></div></div><div class="callout"><span class="callout-mark" aria-hidden="true">i</span><div><strong>برنامهٔ درسی به منابع بیرونی وابسته است.</strong><p>اگر ویدئویی حذف یا جابه‌جا شد، فهرست این نسخه را می‌توان به‌روزرسانی کرد. پخش ویدئو با درخواست خودت آغاز می‌شود.</p></div></div>';
  }
  function settingsPage() {
    main.innerHTML = '<div class="page-intro"><div><h2>تنظیمات و داده‌ها</h2><p>شروع دوره و نگهداری پیشرفت را مدیریت کن.</p></div><span class="badge badge-soft">محلی</span></div><div class="settings-grid">' +
      '<section class="panel"><div class="panel-head"><div><h2>تاریخ شروع چالش</h2><p>روز جاری با توجه به تاریخ انتخابی محاسبه می‌شود.</p></div></div><div class="form-field"><label for="start-date">تاریخ شروع</label><input class="input" type="date" id="start-date" value="' + esc(state.startDate) + '"></div><p class="form-hint">تاریخ پیشنهادی ویدئو ۲۴ دسامبر ۲۰۲۶ بوده است؛ می‌توانی روز دیگری انتخاب کنی.</p><div class="settings-actions"><button class="btn btn-primary" type="button" data-action="start">' + (state.started ? "ثبت تاریخ و ادامه" : "شروع از این تاریخ") + '</button></div><hr class="divider"><div class="callout"><span class="callout-mark" aria-hidden="true">i</span><div><strong>ارسال خودکار در این نسخه فعال نیست.</strong><p>این صفحه برنامهٔ امروز را نشان می‌دهد، اما پیام روزانه بیرون از مرورگر نمی‌فرستد.</p></div></div></section>' +
      '<section class="panel"><div class="panel-head"><div><h2>پشتیبان‌گیری</h2><p>داده‌ها را بین دستگاه‌ها خودت منتقل کن.</p></div></div><p class="no-data">یادداشت‌ها و وضعیت تکمیل فقط در همین مرورگر ذخیره می‌شوند. فایل پشتیبان شامل متن ژورنال توست؛ آن را فقط در جای امن نگه دار.</p><div class="settings-actions"><button class="btn btn-light" type="button" data-action="export">دانلود پشتیبان JSON</button><button class="btn btn-quiet" type="button" data-action="import">بازیابی از فایل</button><input type="file" id="import-file" accept=".json,application/json" hidden></div><hr class="divider"><h3 style="font-size:13px">پاک‌کردن داده‌ها</h3><p class="no-data">این کار وضعیت، یادداشت‌ها و پیشرفت را از مرورگر فعلی پاک می‌کند.</p><button class="btn btn-quiet" type="button" data-action="reset">پاک‌کردن پیشرفت این مرورگر</button></section></div>';
    document.getElementById("start-date").addEventListener("change", (event) => {
      state.startDate = event.target.value || localDateString();
      save(true);
    });
  }
  function exportData() {
    const blob = new Blob([JSON.stringify({ exportDate: new Date().toISOString(), course: "مسیر ۱۲۰", data: state }, null, 2)], { type: "application/json;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = "masir120-backup-" + localDateString() + ".json";
    document.body.appendChild(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(url);
    notify("فایل پشتیبان آماده شد.");
  }
  function importData(file) {
    const reader = new FileReader();
    reader.onload = () => {
      const plain = (v) => Boolean(v) && typeof v === "object" && !Array.isArray(v);
      let data = null;
      try { data = JSON.parse(reader.result).data; } catch (error) {}
      if (!plain(data) || !plain(data.days) || !plain(data.journal)) { notify("این فایل، پشتیبان مسیر ۱۲۰ نیست."); return; }
      if (!window.confirm("اطلاعات این مرورگر با فایل پشتیبان جایگزین شود؟")) return;
      const next = Object.assign(defaults(), data);
      ["days", "videos", "journal", "answers", "quiz", "profile"].forEach((key) => { if (!plain(next[key])) next[key] = defaults()[key]; });
      ["days", "journal"].forEach((key) => Object.keys(next[key]).forEach((d) => { if (!plain(next[key][d])) delete next[key][d]; }));
      if (!/^\d{4}-\d{2}-\d{2}$/.test(next.startDate)) next.startDate = localDateString();
      next.view = "settings";
      state = next;
      save(false);
      render();
      notify("پشتیبان بازیابی شد.");
    };
    reader.readAsText(file);
  }
  function renderLanding() {
    main.innerHTML = `
      <section class="landing-hero">
        <div class="landing-copy">
          <div class="landing-overline"><span class="landing-live-dot"></span>بر پایهٔ چالش ۱۲۰روزهٔ Trade City Pro · پروژهٔ مستقل</div>
          <h2>از ویدئو تا تمرین، با یک مسیر روشن</h2>
          <p>مسیر روشن ۱۲۰روزه برای یادگیری، تمرین و ثبت پیشرفت. برنامهٔ روزانه، ویدئوهای کانال، تمرین نمودار و ژورنال شخصی را در یک فضای فارسی دنبال کن.</p>
          <div class="landing-actions">
            <button class="btn btn-primary" type="button" data-action="enter-dashboard">ورود به داشبورد</button>
            <button class="btn btn-secondary" type="button" data-nav="resources">دیدن منابع آموزشی</button>
          </div>
          <div class="landing-stats">
            <div><strong>${fa(120)}</strong><span>روز یادگیری</span></div>
            <div><strong>${fa(allVideos.length)}</strong><span>ویدئوی آموزشی</span></div>
            <div><strong>${fa(curriculum.length || 120)}</strong><span>مفهوم مالی</span></div>
          </div>
        </div>
        <div class="landing-visual">
          <div class="landing-photo-main"><img src="assets/images/challenge-120-days-youtube.jpg" alt="کاور واقعی چالش ۱۲۰روزهٔ Trade City Pro" fetchpriority="high"><span class="landing-photo-chip">TRADE CITY PRO <i>×</i> LEEMEENAL</span></div>
          <a class="landing-photo-secondary" href="https://www.youtube.com/playlist?list=PLRZx7LpGZLGnXABmisKijEhwotw2uejyn" target="_blank" rel="noopener noreferrer"><img src="assets/images/playlist-03-advanced.jpg" alt="نمونهٔ آموزش تحلیل تکنیکال ۶۰ تا ۱۰۰"><span>آموزش تحلیل تکنیکال · ۶۰ تا ۱۰۰</span></a>
          <div class="landing-day-chip"><span>۱۲۰</span><small>روز، قدم‌به‌قدم</small></div>
        </div>
      </section>
      <section class="landing-method" id="landing-method">
        <div class="landing-section-heading"><span class="landing-kicker">A CLEAR ROUTINE</span><h2>چطور در این مسیر پیش می‌روی؟</h2><p>یک برنامهٔ روشن، تمرین امن و ثبت پیشرفت در یک جا.</p></div>
        <div class="landing-feature-grid">
          <article class="landing-feature-card"><span class="landing-feature-icon"><img src="assets/icons/today.svg" alt=""></span><div class="landing-feature-number">۰۱</div><h3>برنامهٔ روزانه</h3><p>ویدئو، تمرین نمودار و یک قدم کوتاه برای امروز.</p><span class="landing-feature-line"></span></article>
          <article class="landing-feature-card"><span class="landing-feature-icon"><img src="assets/icons/chart.svg" alt=""></span><div class="landing-feature-number">۰۲</div><h3>تمرین نمودار</h3><p>سناریو را ثبت کن؛ برای یادگیری لازم نیست معاملهٔ واقعی انجام بدهی.</p><span class="landing-feature-line"></span></article>
          <article class="landing-feature-card"><span class="landing-feature-icon"><img src="assets/icons/report.svg" alt=""></span><div class="landing-feature-number">۰۳</div><h3>ژورنال شخصی</h3><p>زمان، ایده و نتیجه را در یک گزارش خصوصی نگه دار.</p><span class="landing-feature-line"></span></article>
        </div>
      </section>
      <section class="landing-course">
        <div class="landing-course-copy"><span class="landing-kicker">TRADE CITY PRO · LEARNING PATH</span><h2>مسیر یادگیری تو آماده است</h2><p>وارد امروز شو و با اولین قدم مسیرت را شروع کن. ویدئوها را ببین، تمرین‌ها را ثبت کن و روند خودت را در داشبورد دنبال کن.</p><button class="btn btn-primary" type="button" data-action="enter-dashboard">ورود به داشبورد</button></div>
        <a class="landing-course-image" href="https://www.youtube.com/playlist?list=PLRZx7LpGZLGkOkVtf9MCYyygMYQ89v6Dk" target="_blank" rel="noopener noreferrer"><img src="assets/images/playlist-01-youtube.jpg" alt="کاور واقعی پلی‌لیست شروع آموزش تحلیل تکنیکال" loading="lazy"><span>شروع از پایه · پلی‌لیست آموزشی</span></a>
      </section>`;
  }
  function render() {
    const view = titles[state.view] ? state.view : "dashboard";
    const shell = document.querySelector(".app-shell");
    if (shell) shell.classList.toggle("landing-mode", view === "landing");
    document.body.classList.toggle("landing-screen", view === "landing");
    titleNode.textContent = titles[view];
    dateNode.textContent = formatDate();
    document.querySelectorAll("[data-nav]").forEach((button) => button.classList.toggle("is-active", button.dataset.nav === view));
    if (view === "landing") renderLanding();
    else if (view === "dashboard") renderDashboard();
    else if (view === "path") renderPath();
    else if (view === "journal") journalPage();
    else if (view === "resources") resourcesPage();
    else if (view === "settings") settingsPage();
    else {
      state.view = "dashboard";
      renderDashboard();
    }
    const avatar = document.querySelector(".avatar");
    if (avatar) avatar.textContent = ((state.profile && state.profile.name) || "م").trim().charAt(0) || "م";
    updateSidebar();
    applyLanguage();
    animateView();
  }
  function animateView() {
    main.classList.add("motion-ready");
    main.classList.remove("view-enter");
    void main.offsetWidth;
    main.classList.add("view-enter");
    const items = main.querySelectorAll(".hero, .stat-card, .panel, .lesson-card, .chapter-card, .resource-card, .callout, .page-intro, .dashboard-feature, .analysis-reference, .social-card");
    items.forEach((item, index) => item.style.setProperty("--reveal-delay", Math.min(index % 5, 4) * 55 + "ms"));
    requestAnimationFrame(() => items.forEach((item) => item.classList.add("is-revealed")));
  }
  function renderPath() {
    const current = currentDay();
    const selected = selectedDay();
    const blocks = [];
    for (let chapter = 1; chapter <= 12; chapter++) {
      const first = (chapter - 1) * 10 + 1;
      const last = chapter * 10;
      const title = topic(first) ? topic(first).chapterTitle : "فصل " + fa(chapter);
      const count = Array.from({ length: 10 }, (_, i) => state.days[first + i] && state.days[first + i].complete).filter(Boolean).length;
      const currentChapter = current >= first && current <= last;
      const tiles = Array.from({ length: 10 }, (_, i) => {
        const d = first + i;
        const locked = d > current;
        const item = topic(d);
        const label = locked ? "موضوع روز آینده" : (item ? item.title : "درس");
        const done = state.days[d] && state.days[d].complete;
        const classes = "day-tile" + (locked ? " is-locked" : "") + (done ? " is-done" : "") + (d === selected ? " is-current" : "");
        const disabled = locked ? ' disabled aria-label="روز آینده"' : ' aria-label="روز ' + fa(d) + '، ' + esc(label) + '"';
        return `<button class="${classes}" type="button" data-open-day="${d}"${disabled}><span>${fa(d)}</span><small>${esc(label)}</small></button>`;
      }).join("");
      const stateLabel = currentChapter ? "فصل جاری" : fa(Math.max(0, Math.min(10, current - first + 1))) + " روز در دسترس";
      blocks.push(`<section class="chapter-card ${currentChapter ? "is-current" : ""}"><div class="chapter-number">${fa(chapter)}</div><div><h3>${esc(title)}</h3><p>روزهای ${fa(first)} تا ${fa(last)} · ${fa(count)} روز ثبت‌شده</p></div><span class="badge ${currentChapter ? "" : "badge-soft"}">${stateLabel}</span></section><div class="day-grid" aria-label="${esc(title)}">${tiles}</div>`);
    }
    main.innerHTML = `<div class="page-intro"><div><h2>مسیر ۱۲۰ روزه</h2><p>۱۲ فصل، هر فصل ۱۰ مفهوم مالی. عنوان روزهای آینده تا نوبتشان می‌رسد پنهان می‌ماند.</p></div><span class="badge">${fa(current)} از ۱۲۰ روز در دسترس</span></div><div class="callout"><span class="callout-mark" aria-hidden="true">i</span><div><strong>دو مسیر مکمل</strong><p>مسیر اصلی: آموزش فنی هفتگی، تمرین نمودار، تحلیل مکتوب و ژورنال. مسیر همراه: مفهوم مالی روزانه از متن اصلی.</p></div></div><div class="section-head"><div><h2>فصل‌ها و روزها</h2><p>برای بازکردن درس، یکی از روزهای در دسترس را انتخاب کن.</p></div></div><div class="chapter-list">${blocks.join("")}</div><section class="day-detail">${topic(selected) ? lessonHtml(selected) : ""}</section>`;
  }  document.addEventListener("click", (event) => {
    if (event.target.classList && event.target.classList.contains("auth-overlay")) { closeAccountModal(); return; }
    const navButton = event.target.closest("[data-nav]");
    if (navButton) { event.preventDefault(); nav(navButton.dataset.nav); return; }
    const openDay = event.target.closest("[data-open-day]");
    if (openDay) { state.activeDay = Number(openDay.dataset.openDay); save(false); render(); if (state.view === "path") main.querySelector(".day-detail").scrollIntoView({ behavior: "smooth", block: "start" }); return; }
    const toggle = event.target.closest("[data-toggle-task]");
    if (toggle) {
      const d = Number(toggle.dataset.toggleTask);
      const key = toggle.dataset.taskKey;
      dayState(d).tasks[key] = !dayState(d).tasks[key];
      const checkbox = document.getElementById("task-" + d + "-" + key);
      if (checkbox) checkbox.checked = dayState(d).tasks[key];
      if (key === "finance") toggle.textContent = dayState(d).tasks[key] ? "درس امروز ثبت شد" : "درس امروز را خواندم";
      save(true); updateDashboardLive(); return;
    }
    const quizButton = event.target.closest("[data-quiz-day]");
    if (quizButton) {
      const d = Number(quizButton.dataset.quizDay);
      const option = quizButton.dataset.quizOption;
      state.quiz[d] = Number(option);
      save(false);
      document.getElementById("quiz-" + d).outerHTML = quizHtml(d, window.LESSONS[d]);
      document.querySelector('[data-quiz-day="' + d + '"][data-quiz-option="' + option + '"]').focus();
      return;
    }
    const bookmark = event.target.closest("[data-bookmark]");
    if (bookmark) {
      const d = Number(bookmark.dataset.bookmark);
      dayState(d).bookmarked = !dayState(d).bookmarked;
      bookmark.textContent = dayState(d).bookmarked ? "حذف نشانک" : "ذخیره برای مرور";
      save(true); return;
    }
    const action = event.target.closest("[data-action]");
    if (!action) return;
    const name = action.dataset.action;
    if (name === "enter-dashboard") {
      state.hasSeenIntro = true;
      state.view = "dashboard";
      save(false);
      render();
      window.scrollTo({ top: 0, behavior: "smooth" });
    } else if (name === "start") {
      const input = document.getElementById("start-date");
      if (input) state.startDate = input.value || localDateString();
      state.started = true; state.activeDay = 1; state.view = "dashboard"; save(true); render();
    } else if (name === "continue") {
      state.activeDay = currentDay(); state.view = "dashboard"; save(false); render();
    } else if (name === "complete-day") {
      const d = selectedDay(); dayState(d).complete = !dayState(d).complete; save(true); updateDashboardLive();
    } else if (name === "theme") applyTheme(document.documentElement.dataset.theme === "dark" ? "light" : "dark");
    else if (name === "account") openAccountModal();
    else if (name === "close-account") closeAccountModal();
    else if (name === "save-demo-account") {
      const input = document.getElementById("demo-profile-name");
      const nameValue = input ? input.value.trim().slice(0, 32) : "";
      state.profile = { name: nameValue || "کاربر دمو", mode: "demo" };
      const avatar = document.querySelector(".avatar");
      if (avatar) avatar.textContent = state.profile.name.charAt(0);
      save(false); closeAccountModal(); notify("حساب دمو روی همین دستگاه ذخیره شد.");
    } else if (name === "google-signin") notify("ورود Gmail هنوز تنظیم نشده؛ فعلاً از حساب دمو استفاده کن.");
    else if (name === "export") exportData();
    else if (name === "import") document.getElementById("import-file").click();
    else if (name === "save-journal") { save(true); }
    else if (name === "toggle-embed") { state.embedVisible = !state.embedVisible; save(false); render(); }
    else if (name === "reset" && window.confirm("همهٔ پیشرفت و یادداشت‌های این مرورگر پاک شود؟")) {
      state = defaults();
      try { localStorage.removeItem(STORAGE_KEY); } catch (error) {}
      notify("داده‌های این مرورگر پاک شد."); render();
    }
  });
  document.addEventListener("change", (event) => {
    if (event.target.id === "import-file") {
      if (event.target.files[0]) importData(event.target.files[0]);
      event.target.value = "";
      return;
    }
    const video = event.target.closest("[data-video-id]");
    if (video) {
      state.videos[video.dataset.videoId] = video.checked;
      const status = video.closest(".video-row") && video.closest(".video-row").querySelector("small");
      if (status) status.textContent = video.checked ? "دیده شد" : "بازکردن";
      save(true); updateDashboardLive(); return;
    }
    const task = event.target.closest("[data-task-day]");
    if (task) {
      const d = Number(task.dataset.taskDay);
      const key = task.dataset.taskKey;
      dayState(d).tasks[key] = task.checked;
      const todayVideo = key === "video" && videoDue(d) ? videosInWeek(weekOf(d))[(d - 1) % 7] : null;
      if (todayVideo) {
        state.videos[todayVideo.id] = task.checked;
        const box = document.getElementById("video-" + todayVideo.id);
        if (box) { box.checked = task.checked; box.closest(".video-row").querySelector("small").textContent = task.checked ? "دیده شد" : "بازکردن"; }
      }
      const financeButton = main.querySelector('[data-toggle-task="' + d + '"][data-task-key="finance"]');
      if (key === "finance" && financeButton) financeButton.textContent = task.checked ? "درس امروز ثبت شد" : "درس امروز را خواندم";
      save(true); updateDashboardLive(); return;
    }
    const noTrade = event.target.closest("[data-no-trade]");
    if (noTrade) {
      const d = Number(noTrade.dataset.noTrade);
      if (!state.journal[d]) state.journal[d] = {};
      state.journal[d].noTrade = noTrade.checked;
      save(true);
    }
  });
  document.addEventListener("input", (event) => {
    const field = event.target.closest("[data-journal-field]");
    if (field) {
      const d = selectedDay();
      if (!state.journal[d]) state.journal[d] = {};
      state.journal[d][field.dataset.journalField] = field.value;
      save(false);
    }
    const answer = event.target.closest("[data-answer-day]");
    if (answer) { state.answers[answer.dataset.answerDay] = answer.value; save(false); }
  });
  document.addEventListener("keydown", (event) => {
    if (event.key === "Escape") closeAccountModal();
    if (event.key === "Enter" && event.target && event.target.id === "demo-profile-name") {
      const saveButton = document.querySelector('[data-action="save-demo-account"]');
      if (saveButton) saveButton.click();
    }
  });
  render();
})();




