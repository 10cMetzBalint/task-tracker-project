import Database from "better-sqlite3";

const db = new Database('./database.sqlite');

// Users table with role field
db.prepare(`CREATE TABLE IF NOT EXISTS users(
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    email TEXT,
    password TEXT,
    role TEXT DEFAULT 'user'
    )`).run();

export const createUser = (email, password, role = 'user') => {
  return db
    .prepare(
      `INSERT INTO users (email, password, role) VALUES (?, ?, ?)`
    )
    .run(email, password, role);
};

export const getUserByEmail = (email) => {
  return db.prepare(`SELECT * FROM users WHERE email = ?`).get(email);
};

export const getAllUsers = () => {
  return db.prepare(`SELECT id, email, role FROM users`).all();
};

// Create default demo users
const defaultUsers = [
  { email: 'admin@example.com', password: '$2b$10$YourHashedPasswordHere1', role: 'admin' },
  { email: 'user@example.com', password: '$2b$10$YourHashedPasswordHere2', role: 'user' }
];

// Check if users exist before creating
const existingUsersCount = db.prepare(`SELECT COUNT(*) as count FROM users`).get();
if (existingUsersCount.count === 0) {
  // For demo purposes, using simple passwords (in production, these should be properly hashed)
  // Password: "admin123" and "user123"
  const bcrypt = await import('bcrypt');
  const adminHash = await bcrypt.hash('admin123', 10);
  const userHash = await bcrypt.hash('user123', 10);
  
  createUser('admin@example.com', adminHash, 'admin');
  createUser('user@example.com', userHash, 'user');
}

// Projects table
db.prepare(`CREATE TABLE IF NOT EXISTS projects(
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT,
    description TEXT,
    owner_id INTEGER,
    start_date DATETIME,
    FOREIGN KEY (owner_id) REFERENCES users(id)
    )`).run();

export const getAllProjects = () => db.prepare(`SELECT * FROM projects`).all();

export const createProject = (name, description, owner_id, start_date) => {
  return db
    .prepare(
      `INSERT INTO projects (name, description, owner_id, start_date) VALUES (?, ?, ?, ?)`
    )
    .run(name, description, owner_id, start_date);
};

const initializeDefaultProject = (name, description, owner_id, start_date) => {
  return db
    .prepare(
      `INSERT INTO projects (name, description, owner_id, start_date) VALUES (?, ?, ?, ?)`
    )
    .run(name, description, owner_id, start_date);
};

// Create default project if none exist
const existingProjectsCount = db.prepare(`SELECT COUNT(*) as count FROM projects`).get();
if (existingProjectsCount.count === 0) {
  initializeDefaultProject('Első projekt', 'egyszerű feladatok', 1, new Date().toISOString());
}

// Tasks table with additional fields
db.prepare(`CREATE TABLE IF NOT EXISTS tasks(
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    project_id INTEGER,
    assignee_id INTEGER,
    title TEXT,
    description TEXT,
    status TEXT,
    due_date DATETIME,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    updated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (project_id) REFERENCES projects(id),
    FOREIGN KEY (assignee_id) REFERENCES users(id)
    )`).run();

export const createTask = (project_id, assignee_id, title, status, due_date, description = '') => {
  return db
    .prepare(
      `INSERT INTO tasks (project_id, assignee_id, title, status, due_date, description, created_at, updated_at) 
       VALUES (?, ?, ?, ?, ?, ?, datetime('now'), datetime('now'))`
    )
    .run(project_id, assignee_id, title, status, due_date, description);
};

export const updateTask = (id, title, status, due_date) => {
  return db
    .prepare(
      `UPDATE tasks SET title=?, status=?, due_date=?, updated_at=datetime('now') WHERE id =?`
    )
    .run(title, status, due_date, id);
};

export const deleteTask = (id) => {
  return db
    .prepare(`DELETE FROM tasks WHERE id = ?`)
    .run(id);
};

export const getAllTasks = () => {
  return db.prepare(`
    SELECT 
      t.*,
      u.email as assignee_email,
      p.name as project_name,
      p.start_date as project_start_date
    FROM tasks t
    LEFT JOIN users u ON t.assignee_id = u.id
    LEFT JOIN projects p ON t.project_id = p.id
  `).all();
};

export const getTaskById = (id) => {
  return db.prepare(`
    SELECT 
      t.*,
      u.email as assignee_email,
      p.name as project_name
    FROM tasks t
    LEFT JOIN users u ON t.assignee_id = u.id
    LEFT JOIN projects p ON t.project_id = p.id
    WHERE t.id = ?
  `).get(id);
};

export const getTasksByProject = (project_id) => {
  return db.prepare(`
    SELECT 
      t.*,
      u.email as assignee_email,
      p.name as project_name
    FROM tasks t
    LEFT JOIN users u ON t.assignee_id = u.id
    LEFT JOIN projects p ON t.project_id = p.id
    WHERE t.project_id = ?
  `).all(project_id);
};

// Create some sample tasks if none exist
const existingTasksCount = db.prepare(`SELECT COUNT(*) as count FROM tasks`).get();
if (existingTasksCount.count === 0) {
  const tasks = [
    {
      project_id: 1,
      assignee_id: 2,
      title: 'Új funkciók hozzáadása',
      description: 'Új funkciókkal kell bővíteni a programot',
      status: 'Terv',
      due_date: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString()
    },
    {
      project_id: 1,
      assignee_id: 2,
      title: 'Adatbázis frissítése',
      description: 'Az adatbázis adatainak frissítése és régi adatok törlése',
      status: 'Folyamatban',
      due_date: new Date(Date.now() + 14 * 24 * 60 * 60 * 1000).toISOString()
    },
    {
      project_id: 1,
      assignee_id: 1,
      title: 'Új design tervezése',
      description: 'A projekt megjelenésének frissítése',
      status: 'Kész',
      due_date: new Date(Date.now() - 7 * 24 * 60 * 60 * 1000).toISOString()
    }
  ];

  for (const t of tasks) {
    createTask(t.project_id, t.assignee_id, t.title, t.status, t.due_date, t.description);
  }
}