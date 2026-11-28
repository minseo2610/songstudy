const MyStudy = (() => {
  const KEYS = {
    subjects: "myStudy.subjects",
    tasks: "myStudy.tasks",
  };

  const SEED_URL = new URL("00_mystudy_data.json", document.currentScript.src).href;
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
