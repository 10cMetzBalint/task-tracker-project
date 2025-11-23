import express from 'express';
import cors from 'cors';
import bcrypt from 'bcrypt';
import * as db from './db.js';

const app = express();
const PORT = 3000;

app.use(express.json());
app.use(cors());

// Auth endpoints
app.post('/api/login', async (req, res) => {
  try {
    const { email, password } = req.body;
    
    const user = db.getUserByEmail(email);
    
    if (!user) {
      return res.status(401).json({ error: 'Invalid credentials' });
    }
    
    const isValid = await bcrypt.compare(password, user.password);
    
    if (!isValid) {
      return res.status(401).json({ error: 'Invalid credentials' });
    }
    
    res.json({ 
      user: {
        id: user.id,
        email: user.email,
        role: user.role
      }
    });
  } catch (error) {
    res.status(500).json({ error: 'Server error' });
  }
});

app.post('/api/register', async (req, res) => {
  try {
    const { email, password, role } = req.body;
    
    const existingUser = db.getUserByEmail(email);
    if (existingUser) {
      return res.status(400).json({ error: 'Email already exists' });
    }
    
    const hashedPassword = await bcrypt.hash(password, 10);
    const result = db.createUser(email, hashedPassword, role);
    
    res.json({ 
      message: 'User created successfully',
      userId: result.lastInsertRowid
    });
  } catch (error) {
    res.status(500).json({ error: 'Server error' });
  }
});

// Task endpoints
app.get('/api/tasks', (req, res) => {
  try {
    const tasks = db.getAllTasks();
    res.json(tasks);
  } catch (error) {
    res.status(500).json({ error: 'Server error' });
  }
});

app.post('/api/tasks', (req, res) => {
  try {
    const { title, description, assignee_id, due_date, project_id } = req.body;
    
    const result = db.createTask(
      project_id || 1, // Default project
      assignee_id,
      title,
      'Terv', // Default status
      due_date,
      description
    );
    
    res.json({ 
      message: 'Task created successfully',
      taskId: result.lastInsertRowid
    });
  } catch (error) {
    res.status(500).json({ error: 'Server error' });
  }
});

app.put('/api/tasks/:id', (req, res) => {
  try {
    const { id } = req.params;
    const { title, status, due_date } = req.body;
    
    db.updateTask(id, title, status, due_date);
    
    res.json({ message: 'Task updated successfully' });
  } catch (error) {
    res.status(500).json({ error: 'Server error' });
  }
});

app.delete('/api/tasks/:id', (req, res) => {
  try {
    const { id } = req.params;
    db.deleteTask(id);
    
    res.json({ message: 'Task deleted successfully' });
  } catch (error) {
    res.status(500).json({ error: 'Server error' });
  }
});

// User endpoints
app.get('/api/users', (req, res) => {
  try {
    const users = db.getAllUsers();
    res.json(users.map(u => ({ id: u.id, email: u.email, role: u.role })));
  } catch (error) {
    res.status(500).json({ error: 'Server error' });
  }
});

// Project endpoints
app.get('/api/projects', (req, res) => {
  try {
    const projects = db.getAllProjects();
    res.json(projects);
  } catch (error) {
    res.status(500).json({ error: 'Server error' });
  }
});

app.post('/api/projects', (req, res) => {
  try {
    const { name, description, owner_id } = req.body;
    
    const result = db.createProject(
      name,
      description,
      owner_id,
      new Date().toISOString()
    );
    
    res.json({ 
      message: 'Project created successfully',
      projectId: result.lastInsertRowid
    });
  } catch (error) {
    res.status(500).json({ error: 'Server error' });
  }
});

app.get('/api/projects/:id/tasks', (req, res) => {
  try {
    const { id } = req.params;
    const tasks = db.getTasksByProject(id);
    res.json(tasks);
  } catch (error) {
    res.status(500).json({ error: 'Server error' });
  }
});

app.listen(PORT, () => {
  console.log(`Server runs on port ${PORT}`);
});