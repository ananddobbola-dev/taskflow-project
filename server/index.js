
const express = require("express");
const cors = require("cors");
const fs = require("fs");
const path = require("path");

const { calculateSchedule } = require("./scheduler");

const app = express();
const PORT = process.env.PORT || 3000;
const DIST_DIR = path.join(__dirname, "..", "dist");

app.use(cors());
app.use(express.json());

const DATA_FILE = process.env.TASKFLOW_DATA_FILE
  ? path.resolve(process.env.TASKFLOW_DATA_FILE)
  : path.join(__dirname, "data.json");

// Initialize JSON database
function readData() {
  if (!fs.existsSync(DATA_FILE)) {
    const initialData = { projects: [], tasks: [] };
    fs.writeFileSync(DATA_FILE, JSON.stringify(initialData, null, 2));
  }

  return JSON.parse(fs.readFileSync(DATA_FILE, "utf8"));
}

function saveData(data) {
  const directory = path.dirname(DATA_FILE);
  fs.mkdirSync(directory, { recursive: true });

  const tempFile = `${DATA_FILE}.${process.pid}.tmp`;
  fs.writeFileSync(tempFile, JSON.stringify(data, null, 2));
  fs.renameSync(tempFile, DATA_FILE);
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

// Delete project and all tasks belonging to it
app.delete("/api/projects/:id", (req, res) => {
  try {
    const data = readData();
    const projectIndex = data.projects.findIndex(
      project => project.id === req.params.id
    );

    if (projectIndex === -1) {
      return res.status(404).json({
        error: "Project not found."
      });
    }

    const [deletedProject] = data.projects.splice(projectIndex, 1);
    data.tasks = data.tasks.filter(
      task => task.project_id !== req.params.id
    );
    saveData(data);

    res.json({
      success: true,
      message: "Project deleted successfully.",
      deletedProject
    });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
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

// Delete task and remove its dependencies from other tasks
app.delete("/api/tasks/:id", (req, res) => {
  try {
    const data = readData();

    const task = data.tasks.find(
  item =>
    item.task_code === req.params.id &&
    item.project_id === req.body?.project_id
);

    if (!task) {
      return res.status(404).json({
        success: false,
        error: "Task not found."
      });
    }

    // Remove the selected task
    data.tasks = data.tasks.filter(
      item => item.id !== req.params.id
    );

    // Remove its task code from dependent tasks
    data.tasks = data.tasks.map(item => ({
      ...item,
      dependencies: (item.dependencies || []).filter(
        dependency => dependency !== task.task_code
      )
    }));

    saveData(data);

    res.json({
      success: true,
      message: `${task.task_code} deleted successfully.`,
      deletedTask: task.task_code
    });

  } catch (error) {
    res.status(500).json({
      success: false,
      error: error.message
    });
  }
});

app.delete(
  "/api/projects/:projectId/tasks/:taskId",
  (req, res) => {
    try {
      const { projectId, taskId } = req.params;

      const data = JSON.parse(
        fs.readFileSync(DATA_FILE, "utf8")
      );

      const taskIndex = data.tasks.findIndex(
        (task) =>
          String(task.task_code) === taskId &&
          String(task.project_id) === projectId
      );

      if (taskIndex === -1) {
        return res.status(404).json({
          error: "Task not found",
        });
      }

      data.tasks.splice(taskIndex, 1);

      // Remove deleted task from other dependencies
      data.tasks.forEach((task) => {
        task.dependencies = (
          task.dependencies || []
        ).filter((dependency) => dependency !== taskId);
      });

      fs.writeFileSync(
        DATA_FILE,
        JSON.stringify(data, null, 2)
      );

      res.json({
        success: true,
        message: "Task deleted successfully",
      });
    } catch (error) {
      res.status(500).json({
        error: error.message,
      });
    }
  }
);


app.put(
  "/api/projects/:projectId/tasks/:taskId",
  (req, res) => {
    try {
      const { projectId, taskId } = req.params;

      const { name, duration, dependencies } = req.body;

      const data = JSON.parse(
        fs.readFileSync(DATA_FILE, "utf8")
      );

      const task = data.tasks.find(
        (item) =>
          String(item.task_code) === taskId &&
          String(item.project_id) === projectId
      );

      if (!task) {
        return res.status(404).json({
          error: "Task not found",
        });
      }

      if (
        !name ||
        typeof name !== "string" ||
        !Number.isFinite(Number(duration)) ||
        Number(duration) < 0 ||
        !Array.isArray(dependencies)
      ) {
        return res.status(400).json({
          error: "Invalid task details",
        });
      }

      // Validate dependency IDs exist in the same project.
      const validTaskIds = new Set(
        data.tasks
          .filter(
            (item) =>
              String(item.project_id) === projectId
          )
          .map((item) => String(item.task_code))
      );

      const invalidDependencies = dependencies.filter(
        (id) =>
          !validTaskIds.has(String(id)) ||
          String(id) === taskId
      );

      if (invalidDependencies.length > 0) {
        return res.status(400).json({
          error:
            "Dependencies must reference other existing tasks. A task cannot depend on itself.",
        });
      }

      // Update task details.
      task.name = name.trim();
      task.duration = Number(duration);
      task.dependencies = dependencies.map(String);

      fs.writeFileSync(
        DATA_FILE,
        JSON.stringify(data, null, 2)
      );

      return res.json({
        success: true,
        message: "Task updated successfully",
        task,
      });

    } catch (error) {
      console.error("Update task error:", error);

      return res.status(500).json({
        error: error.message,
      });
    }
  }
);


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
    application: "TaskFlow",
    storage: process.env.TASKFLOW_DATA_FILE
      ? "configured"
      : "local"
  });
});

// Serve the built frontend and support client-side routes in production.
app.use(express.static(DIST_DIR));
app.get("*", (req, res, next) => {
  if (!req.accepts("html")) {
    return next();
  }

  const indexFile = path.join(DIST_DIR, "index.html");
  if (!fs.existsSync(indexFile)) {
    return res.status(404).json({
      error: "Frontend build not found. Run npm run build."
    });
  }

  res.sendFile(indexFile);
});

if (require.main === module) {
  app.listen(PORT, () => {
    console.log(
      `TaskFlow running at http://localhost:${PORT}`
    );
  });
}

module.exports = { app };
