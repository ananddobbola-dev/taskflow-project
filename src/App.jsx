
import { useEffect, useMemo, useState } from "react";
import ReactFlow, {
  Background,
  Controls,
  MiniMap,
  MarkerType,
} from "reactflow";

import "reactflow/dist/style.css";

import {
  Activity,
  AlertCircle,
  ArrowRight,
  BarChart3,
  CalendarDays,
  Check,
  Clock3,
  GitBranch,
  Layers3,
  Plus,
  RefreshCw,
  Trash2,
  Workflow,
  Zap,
} from "lucide-react";

const API = "/api";

const demoTasks = [
  {
    id: "T1",
    name: "Project Planning",
    duration: 2,
    dependencies: [],
  },
  {
    id: "T2",
    name: "System Design",
    duration: 3,
    dependencies: ["T1"],
  },
  {
    id: "T3",
    name: "Research",
    duration: 4,
    dependencies: ["T1"],
  },
  {
    id: "T4",
    name: "Development",
    duration: 5,
    dependencies: ["T2"],
  },
  {
    id: "T5",
    name: "Testing & Launch",
    duration: 2,
    dependencies: ["T3", "T4"],
  },
];

function StatCard({ icon: Icon, label, value, color }) {
  return (
    <div className="stat-card">
      <div className={`stat-icon ${color}`}>
        <Icon size={20} />
      </div>

      <div>
        <p className="stat-label">{label}</p>
        <h2>{value}</h2>
      </div>
    </div>
  );
}

function App() {
  const [project, setProject] = useState(null);
  const [tasks, setTasks] = useState([]);
  const [schedule, setSchedule] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const [form, setForm] = useState({
    id: "",
    name: "",
    duration: "",
    dependencies: [],
  });

  async function request(url, options = {}) {
    const response = await fetch(url, {
      headers: {
        "Content-Type": "application/json",
      },
      ...options,
    });

    const data = await response.json();

    if (!response.ok) {
      throw new Error(data.error || "Request failed.");
    }

    return data;
  }

  async function createProject() {
    try {
      const data = await request(`${API}/projects`, {
        method: "POST",
        body: JSON.stringify({
          name: "My Project",
          description: "Project created with TaskFlow",
        }),
      });

      setProject(data);
      setTasks([]);
      setSchedule(null);
      setError("");
      setSuccess("Project created successfully.");
    } catch (err) {
      setError(err.message);
    }
  }

  async function loadDemo() {
    setLoading(true);

    try {
      const data = await request(`${API}/projects`, {
        method: "POST",
        body: JSON.stringify({
          name: "TaskFlow Demo Project",
          description: "Critical path scheduling demonstration",
        }),
      });

      setProject(data);

      for (const task of demoTasks) {
        await request(`${API}/projects/${data.id}/tasks`, {
          method: "POST",
          body: JSON.stringify({
            task_code: task.id,
            name: task.name,
            duration: task.duration,
            dependencies: task.dependencies,
          }),
        });
      }

      await refreshTasks(data.id);

      setSuccess("Demo project loaded.");
      setError("");
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  async function refreshTasks(projectId = project?.id) {
    if (!projectId) return;

    const data = await request(
      `${API}/projects/${projectId}/tasks`
    );

    setTasks(
      data.map((task) => ({
        id: task.task_code,
        name: task.name,
        duration: task.duration,
        dependencies: task.dependencies,
      }))
    );

    setSchedule(null);
  }

  async function addTask(event) {
    event.preventDefault();

    if (!project) {
      setError("Create or load a project first.");
      return;
    }

    try {
      await request(`${API}/projects/${project.id}/tasks`, {
        method: "POST",
        body: JSON.stringify({
          task_code: form.id.trim(),
          name: form.name.trim(),
          duration: Number(form.duration),
          dependencies: form.dependencies,
        }),
      });

      await refreshTasks();

      setForm({
        id: "",
        name: "",
        duration: "",
        dependencies: [],
      });

      setSuccess("Task added successfully.");
      setError("");
    } catch (err) {
      setError(err.message);
    }
  }

  async function deleteTask(id) {
    try {
      await request(`${API}/tasks/${id}`, {
        method: "DELETE",
      });

      await refreshTasks();

      setSuccess("Task deleted.");
      setError("");
    } catch (err) {
      setError(err.message);
    }
  }

  async function calculate() {
    if (!project) {
      setError("Create or load a project first.");
      return;
    }

    setLoading(true);

    try {
      const result = await request(
        `${API}/projects/${project.id}/schedule`,
        {
          method: "POST",
        }
      );

      setSchedule(result);
      setError("");
      setSuccess("Schedule calculated successfully.");
    } catch (err) {
      setSchedule(null);
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  const criticalIds = useMemo(
    () => new Set(schedule?.criticalPath || []),
    [schedule]
  );

  const graphNodes = useMemo(() => {
    return tasks.map((task, index) => ({
      id: task.id,
      position: {
        x: (index % 3) * 260,
        y: Math.floor(index / 3) * 150,
      },
      data: {
        label: (
          <div className="graph-node">
            <strong>{task.id}</strong>
            <span>{task.name}</span>
            <small>{task.duration} days</small>
          </div>
        ),
      },
      className: criticalIds.has(task.id)
        ? "critical-node"
        : "normal-node",
    }));
  }, [tasks, criticalIds]);

  const graphEdges = useMemo(() => {
    return tasks.flatMap((task) =>
      task.dependencies.map((dependency) => ({
        id: `${dependency}-${task.id}`,
        source: dependency,
        target: task.id,
        type: "smoothstep",
        animated: criticalIds.has(dependency) &&
          criticalIds.has(task.id),
        markerEnd: {
          type: MarkerType.ArrowClosed,
        },
        style: {
          stroke:
            criticalIds.has(dependency) &&
            criticalIds.has(task.id)
              ? "#8b5cf6"
              : "#94a3b8",
          strokeWidth:
            criticalIds.has(dependency) &&
            criticalIds.has(task.id)
              ? 3
              : 1.5,
        },
      }))
    );
  }, [tasks, criticalIds]);

  useEffect(() => {
    request(`${API}/projects`)
      .then((projects) => {
        if (projects.length > 0) {
          setProject(projects[0]);
        }
      })
      .catch(() => {});
  }, []);

  useEffect(() => {
    if (project?.id) {
      refreshTasks(project.id).catch(() => {});
    }
  }, [project?.id]);

  return (
    <div className="app">
      <aside className="sidebar">
        <div className="brand">
          <div className="brand-icon">
            <Workflow size={24} />
          </div>

          <div>
            <h2>TaskFlow</h2>
            <span>Project Intelligence</span>
          </div>
        </div>

        <div className="sidebar-label">WORKSPACE</div>

        <button className="nav-item active">
          <Layers3 size={18} />
          Project Overview
        </button>

        <button className="nav-item">
          <GitBranch size={18} />
          Dependency Graph
        </button>

        <button className="nav-item">
          <CalendarDays size={18} />
          Schedule Analysis
        </button>

        <div className="sidebar-bottom">
          <div className="algorithm-card">
            <div className="algorithm-icon">
              <Zap size={18} />
            </div>

            <strong>Powered by Algorithms</strong>

            <p>
              Kahn's Topological Sort + Critical Path
              Dynamic Programming
            </p>
          </div>

          <div className="user-profile">
            <div className="avatar">PP</div>

            <div>
              <strong>TaskFlow User</strong>
              <span>Project Manager</span>
            </div>
          </div>
        </div>
      </aside>

      <main className="main">
        <header className="topbar">
          <div>
            <span className="breadcrumb">
              Workspace / Project Planner
            </span>

            <h1>Project Overview</h1>
          </div>

          <div className="top-actions">
            <button
              className="btn btn-secondary"
              onClick={loadDemo}
              disabled={loading}
            >
              <RefreshCw size={16} />
              Load Demo
            </button>

            <button
              className="btn btn-primary"
              onClick={createProject}
            >
              <Plus size={16} />
              New Project
            </button>
          </div>
        </header>

        <section className="welcome">
          <div>
            <span className="eyebrow">SMART PROJECT SCHEDULING</span>

            <h2>
              Plan smarter.
              <br />
              <span>Finish faster.</span>
            </h2>

            <p>
              Visualize dependencies, identify bottlenecks,
              and discover the shortest possible project
              completion timeline.
            </p>
          </div>

          <div className="welcome-graphic">
            <div className="graphic-circle circle-one" />
            <div className="graphic-circle circle-two" />

            <div className="graphic-center">
              <Activity size={40} />
            </div>
          </div>
        </section>

        {error && (
          <div className="message error">
            <AlertCircle size={18} />
            {error}
          </div>
        )}

        {success && !error && (
          <div className="message success">
            <Check size={18} />
            {success}
          </div>
        )}

        <section className="stats-grid">
          <StatCard
            icon={Layers3}
            label="Total Tasks"
            value={tasks.length}
            color="purple"
          />

          <StatCard
            icon={Clock3}
            label="Project Duration"
            value={
              schedule
                ? `${schedule.projectDuration} days`
                : "Not calculated"
            }
            color="blue"
          />

          <StatCard
            icon={GitBranch}
            label="Critical Path Tasks"
            value={schedule?.criticalPath.length ?? "—"}
            color="orange"
          />

          <StatCard
            icon={BarChart3}
            label="Dependencies"
            value={
              tasks.reduce(
                (total, task) =>
                  total + task.dependencies.length,
                0
              )
            }
            color="green"
          />
        </section>

        <div className="section-heading">
          <div>
            <h2>Task Management</h2>
            <p>Create tasks and define their dependencies.</p>
          </div>

          <span className="task-count">
            {tasks.length} Tasks
          </span>
        </div>

        <section className="content-grid">
          <div className="panel task-panel">
            <div className="panel-header">
              <div>
                <h3>Task List</h3>
                <p>Project activities and prerequisites</p>
              </div>
            </div>

            {tasks.length === 0 ? (
              <div className="empty-state">
                <Layers3 size={32} />
                <p>No tasks added yet.</p>
                <span>Create your first task below.</span>
              </div>
            ) : (
              <div className="task-list">
                {tasks.map((task) => (
                  <div className="task-row" key={task.id}>
                    <div className="task-code">
                      {task.id}
                    </div>

                    <div className="task-info">
                      <strong>{task.name}</strong>

                      <span>
                        {task.duration} days
                        {task.dependencies.length > 0 &&
                          ` • Depends on ${task.dependencies.join(", ")}`}
                      </span>
                    </div>

                    {criticalIds.has(task.id) && (
                      <span className="critical-badge">
                        Critical
                      </span>
                    )}

                    <button
                      className="icon-btn delete-btn"
                      onClick={() => deleteTask(task.id)}
                      title="Delete task"
                    >
                      <Trash2 size={16} />
                    </button>
                  </div>
                ))}
              </div>
            )}

            <form className="task-form" onSubmit={addTask}>
              <h3>Add New Task</h3>

              <div className="form-grid">
                <label>
                  Task ID
                  <input
                    value={form.id}
                    onChange={(e) =>
                      setForm({
                        ...form,
                        id: e.target.value,
                      })
                    }
                    placeholder="T6"
                    required
                  />
                </label>

                <label>
                  Task Name
                  <input
                    value={form.name}
                    onChange={(e) =>
                      setForm({
                        ...form,
                        name: e.target.value,
                      })
                    }
                    placeholder="Implementation"
                    required
                  />
                </label>

                <label>
                  Duration (days)
                  <input
                    type="number"
                    min="0"
                    step="0.5"
                    value={form.duration}
                    onChange={(e) =>
                      setForm({
                        ...form,
                        duration: e.target.value,
                      })
                    }
                    placeholder="5"
                    required
                  />
                </label>

                <label>
                  Dependencies
                  <select
                    multiple
                    value={form.dependencies}
                    onChange={(e) =>
                      setForm({
                        ...form,
                        dependencies: Array.from(
                          e.target.selectedOptions,
                          (option) => option.value
                        ),
                      })
                    }
                  >
                    {tasks.map((task) => (
                      <option
                        key={task.id}
                        value={task.id}
                      >
                        {task.id} - {task.name}
                      </option>
                    ))}
                  </select>

                  <small>
                    Hold Ctrl (Windows) to select multiple tasks.
                  </small>
                </label>
              </div>

              <button className="btn btn-primary" type="submit">
                <Plus size={16} />
                Add Task
              </button>
            </form>
          </div>

          <div className="panel schedule-panel">
            <div className="panel-header">
              <div>
                <h3>Schedule Analysis</h3>
                <p>Calculate the optimal project timeline</p>
              </div>
            </div>

            <button
              className="btn btn-primary calculate-btn"
              onClick={calculate}
              disabled={loading || tasks.length === 0}
            >
              <Activity size={17} />
              {loading ? "Calculating..." : "Calculate Schedule"}
              <ArrowRight size={16} />
            </button>

            {schedule ? (
              <>
                <div className="duration-result">
                  <span>Minimum Project Completion Time</span>
                  <h2>
                    {schedule.projectDuration}
                    <small> days</small>
                  </h2>
                </div>

                <div className="critical-path">
                  <span>CRITICAL PATH</span>

                  <div className="path-items">
                    {schedule.criticalPath.map((id, index) => (
                      <div className="path-item" key={id}>
                        <strong>{id}</strong>

                        {index <
                          schedule.criticalPath.length - 1 && (
                          <ArrowRight size={15} />
                        )}
                      </div>
                    ))}
                  </div>
                </div>

                <div className="schedule-table-wrapper">
                  <table>
                    <thead>
                      <tr>
                        <th>Task</th>
                        <th>Duration</th>
                        <th>Start</th>
                        <th>Finish</th>
                      </tr>
                    </thead>

                    <tbody>
                      {schedule.schedule.map((task) => (
                        <tr
                          key={task.id}
                          className={
                            task.isCritical
                              ? "critical-row"
                              : ""
                          }
                        >
                          <td>
                            <strong>{task.id}</strong>
                            <span>{task.name}</span>
                          </td>

                          <td>{task.duration}d</td>
                          <td>{task.earliestStart}</td>
                           <td>{task.earliestFinish}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </>
            ) : (
              <div className="empty-state schedule-empty">
                <BarChart3 size={35} />
                <p>Schedule not generated</p>
                <span>
                  Calculate the schedule to view the critical
                  path and project completion time.
                </span>
              </div>
            )}
          </div>
        </section>

        <section className="panel graph-panel">
          <div className="panel-header">
            <div>
              <h3>Dependency Graph</h3>
              <p>
                Visual representation of task relationships
              </p>
            </div>

            <div className="graph-legend">
              <span className="legend-dot critical" />
              Critical Path

              <span className="legend-dot normal" />
              Normal Task
            </div>
          </div>

          <div className="graph-container">
            {tasks.length === 0 ? (
              <div className="empty-state">
                <GitBranch size={32} />
                <p>Graph is empty</p>
              </div>
            ) : (
              <ReactFlow
                nodes={graphNodes}
                edges={graphEdges}
                fitView
                nodesDraggable
                nodesConnectable={false}
                elementsSelectable
              >
                <Background color="#dbe2f0" gap={22} />
                <Controls />
                <MiniMap />
              </ReactFlow>
            )}
          </div>
        </section>

        <footer>
          <span>TaskFlow © 2026</span>

          <span>
            Intelligent Scheduling • Critical Path Analysis
          </span>
        </footer>
      </main>
    </div>
  );
}

export default App;