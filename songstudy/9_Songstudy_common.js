const MyUI = (() => {

  const PAGES = [
    { key: "home", label: "홈", short: "홈", href: "9_Songstudy_home.html", icon: "home" },
    { key: "subjects", label: "과목 관리", short: "과목", href: "9_Songstudy_subjects.html", icon: "book" },
    { key: "planner", label: "주간 플래너", short: "플래너", href: "9_Songstudy_weekly.html", icon: "calendar" },
    { key: "timer", label: "타이머", short: "타이머", href: "9_Songstudy_timer.html", icon: "clock" },
    { key: "report", label: "통계 리포트", short: "리포트", href: "9_Songstudy_report.html", icon: "chart" },
  ];

  const ICONS = {
    pen: '<path d="M4 20h4L19 9a2.8 2.8 0 0 0-4-4L4 16v4z"/><path d="M13.5 6.5l4 4"/>',
    home: '<path d="M4 11l8-7 8 7v9a1 1 0 0 1-1 1h-5v-6h-4v6H5a1 1 0 0 1-1-1z"/>',
    book: '<path d="M5 4h11a3 3 0 0 1 3 3v13H8a3 3 0 0 1-3-3z"/><path d="M5 17a3 3 0 0 1 3-3h11"/>',
    calendar: '<rect x="4" y="5" width="16" height="15" rx="2"/><path d="M4 10h16M9 3v4M15 3v4"/>',
    "calendar-plus": '<rect x="4" y="5" width="16" height="15" rx="2"/><path d="M4 10h16M9 3v4M15 3v4M12 13v5M9.5 15.5h5"/>',
    clock: '<circle cx="12" cy="13" r="8"/><path d="M12 9v4l3 2M9 2h6"/>',
    chart: '<path d="M4 20h16"/><rect x="6" y="11" width="3" height="6"/><rect x="11" y="6" width="3" height="11"/><rect x="16" y="13" width="3" height="4"/>',
    plus: '<path d="M12 5v14M5 12h14"/>',
    edit: '<path d="M4 20h4L19 9a2.8 2.8 0 0 0-4-4L4 16v4z"/>',
    trash: '<path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13"/>',
    x: '<path d="M6 6l12 12M18 6L6 18"/>',
    check: '<path d="M5 12.5l4.5 4.5L19 7.5"/>',
    "chevron-right": '<path d="M9 5l7 7-7 7"/>',
    undo: '<path d="M9 14L4 9l5-5"/><path d="M4 9h10.5a5.5 5.5 0 0 1 0 11H11"/>',
    star: '<path d="M12 3.5l2.6 5.3 5.9.9-4.3 4.1 1 5.8-5.2-2.7-5.2 2.7 1-5.8-4.3-4.1 5.9-.9z"/>',
    heart: '<path d="M12 20s-7-4.4-7-10a4 4 0 0 1 7-2.6A4 4 0 0 1 19 10c0 5.6-7 10-7 10z"/>',
  };

  function injectSprite() {
    if (document.getElementById("ms-icons")) return;
    const symbols = Object.entries(ICONS)
      .map(([name, body]) => `<symbol id="i-${name}" viewBox="0 0 24 24">${body}</symbol>`)
      .join("");
    document.body.insertAdjacentHTML(
      "afterbegin",
      `<svg id="ms-icons" xmlns="http://www.w3.org/2000/svg" hidden aria-hidden="true">${symbols}</svg>`
    );
  }

  const icon = (name) => `<svg class="icon" aria-hidden="true"><use href="#i-${name}"></use></svg>`;

  function renderNav() {
    const header = document.querySelector("[data-nav]");
    if (!header) return;
    const current = document.body.dataset.page;
    const tabs = PAGES.map((p) => `
      <a class="tab" href="${p.href}" ${p.key === current ? 'aria-current="page"' : ""}>
        ${icon(p.icon)}
        <span class="tab-label">${p.label}</span>
        <span class="tab-short" aria-hidden="true">${p.short}</span>
      </a>`).join("");
    header.innerHTML = `
      <a class="brand" href="${PAGES[0].href}">
        <img class="brand-logo" src="../images/9_Songstudy_logo.png" alt="Songtudy 홈" width="640" height="255">
      </a>
      <nav class="tab-nav" aria-label="주요 메뉴">${tabs}</nav>`;
  }

  function renderAddrBar() {
    const bar = document.querySelector("[data-addr-bar]");
    if (!bar) return;

    const page = PAGES.find((p) => p.key === document.body.dataset.page);
    const path = document.body.dataset.addr || (page ? page.label.replace(/\s/g, "") : "");
    bar.setAttribute("aria-hidden", "true");

    bar.innerHTML = `<span class="addr">${icon("heart")}<span>songtudy/<strong data-addr-current>${escapeHTML(path)}</strong></span></span>`;
  }

  function renderFooter() {
    const footer = document.querySelector("[data-footer]");
    if (!footer) return;
    if (footer.dataset.footer !== "full") {
      footer.insertAdjacentHTML("afterbegin", "<p>Songtudy · 웹프로그래밍 기말 프로젝트 · 김규린 김민서 이예랑</p>");
      return;
    }
    footer.innerHTML = `
      <div class="footer-inner">
        <div class="footer-main">
          <a class="footer-brand" href="${PAGES[0].href}" aria-label="Songtudy 홈">
            <img src="../images/9_Songstudy_logo.png" alt="Songtudy" width="640" height="255" loading="lazy">
          </a>
          <div class="footer-about">
            <p class="footer-description">과목별 일정과 공부 기록을 함께 관리하는<br>대학생을 위한 학습 플래너입니다.</p>
          </div>
          <div class="footer-team">
            <h2 class="footer-heading">Team Songtudy</h2>
            <p class="footer-members">김규린 · 김민서 · 이예랑</p>
            <p class="footer-description">숙명여자대학교<br>웹프로그래밍 기말 프로젝트</p>
          </div>
          <div class="footer-contact">
            <h2 class="footer-heading">문의하기</h2>
            <a href="mailto:songtudy@gmail.com">songtudy@gmail.com</a>
          </div>
        </div>
        <div class="footer-bottom">
          <p>© ${new Date().getFullYear()} Songtudy</p>
          <a class="footer-top" href="#">맨 위로</a>
        </div>
      </div>`;
  }

  function setAddr(text) {
    const el = document.querySelector("[data-addr-current]");
    if (el) el.textContent = text;
  }

  function escapeHTML(str) {
    return String(str).replace(/[&<>"']/g, (ch) => ({
      "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;",
    }[ch]));
  }

  // 홈과 같은 목록 디자인을 사용하면서 기존 select의 값과 change 이벤트를 유지합니다.
  const selectControls = new Map();

  function closeSelect(select, restoreFocus = false) {
    const control = selectControls.get(select);
    if (!control) return;
    control.menu.hidden = true;
    control.trigger.setAttribute("aria-expanded", "false");
    control.wrap.classList.remove("is-open");
    if (restoreFocus && !control.trigger.disabled) control.trigger.focus({ preventScroll: true });
  }

  function focusSelectOption(select, value) {
    const control = selectControls.get(select);
    const options = Array.from(control.list.querySelectorAll("button:not(:disabled)"));
    const target = options.find((option) => option.dataset.value === value) || options[0];
    options.forEach((option) => { option.tabIndex = option === target ? 0 : -1; });
    if (target) { target.focus({ preventScroll: true }); target.scrollIntoView({ block: "nearest" }); }
  }

  function syncSelect(select) {
    const control = selectControls.get(select);
    if (!control) return;
    const options = Array.from(select.options);
    control.trigger.disabled = select.disabled || !options.length;
    control.trigger.title = select.title || "";
    if (control.trigger.disabled) closeSelect(select);
    control.value.textContent = select.selectedOptions[0]?.textContent || options[0]?.textContent || "";
    const signature = JSON.stringify([options.map((option) => [option.value, option.textContent, option.disabled]), select.value]);
    if (control.signature === signature) return;
    control.signature = signature;
    const focusedValue = control.list.contains(document.activeElement) ? document.activeElement.dataset.value : undefined;
    control.list.innerHTML = options.map((option) => `<button class="site-select-option" type="button" role="option" data-value="${escapeHTML(option.value)}" aria-selected="${option.value === select.value}" tabindex="${option.value === select.value ? 0 : -1}"${option.disabled ? " disabled" : ""}>${escapeHTML(option.textContent)}</button>`).join("");
    if (focusedValue !== undefined && !control.menu.hidden) focusSelectOption(select, focusedValue);
  }

  function openSelect(select) {
    syncSelect(select);
    const control = selectControls.get(select);
    if (control.trigger.disabled) return;
    selectControls.forEach((_, other) => { if (other !== select) closeSelect(other); });
    const bounds = control.trigger.getBoundingClientRect();
    const container = control.trigger.closest("dialog, .timer-paper");
    const edge = container?.getBoundingClientRect();
    const below = Math.min(innerHeight, edge?.bottom ?? innerHeight) - bounds.bottom - 16;
    const above = bounds.top - Math.max(0, edge?.top ?? 0) - 16;
    const placeAbove = below < 180 && above > below;
    control.menu.classList.toggle("is-above", placeAbove);
    control.list.style.maxHeight = `${Math.max(40, Math.min(280, (placeAbove ? above : below) - 26))}px`;
    control.menu.hidden = false;
    control.wrap.classList.add("is-open");
    control.trigger.setAttribute("aria-expanded", "true");
    focusSelectOption(select, select.value);
  }

  function enhanceSelect(select) {
    if (selectControls.has(select)) return;
    const id = select.id;
    const label = select.getAttribute("aria-labelledby");
    const wrap = document.createElement("div");
    wrap.className = "site-select";
    select.before(wrap);
    wrap.append(select);
    select.hidden = true;
    select.tabIndex = -1;
    wrap.insertAdjacentHTML("beforeend", `<button class="site-select-trigger" id="${id}Trigger" type="button" aria-haspopup="listbox" aria-expanded="false" aria-controls="${id}Options"${label ? ` aria-labelledby="${label} ${id}Value"` : ` aria-label="${escapeHTML(select.getAttribute("aria-label") || "선택")}"`}><span id="${id}Value"></span><span class="site-select-chevron" aria-hidden="true"></span></button><div class="site-select-menu" hidden><div class="site-select-options" id="${id}Options" role="listbox"${label ? ` aria-labelledby="${label}"` : ' aria-label="선택 목록"'}></div></div>`);
    const control = { wrap, trigger: wrap.querySelector(".site-select-trigger"), value: wrap.querySelector(`#${id}Value`), menu: wrap.querySelector(".site-select-menu"), list: wrap.querySelector(".site-select-options"), signature: "" };
    selectControls.set(select, control);
    control.trigger.addEventListener("click", () => control.menu.hidden ? openSelect(select) : closeSelect(select, true));
    control.trigger.addEventListener("keydown", (event) => {
      if (["ArrowDown", "ArrowUp"].includes(event.key)) { event.preventDefault(); openSelect(select); }
    });
    control.list.addEventListener("click", (event) => {
      const option = event.target.closest("[data-value]");
      if (!option || option.disabled) return;
      select.value = option.dataset.value;
      closeSelect(select, true);
      select.dispatchEvent(new Event("change", { bubbles: true }));
    });
    control.list.addEventListener("keydown", (event) => {
      const options = Array.from(control.list.querySelectorAll("button:not(:disabled)"));
      const index = options.indexOf(event.target.closest("[data-value]"));
      const next = event.key === "ArrowDown" ? Math.min(index + 1, options.length - 1) : event.key === "ArrowUp" ? Math.max(0, index - 1) : event.key === "Home" ? 0 : event.key === "End" ? options.length - 1 : -1;
      if (next >= 0) { event.preventDefault(); focusSelectOption(select, options[next].dataset.value); }
    });
    wrap.addEventListener("focusout", () => requestAnimationFrame(() => { if (!wrap.contains(document.activeElement)) closeSelect(select); }));
    select.addEventListener("change", () => syncSelect(select));
    select.form?.addEventListener("reset", () => setTimeout(() => syncSelect(select)));
    syncSelect(select);
  }

  document.addEventListener("pointerdown", (event) => {
    selectControls.forEach((control, select) => { if (!control.wrap.contains(event.target)) closeSelect(select); });
  });
  document.addEventListener("keydown", (event) => {
    if (event.key !== "Escape") return;
    selectControls.forEach((control, select) => { if (!control.menu.hidden) { event.preventDefault(); closeSelect(select, true); } });
  });

  let toastEl;
  let toastTimer;
  let toastDuration = 0;

  function startToastTimer() {
    clearTimeout(toastTimer);
    toastTimer = setTimeout(hideToast, toastDuration);
  }

  function pauseToastTimer() {
    clearTimeout(toastTimer);
  }

  function toast(message, { actionLabel, onAction } = {}) {
    if (!toastEl) {
      toastEl = document.createElement("div");
      toastEl.className = "toast";
      toastEl.setAttribute("role", "status");
      toastEl.innerHTML = `<span class="toast-icon" aria-hidden="true">${icon("check")}</span><span class="toast-msg"></span><button class="toast-action" type="button" hidden></button>`;
      document.body.append(toastEl);

      toastEl.addEventListener("mouseenter", pauseToastTimer);
      toastEl.addEventListener("mouseleave", startToastTimer);
      toastEl.addEventListener("focusin", pauseToastTimer);
      toastEl.addEventListener("focusout", startToastTimer);
    }
    const btn = toastEl.querySelector(".toast-action");
    toastEl.querySelector(".toast-msg").textContent = message;

    btn.hidden = !actionLabel;
    btn.onclick = null;
    if (actionLabel) {

      btn.innerHTML = `${/되돌리기/.test(actionLabel) ? icon("undo") : ""}<span>${escapeHTML(actionLabel)}</span>`;
      btn.onclick = () => {
        hideToast();
        onAction();
      };
    }

    toastEl.classList.remove("is-show");
    void toastEl.offsetWidth;
    toastEl.classList.add("is-show");
    toastDuration = actionLabel ? 9000 : 2500;
    startToastTimer();
  }

  function hideToast() {
    clearTimeout(toastTimer);
    toastEl?.classList.remove("is-show");
  }

  function syncDate(input) {
    input.parentElement.classList.toggle("is-empty", !input.value);
    const toggle = input.parentElement.querySelector(".cal-toggle");
    if (toggle) toggle.disabled = input.disabled;
    if (input.disabled && openCal?.input === input) closeCalendar();
  }

  let openCal = null;

  function dateKey(d) {
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
  }

  function renderCalendar(cal) {
    const year = cal.month.getFullYear();
    const month = cal.month.getMonth();
    cal.title.textContent = `${year}년 ${month + 1}월`;
    const first = new Date(year, month, 1);
    const today = dateKey(new Date());
    cal.grid.innerHTML = Array.from({ length: 42 }, (_, i) => {
      const d = new Date(year, month, 1 - first.getDay() + i);
      const key = dateKey(d);
      const selected = key === cal.input.value;
      const cls = ["cal-day", d.getMonth() !== month && "is-other", key === today && "is-today", selected && "is-selected"].filter(Boolean).join(" ");
      return `<button class="${cls}" type="button" data-day="${key}" aria-label="${d.getMonth() + 1}월 ${d.getDate()}일"${selected ? ' aria-pressed="true"' : ""}>${d.getDate()}</button>`;
    }).join("");
  }

  function closeCalendar() {
    if (!openCal) return;
    openCal.pop.hidden = true;
    openCal.toggle.setAttribute("aria-expanded", "false");
    openCal = null;
  }

  function openCalendar(cal) {
    if (cal.input.disabled) return;
    closeCalendar();
    const base = cal.input.value ? new Date(`${cal.input.value}T00:00`) : new Date();
    cal.month = new Date(base.getFullYear(), base.getMonth(), 1);
    renderCalendar(cal);
    cal.pop.hidden = false;
    cal.toggle.setAttribute("aria-expanded", "true");
    openCal = cal;
    placeCalendar(cal);
  }

  function placeCalendar(cal) {
    const r = cal.input.getBoundingClientRect();
    const { offsetWidth: w, offsetHeight: h } = cal.pop;
    const fitsBelow = window.innerHeight - r.bottom >= h + 12;
    const top = fitsBelow || r.top < h + 12 ? r.bottom + 6 : r.top - h - 6;
    const left = Math.min(r.left, window.innerWidth - w - 8);
    cal.pop.style.top = `${Math.max(8, top)}px`;
    cal.pop.style.left = `${Math.max(8, left)}px`;
  }

  function pickDate(cal, key) {
    cal.input.value = key;
    cal.input.dispatchEvent(new Event("input", { bubbles: true }));
    cal.input.dispatchEvent(new Event("change", { bubbles: true }));
    closeCalendar();
    cal.input.focus();
  }

  function attachCalendar(input, wrap) {
    const label = input.dataset.calLabel || "날짜";
    const toggle = document.createElement("button");
    toggle.type = "button";
    toggle.className = "cal-toggle";
    toggle.setAttribute("aria-label", `${label} 달력 열기`);
    toggle.setAttribute("aria-expanded", "false");
    toggle.innerHTML = icon("calendar");
    const pop = document.createElement("div");
    pop.className = "cal-pop";
    pop.hidden = true;
    pop.setAttribute("role", "dialog");
    pop.setAttribute("aria-label", `${label} 선택`);
    pop.innerHTML = `
      <div class="cal-head">
        <button class="cal-shift is-prev" type="button" data-shift="-1" aria-label="이전 달">${icon("chevron-right")}</button>
        <strong class="cal-title"></strong>
        <button class="cal-shift" type="button" data-shift="1" aria-label="다음 달">${icon("chevron-right")}</button>
      </div>
      <div class="cal-weekdays" aria-hidden="true">${["일", "월", "화", "수", "목", "금", "토"].map((d) => `<span>${d}</span>`).join("")}</div>
      <div class="cal-grid"></div>
      <button class="cal-today" type="button" data-today>오늘 선택</button>`;
    wrap.append(toggle, pop);
    const cal = { input, toggle, pop, title: pop.querySelector(".cal-title"), grid: pop.querySelector(".cal-grid"), month: new Date() };
    if (input.id) toggle.setAttribute("aria-controls", (pop.id = `${input.id}Cal`));

    toggle.addEventListener("click", () => (openCal === cal ? closeCalendar() : openCalendar(cal)));
    input.addEventListener("click", (e) => {
      e.preventDefault();
      if (openCal !== cal) openCalendar(cal);
    });
    input.addEventListener("keydown", (e) => {
      if (e.key === "Enter" || e.key === " ") {
        e.preventDefault();
        openCalendar(cal);
      }
    });
    pop.addEventListener("click", (e) => {
      const shift = e.target.closest("[data-shift]");
      if (shift) {
        cal.month = new Date(cal.month.getFullYear(), cal.month.getMonth() + Number(shift.dataset.shift), 1);
        renderCalendar(cal);
        return;
      }
      const day = e.target.closest("[data-day]");
      if (day) return pickDate(cal, day.dataset.day);
      if (e.target.closest("[data-today]")) pickDate(cal, dateKey(new Date()));
    });
  }

  document.addEventListener("click", (e) => {
    if (openCal && !openCal.input.parentElement.contains(e.target)) closeCalendar();
  });
  window.addEventListener("resize", () => openCal && placeCalendar(openCal));
  document.addEventListener("scroll", () => openCal && placeCalendar(openCal), true);
  document.addEventListener("keydown", (e) => {
    if (e.key !== "Escape" || !openCal) return;
    e.preventDefault();
    const { toggle } = openCal;
    closeCalendar();
    toggle.focus();
  }, true);

  function enhanceDate(input) {
    if (input.dataset.enhanced) return;
    input.dataset.enhanced = "true";
    const wrap = document.createElement("span");
    wrap.className = "date-input";
    input.before(wrap);
    wrap.append(input);
    if (input.dataset.placeholder) {
      const ph = document.createElement("span");
      ph.className = "date-ph";
      ph.setAttribute("aria-hidden", "true");
      ph.textContent = input.dataset.placeholder;
      wrap.append(ph);
    } else {
      wrap.classList.add("no-ph");
    }
    attachCalendar(input, wrap);
    ["input", "change"].forEach((type) => input.addEventListener(type, () => syncDate(input)));
    input.form?.addEventListener("reset", () => setTimeout(() => syncDate(input)));
    syncDate(input);
  }

  function enhanceDates(root = document) {
    root.querySelectorAll('input[type="date"]').forEach(enhanceDate);
  }

  injectSprite();
  renderNav();
  renderAddrBar();
  renderFooter();
  enhanceDates();
  document.querySelectorAll("select[data-custom-select]").forEach(enhanceSelect);

  return { PAGES, icon, escapeHTML, toast, setAddr, enhanceDates, syncDate, syncSelect };
})();

const Songstudy = (() => {
  const KEYS = {
    subjects: "songstudy.subjects",
    tasks: "songstudy.tasks",
  };

  const SEED_URL = new URL("9_Songstudy_data.json", document.currentScript.src).href;
  let initPromise = null;

  const CATEGORIES = [
    { key: "assignment", label: "과제" },
    { key: "midterm", label: "중간고사 준비" },
    { key: "final", label: "기말고사 준비" },
  ];

  const EXAM_KEYWORD = { midterm: "중간", final: "기말" };

  const COLORS = [
    { hex: "#e5508c", name: "체리" },
    { hex: "#f08a74", name: "피치" },
    { hex: "#e8b23a", name: "버터" },
    { hex: "#5fb89a", name: "민트" },
    { hex: "#5ba7d9", name: "하늘" },
    { hex: "#a58bd6", name: "라벤더" },
    { hex: "#b98a74", name: "코코아" },
    { hex: "#8e8790", name: "그레이" },
  ];

  function read(key) {
    try {
      const raw = localStorage.getItem(key);
      return raw ? JSON.parse(raw) : null;
    } catch (err) {
      console.warn("localStorage 읽기 실패:", key, err);
      return null;
    }
  }

  function write(key, value) {
    localStorage.setItem(key, JSON.stringify(value));
  }

  async function loadSeed() {
    const res = await fetch(SEED_URL);
    if (!res.ok) throw new Error(`기본 데이터 불러오기 실패 (${res.status})`);
    const data = await res.json();
    if (!Array.isArray(data.subjects) || !Array.isArray(data.tasks)) {
      throw new Error("기본 데이터에 subjects와 tasks 배열이 필요합니다.");
    }
    return data;
  }

  function saveSeed(data) {
    write(KEYS.subjects, data.subjects);
    write(KEYS.tasks, data.tasks);
  }

  function init() {
    if (Array.isArray(read(KEYS.subjects)) && Array.isArray(read(KEYS.tasks))) {
      return Promise.resolve();
    }
    if (!initPromise) {
      initPromise = loadSeed().then(saveSeed).finally(() => { initPromise = null; });
    }
    return initPromise;
  }

  async function reset() {
    const data = await loadSeed();
    saveSeed(data);
  }

  const getSubjects = () => read(KEYS.subjects) || [];
  const getTasks = () => read(KEYS.tasks) || [];
  const saveSubjects = (list) => write(KEYS.subjects, list);
  const saveTasks = (list) => write(KEYS.tasks, list);

  const getSubject = (id) => getSubjects().find((s) => s.id === id) || null;
  const getTasksOf = (subjectId) => getTasks().filter((t) => t.subjectId === subjectId);

  function setTaskDone(id, done) {
    if (typeof done !== "boolean") throw new TypeError("완료 상태는 true 또는 false여야 합니다.");
    const tasks = getTasks();
    const task = tasks.find((item) => item.id === id);
    if (!task) return null;
    task.done = done;
    saveTasks(tasks);
    return task;
  }

  function uid(prefix) {
    return `${prefix}${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`;
  }

  function startOfToday() {
    const now = new Date();
    return new Date(now.getFullYear(), now.getMonth(), now.getDate());
  }

  function parseDate(str) {
    if (typeof str !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(str)) {
      throw new RangeError("날짜는 YYYY-MM-DD 형식이어야 합니다.");
    }
    const [y, m, d] = str.split("-").map(Number);
    const date = new Date(y, m - 1, d);
    if (date.getFullYear() !== y || date.getMonth() !== m - 1 || date.getDate() !== d) {
      throw new RangeError("실제로 존재하는 날짜를 입력해 주세요.");
    }
    return date;
  }

  function dateKey(date) {
    return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
  }

  function getTasksInRange(startDate, endDate) {
    parseDate(startDate);
    parseDate(endDate);
    if (startDate > endDate) throw new RangeError("시작일은 종료일보다 늦을 수 없습니다.");
    return getTasks()
      .filter((task) => task.dueDate && task.dueDate >= startDate && task.dueDate <= endDate)
      .sort((a, b) => a.dueDate.localeCompare(b.dueDate) || a.title.localeCompare(b.title, "ko"));
  }

  const getUnscheduledTasks = () => getTasks().filter((task) => !task.dueDate);

  function getWeek(dateStr = dateKey(startOfToday())) {
    const monday = parseDate(dateStr);
    monday.setDate(monday.getDate() - (monday.getDay() + 6) % 7);
    const sunday = new Date(monday);
    sunday.setDate(sunday.getDate() + 6);
    const startDate = dateKey(monday);
    const endDate = dateKey(sunday);
    const tasks = getTasksInRange(startDate, endDate);
    const days = Array.from({ length: 7 }, (_, offset) => {
      const date = new Date(monday);
      date.setDate(date.getDate() + offset);
      const key = dateKey(date);
      return { date: key, tasks: tasks.filter((task) => task.dueDate === key) };
    });
    return { startDate, endDate, days };
  }

  function dday(dateStr) {
    const diff = Math.round((parseDate(dateStr) - startOfToday()) / 86400000);
    let label = "D-DAY";
    if (diff > 0) label = `D-${diff}`;
    if (diff < 0) label = `D+${-diff}`;
    let className = "badge";
    if (diff >= 0 && diff <= 3) className += " dday-soon";
    if (diff < 0) className += " dday-past";
    return { diff, label, className };
  }

  function formatDate(dateStr, withDay = true) {
    const d = parseDate(dateStr);
    const days = ["일", "월", "화", "수", "목", "금", "토"];
    const base = `${d.getMonth() + 1}월 ${d.getDate()}일`;
    return withDay ? `${base} (${days[d.getDay()]})` : base;
  }

  function nextExam(subject) {
    return subject.exams
      .filter((e) => e.date)
      .map((e) => ({ ...e, dd: dday(e.date) }))
      .filter((e) => e.dd.diff >= 0)
      .sort((a, b) => a.dd.diff - b.dd.diff)[0] || null;
  }

  function ensureCategories(subjectId) {
    const subjects = getSubjects();
    const subject = subjects.find((s) => s.id === subjectId);
    if (!subject) return null;
    let changed = false;

    if (!Array.isArray(subject.categories)) {
      const used = new Set(getTasksOf(subjectId).map((t) => t.category));
      subject.categories = CATEGORIES
        .filter((c) => c.key === "assignment" || used.has(c.key))
        .map((c) => ({ id: c.key, name: c.label }));
      changed = true;
    }

    subject.exams.forEach((exam) => {
      if (exam.catId !== undefined) return;
      const legacyKey = Object.keys(EXAM_KEYWORD).find((k) => exam.name.includes(EXAM_KEYWORD[k]));
      let cat = subject.categories.find((c) => c.id === legacyKey);
      if (!cat) {
        cat = { id: uid("c"), name: `${exam.name} 준비` };
        subject.categories.push(cat);
      }
      exam.catId = cat.id;
      changed = true;
    });

    if (changed) saveSubjects(subjects);
    return subject;
  }

  function categoryName(subject, catId) {
    const cat = (subject.categories || []).find((c) => c.id === catId)
             || CATEGORIES.find((c) => c.key === catId);
    return cat ? (cat.name || cat.label) : "";
  }

  function progress(tasks) {
    const done = tasks.filter((t) => t.done).length;
    const total = tasks.length;
    return { done, total, left: total - done, percent: total ? Math.round((done / total) * 100) : 0 };
  }

  return {
    KEYS, CATEGORIES, COLORS,
    init, reset,
    getSubjects, getTasks, saveSubjects, saveTasks, getSubject, getTasksOf, setTaskDone,
    getTasksInRange, getUnscheduledTasks, getWeek,
    uid, dday, formatDate, nextExam, progress,
    ensureCategories, categoryName,
  };
})();
