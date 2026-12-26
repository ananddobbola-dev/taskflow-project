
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
  XCircle,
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
  const [projects, setProjects] = useState([]);
  const [project, setProject] = useState(null);
  const [tasks, setTasks] = useState([]);
  const [schedule, setSchedule] = useState(null);
  const [showProjectModal, setShowProjectModal] = useState(false);
  const [projectForm, setProjectForm] = useState({
    name: "",
    description: "",
  });

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const [activeView, setActiveView] = useState("overview");
  const [editingTask, setEditingTask] = useState(null);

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

  const contentType =
    response.headers.get("content-type") || "";

  if (!contentType.includes("application/json")) {
    const responseText = await response.text();

    throw new Error(
      `Server returned HTML instead of JSON. 
      Check API route: ${url}`
    );
  }

  const data = await response.json();

  if (!response.ok) {
    throw new Error(data.error || "Request failed.");
  }

  return data;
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
        dependencies: task.dependencies || [],
      }))
    );

    setSchedule(null);
  }

  async function createProject() {
    if (!projectForm.name.trim()) {
      setError("Project name is required.");
      return;
    }

    try {
      setLoading(true);
      setError("");
      setSuccess("");

      const data = await request(`${API}/projects`, {
        method: "POST",
        body: JSON.stringify({
          name: projectForm.name,
          description: projectForm.description,
        }),
      });

      setProjects((current) => [...current, data]);
      setProject(data);
      setTasks([]);
      setSchedule(null);
      setProjectForm({ name: "", description: "" });
      setShowProjectModal(false);

      setSuccess("Project created successfully.");
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  async function deleteProject() {
    if (!project) return;

    const shouldDelete = window.confirm(
      `Delete "${project.name}" and all of its tasks?`
    );
    if (!shouldDelete) return;

    try {
      setLoading(true);
      setError("");
      setSuccess("");

      await request(`${API}/projects/${project.id}`, {
        method: "DELETE",
      });

      const remaining = projects.filter(
        (item) => item.id !== project.id
      );

      setProjects(remaining);
      setProject(remaining[0] || null);
      setTasks([]);
      setSchedule(null);

      setSuccess("Project deleted successfully.");
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  function openProject(projectId) {
    const selected = projects.find(
      (item) => item.id === projectId
    );
    if (!selected) return;

    setProject(selected);
    setSchedule(null);
    setSuccess("");
    setError("");
  }

  async function loadDemo() {
    try {
      setLoading(true);
      setError("");
      setSuccess("");

      const data = await request(`${API}/projects`, {
        method: "POST",
        body: JSON.stringify({
          name: "TaskFlow Demo Project",
          description: "Critical path scheduling demonstration",
        }),
      });

      setProjects((current) => [...current, data]);
      setProject(data);

      for (const task of demoTasks) {
        await request(
          `${API}/projects/${data.id}/tasks`,
          {
            method: "POST",
            body: JSON.stringify({
              task_code: task.id,
              name: task.name,
              duration: task.duration,
              dependencies: task.dependencies,
            }),
          }
        );
      }

      await refreshTasks(data.id);

      setSuccess("Demo project loaded successfully.");
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  
  async function addTask(event) {
    event.preventDefault();

    if (!project) {
      setError("Create or load a project first.");
      return;
    }

    if (
      !form.id.trim() ||
      !form.name.trim() ||
      form.duration === "" ||
      !Number.isFinite(Number(form.duration)) ||
      Number(form.duration) < 0
    ) {
      setError("Enter valid task details.");
      return;
    }

    try {
      setLoading(true);
      setError("");
      setSuccess("");

      await request(
        `${API}/projects/${project.id}/tasks`,
        {
          method: "POST",
          body: JSON.stringify({
            task_code: form.id.trim(),
            name: form.name.trim(),
            duration: Number(form.duration),
            dependencies: form.dependencies,
          }),
        }
      );

      await refreshTasks();

      setForm({
        id: "",
        name: "",
        duration: "",
        dependencies: [],
      });

      setSuccess("Task added successfully.");
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  function startEditing(task) {
  setEditingTask(task.id);

  setForm({
    id: task.id,
    name: task.name,
    duration: String(task.duration),
    dependencies: task.dependencies || [],
  });

  setError("");
  setSuccess("");
}

async function updateTask(event) {
  event.preventDefault();

  if (!project || !editingTask) return;

  try {
    setLoading(true);
    setError("");

    await request(
      `${API}/projects/${project.id}/tasks/${encodeURIComponent(editingTask)}`,
      {
        method: "PUT",
        body: JSON.stringify({
          name: form.name.trim(),
          duration: Number(form.duration),
          dependencies: form.dependencies,
        }),
      }
    );

    await refreshTasks();

    setEditingTask(null);

    setForm({
      id: "",
      name: "",
      duration: "",
      dependencies: [],
    });

    setSuccess("Task updated successfully.");
  } catch (err) {
    setError(err.message);
  } finally {
    setLoading(false);
  }
}

  async function deleteTask(id) {
    if (!project) return;

    if (!window.confirm(`Delete task ${id}?`)) {
      return;
    }

    try {
      setLoading(true);
      setError("");
      setSuccess("");

      await request(
        `${API}/projects/${project.id}/tasks/${encodeURIComponent(id)}`,
        {
          method: "DELETE",
        }
      );

      await refreshTasks();

      setSuccess(`${id} deleted successfully.`);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  async function calculate() {
    if (!project || tasks.length === 0) {
      setError("Add tasks before calculating the schedule.");
      return;
    }

    try {
      setLoading(true);
      setError("");
      setSuccess("");

      const result = await request(
        `${API}/projects/${project.id}/schedule`,
        {
          method: "POST",
        }
      );

      setSchedule(result);

      if (
        result.hasCycle ||
        result.success === false
      ) {
        setError(
          result.error ||
          "Cannot schedule project because circular dependencies exist."
        );

        setActiveView("workflow");
      } else {
        setSuccess("Schedule calculated successfully.");
      }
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

  const cycleIds = useMemo(
    () => new Set(schedule?.cycle || []),
    [schedule]
  );

  useEffect(() => {
    request(`${API}/projects`)
      .then((projects) => {
        setProjects(projects);
        if (projects.length > 0) {
          setProject((current) =>
            current && projects.some((item) => item.id === current.id)
              ? current
              : projects[0]
          );
        }
      })
      .catch(() => {});
  }, []);

  useEffect(() => {
    if (project?.id) {
      refreshTasks(project.id).catch((err) => {
        setError(err.message);
      });
    }
  }, [project?.id]);

  
  const graphNodes = useMemo(() => {
    return tasks.map((task, index) => ({
      id: task.id,

      position: {
        x: (index % 3) * 260,
        y: Math.floor(index / 3) * 160,
      },

      data: {
        label: (
          <div className="graph-node">
            <strong>{task.id}</strong>

            <span>{task.name}</span>

            <small>{task.duration} days</small>

            {cycleIds.has(task.id) && (
              <small style={{ color: "#dc2626" }}>
                Cycle detected
              </small>
            )}
          </div>
        ),
      },

      className: cycleIds.has(task.id)
        ? "cycle-node"
        : criticalIds.has(task.id)
        ? "critical-node"
        : "normal-node",
    }));
  }, [tasks, criticalIds, cycleIds]);

  const graphEdges = useMemo(() => {
    return tasks.flatMap((task) =>
      task.dependencies
        .filter((dependency) =>
          tasks.some((item) => item.id === dependency)
        )
        .map((dependency) => {
          const critical =
            criticalIds.has(dependency) &&
            criticalIds.has(task.id);

          const cycle =
            cycleIds.has(dependency) &&
            cycleIds.has(task.id);

          return {
            id: `${dependency}-${task.id}`,

            source: dependency,
            target: task.id,

            type: "smoothstep",

            animated: critical || cycle,

            markerEnd: {
              type: MarkerType.ArrowClosed,
            },

            style: {
              stroke: cycle
                ? "#dc2626"
                : critical
                ? "#8b5cf6"
                : "#94a3b8",

              strokeWidth:
                critical || cycle ? 3 : 1.5,
            },
          };
        })
    );
  }, [tasks, criticalIds, cycleIds]);

  const timelineTasks = schedule?.schedule || [];

  const maxDuration = Math.max(
    schedule?.projectDuration || 0,

    ...timelineTasks.map(
      (task) => task.earliestFinish
    ),

    1
  );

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

        <div className="project-switcher">
          <label htmlFor="project-select">CURRENT PROJECT</label>
          <select
            id="project-select"
            value={project?.id || ""}
            onChange={(event) => openProject(event.target.value)}
            disabled={projects.length === 0}
          >
            {projects.length === 0 ? (
              <option value="">No projects</option>
            ) : (
              projects.map((item) => (
                <option key={item.id} value={item.id}>
                  {item.name}
                </option>
              ))
            )}
          </select>
        </div>

        <button
          className={`nav-item ${
            activeView === "overview" ? "active" : ""
          }`}
          onClick={() => setActiveView("overview")}
        >
          <Layers3 size={18} />
          Project Overview
        </button>

        <button
          className={`nav-item ${
            activeView === "workflow" ? "active" : ""
          }`}
          onClick={() => setActiveView("workflow")}
        >
          <GitBranch size={18} />
          Workflow Diagram
        </button>

        <button
          className={`nav-item ${
            activeView === "timeline" ? "active" : ""
          }`}
          onClick={() => setActiveView("timeline")}
        >
          <CalendarDays size={18} />
          Project Timeline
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
            <div className="avatar">TF</div>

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
              Workspace / {project?.name || "Project Planner"}
            </span>

            <h1>
              {activeView === "overview"
                ? "Project Overview"
                : activeView === "workflow"
                ? "Workflow Diagram"
                : "Project Timeline"}
            </h1>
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
              onClick={() => setShowProjectModal(true)}
              disabled={loading}
            >
              <Plus size={16} />
              New Project
            </button>

            {project && (
              <button
                className="btn btn-secondary delete-project-btn"
                onClick={deleteProject}
                disabled={loading}
                title="Delete current project"
              >
                <Trash2 size={16} />
                Delete
              </button>
            )}
          </div>
        </header>

        {showProjectModal && (
          <div
            className="modal-backdrop"
            role="presentation"
            onMouseDown={(event) => {
              if (event.target === event.currentTarget) {
                setShowProjectModal(false);
              }
            }}
          >
            <form
              className="project-modal"
              onSubmit={(event) => {
                event.preventDefault();
                createProject();
              }}
            >
              <div className="modal-header">
                <div>
                  <span className="modal-eyebrow">NEW PROJECT</span>
                  <h2>Create a project</h2>
                </div>
                <button
                  type="button"
                  className="icon-btn"
                  onClick={() => setShowProjectModal(false)}
                  aria-label="Close project dialog"
                >
                  <XCircle size={19} />
                </button>
              </div>

              <label>
                Project name
                <input
                  value={projectForm.name}
                  onChange={(event) =>
                    setProjectForm({
                      ...projectForm,
                      name: event.target.value,
                    })
                  }
                  placeholder="Website Redesign"
                  autoFocus
                  required
                />
              </label>

              <label>
                Description
                <textarea
                  value={projectForm.description}
                  onChange={(event) =>
                    setProjectForm({
                      ...projectForm,
                      description: event.target.value,
                    })
                  }
                  placeholder="What is this project about?"
                  rows="3"
                />
              </label>

              <div className="modal-actions">
                <button
                  type="button"
                  className="btn btn-secondary"
                  onClick={() => setShowProjectModal(false)}
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="btn btn-primary"
                  disabled={loading}
                >
                  <Plus size={16} />
                  Create Project
                </button>
              </div>
            </form>
          </div>
        )}

        {activeView === "overview" && (
          <section className="welcome">
            <div>
              <span className="eyebrow">
                SMART PROJECT SCHEDULING
              </span>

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
        )}

        {error && (
          <div className="message error">
            <AlertCircle size={18} />
            <span>{error}</span>
          </div>
        )}

        {success && !error && (
          <div className="message success">
            <Check size={18} />
            <span>{success}</span>
          </div>
        )}

        {schedule?.hasCycle && (
          <div
            className="message error"
            style={{ padding: 20 }}
          >
            <h3>
              <XCircle size={20} />
              Project Cannot Be Scheduled
            </h3>

            <p>
              Circular dependencies detected. The project
              cannot be scheduled until they are removed.
            </p>

            <strong>
              {(schedule.cycle || []).join(" → ") ||
                "Check the dependency workflow."}
            </strong>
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
              schedule?.success
                ? `${schedule.projectDuration} days`
                : "Not calculated"
            }
            color="blue"
          />

          <StatCard
            icon={GitBranch}
            label="Critical Path Tasks"
            value={
              schedule?.success
                ? schedule.criticalPath.length
                : "—"
            }
            color="orange"
          />

          <StatCard
            icon={BarChart3}
            label="Dependencies"
            value={tasks.reduce(
              (total, task) =>
                total + task.dependencies.length,
              0
            )}
            color="green"
          />
        </section>

        {activeView === "overview" && (
          <>
            <div className="section-heading">
              <div>
                <h2>Task Management</h2>
                <p>
                  Create tasks and define their dependencies.
                </p>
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
                    <p>
                      Project activities and prerequisites
                    </p>
                  </div>
                </div>

                {tasks.length === 0 ? (
                  <div className="empty-state">
                    <Layers3 size={32} />
                    <p>No tasks added yet.</p>
                    <span>
                      Create your first task below.
                    </span>
                  </div>
                ) : (
                  <div className="task-list">
                    {tasks.map((task) => (
                      <div
                        className="task-row"
                        key={task.id}
                      >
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
  className="icon-btn"
  onClick={() => startEditing(task)}
  disabled={loading}
  title="Edit task"
>
  <Activity size={16} />
</button>

<button
  className="icon-btn delete-btn"
  onClick={() => deleteTask(task.id)}
  disabled={loading}
  title="Delete task"
>
  <Trash2 size={16} />
</button>
                      </div>
                    ))}
                  </div>
                )}

                <form
                    className="task-form"
      onSubmit={editingTask ? updateTask : addTask}
>
  <h3>
    {editingTask ? "Edit Task" : "Add New Task"}
  </h3>

                  <div className="form-grid">
                    <label>
  Task ID

  <input
    value={form.id}
    disabled={!!editingTask}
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
                        Hold Ctrl to select multiple tasks.
                        Circular dependencies can be tested.
                      </small>
                    </label>
                  </div>

                  <div style={{ display: "flex", gap: "10px" }}>
  <button
    className="btn btn-primary"
    type="submit"
    disabled={loading}
  >
    {editingTask ? "Save Changes" : "Add Task"}
  </button>

  {editingTask && (
    <button
      className="btn btn-secondary"
      type="button"
      onClick={() => {
        setEditingTask(null);

        setForm({
          id: "",
          name: "",
          duration: "",
          dependencies: [],
        });
      }}
    >
      Cancel
    </button>
  )}
</div>

                </form>
              </div>

              <div className="panel schedule-panel">
                <div className="panel-header">
                  <div>
                    <h3>Schedule Analysis</h3>
                    <p>
                      Calculate the optimal project timeline
                    </p>
                  </div>
                </div>

                <button
                  className="btn btn-primary calculate-btn"
                  onClick={calculate}
                  disabled={loading || tasks.length === 0}
                >
                  <Activity size={17} />

                  {loading
                    ? "Calculating..."
                    : "Calculate Schedule"}

                  <ArrowRight size={16} />
                </button>

                {schedule?.success ? (
                  <>
                    <div className="duration-result">
                      <span>
                        Minimum Project Completion Time
                      </span>

                      <h2>
                        {schedule.projectDuration}
                        <small> days</small>
                      </h2>
                    </div>

                    <div className="critical-path">
                      <span>CRITICAL PATH</span>

                      <div className="path-items">
                        {schedule.criticalPath.map(
                          (id, index) => (
                            <div
                              className="path-item"
                              key={id}
                            >
                              <strong>{id}</strong>

                              {index <
                                schedule.criticalPath.length - 1 && (
                                <ArrowRight size={15} />
                              )}
                            </div>
                          )
                        )}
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
                      Calculate the schedule to view the
                      critical path and project completion time.
                    </span>
                  </div>
                )}
              </div>
            </section>
          </>
        )}

        {(activeView === "workflow" ||
          activeView === "overview") && (
          <section className="panel graph-panel">
            <div className="panel-header">
              <div>
                <h3>Dependency Workflow</h3>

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
                  <Background
                    color="#dbe2f0"
                    gap={22}
                  />

                  <Controls />

                  <MiniMap />
                </ReactFlow>
              )}
            </div>
          </section>
        )}

        {activeView === "timeline" && (
          <section className="panel timeline-panel">
            <div className="panel-header">
              <div>
                <h3>Project Timeline</h3>

                <p>
                  Task duration and parallel execution
                </p>
              </div>
            </div>

            {!schedule?.success ? (
              <div className="empty-state">
                <CalendarDays size={35} />

                <p>Calculate your schedule first</p>

                <span>
                  A valid schedule is required to generate
                  the Gantt timeline.
                </span>

                <button
                  className="btn btn-primary"
                  onClick={calculate}
                  disabled={loading || tasks.length === 0}
                >
                  Calculate Schedule
                </button>
              </div>
            ) : (
              <>
                <div className="timeline-summary">
                  <div>
                    <span>Project Duration</span>

                    <h2>
                      {schedule.projectDuration} days
                    </h2>
                  </div>

                  <div>
                    <span>Critical Tasks</span>

                    <h2>
                      {schedule.criticalPath.length}
                    </h2>
                  </div>
                </div>

                <div className="gantt-scroll">
                  <div
                    className="gantt-chart"
                    style={{
                      minWidth: `${Math.max(
                        700,
                        260 + maxDuration * 65
                      )}px`,
                    }}
                  >
                    <div className="gantt-header">
                      <div className="gantt-task-name">
                        Task
                      </div>

                      <div className="gantt-days">
                        {Array.from(
                          {
                            length:
                              Math.ceil(maxDuration) + 1,
                          },
                          (_, index) => (
                            <div
                              className="gantt-day"
                              key={index}
                            >
                              {index}
                            </div>
                          )
                        )}
                      </div>
                    </div>

                    {timelineTasks.map((task) => (
                      <div
                        className="gantt-row"
                        key={task.id}
                      >
                        <div className="gantt-task-name">
                          <strong>{task.id}</strong>

                          <span>{task.name}</span>
                        </div>

                        <div className="gantt-track">
                          <div
                            className={`gantt-bar ${
                              task.isCritical
                                ? "gantt-critical"
                                : "gantt-normal"
                            }`}
                            style={{
                              left: `${
                                (task.earliestStart /
                                  maxDuration) *
                                100
                              }%`,

                              width: `${
                                (task.duration /
                                  maxDuration) *
                                100
                              }%`,
                            }}
                            title={`${task.id}: ${task.earliestStart} to ${task.earliestFinish}`}
                          >
                            {task.duration}d
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>

                <div className="timeline-legend">
                  <span>
                    <i className="legend-bar critical" />
                    Critical task
                  </span>

                  <span>
                    <i className="legend-bar normal" />
                    Normal task
                  </span>
                </div>
              </>
            )}
          </section>
        )}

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
