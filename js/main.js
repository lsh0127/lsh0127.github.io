
/* ========================================
  02. ELEMENTS & STATE
======================================== */

const projectList = document.querySelector("#projectList");
const projectCount = document.querySelector("#projectCount");
const sourceFilters = document.querySelector("#sourceFilters"); // 추가
const roleFilters = document.querySelector("#roleFilters");
const skillFilters = document.querySelector("#skillFilters");
const viewToggle = document.querySelector(".view-toggle");

const STORAGE_KEY = "lsh-portfolio-view";

let currentView = getSavedView();
let currentSource = "전체"; // 추가
let currentRole = "전체";
let currentSkill = "전체";


/* ========================================
  03. UTILITY
======================================== */

// HTML 특수문자 처리
function escapeHTML(value) {
  return String(value ?? "").replace(/[&<>"']/g, char => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#039;"
  })[char]);
}

// 외부 링크 검증
function getSafeUrl(value) {
  if (typeof value !== "string" || !value.trim()) return "";

  try {
    const url = new URL(value.trim());
    return ["http:", "https:"].includes(url.protocol) ? url.href : "";
  } catch {
    return "";
  }
}

// 이미지 경로 검증
function getSafeImageUrl(value) {
  if (typeof value !== "string" || !value.trim()) return "";

  const src = value.trim();

  if (/^[a-z][a-z\d+.-]*:/i.test(src) && !/^https?:\/\//i.test(src)) return "";
  if (src.startsWith("//")) return "";

  return src;
}

// 프로젝트 배열에서 중복 없는 항목 추출
function getUniqueValues(key) {
  return [...new Set(
    projects.flatMap(project =>
      Array.isArray(project[key]) ? project[key] : []
    ).filter(value => typeof value === "string" && value.trim())
  )].sort((a, b) => a.localeCompare(b, "ko"));
}


/* ========================================
  04. PROJECT SORT
======================================== */

const sortedProjects = [...projects].sort((a, b) =>
  String(b.sortDate).localeCompare(String(a.sortDate)) ||
  Number(b.id) - Number(a.id)
);


/* ========================================
  05. FILTER OPTIONS
======================================== */

function renderFilterOptions(container, type, values) {
  const options = ["전체", ...values];

  container.innerHTML = options.map(value => `
    <button type="button"
      data-filter-type="${type}"
      data-filter-value="${escapeHTML(value)}"
      aria-pressed="${value === "전체"}">
      ${escapeHTML(value)}
    </button>
  `).join("");
}

function initFilters() {
  renderFilterOptions(sourceFilters, "source", ["소스 공개"]); // 추가
  renderFilterOptions(roleFilters, "role", getUniqueValues("role"));
  renderFilterOptions(skillFilters, "skill", getUniqueValues("skills"));
}


/* ========================================
  06. PROJECT FILTER
======================================== */

function getFilteredProjects() {
  return sortedProjects.filter(project => {
    // getSafeUrl : 실제로 유효한 HTTP 또는 HTTPS 주소가 존재하는 프로젝트만 소스 공개 대상으로 처리
    // 추가
    const sourceMatch = currentSource === "전체" ||
      (currentSource === "소스 공개" && !!getSafeUrl(project.repoUrl));

    const roleMatch = currentRole === "전체" ||
      (Array.isArray(project.role) && project.role.includes(currentRole));

    const skillMatch = currentSkill === "전체" ||
      (Array.isArray(project.skills) && project.skills.includes(currentSkill));

    return sourceMatch && roleMatch && skillMatch;
  });
}


/* ========================================
  07. PROJECT CARD
======================================== */

function renderMetaItem(label, value) {
  if (value === null || value === undefined || value === "") return "";

  const text = Array.isArray(value) ? value.join(" · ") : value;

  return `
    <div class="project-meta-item">
      <span class="project-meta-label">${escapeHTML(label)}</span>
      <span class="project-meta-value">${escapeHTML(text)}</span>
    </div>
  `;
}

function renderThumbnail(project) {
  const src = getSafeImageUrl(project.thumbnail);

  if (!src) {
    return `
      <div class="project-thumbnail empty">
        <span>No Image</span>
      </div>
    `;
  }

  return `
    <div class="project-thumbnail">
      <img src="${escapeHTML(src)}" alt="${escapeHTML(project.title)} 프로젝트 화면" loading="lazy" decoding="async">
    </div>
  `;
}

function renderProject(project) {
  const repoUrl = getSafeUrl(project.repoUrl);

  return `
    <li class="project-item" data-project-id="${escapeHTML(project.id)}">
      ${currentView === "grid" ? renderThumbnail(project) : ""}

      <div class="project-top">
        <h3 class="project-title">${escapeHTML(project.title)}</h3>
        <span class="project-period">${escapeHTML(project.period)}</span>
      </div>

      ${project.description ? `
        <p class="project-description">
          ${escapeHTML(project.description)}
        </p>
      ` : ""}

      <div class="project-meta">
        ${renderMetaItem("고객사", project.client)}
        ${renderMetaItem("개발사", project.agency)}
        ${renderMetaItem("담당 역할", project.role)}
        ${renderMetaItem("사용 기술", project.skills)}
      </div>

      <div class="project-links">
        ${repoUrl ? `
          <a href="${escapeHTML(repoUrl)}"
            target="_blank"
            rel="noopener noreferrer">
            GitHub 소스 보기 ↗
          </a>
        ` : `
          <span class="private">소스 비공개</span>
        `}
      </div>

    </li>
  `;
}


/* ========================================
  08. PROJECT RENDER
======================================== */

function renderProjects() {
  const filteredProjects = getFilteredProjects();

  projectCount.textContent = `${filteredProjects.length}개`;

  if (filteredProjects.length === 0) {
    projectList.innerHTML = `<li class="project-empty">조건에 맞는 프로젝트가 없습니다.</li>`;
    return;
  }
  projectList.innerHTML = filteredProjects.map(renderProject).join("");
}


/* ========================================
  09. FILTER EVENT
======================================== */

function updateFilterState(container, type, value) {
  if (type === "source") currentSource = value; // 추가
  if (type === "role") currentRole = value;
  if (type === "skill") currentSkill = value;

  container.querySelectorAll("button").forEach(button => {
    const selected = button.dataset.filterValue === value;
    button.setAttribute("aria-pressed", selected);
  });

  renderProjects();
}

function initFilterEvents() {
  // 추가
  [sourceFilters, roleFilters, skillFilters].forEach(container => {
    container.addEventListener("click", event => {
      const button = event.target.closest("button[data-filter-type]");
      if (!button || !container.contains(button)) return;

      updateFilterState(
        container,
        button.dataset.filterType,
        button.dataset.filterValue
      );
    });
  });
}


/* ========================================
  10. VIEW TOGGLE
======================================== */

function getSavedView() {
  try {
    const savedView = localStorage.getItem(STORAGE_KEY);
    return ["list", "grid"].includes(savedView) ? savedView : "list";
  } catch {
    return "list";
  }
}

function setView(view) {
  if (!["list", "grid"].includes(view)) return;

  currentView = view;

  projectList.dataset.view = view;

  viewToggle.querySelectorAll("button[data-view]").forEach(button => {
    button.setAttribute("aria-pressed", button.dataset.view === view);
  });

  try {
    localStorage.setItem(STORAGE_KEY, view);
  } catch {
    // 저장이 불가능한 환경에서는 현재 화면 상태만 유지
  }

  renderProjects();
}

function initViewToggle() {
  viewToggle.addEventListener("click", event => {
    const button = event.target.closest("button[data-view]");
    if (!button || !viewToggle.contains(button)) return;

    setView(button.dataset.view);
  });
}


/* ========================================
  11. IMAGE ERROR
======================================== */

function initImageError() {
  projectList.addEventListener("error", event => {
    if (event.target.tagName !== "IMG") return;

    const thumbnail = event.target.closest(".project-thumbnail");
    if (!thumbnail) return;

    thumbnail.classList.add("empty");
    thumbnail.innerHTML = "<span>No Image</span>";
  }, true);
}


/* ========================================
  12. INITIALIZE
======================================== */

function init() {
  initFilters();
  initFilterEvents();
  initViewToggle();
  initImageError();

  setView(currentView);
}

init();
