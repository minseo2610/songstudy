(() => {
  const PREF_KEY = "songstudy.planner.preferences";
  const NOTE_KEY = "songstudy.planner.notes";
  const esc = MyUI.escapeHTML;
  const $ = (id) => document.getElementById(id);
  const els = {
    app: $("weeklyApp"),
    loading: $("loading"),
    error: $("loadError"),
    title: $("weekTitle"),
    month: $("weekMonth"),
    grid: $("weekGrid"),
    thisWeek: $("thisWeekBtn"),
    calendar: $("calendarGrid"),
    calendarTitle: $("calendarTitle"),
    filters: $("subjectFilters"),
    progress: $("weekProgress"),
    progressText: $("progressText"),
    undated: $("undatedList"),
    undatedCount: $("undatedCount"),
    dialog: $("taskDialog"),
    form: $("taskForm"),
    formTitle: $("taskDialogTitle"),
    subject: $("taskSubject"),
    taskTitle: $("taskTitleInput"),
    due: $("taskDueDate"),
    noDue: $("noDueDate"),
    formError: $("taskError"),
    customDue: $("customDueDate"),
    datePicker: $("dueDateCalendar"),
    datePickerGrid: $("datePickerGrid"),
    datePickerTitle: $("datePickerTitle"),
    datePickerToggle: document.querySelector(".date-picker-toggle"),
  };
  let editingId = null;
  let opener = null;
  let ready = false;
  let selectedDay = null;
  let selectedTaskId = null;
  let datePickerMonth = new Date(new Date().getFullYear(), new Date().getMonth(), 1);

  function readJSON(key, fallback) {
    try {
      return JSON.parse(localStorage.getItem(key)) ?? fallback;
    } catch {
      return fallback;
    }
  }

  function dateKey(date) {
    const month = String(date.getMonth() + 1).padStart(2, "0");
    const day = String(date.getDate()).padStart(2, "0");
    return `${date.getFullYear()}-${month}-${day}`;
  }

  function toDate(key) {
    const [year, month, day] = key.split("-").map(Number);
    return new Date(year, month - 1, day);
  }

  function validDate(key) {
    if (typeof key !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(key)) return false;
    return dateKey(toDate(key)) === key;
  }

  function renderDatePicker() {
    const year = datePickerMonth.getFullYear();
    const month = datePickerMonth.getMonth();
    els.datePickerTitle.textContent = `${year}년 ${month + 1}월`;
    const start = new Date(year, month, 1);
    start.setDate(start.getDate() - start.getDay());
    const today = dateKey(new Date());
    const selected = els.due.value;
    els.datePickerGrid.innerHTML = Array.from({ length: 42 }, (_, index) => {
      const date = new Date(start);
      date.setDate(date.getDate() + index);
      const key = dateKey(date);
      let classes = "date-picker-day";
      if (date.getMonth() !== month) classes += " is-other-month";
      if (key === today) classes += " is-today";
      if (key === selected) classes += " is-selected";
      return `<button class="${classes}" type="button" data-date-picker-value="${key}">${date.getDate()}</button>`;
    }).join("");
  }

  function closeDatePicker() {
    els.datePicker.hidden = true;
    els.datePickerToggle.setAttribute("aria-expanded", "false");
  }

  function openDatePicker() {
    const base = validDate(els.due.value) ? toDate(els.due.value) : new Date();
    datePickerMonth = new Date(base.getFullYear(), base.getMonth(), 1);
    renderDatePicker();
    els.datePicker.hidden = false;
    els.datePickerToggle.setAttribute("aria-expanded", "true");
  }

  const saved = readJSON(PREF_KEY, {});
  const initialDate = validDate(saved.date) ? saved.date : dateKey(new Date());
  const state = {
    date: initialDate,
    month: new Date(toDate(initialDate).getFullYear(), toDate(initialDate).getMonth(), 1),
    subjectId: saved.subjectId || "all",
  };

  function savePreferences() {
    try {
      localStorage.setItem(PREF_KEY, JSON.stringify({ date: state.date, subjectId: state.subjectId }));
    } catch {
      MyUI.toast("보기 설정을 저장하지 못했어요.");
    }
  }

  function selectDate(key) {
    if (!validDate(key)) return;
    state.date = key;
    const date = toDate(key);
    state.month = new Date(date.getFullYear(), date.getMonth(), 1);
    selectedDay = null;
    selectedTaskId = null;
    savePreferences();
    render();
  }

  function paintSubjectColors(container) {
    container.querySelectorAll("[data-subject-color]").forEach((element) => {
      element.style.setProperty("--subject-color", element.dataset.subjectColor);
    });
  }

  function getSubject(task) {
    return Songstudy.getSubject(task.subjectId) || { name: "삭제된 과목", color: Songstudy.COLORS[0].hex };
  }

  const matchesSubject = (task) => state.subjectId === "all" || task.subjectId === state.subjectId;
  function taskHTML(task) {
    const subject = getSubject(task);
    return `<li class="planner-task ${task.done ? "is-done" : ""}" data-task-card="${esc(task.id)}" data-subject-color="${esc(subject.color)}">
      <label class="check"><input type="checkbox" data-complete-task="${esc(task.id)}" aria-label="${esc(task.title)} 완료" ${task.done ? "checked" : ""}><span class="box" aria-hidden="true">${MyUI.icon("check")}</span></label>
      <button class="task-open" type="button" data-select-task="${esc(task.id)}" aria-label="${esc(subject.name)} ${esc(task.title)} 선택"><span class="planner-task-title">${esc(task.title)}</span><span class="planner-task-subject">${esc(subject.name)}</span></button>
      <span class="planner-task-tools">
        <button class="icon-btn" type="button" data-edit-task="${esc(task.id)}" aria-label="${esc(task.title)} 수정" title="수정">${MyUI.icon("edit")}</button>
        <button class="icon-btn" type="button" data-delete-task="${esc(task.id)}" aria-label="${esc(task.title)} 삭제" title="삭제">${MyUI.icon("trash")}</button>
      </span>
    </li>`;
  }

  function syncSelection() {
    els.grid.querySelectorAll("[data-planner-date]").forEach((day) => {
      const selected = day.dataset.plannerDate === selectedDay;
      day.querySelector("[data-select-day]").setAttribute("aria-expanded", selected);
      day.querySelector(".day-actions").hidden = !selected;
    });
    els.app.querySelectorAll("[data-task-card]").forEach((card) => {
      card.classList.toggle("is-selected", card.dataset.taskCard === selectedTaskId);
    });
  }

  function selectDay(date) {
    selectedDay = selectedDay === date ? null : date;
    selectedTaskId = null;
    syncSelection();
  }

  function selectTask(id) {
    const task = Songstudy.getTasks().find((item) => item.id === id);
    if (!task) { render(); return; }
    selectedTaskId = selectedTaskId === id ? null : id;
    selectedDay = task.dueDate || null;
    syncSelection();
  }

  function focusPlanner() {
    if (opener?.isConnected && !opener.closest("[hidden]")) { opener.focus(); return; }
    const taskButton = Array.from(els.app.querySelectorAll("[data-select-task]")).find((button) => button.dataset.selectTask === selectedTaskId);
    const openerTask = opener?.closest("[data-task-card]")?.querySelector("[data-select-task]");
    const dayButton = Array.from(els.grid.querySelectorAll("[data-select-day]")).find((button) => button.dataset.selectDay === selectedDay);
    (taskButton || openerTask || dayButton || els.title).focus();
  }

  function deleteTask(id) {
    const tasks = Songstudy.getTasks();
    const index = tasks.findIndex((task) => task.id === id);
    if (index < 0) { render(); return; }
    const removed = tasks[index];
    try { Songstudy.saveTasks(tasks.filter((task) => task.id !== id)); }
    catch { MyUI.toast("할 일을 삭제하지 못했어요."); return; }
    selectedTaskId = null;
    opener = null;
    render();
    focusPlanner();
    MyUI.toast("할 일을 삭제했어요.", {
      actionLabel: "되돌리기",
      onAction: () => {
        if (!Songstudy.getSubject(removed.subjectId)) { MyUI.toast("과목이 삭제되어 할 일을 복원할 수 없어요."); return; }
        const current = Songstudy.getTasks();
        if (current.some((task) => task.id === removed.id)) return;
        current.splice(Math.min(index, current.length), 0, removed);
        try { Songstudy.saveTasks(current); render(); }
        catch { MyUI.toast("할 일을 복원하지 못했어요."); }
      },
    });
  }

  function renderCalendar(week) {
    const year = state.month.getFullYear();
    const month = state.month.getMonth();
    els.calendarTitle.textContent = `${year}년 ${month + 1}월`;
    const start = new Date(year, month, 1);
    start.setDate(start.getDate() - (start.getDay() + 6) % 7);
    const today = dateKey(new Date());
    els.calendar.innerHTML = Array.from({ length: 42 }, (_, i) => {
      const date = new Date(start);
      date.setDate(date.getDate() + i);
      const key = dateKey(date);
      let classes = "calendar-date";
      if (key >= week.startDate && key <= week.endDate) classes += " is-week";
      if (date.getMonth() !== month) classes += " is-other-month";
      const label = `${date.getFullYear()}년 ${date.getMonth() + 1}월 ${date.getDate()}일`;
      const current = key === today ? 'aria-current="date"' : "";
      return `<button class="${classes}" type="button" data-select-date="${key}" aria-label="${label}" aria-pressed="${key === state.date}" ${current}>${date.getDate()}</button>`;
    }).join("");
  }

  function render() {
    if (!ready) return;
    const subjects = Songstudy.getSubjects();
    if (state.subjectId !== "all" && !subjects.some((subject) => subject.id === state.subjectId)) state.subjectId = "all";
    const week = Songstudy.getWeek(state.date);
    const allWeekTasks = week.days.flatMap((day) => day.tasks);
    const filteredTasks = allWeekTasks.filter(matchesSubject);
    const progress = Songstudy.progress(filteredTasks);
    const start = toDate(week.startDate);
    const end = toDate(week.endDate);
    els.month.textContent = `${start.getFullYear()}년 ${start.getMonth() + 1}월`;
    els.title.textContent = `${start.getMonth() + 1}월 ${start.getDate()}일 – ${end.getMonth() + 1}월 ${end.getDate()}일`;
    const today = dateKey(new Date());
    const isThisWeek = today >= week.startDate && today <= week.endDate;
    if (isThisWeek && document.activeElement === els.thisWeek) els.title.focus({ preventScroll: true });
    els.thisWeek.disabled = isThisWeek;
    els.progress.style.setProperty("--value", progress.percent / 100);
    els.progress.setAttribute("aria-valuenow", progress.percent);
    els.progress.setAttribute("aria-valuetext", `${progress.done}개 / ${progress.total}개 완료`);
    els.progressText.textContent = `(${progress.done}/${progress.total})`;
    const weekdays = ["월", "화", "수", "목", "금", "토", "일"];
    const notes = readJSON(NOTE_KEY, {});
    const note = typeof notes[week.startDate] === "string" ? notes[week.startDate] : "";
    let gridHTML = "";
    week.days.forEach((day, i) => {
      const tasks = day.tasks.filter(matchesSubject);
      const dayLabel = Songstudy.formatDate(day.date);
      const isToday = day.date === today;
      const todayBadge = isToday ? '<span class="day-today">오늘</span>' : "";
      const taskList = tasks.length ? tasks.map(taskHTML).join("") : '<li class="day-empty"><span>마감 일정이 없어요.</span></li>';
      gridHTML += `<section class="planner-day ${isToday ? "is-today" : ""}" data-planner-date="${day.date}" aria-label="${dayLabel}">
        <header class="day-heading"><h3><button class="day-select" type="button" data-select-day="${day.date}" aria-label="${dayLabel} 선택" aria-expanded="false" aria-controls="day-actions-${day.date}"><span class="day-number num">${toDate(day.date).getDate()}</span><span class="day-name">${weekdays[i]}요일</span></button></h3><div class="day-heading-actions">${todayBadge}<button class="icon-btn day-quick-add" type="button" data-add-date="${day.date}" aria-label="${dayLabel} 할 일 추가" title="할 일 추가">${MyUI.icon("plus")}</button></div></header>
        <ul class="day-list">${taskList}</ul>
        <div class="day-actions" id="day-actions-${day.date}" hidden><button class="day-add" type="button" data-add-date="${day.date}" aria-label="${dayLabel} 할 일 추가">${MyUI.icon("plus")}할 일 추가</button></div>
      </section>`;
    });
    gridHTML += `<section class="week-note" aria-labelledby="weekNoteTitle"><h3 id="weekNoteTitle">${MyUI.icon("pen")}이번 주 메모</h3><textarea id="weekNote" maxlength="500" aria-label="이번 주 메모" placeholder="중요한 내용을 여기 메모해주세요.">${esc(note)}</textarea></section>`;
    els.grid.innerHTML = gridHTML;

    const filters = [{ id: "all", name: "전체 과목" }, ...subjects];
    let filterHTML = "";
    for (const subject of filters) {
      const isAll = subject.id === "all";
      const count = allWeekTasks.filter((task) => isAll || task.subjectId === subject.id).length;
      const colorAttr = subject.color ? `data-subject-color="${esc(subject.color)}"` : "";
      const marker = isAll ? "all-subjects" : "subject-dot";
      filterHTML += `<button class="subject-filter" type="button" data-filter-subject="${esc(subject.id)}" aria-pressed="${subject.id === state.subjectId}" ${colorAttr}><span class="${marker}" aria-hidden="true"></span><span>${esc(subject.name)}</span><span class="filter-count num">${count}</span></button>`;
    }
    els.filters.innerHTML = filterHTML;
    const undated = Songstudy.getUnscheduledTasks().filter(matchesSubject);
    els.undatedCount.textContent = undated.length;
    els.undated.innerHTML = undated.length ? undated.map(taskHTML).join("") : '<li class="undated-empty">마감 미정인 할 일이 없어요.</li>';
    renderCalendar(week);
    paintSubjectColors(els.app);
    syncSelection();
  }

  function openTaskDialog({ taskId = null, date = state.date, target = null } = {}) {
    const subjects = Songstudy.getSubjects();
    if (!subjects.length) { MyUI.toast("과목 관리에서 과목을 먼저 추가해 주세요."); return; }
    const task = taskId ? Songstudy.getTasks().find((item) => item.id === taskId) : null;
    if (taskId && !task) { render(); return; }
    editingId = task?.id || null;
    opener = target;
    els.form.reset();
    els.formError.textContent = "";
    els.taskTitle.removeAttribute("aria-invalid");
    els.formTitle.textContent = task ? "할 일 수정" : "할 일 추가";
    els.subject.innerHTML = subjects.map((subject) => `<option value="${esc(subject.id)}">${esc(subject.name)}</option>`).join("");
    els.subject.value = task?.subjectId || (state.subjectId !== "all" ? state.subjectId : subjects[0].id);
    MyUI.syncSelect(els.subject);
    els.taskTitle.value = task?.title || "";
    els.due.value = task ? task.dueDate : date;
    els.customDue.value = els.due.value;
    els.noDue.checked = Boolean(task && !task.dueDate);
    els.due.disabled = els.noDue.checked;
    els.customDue.disabled = els.noDue.checked;
    els.dialog.showModal();
    els.taskTitle.focus();
  }

  els.thisWeek.addEventListener("click", () => selectDate(dateKey(new Date())));
  els.app.addEventListener("click", (event) => {
    const button = event.target.closest("button");
    if (!button) {
      if (event.target.closest("input, textarea, label, [data-task-card]")) return;
      const day = event.target.closest("[data-planner-date]");
      if (day) selectDay(day.dataset.plannerDate);
      return;
    }
    if (button.dataset.weekShift) {
      const next = toDate(state.date);
      next.setDate(next.getDate() + Number(button.dataset.weekShift));
      selectDate(dateKey(next));
    } else if (button.dataset.monthShift) {
      state.month = new Date(state.month.getFullYear(), state.month.getMonth() + Number(button.dataset.monthShift), 1);
      renderCalendar(Songstudy.getWeek(state.date));
    } else if (button.dataset.selectDate) selectDate(button.dataset.selectDate);
    else if (button.dataset.filterSubject) {
      state.subjectId = button.dataset.filterSubject;
      selectedDay = null;
      selectedTaskId = null;
      savePreferences();
      render();
      Array.from(els.filters.querySelectorAll("button")).find((item) => item.dataset.filterSubject === state.subjectId)?.focus();
    } else if (button.dataset.selectDay) selectDay(button.dataset.selectDay);
    else if (button.dataset.selectTask) selectTask(button.dataset.selectTask);
    else if (button.dataset.addDate) openTaskDialog({ date: button.dataset.addDate, target: button });
    else if (button.dataset.editTask) openTaskDialog({ taskId: button.dataset.editTask, target: button });
    else if (button.dataset.deleteTask) deleteTask(button.dataset.deleteTask);
  });

  document.addEventListener("click", (event) => {
    if (els.dialog.open || event.target.closest("[data-planner-date], [data-task-card]")) return;
    selectedDay = null;
    selectedTaskId = null;
    syncSelection();
  });
  document.addEventListener("keydown", (event) => {
    const focusedTask = document.activeElement?.closest("[data-task-card]");
    if (event.key !== "Escape" || els.dialog.open || (!selectedDay && !selectedTaskId && !focusedTask)) return;
    const day = focusedTask?.closest("[data-planner-date]") || Array.from(els.grid.querySelectorAll("[data-planner-date]")).find((item) => item.dataset.plannerDate === selectedDay);
    opener = null;
    selectedDay = null;
    selectedTaskId = null;
    (day?.querySelector("[data-select-day]") || els.title).focus({ preventScroll: true });
    syncSelection();
  });
  els.app.addEventListener("change", (event) => {
    const input = event.target.closest("[data-complete-task]");
    if (!input) return;
    try {
      Songstudy.setTaskDone(input.dataset.completeTask, input.checked);
      render();
      Array.from(els.app.querySelectorAll("[data-complete-task]")).find((item) => item.dataset.completeTask === input.dataset.completeTask)?.focus();
    } catch { input.checked = !input.checked; MyUI.toast("완료 상태를 저장하지 못했어요."); }
  });
  els.grid.addEventListener("input", (event) => {
    if (event.target.id !== "weekNote") return;
    let notes = readJSON(NOTE_KEY, {});
    if (typeof notes !== "object" || Array.isArray(notes)) notes = {};
    notes[Songstudy.getWeek(state.date).startDate] = event.target.value;
    try {
      localStorage.setItem(NOTE_KEY, JSON.stringify(notes));
    } catch {
      MyUI.toast("메모를 저장하지 못했어요.");
    }
  });
  els.dialog.querySelectorAll("[data-close-dialog]").forEach((button) => button.addEventListener("click", () => els.dialog.close()));
  els.dialog.addEventListener("close", focusPlanner);
  els.noDue.addEventListener("change", () => { els.due.disabled = els.noDue.checked; els.customDue.disabled = els.noDue.checked; if (els.noDue.checked) closeDatePicker(); });
  els.datePickerToggle.addEventListener("click", () => els.datePicker.hidden ? openDatePicker() : closeDatePicker());
  els.customDue.addEventListener("click", () => { if (!els.due.disabled) openDatePicker(); });
  els.datePicker.addEventListener("click", (event) => {
    const shift = event.target.closest("[data-date-picker-shift]");
    if (shift) { datePickerMonth.setMonth(datePickerMonth.getMonth() + Number(shift.dataset.datePickerShift)); renderDatePicker(); return; }
    const day = event.target.closest("[data-date-picker-value]");
    if (day) { els.due.value = day.dataset.datePickerValue; els.customDue.value = els.due.value; closeDatePicker(); els.customDue.focus(); return; }
    if (event.target.closest("[data-date-picker-today]")) { els.due.value = dateKey(new Date()); els.customDue.value = els.due.value; closeDatePicker(); els.customDue.focus(); }
  });
  document.addEventListener("click", (event) => { if (!event.target.closest(".date-picker-enhanced")) closeDatePicker(); });
  els.form.addEventListener("submit", (event) => {
    event.preventDefault();
    const title = els.taskTitle.value.trim();
    const subjectId = els.subject.value;
    const dueDate = els.noDue.checked ? "" : els.due.value;
    if (!title || title.length > 40) {
      els.formError.textContent = "할 일은 1~40자로 입력해 주세요.";
      els.taskTitle.setAttribute("aria-invalid", "true");
      els.taskTitle.focus();
      return;
    }
    if (!Songstudy.getSubject(subjectId)) { els.formError.textContent = "과목을 다시 선택해 주세요."; return; }
    if (!els.noDue.checked && !validDate(dueDate)) {
      els.formError.textContent = "마감일을 입력하거나 마감 미정을 선택해 주세요.";
      return;
    }
    const tasks = Songstudy.getTasks();
    const existing = editingId ? tasks.find((task) => task.id === editingId) : null;
    if (editingId && !existing) { els.formError.textContent = "다른 화면에서 삭제된 할 일이에요. 창을 닫고 다시 확인해 주세요."; return; }
    const task = { ...(existing || { id: Songstudy.uid("t"), category: "assignment", done: false }), subjectId, title, dueDate };
    try {
      Songstudy.saveTasks(existing ? tasks.map((item) => item.id === task.id ? task : item) : [...tasks, task]);
      if (state.subjectId !== "all") state.subjectId = subjectId;
      els.dialog.close();
      if (dueDate) selectDate(dueDate); else render();
      selectedDay = dueDate || null;
      selectedTaskId = task.id;
      syncSelection();
      MyUI.toast(existing ? "할 일을 수정했어요." : "할 일을 추가했어요.");
    } catch { els.formError.textContent = "할 일을 저장하지 못했어요. 브라우저 저장 공간을 확인해 주세요."; }
  });

  window.addEventListener("storage", (event) => {
    if ([Songstudy.KEYS.subjects, Songstudy.KEYS.tasks, NOTE_KEY, null].includes(event.key)) render();
  });
  document.addEventListener("visibilitychange", () => { if (!document.hidden && ready) render(); });

  async function init() {
    els.error.hidden = true;
    els.loading.hidden = false;
    try {
      await Songstudy.init();
      ready = true;
      render();
      els.app.hidden = false;
    } catch (error) {
      console.error(error);
      els.error.hidden = false;
    } finally {
      els.loading.hidden = true;
    }
  }
  $("retryBtn").addEventListener("click", init);
  init();
})();
