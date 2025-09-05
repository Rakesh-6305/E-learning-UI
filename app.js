// Simple SPA + Progress tracking with localStorage
// Data model: courses array (id, title, desc, videoId, lessons[])

const courses = [{
        id: "rakesh-web",
        title: "Rakesh's Web Development Basics",
        level: "Beginner",
        desc: "Learn HTML, CSS, and JavaScript fundamentals with Rakesh.",
        videoId: "upDLs1sn7g4",
        lessons: [
            "Introduction to Web Development",
            "HTML Structure",
            "CSS Styling",
            "JavaScript Basics",
            "Building Your First Web Page"
        ]
    },
    {
        id: "rakesh-react",
        title: "Rakesh's React Fundamentals",
        level: "Intermediate",
        desc: "Master the fundamentals of React with Rakesh — components, props, and state.",
        videoId: "Ke90Tje7VS0",
        lessons: [
            "React Introduction",
            "JSX and Components",
            "Props & State",
            "Hooks Overview",
            "React Router Basics"
        ]
    },
    {
        id: "rakesh-ds",
        title: "Rakesh's Data Structures Intro",
        level: "Beginner",
        desc: "Understand Arrays, Linked Lists, Stacks & Queues with Rakesh's guidance.",
        videoId: "bum_19loj9A",
        lessons: [
            "Why Learn Data Structures?",
            "Arrays & Strings",
            "Linked Lists",
            "Stacks & Queues",
            "Big O Notation"
        ]
    }
];

const $ = sel => document.querySelector(sel);
const $all = sel => Array.from(document.querySelectorAll(sel));

const STORAGE_KEY = "rakesh_progress_v1";

function loadProgress() {
    try {
        const raw = localStorage.getItem(STORAGE_KEY);
        return raw ? JSON.parse(raw) : {};
    } catch (e) {
        return {};
    }
}

function saveProgress(data) {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
}

let progress = loadProgress();

// Navigation
const pages = $all(".page");

function showPage(id) {
    pages.forEach(p => p.classList.toggle("active", p.id === id));
    window.scrollTo({ top: 0, behavior: "smooth" });
    history.replaceState(null, "", "#" + id);
}
$all(".nav-btn").forEach(btn => btn.addEventListener("click", () => showPage(btn.dataset.target)));
$("#startBtn").addEventListener("click", () => showPage("courses"));

// Theme toggle
const themeToggle = $("#themeToggle");
themeToggle.addEventListener("click", () => {
    const body = document.body;
    const current = body.getAttribute("data-theme") || "light";
    const next = current === "light" ? "dark" : "light";
    body.setAttribute("data-theme", next);
    themeToggle.textContent = next === "dark" ? "☀️" : "🌙";
    localStorage.setItem("rakesh_theme", next);
});
(function restoreTheme() {
    const t = localStorage.getItem("rakesh_theme") || "light";
    document.body.setAttribute("data-theme", t);
    themeToggle.textContent = t === "dark" ? "☀️" : "🌙";
})();

// Render course cards
function renderCourses(filter = "") {
    const list = $("#courseList");
    list.innerHTML = "";
    const q = filter.trim().toLowerCase();
    const filtered = courses.filter(c => c.title.toLowerCase().includes(q) || c.desc.toLowerCase().includes(q));
    filtered.forEach(course => {
        const c = card(course);
        list.appendChild(c);
    });
}

function card(course) {
    const wrapper = document.createElement("div");
    wrapper.className = "card";
    wrapper.innerHTML = `
    <h3>${course.title}</h3>
    <small style="color:var(--muted)">${course.level}</small>
    <p>${course.desc}</p>
    <div class="meta">
      <div style="flex:1;margin-right:10px">
        <div class="progress" data-course="${course.id}">
          <span></span>
        </div>
      </div>
      <div style="display:flex; gap:8px; align-items:center">
        <button class="primary viewBtn" data-id="${course.id}">View</button>
      </div>
    </div>
  `;
    const span = wrapper.querySelector(".progress > span");
    span.style.width = computeProgressPercent(course.id) + "%";
    wrapper.querySelector(".viewBtn").addEventListener("click", () => openCourse(course.id));
    return wrapper;
}

function computeProgressPercent(courseId) {
    const c = courses.find(x => x.id === courseId);
    if (!c) return 0;
    const p = progress[courseId];
    if (!p || !Array.isArray(p.completed)) return 0;
    return Math.round((p.completed.length / c.lessons.length) * 100);
}

function openCourse(courseId) {
    const c = courses.find(x => x.id === courseId);
    if (!c) return;
    showPage("courseDetail");
    const wrap = $("#detailWrap");
    wrap.innerHTML = `
    <div style="display:flex;flex-direction:column;gap:12px">
      <h2 style="margin:0">${c.title}</h2>
      <p style="margin:0;color:var(--muted)">${c.desc}</p>
      <div class="video">
        <iframe src="https://www.youtube.com/embed/${c.videoId}" title="${c.title}" allowfullscreen></iframe>
      </div>
      <div class="lesson-list">
        <h3 style="margin-top:0">Lessons</h3>
        ${c.lessons.map((ls, idx) => `
          <div class="lesson" data-idx="${idx}">
            <input type="checkbox" id="${c.id}-chk-${idx}" />
            <label for="${c.id}-chk-${idx}">${ls}</label>
          </div>
        `).join("")}
      </div>
    </div>
    <aside>
      <div style="background: rgba(255,255,255,0.02); padding:12px; border-radius:12px;">
        <h3 style="margin-top:0">Course Info</h3>
        <p style="color:var(--muted)"><strong>Level:</strong> ${c.level}</p>
        <p style="color:var(--muted)"><strong>Total lessons:</strong> ${c.lessons.length}</p>
        <p style="color:var(--muted)"><strong>Progress:</strong></p>
        <div class="progress" style="margin-bottom:12px;"><span style="width:${computeProgressPercent(c.id)}%"></span></div>
        <button id="markAll" class="primary">Mark all complete</button>
        <button id="resetProgress" style="margin-top:8px;" class="link-btn">Reset progress</button>
      </div>
    </aside>
  `;

  const cw = progress[c.id]?.completed || [];
  c.lessons.forEach((_, idx) => {
    const chk = document.getElementById(`${c.id}-chk-${idx}`);
    chk.checked = cw.includes(idx);
    chk.addEventListener("change", (e) => {
      toggleLesson(c.id, idx, e.target.checked);
    });
  });

  $("#markAll").addEventListener("click", () => markAll(c.id));
  $("#resetProgress").addEventListener("click", () => resetProgress(c.id));
}

function toggleLesson(courseId, idx, checked) {
  progress[courseId] = progress[courseId] || { completed: [] };
  const arr = new Set(progress[courseId].completed);
  if (checked) arr.add(idx);
  else arr.delete(idx);
  progress[courseId].completed = Array.from(arr);
  saveProgress(progress);
  refreshUI();
}

function markAll(courseId) {
  const c = courses.find(x => x.id === courseId);
  if (!c) return;
  progress[courseId] = { completed: c.lessons.map((_,i)=>i) };
  saveProgress(progress);
  openCourse(courseId);
  refreshUI();
}

function resetProgress(courseId) {
  delete progress[courseId];
  saveProgress(progress);
  openCourse(courseId);
  refreshUI();
}

function renderProfile() {
  const box = $("#profileSummary");
  box.innerHTML = "";
  courses.forEach(c => {
    const percent = computeProgressPercent(c.id);
    const node = document.createElement("div");
    node.className = "card";
    node.innerHTML = `
      <h3>${c.title}</h3>
      <p style="color:var(--muted)">${c.lessons.length} lessons</p>
      <div class="progress"><span style="width:${percent}%"></span></div>
      <p style="margin-top:6px">${percent}% completed</p>
    `;
    box.appendChild(node);
  });
}

function refreshUI() {
  renderCourses($("#search").value);
  renderProfile();
}

// Event listeners
$("#search").addEventListener("input", e => renderCourses(e.target.value));
$("#backToCourses").addEventListener("click", () => showPage("courses"));

// Init
renderCourses();
renderProfile();
showPage(location.hash.replace("#","") || "home");