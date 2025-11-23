// State management
let currentUser = null;
let projects = [];
let tasks = [];
let selectedProject = null;
let selectedTask = null;
let editedDeadline = "";
let editedStatus = "";

const API_URL = "http://localhost:3000/api";

// Status mapping between Hungarian and English
const statusMap = {
  plan: "Terv",
  "in-progress": "Folyamatban",
  finished: "Kész",
  Terv: "plan",
  Folyamatban: "in-progress",
  Kész: "finished",
};

// Initialize app
document.addEventListener("DOMContentLoaded", function () {
  initializeApp();
  setupEventListeners();
});

async function initializeApp() {
  // Check if user is logged in
  const storedUser = localStorage.getItem("currentUser");
  if (storedUser) {
    currentUser = JSON.parse(storedUser);
    await loadProjects();
    await loadTasks();
    showDashboard();
  } else {
    showLoginPage();
  }
}

function setupEventListeners() {
  // Login/Register tabs
  const tabs = document.querySelectorAll(".tab");
  tabs.forEach((tab) => {
    tab.addEventListener("click", function () {
      const tabName = this.dataset.tab;
      switchTab(tabName);
    });
  });

  // Login form
  document
    .getElementById("login-form")
    .addEventListener("submit", function (e) {
      e.preventDefault();
      handleLogin();
    });

  // Register form
  document
    .getElementById("register-form")
    .addEventListener("submit", function (e) {
      e.preventDefault();
      handleRegister();
    });

  // Create task form
  document
    .getElementById("create-task-form")
    .addEventListener("submit", function (e) {
      e.preventDefault();
      handleCreateTask();
    });

  // Create project form
  document
    .getElementById("create-project-form")
    .addEventListener("submit", function (e) {
      e.preventDefault();
      handleCreateProject();
    });

  // Status buttons in modal
  const statusButtons = document.querySelectorAll(".btn-status");
  statusButtons.forEach((btn) => {
    btn.addEventListener("click", function () {
      const status = this.dataset.status;
      setModalStatus(status);
    });
  });
}

// API calls
async function apiCall(endpoint, method = "GET", data = null) {
  try {
    const options = {
      method,
      headers: {
        "Content-Type": "application/json",
      },
    };

    if (data) {
      options.body = JSON.stringify(data);
    }

    const response = await fetch(`${API_URL}${endpoint}`, options);

    if (!response.ok) {
      const error = await response.json();
      throw new Error(error.error || "Request failed");
    }

    return await response.json();
  } catch (error) {
    console.error("API Error:", error);
    throw error;
  }
}

// Project management
async function loadProjects() {
  try {
    projects = await apiCall("/projects");
  } catch (error) {
    console.error("Hiba történt a projektek betöltése során:", error);
    alert("Hiba történt a projektek betöltése során. Kérjük próbálja újra.");
    projects = [];
  }
}

// Task management
async function loadTasks() {
  try {
    const dbTasks = await apiCall("/tasks");

    // Transform database tasks to app format
    tasks = dbTasks.map((task) => ({
      id: task.id.toString(),
      title: task.title,
      description: task.description || "",
      status: statusMap[task.status] || "plan",
      assignee_id: task.assignee_id,
      createdAt:
        task.created_at || task.project_start_date || new Date().toISOString(),
      updatedAt: task.updated_at || new Date().toISOString(),
      deadline: task.due_date,
      project_id: task.project_id,
    }));
  } catch (error) {
    console.error("Hiba történt a feladatok betöltése során:", error);
    alert("Hiba történt a feladatok betöltése során. Kérjük próbálja újra.");
    tasks = [];
  }
}

// Authentication
async function handleLogin() {
  const email = document.getElementById("login-username").value;
  const password = document.getElementById("login-password").value;

  try {
    const response = await apiCall("/login", "POST", { email, password });

    currentUser = {
      id: response.user.id,
      email: response.user.email,
      role: response.user.role,
    };

    localStorage.setItem("currentUser", JSON.stringify(currentUser));
    await loadProjects();
    await loadTasks();
    showDashboard();
  } catch (error) {
    alert("Helytelen email, vagy jelszó");
  }
}

async function handleRegister() {
  const email = document.getElementById("register-username").value;
  const password = document.getElementById("register-password").value;
  const role = document.getElementById("register-role").value;

  try {
    await apiCall("/register", "POST", { email, password, role });

    alert("Sikeres regisztráció!");
    switchTab("login");

    // Clear form
    document.getElementById("register-username").value = "";
    document.getElementById("register-password").value = "";
  } catch (error) {
    alert(error.message || "Regisztráció sikertelen!");
  }
}

function logout() {
  currentUser = null;
  selectedProject = null;
  localStorage.removeItem("currentUser");
  showLoginPage();
}

// Navigation
function switchTab(tabName) {
  const tabs = document.querySelectorAll(".tab");
  const forms = document.querySelectorAll(".auth-form");

  tabs.forEach((tab) => {
    if (tab.dataset.tab === tabName) {
      tab.classList.add("active");
    } else {
      tab.classList.remove("active");
    }
  });

  forms.forEach((form) => {
    if (form.id === `${tabName}-form`) {
      form.classList.add("active");
    } else {
      form.classList.remove("active");
    }
  });
}

function showLoginPage() {
  document.getElementById("login-page").classList.add("active");
  document.getElementById("user-dashboard").classList.remove("active");
  document.getElementById("admin-dashboard").classList.remove("active");
}

function showDashboard() {
  document.getElementById("login-page").classList.remove("active");

  if (currentUser.role === "admin") {
    document.getElementById("admin-dashboard").classList.add("active");
    document.getElementById("user-dashboard").classList.remove("active");
    renderAdminDashboard();
  } else {
    document.getElementById("user-dashboard").classList.add("active");
    document.getElementById("admin-dashboard").classList.remove("active");
    renderUserDashboard();
  }
}

function backToProjects() {
  selectedProject = null;
  showDashboard();
}

// User Dashboard
function renderUserDashboard() {
  // Show projects view, hide tasks view
  document.getElementById("user-projects-view").style.display = "block";
  document.getElementById("user-tasks-view").style.display = "none";
  document.getElementById("user-back-btn").style.display = "none";

  if (selectedProject) {
    renderUserProjectTasks();
  } else {
    renderUserProjects();
  }
}

function renderUserProjects() {
  const projectsGrid = document.getElementById("user-projects-grid");
  projectsGrid.innerHTML = "";

  if (projects.length === 0) {
    projectsGrid.innerHTML =
      '<p style="color: #9ca3af; text-align: center; padding: 2rem;">Nincsenek projektek</p>';
    return;
  }

  projects.forEach((project) => {
    const projectCard = createProjectCard(project);
    projectCard.addEventListener("click", () => openProject(project));
    projectsGrid.appendChild(projectCard);
  });
}

function renderUserProjectTasks() {
  document.getElementById("user-projects-view").style.display = "none";
  document.getElementById("user-tasks-view").style.display = "block";
  document.getElementById("user-back-btn").style.display = "inline-flex";

  document.getElementById("user-project-title").textContent =
    selectedProject.name;

  const projectTasks = tasks.filter((t) => t.project_id === selectedProject.id);

  // Update stats
  const planCount = projectTasks.filter((t) => t.status === "plan").length;
  const progressCount = projectTasks.filter(
    (t) => t.status === "in-progress"
  ).length;
  const finishedCount = projectTasks.filter(
    (t) => t.status === "finished"
  ).length;

  document.getElementById("user-plan-count").textContent = planCount;
  document.getElementById("user-progress-count").textContent = progressCount;
  document.getElementById("user-finished-count").textContent = finishedCount;

  // Render tasks list
  const tasksList = document.getElementById("user-tasks-list");
  tasksList.innerHTML = "";

  if (projectTasks.length === 0) {
    tasksList.innerHTML =
      '<p style="color: #9ca3af; text-align: center; padding: 2rem;">Ebben a projektben nincsenek feladatok</p>';
    return;
  }

  projectTasks.forEach((task) => {
    const taskItem = createTaskItem(task);
    taskItem.addEventListener("click", () => openTaskModal(task));
    tasksList.appendChild(taskItem);
  });
}

// Admin Dashboard
function renderAdminDashboard() {
  // Show projects view, hide tasks view
  document.getElementById("admin-projects-view").style.display = "block";
  document.getElementById("admin-tasks-view").style.display = "none";
  document.getElementById("admin-back-btn").style.display = "none";
  document.getElementById("new-task-btn").style.display = "none";
  // Hide New Project button in task view
  if (selectedProject) {
    document.getElementById("new-project-btn").style.display = "none";
  } else {
    document.getElementById("new-project-btn").style.display = "inline-flex";
  }

  if (selectedProject) {
    renderAdminProjectTasks();
  } else {
    renderAdminProjects();
  }
}

function renderAdminProjects() {
  const projectsGrid = document.getElementById("admin-projects-grid");
  projectsGrid.innerHTML = "";

  if (projects.length === 0) {
    projectsGrid.innerHTML =
      '<p style="color: #9ca3af; text-align: center; padding: 2rem;">Nincsenek projektek</p>';
    return;
  }

  projects.forEach((project) => {
    const projectCard = createProjectCard(project);
    projectCard.addEventListener("click", () => openProject(project));
    projectsGrid.appendChild(projectCard);
  });
}

function renderAdminProjectTasks() {
  document.getElementById("admin-projects-view").style.display = "none";
  document.getElementById("admin-tasks-view").style.display = "block";
  document.getElementById("admin-back-btn").style.display = "inline-flex";
  document.getElementById("new-task-btn").style.display = "inline-flex";

  document.getElementById("admin-project-title").textContent =
    selectedProject.name;

  const projectTasks = tasks.filter((t) => t.project_id === selectedProject.id);

  // Update stats
  const planCount = projectTasks.filter((t) => t.status === "plan").length;
  const progressCount = projectTasks.filter(
    (t) => t.status === "in-progress"
  ).length;
  const finishedCount = projectTasks.filter(
    (t) => t.status === "finished"
  ).length;

  document.getElementById("admin-plan-count").textContent = planCount;
  document.getElementById("admin-progress-count").textContent = progressCount;
  document.getElementById("admin-finished-count").textContent = finishedCount;

  // Render tasks list
  const tasksList = document.getElementById("admin-tasks-list");
  tasksList.innerHTML = "";

  if (projectTasks.length === 0) {
    tasksList.innerHTML =
      '<p style="color: #9ca3af; text-align: center; padding: 2rem;">Ebben a projektben nincsenek feladatok</p>';
    return;
  }

  projectTasks.forEach((task) => {
    const taskItem = createTaskItem(task);
    taskItem.addEventListener("click", () => openTaskModal(task));
    tasksList.appendChild(taskItem);
  });
}

function openProject(project) {
  selectedProject = project;
  showDashboard();
}

// Create project card
function createProjectCard(project) {
  const card = document.createElement("div");
  card.className = "project-card";

  const projectTasks = tasks.filter((t) => t.project_id === project.id);
  const taskCount = projectTasks.length;

  card.innerHTML = `
        <div class="project-card-header">
            <div class="project-icon">
                <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                    <path d="M3 9l9-7 9 7v11a2 2 0 01-2 2H5a2 2 0 01-2-2z"/>
                    <polyline points="9 22 9 12 15 12 15 22"/>
                </svg>
            </div>
            <div>
                <h3>${project.name}</h3>
            </div>
        </div>
        <p>${project.description}</p>
        <div class="project-meta">
            <div class="project-meta-item">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                    <polyline points="9 11 12 14 22 4"/>
                    <path d="M21 12v7a2 2 0 01-2 2H5a2 2 0 01-2-2V5a2 2 0 012-2h11"/>
                </svg>
                ${taskCount} feladat
            </div>
            <div class="project-meta-item">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                    <rect x="3" y="4" width="18" height="18" rx="2" ry="2"/>
                    <line x1="16" y1="2" x2="16" y2="6"/>
                    <line x1="8" y1="2" x2="8" y2="6"/>
                    <line x1="3" y1="10" x2="21" y2="10"/>
                </svg>
                ${formatDate(project.start_date)}
            </div>
        </div>
    `;

  return card;
}

// Create task item
function createTaskItem(task) {
  const item = document.createElement("div");
  item.className = "task-item";

  const statusLabels = {
    plan: "Terv",
    "in-progress": "Folyamatban",
    finished: "Kész",
  };

  const isFinished = task.status === "finished";

  item.innerHTML = `
        <div class="task-item-left">
            <div class="task-checkbox ${isFinished ? "checked" : ""}">
                ${
                  isFinished
                    ? '<svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3"><polyline points="20 6 9 17 4 12"/></svg>'
                    : ""
                }
            </div>
            <div class="task-item-content">
                <div class="task-item-title">${task.title}</div>
                <div class="task-item-meta">
                    <span>
                        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                            <rect x="3" y="4" width="18" height="18" rx="2" ry="2"/>
                            <line x1="16" y1="2" x2="16" y2="6"/>
                            <line x1="8" y1="2" x2="8" y2="6"/>
                            <line x1="3" y1="10" x2="21" y2="10"/>
                        </svg>
                        Határidő: ${formatDate(task.deadline)}
                    </span>
                </div>
            </div>
        </div>
        <div class="task-item-right">
            <span class="badge badge-${getTaskColor(task.status)}">${
    statusLabels[task.status]
  }</span>
        </div>
    `;

  return item;
}

function getTaskColor(status) {
  const colors = {
    plan: "blue",
    "in-progress": "orange",
    finished: "green",
  };
  return colors[status] || "blue";
}

// Modal functions
function openTaskModal(task) {
  selectedTask = task;
  editedDeadline = formatDateForInput(task.deadline);
  editedStatus = task.status;

  const modal = document.getElementById("task-modal");
  modal.classList.add("active");

  // Populate modal
  document.getElementById("modal-task-title").textContent = task.title;
  document.getElementById("modal-task-deadline").value = editedDeadline;

  const statusLabels = {
    plan: "Plan",
    "in-progress": "In Progress",
    finished: "Finished",
  };

  const badge = document.getElementById("modal-task-badge");
  badge.textContent = statusLabels[task.status];
  badge.className = `badge badge-${getTaskColor(task.status)}`;

  // Show/hide admin controls
  const isAdmin = currentUser && currentUser.role === "admin";
  document.getElementById("modal-status-section").style.display = isAdmin
    ? "block"
    : "none";
  document.getElementById("modal-confirm-btn").style.display = isAdmin
    ? "inline-flex"
    : "none";
  document.getElementById("modal-delete-btn").style.display = isAdmin
    ? "inline-flex"
    : "none";

  if (!isAdmin) {
    document.getElementById("modal-task-deadline").disabled = true;
  } else {
    document.getElementById("modal-task-deadline").disabled = false;
  }

  // Update status buttons
  setModalStatus(task.status);
}

function closeTaskModal() {
  document.getElementById("task-modal").classList.remove("active");
  selectedTask = null;
}

function setModalStatus(status) {
  editedStatus = status;
  const buttons = document.querySelectorAll(".btn-status");
  buttons.forEach((btn) => {
    if (btn.dataset.status === status) {
      btn.classList.add("active");
    } else {
      btn.classList.remove("active");
    }
  });
}

async function confirmTaskChanges() {
  if (!selectedTask) return;

  const newDeadline = document.getElementById("modal-task-deadline").value;

  try {
    // Convert status to Hungarian for database
    const dbStatus = statusMap[editedStatus];

    await apiCall(`/tasks/${selectedTask.id}`, "PUT", {
      title: selectedTask.title,
      status: dbStatus,
      due_date: new Date(newDeadline).toISOString(),
    });

    await loadTasks();
    showDashboard();
    closeTaskModal();
  } catch (error) {
    alert("Feladat frissítése sikertelen. Kérjük próbálja újra.");
  }
}

async function deleteTaskFromModal() {
  if (!selectedTask) return;

  if (confirm("Biztosan törli ezt a feladatot?")) {
    try {
      await apiCall(`/tasks/${selectedTask.id}`, "DELETE");

      await loadTasks();
      showDashboard();
      closeTaskModal();
    } catch (error) {
      alert("Feladat törlése sikertelen. Kérjük próbálja újra.");
    }
  }
}

function openCreateProject() {
  document.getElementById("create-project-modal").classList.add("active");
  document.getElementById("create-project-form").reset();
}

function closeCreateProjectDialog() {
  document.getElementById("create-project-modal").classList.remove("active");
  document.getElementById("create-project-form").reset();
}

async function handleCreateProject() {
  const name = document.getElementById("create-project-name").value;
  const description = document.getElementById(
    "create-project-description"
  ).value;

  try {
    await apiCall("/projects", "POST", {
      name,
      description,
      owner_id: currentUser.id,
    });

    await loadProjects();
    showDashboard();
    closeCreateProjectDialog();
  } catch (error) {
    alert("Projekt létrehozása sikertelen. Kérjük próbálja újra.");
  }
}

// Create Task Dialog
function openCreateDialog() {
  if (!selectedProject) {
    alert("Kérjük válasszon ki egy projektet!");
    return;
  }

  document.getElementById("create-modal").classList.add("active");

  // Set default deadline to tomorrow
  const tomorrow = new Date();
  tomorrow.setDate(tomorrow.getDate() + 1);
  document.getElementById("create-task-deadline").value = formatDateForInput(
    tomorrow.toISOString()
  );
}

function closeCreateDialog() {
  document.getElementById("create-modal").classList.remove("active");
  document.getElementById("create-task-form").reset();
}

async function handleCreateTask() {
  const title = document.getElementById("create-task-title").value;
  const deadline = document.getElementById("create-task-deadline").value;

  try {
    await apiCall("/tasks", "POST", {
      title,
      description: "",
      assignee_id: currentUser.id,
      due_date: new Date(deadline).toISOString(),
      project_id: selectedProject.id,
    });

    await loadTasks();
    showDashboard();
    closeCreateDialog();
  } catch (error) {
    alert("Feladat létrehozása sikertelen. Kérjük próbálja újra.");
  }
}

// Utility functions
function formatDate(dateString) {
  const date = new Date(dateString);
  return date.toLocaleDateString("en-US", {
    year: "numeric",
    month: "short",
    day: "numeric",
  });
}

function formatDateForInput(dateString) {
  const date = new Date(dateString);
  return date.toISOString().split("T")[0];
}