
const express = require("express");
const cors = require("cors");
const fs = require("fs");
const path = require("path");

const { calculateSchedule } = require("./scheduler");

const app = express();
const PORT = process.env.PORT || 3000;

app.use(cors());
app.use(express.json());

const DATA_FILE = path.join(__dirname, "data.json");

// Initialize JSON database
function readData() {
  if (!fs.existsSync(DATA_FILE)) {
    const initialData = { projects: [], tasks: [] };
    fs.writeFileSync(DATA_FILE, JSON.stringify(initialData, null, 2));
  }

  return JSON.parse(fs.readFileSync(DATA_FILE, "utf8"));
}

function saveData(data) {
  fs.writeFileSync(DATA_FILE, JSON.stringify(data, null, 2));
}

// Create project
app.post("/api/projects", (req, res) => {
  try {
    const { name, description = "" } = req.body;

    if (!name || !name.trim()) {
      return res.status(400).json({
        error: "Project name is required."
      });
    }

    const data = readData();

    const project = {
      id: Date.now().toString(),
      name: name.trim(),
      description,
      created_at: new Date().toISOString()
    };

    data.projects.push(project);
    saveData(data);

    res.status(201).json(project);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Get projects
app.get("/api/projects", (req, res) => {
  const data = readData();
  res.json(data.projects);
});

// Get project tasks
app.get("/api/projects/:id/tasks", (req, res) => {
  const data = readData();

  const tasks = data.tasks.filter(
    task => task.project_id === req.params.id
  );

  res.json(tasks);
});

// Add task
app.post("/api/projects/:id/tasks", (req, res) => {
  try {
    const {
      task_code,
      name,
      duration,
      dependencies = []
    } = req.body;

    const data = readData();

    const project = data.projects.find(
      p => p.id === req.params.id
    );

    if (!project) {
      return res.status(404).json({
        error: "Project not found."
      });
    }

    if (
      !task_code ||
      !name ||
      !Number.isFinite(duration) ||
      duration < 0 ||
      !Array.isArray(dependencies)
    ) {
      return res.status(400).json({
        error: "Invalid task information."
      });
    }

    const existing = data.tasks.find(
      task =>
        task.project_id === req.params.id &&
        task.task_code === task_code
    );

    if (existing) {
      return res.status(400).json({
        error: "Task ID already exists."
      });
    }

    const task = {
      id: Date.now().toString(),
      project_id: req.params.id,
      task_code,
      name,
      duration,
      dependencies
    };

    data.tasks.push(task);
    saveData(data);

    res.status(201).json(task);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Delete task
app.delete("/api/tasks/:id", (req, res) => {
  const data = readData();

  const task = data.tasks.find(
    item => item.id === req.params.id
  );

  if (!task) {
    return res.status(404).json({
      error: "Task not found."
    });
  }

  const dependentTasks = data.tasks.filter(
    item =>
      item.project_id === task.project_id &&
      item.dependencies.includes(task.task_code)
  );

  if (dependentTasks.length > 0) {
    return res.status(400).json({
      error: "Cannot delete this task because other tasks depend on it."
    });
  }

  data.tasks = data.tasks.filter(
    item => item.id !== req.params.id
  );

  saveData(data);

  res.json({
    message: "Task deleted successfully."
  });
});

// Calculate schedule
app.post("/api/projects/:id/schedule", (req, res) => {
  try {
    const data = readData();

    const project = data.projects.find(
      p => p.id === req.params.id
    );

    if (!project) {
      return res.status(404).json({
        error: "Project not found."
      });
    }

    const tasks = data.tasks
      .filter(task => task.project_id === req.params.id)
      .map(task => ({
        id: task.task_code,
        name: task.name,
        duration: task.duration,
        dependencies: task.dependencies
      }));

    const result = calculateSchedule(tasks);

    res.json(result);
  } catch (error) {
    res.status(400).json({
      error: error.message
    });
  }
});

// Health check
app.get("/api/health", (req, res) => {
  res.json({
    status: "OK",
    application: "TaskFlow"
  });
});

// Start server
app.listen(PORT, () => {
  console.log(
    `TaskFlow API running at http://localhost:${PORT}`
  );
});
