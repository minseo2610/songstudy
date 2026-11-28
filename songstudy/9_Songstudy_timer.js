(() => {
  const STATE_KEY = "songstudy.timerState";
  const SESSION_KEY = "songstudy.studySessions";
  const esc = MyUI.escapeHTML;
  const $ = (id) => document.getElementById(id);
  const pad = (number) => String(number).padStart(2, "0");
  const els = {
    app: $("timerApp"),
    error: $("loadError"),
    loading: $("loading"),
    subject: $("studySubject"),
    task: $("studyTask"),
    focusTitle: $("focusTitle"),
    display: $("timerDisplay"),
    orbit: $("timerOrbit"),
    settings: $("focusSettings"),
    custom: $("customDuration"),
    start: $("startPauseBtn"),
    finish: $("finishBtn"),
    reset: $("resetTimerBtn"),
    announcement: $("timerAnnouncement"),
    date: $("todayDate"),
    todayDuration: $("todayDuration"),
    todayCount: $("todayCount"),
    todaySubjects: $("todaySubjects"),
    timelineTitle: $("timelineTitle"),
    timeline: $("studyTimeline"),
    soundToggle: $("soundToggle"),
    soundMenu: $("soundMenu"),
    sessionCount: $("sessionCount"),
    sessions: $("sessionList"),
    empty: $("sessionEmpty"),
    resetDialog: $("resetDialog"),
  };
  let state = TimerModel.create();
  let ready = false;
  let lastDay = "";

  const soundFiles = {
    fire: "9_Songstudy_fire.mp3",
    rain: "9_Songstudy_rain.mp3",
    cafe: "9_Songstudy_cafe.mp3",
    "white-noise": "9_Songstudy_whitenoise.mp3",
  };
  const soundAudio = new Audio();
  soundAudio.loop = true;
  let selectedSound = "";

  function setSound(key) {
    if (!soundFiles[key]) return;
    if (selectedSound === key && !soundAudio.paused) {
      soundAudio.pause();
      return;
    }
    selectedSound = key;
    soundAudio.src = `../sounds/${soundFiles[key]}`;
    soundAudio.currentTime = 0;
    soundAudio.play().catch(() => MyUI.toast("사운드를 재생하려면 선택 버튼을 다시 눌러 주세요."));
    document.querySelectorAll("[data-sound]").forEach((button) => {
      button.setAttribute("aria-pressed", button.dataset.sound === key);
    });
  }

  function closeSoundMenu() {
    els.soundMenu.hidden = true;
    els.soundToggle.setAttribute("aria-expanded", "false");
  }

  els.soundToggle.addEventListener("click", () => {
    const open = els.soundMenu.hidden;
    els.soundMenu.hidden = !open;
    els.soundToggle.setAttribute("aria-expanded", String(open));
  });
  document.querySelectorAll("[data-sound]").forEach((button) => {
    button.addEventListener("click", () => {
      setSound(button.dataset.sound);
      closeSoundMenu();
    });
  });
  document.addEventListener("click", (event) => {
    if (!event.target.closest(".sound-control")) closeSoundMenu();
  });

  function readJSON(key, fallback) {
    try {
      return JSON.parse(localStorage.getItem(key)) ?? fallback;
    } catch {
      return fallback;
    }
  }

  function sessions() {
    const list = readJSON(SESSION_KEY, []);
    if (!Array.isArray(list)) return [];
    return list.filter((record) => {
      return record && typeof record.id === "string"
        && Number.isFinite(record.durationSeconds) && record.durationSeconds > 0
        && !Number.isNaN(Date.parse(record.endedAt));
    });
  }

  function dayKey(date) {
    return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
  }

  function saveState(next) {
    try {
      localStorage.setItem(STATE_KEY, JSON.stringify(next));
      state = next;
      return true;
    } catch {
      MyUI.toast("타이머 상태를 저장하지 못했어요. 브라우저 저장 공간을 확인해 주세요.");
      return false;
    }
  }

  function subjectFor(record) {
    return Songstudy.getSubject(record.subjectId) || { name: record.subjectName || "삭제된 과목", color: Songstudy.COLORS[0].hex };
  }

  function paintColors(container) {
    container.querySelectorAll("[data-subject-color]").forEach((element) => {
      element.style.setProperty("--subject-color", element.dataset.subjectColor);
    });
  }

  function durationLabel(seconds) {
    if (!seconds) return "0분";
    const hours = Math.floor(seconds / 3600);
    const minutes = Math.floor(seconds / 60) % 60;
    if (!hours && !minutes) return `${Math.floor(seconds)}초`;
    if (!hours) return `${minutes}분`;
    return `${hours}시간 ${minutes}분`;
  }

  function totalLabel(seconds) {
    const whole = Math.max(0, Math.floor(seconds));
    return `${pad(Math.floor(whole / 3600))}시간 ${pad(Math.floor(whole / 60) % 60)}분 ${pad(whole % 60)}초`;
  }

  function subjectInSlot(records, slotStart, slotEnd) {
    let best = null;
    let bestOverlap = 0;
    for (const record of records) {
      const start = Math.max(Date.parse(record.startedAt), slotStart);
      const end = Math.min(Date.parse(record.endedAt), slotEnd);
      if (end - start > bestOverlap) {
        bestOverlap = end - start;
        best = record;
      }
    }
    return best ? subjectFor(best) : null;
  }

  function renderTimeline(records) {
    const month = Number(lastDay.slice(5, 7));
    const date = Number(lastDay.slice(8, 10));
    els.timelineTitle.textContent = `${month}월 ${date}일 타임테이블`;
    const dayStart = new Date(`${lastDay}T00:00:00`).getTime();
    const tenMinutes = 10 * 60 * 1000;
    let rows = "";
    for (let hour = 0; hour < 24; hour++) {
      let cells = "";
      for (let part = 0; part < 6; part++) {
        const slotStart = dayStart + (hour * 6 + part) * tenMinutes;
        const subject = subjectInSlot(records, slotStart, slotStart + tenMinutes);
        const endHour = part === 5 ? hour + 1 : hour;
        const endMinute = part === 5 ? 0 : (part + 1) * 10;
        const label = `${pad(hour)}:${pad(part * 10)}~${pad(endHour)}:${pad(endMinute)}`;
        if (subject) {
          cells += `<td class="timeline-slot is-study" aria-label="${label} ${esc(subject.name)} 공부" title="${label} · ${esc(subject.name)}"></td>`;
        } else {
          cells += `<td class="timeline-slot" aria-label="${label} 공부하지 않음" title="${label}"></td>`;
        }
      }
      rows += `<tr class="timeline-hour"><th scope="row">${pad(hour)}:00</th>${cells}</tr>`;
    }
    els.timeline.innerHTML = rows;
  }

  function renderRecords() {
    const now = new Date();
    lastDay = dayKey(now);
    const records = sessions()
      .filter((record) => dayKey(new Date(record.endedAt)) === lastDay)
      .sort((a, b) => b.endedAt.localeCompare(a.endedAt));
    const total = records.reduce((sum, record) => sum + record.durationSeconds, 0);
    els.date.textContent = `${now.getMonth() + 1}월 ${now.getDate()}일`;
    els.todayDuration.textContent = totalLabel(total);
    els.todayCount.textContent = records.length ? `${records.length}번의 집중을 차곡차곡 모았어요.` : "아직 기록한 공부 시간이 없어요.";
    els.sessionCount.textContent = `${records.length}회`;
    els.empty.hidden = records.length > 0;

    let sessionHTML = "";
    for (const record of records) {
      const subject = subjectFor(record);
      let taskLine = "";
      if (record.taskTitle) {
        taskLine = `<p class="session-task"><span class="session-task-mark" aria-hidden="true">ㄴ</span><span>${esc(record.taskTitle)}</span></p>`;
      }
      sessionHTML += `<li class="session-item" data-subject-color="${esc(subject.color)}"><div class="session-head"><span class="subject-dot" aria-hidden="true"></span><span>${esc(subject.name)}</span><strong class="num">${durationLabel(record.durationSeconds)}</strong></div>${taskLine}</li>`;
    }
    els.sessions.innerHTML = sessionHTML;

    const totals = new Map();
    for (const record of records) {
      const sum = totals.get(record.subjectId) || { ...record, durationSeconds: 0 };
      sum.durationSeconds += record.durationSeconds;
      totals.set(record.subjectId, sum);
    }
    const subjectTotals = Array.from(totals.values()).sort((a, b) => b.durationSeconds - a.durationSeconds);
    let totalHTML = "";
    for (const record of subjectTotals) {
      const subject = subjectFor(record);
      totalHTML += `<div class="today-subject-row" data-subject-color="${esc(subject.color)}"><span class="subject-dot" aria-hidden="true"></span><span>${esc(subject.name)}</span><span class="num">${durationLabel(record.durationSeconds)}</span></div>`;
    }
    els.todaySubjects.innerHTML = totalHTML;

    renderTimeline(records);
    paintColors(els.app);
  }

  function renderControls() {
    const subjects = Songstudy.getSubjects();
    const started = state.startedAt !== null;
    const locked = state.runningSince !== null;
    const hasSubject = subjects.some((subject) => subject.id === state.subjectId);
    if (!started && !hasSubject) {
      const first = subjects[0];
      state = { ...state, subjectId: first ? first.id : "", subjectName: first ? first.name : "", taskId: "", taskTitle: "" };
    }

    let subjectOptions = subjects;
    if (state.subjectId && !subjects.some((subject) => subject.id === state.subjectId)) {
      subjectOptions = [...subjects, { id: state.subjectId, name: state.subjectName || "삭제된 과목" }];
    }
    if (subjectOptions.length) {
      els.subject.innerHTML = subjectOptions.map((subject) => `<option value="${esc(subject.id)}">${esc(subject.name)}</option>`).join("");
    } else {
      els.subject.innerHTML = '<option value="">등록된 과목이 없어요</option>';
    }
    els.subject.value = state.subjectId;

    const tasks = Songstudy.getTasksOf(state.subjectId);
    const selectedTask = tasks.find((task) => task.id === state.taskId);
    if (!started && !selectedTask) state = { ...state, taskId: "", taskTitle: "" };
    let taskOptions = '<option value="">과목만 기록하기</option>';
    for (const task of tasks) {
      taskOptions += `<option value="${esc(task.id)}">${esc(task.title)}${task.done ? " (완료)" : ""}</option>`;
    }
    if (started && state.taskId && !selectedTask) {
      taskOptions += `<option value="${esc(state.taskId)}">${esc(state.taskTitle || "삭제된 할 일")}</option>`;
    }
    els.task.innerHTML = taskOptions;
    els.task.value = state.taskId;

    els.subject.disabled = locked || !subjects.length;
    els.task.disabled = locked || !subjects.length;
    els.start.disabled = !state.subjectId;
    const settingControls = [els.subject, els.task, els.custom, ...document.querySelectorAll("[data-mode], [data-duration]")];
    settingControls.forEach((control) => {
      if (locked) control.title = "일시정지하면 바꿀 수 있어요";
      else control.removeAttribute("title");
    });
    document.querySelectorAll("[data-mode]").forEach((button) => {
      button.disabled = locked;
      button.setAttribute("aria-pressed", button.dataset.mode === state.mode);
    });
    document.querySelectorAll("[data-duration]").forEach((button) => {
      button.disabled = locked;
      button.setAttribute("aria-pressed", Number(button.dataset.duration) * 60 === state.durationSeconds);
    });
    els.custom.disabled = locked;
    els.custom.value = state.durationSeconds / 60;
    els.settings.hidden = state.mode !== "focus";
    els.focusTitle.textContent = state.subjectId ? subjectFor(state).name : "과목 관리에서 과목을 먼저 추가해 주세요.";
    MyUI.syncSelect(els.subject);
    MyUI.syncSelect(els.task);
    renderClock();
  }

  function renderClock() {
    const elapsed = TimerModel.elapsed(state, Date.now());
    const running = state.runningSince !== null;
    const started = state.startedAt !== null;
    const isFocus = state.mode === "focus";

    let display;
    let progress = 0;
    if (isFocus) {
      const remaining = Math.max(0, state.durationSeconds - elapsed / 1000);
      display = TimerModel.format(Math.ceil(remaining), false);
      progress = elapsed / (state.durationSeconds * 1000);
    } else {
      display = TimerModel.format(Math.floor(elapsed / 1000), true);
      progress = (elapsed % 3600000) / 3600000;
    }
    if (els.display.textContent !== display) els.display.textContent = display;
    els.display.setAttribute("aria-label", `${isFocus ? "남은" : "학습"} 시간 ${display}`);
    els.orbit.style.setProperty("--value", progress);

    let label = "시작하기";
    let status = "";
    if (running) {
      label = "일시정지";
      status = "집중 중";
    } else if (started) {
      label = "다시 시작";
      status = "일시정지";
    }
    document.title = started ? `${display} · ${status} | Songtudy` : "타이머 | Songtudy";
    const iconPath = running ? '<path d="M8 5v14M16 5v14"/>' : '<path d="m9 5 10 7-10 7z"/>';
    els.start.innerHTML = `<svg class="icon" viewBox="0 0 24 24" aria-hidden="true">${iconPath}</svg><span>${label}</span>`;
    els.finish.disabled = elapsed < 1000;
    els.reset.disabled = !started;
  }

  function recordSession(automatic = false) {
    const record = TimerModel.toSession(state);
    if (!record) return false;
    try {
      const list = sessions();
      if (!list.some((item) => item.id === record.id)) {
        localStorage.setItem(SESSION_KEY, JSON.stringify([...list, record]));
      }
      const next = TimerModel.create(state);
      localStorage.setItem(STATE_KEY, JSON.stringify(next));
      state = next;
      renderControls();
      renderRecords();
      let message = `${durationLabel(record.durationSeconds)}의 학습 기록을 저장했어요.`;
      if (automatic) message = "집중 시간을 다 채웠어요. 학습 기록을 저장했어요.";
      els.announcement.textContent = message;
      MyUI.toast(message);
      return true;
    } catch {
      state = TimerModel.pause(state);
      renderControls();
      els.announcement.textContent = "기록을 저장하지 못했어요. 기록하기를 눌러 다시 시도해 주세요.";
      MyUI.toast("기록을 저장하지 못했어요. ‘기록하기’로 다시 시도해 주세요.");
      return false;
    }
  }

  function changeSettings(changes) {
    if (state.runningSince !== null) {
      renderControls();
      return;
    }
    const nothingChanged = Object.keys(changes).every((key) => state[key] === changes[key]);
    if (nothingChanged) {
      renderControls();
      return;
    }
    if (state.startedAt !== null) {
      if (TimerModel.elapsed(state) >= 1000) {
        if (!recordSession()) return;
      } else {
        state = TimerModel.create(state);
      }
    }
    saveState(TimerModel.create({ ...state, ...changes }));
    renderControls();
  }

  function setDuration(minutes) {
    if (state.runningSince !== null) return;
    if (!Number.isInteger(minutes) || minutes < 1 || minutes > 180) {
      MyUI.toast("집중 시간은 1~180분으로 설정해 주세요.");
      els.custom.value = state.durationSeconds / 60;
      return;
    }
    changeSettings({ durationSeconds: minutes * 60 });
  }

  els.subject.addEventListener("change", () => {
    const subject = Songstudy.getSubject(els.subject.value);
    changeSettings({ subjectId: subject ? subject.id : "", subjectName: subject ? subject.name : "", taskId: "", taskTitle: "" });
  });
  els.task.addEventListener("change", () => {
    const task = Songstudy.getTasksOf(state.subjectId).find((item) => item.id === els.task.value);
    changeSettings({ taskId: task ? task.id : "", taskTitle: task ? task.title : "" });
  });
  document.querySelectorAll("[data-mode]").forEach((button) => {
    button.addEventListener("click", () => changeSettings({ mode: button.dataset.mode }));
  });
  document.querySelectorAll("[data-duration]").forEach((button) => {
    button.addEventListener("click", () => setDuration(Number(button.dataset.duration)));
  });
  els.custom.addEventListener("change", () => setDuration(Number(els.custom.value)));

  els.start.addEventListener("click", () => {
    const running = state.runningSince !== null;
    let next;
    if (running) {
      next = TimerModel.pause(state);
    } else {
      const subject = Songstudy.getSubject(state.subjectId);
      if (!subject && state.startedAt === null) {
        renderControls();
        return;
      }
      next = TimerModel.start({
        ...state,
        sessionId: state.sessionId || Songstudy.uid("session"),
        subjectName: state.subjectName || (subject ? subject.name : ""),
      });
    }
    if (saveState(next)) {
      els.announcement.textContent = running ? "타이머를 일시정지했어요." : "학습 시간을 측정하고 있어요.";
      renderControls();
    }
  });
  els.finish.addEventListener("click", () => recordSession());
  els.reset.addEventListener("click", () => els.resetDialog.showModal());
  $("cancelResetBtn").addEventListener("click", () => els.resetDialog.close());
  $("confirmResetBtn").addEventListener("click", () => {
    if (!saveState(TimerModel.create(state))) return;
    els.resetDialog.close();
    renderControls();
    els.announcement.textContent = "측정 시간을 초기화했어요.";
  });

  window.addEventListener("storage", (event) => {
    if (!ready) return;
    if (event.key === STATE_KEY || event.key === null) {
      state = TimerModel.restore(readJSON(STATE_KEY, null)) || TimerModel.create();
      renderControls();
    }
    if ([SESSION_KEY, Songstudy.KEYS.subjects, Songstudy.KEYS.tasks, null].includes(event.key)) {
      renderRecords();
      renderControls();
    }
  });
  document.addEventListener("visibilitychange", () => {
    if (document.hidden || !ready) return;
    renderClock();
    renderRecords();
  });
  setInterval(() => {
    if (!ready) return;
    if (state.runningSince !== null && TimerModel.isComplete(state)) recordSession(true);
    else renderClock();
    if (lastDay !== dayKey(new Date())) renderRecords();
  }, 250);

  async function init() {
    els.error.hidden = true;
    els.loading.hidden = false;
    try {
      await Songstudy.init();
      state = TimerModel.restore(readJSON(STATE_KEY, null)) || TimerModel.create();
      const alreadySaved = state.sessionId && sessions().some((record) => record.id === state.sessionId);
      if (alreadySaved) state = TimerModel.create(state);
      ready = true;
      renderControls();
      renderRecords();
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
