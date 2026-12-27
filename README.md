
# TaskFlow – Critical Path Project Planner

TaskFlow is a full-stack project scheduling application that uses graph algorithms and dynamic programming to calculate the optimal execution order, minimum project completion time, and critical path.

## Features

- Create, switch between, and delete projects
- Use a project selector to isolate tasks and schedules by project
- Create projects with a custom name and description
- Add tasks with unique IDs and estimated durations
- Define task prerequisites and dependencies
- Calculate a valid execution order using Kahn's Topological Sort
- Compute earliest start and finish times using Dynamic Programming
- Identify the Critical Path
- Calculate minimum project completion time
- Detect circular dependencies
- Visualize dependencies with React Flow
- Display task schedules in a responsive dashboard
- Store projects and tasks using local JSON storage
- Persist project information in a data.json file

## Technology Stack

### Frontend
- React
- Vite
- React Flow
- Lucide React
- CSS

### Backend
- Node.js
- Express.js
- JSON File Storage

### Algorithms
- Directed Acyclic Graph (DAG)
- Kahn's Topological Sort
- Critical Path Dynamic Programming


## Installation Requirements

- Node.js 25 (or a compatible supported Node.js version)
- npm
- Visual Studio Code (recommended)

No SQLite installation or database server is required.

## Installation

### 1. Clone or Download the Repository

Download the project and open the project folder in Visual Studio Code.

### 2. Install Dependencies

Open the terminal in the project directory and run:

```bash
npm install
```

### 3. Start the Application

Run the following command:

```bash
npm run dev
```

This starts both the frontend and backend development servers.

### 4. Open the Application

Open your browser and visit:

Frontend:
http://localhost:5173

Backend API:
http://localhost:3000

Backend health check:
http://localhost:3000/api/health

## Deploying to Render

This repository includes a Render Blueprint in `render.yaml`. In Render, create a
new Blueprint Instance and select this repository. Render will build the Vite
frontend and run the Express API together as the `taskflow` web service. After
the first deploy, open the service's `onrender.com` URL.

The free service stores data in the local `server/data.json` file, which is not
persistent across service restarts or redeploys. Use persistent storage and a
database for data that must be retained.



## Project Structure
````text
taskflow/
│
├── server/
│   ├── index.js
│   ├── scheduler.js
│   └── data.json
│
├── src/
│   ├── App.jsx
│   ├── main.jsx
│   └── style.css
│
├── index.html
├── package.json
├── vite.config.js
├── .gitignore
└── README.md
````

## Data Storage

TaskFlow uses local JSON file storage instead of SQLite.

All project and task information is stored in:

`server/data.json`

Example:

```json
{
  "projects": [],
  "tasks": []
}
```

The backend uses Node.js file system operations to:

- Read project data
- Create new projects
- Add tasks
- Delete tasks
- Save updated project information

No external database installation is required.

### Data Persistence

TaskFlow stores project and task information locally in `server/data.json`.

The data remains available when the application is restarted, provided the JSON file is preserved.

Users should regularly back up this file to prevent data loss.

This storage approach is suitable for local development and small projects. Concurrent writes and multi-user production deployments require additional safeguards.

## Demo

Click the Load Demo button to create a sample project and populate it with tasks.

## Creating and Managing Projects

1. Click **New Project**.
2. Enter a project name and optional description.
3. Click **Create Project**.
4. Use the project selector in the sidebar to switch between projects.
5. Use the **Delete** button to remove the selected project and all of its tasks.

Each project maintains its own tasks, dependencies, schedule, and critical path.

## Sample Tasks

| Task | Name | Duration | Dependencies |
|---|---|---:|---|
| T1 | Project Planning | 2 | None |
| T2 | System Design | 3 | T1 |
| T3 | Research | 4 | T1 |
| T4 | Development | 5 | T2 |
| T5 | Testing & Launch | 2 | T3, T4 |

## Expected Result

Minimum project duration:

12 days

Critical Path:

T1 → T2 → T4 → T5

## Algorithm

### 1. Kahn's Topological Sort

The algorithm calculates the in-degree of every task.

Tasks with zero dependencies are placed in a queue.

Each task is processed, and the in-degree of its dependent tasks is reduced.

When a dependent task reaches zero in-degree, it is added to the queue.

If the number of processed tasks differs from the total task count, a circular dependency exists.

### 2. Critical Path Dynamic Programming

For each task:

Earliest Start (ES) = Maximum Earliest Finish of all prerequisites

Earliest Finish (EF) = Earliest Start + Task Duration

The project completion time is the maximum earliest finish among all tasks.

The critical path is reconstructed using predecessor tracking.

## API Endpoints

| Method | Endpoint | Description |
|---|---|---|
| POST | /api/projects | Create a project |
| GET | /api/projects | Retrieve projects |
| DELETE | /api/projects/:id | Delete a project and its tasks |
| GET | /api/projects/:id/tasks | Retrieve project tasks |
| POST | /api/projects/:id/tasks | Add a task |
| DELETE | /api/tasks/:id | Delete a task |
| POST | /api/projects/:id/schedule | Calculate schedule |
| GET | /api/health | Check server status |

## Application Workflow

1. Create a new project.
2. Add tasks with unique IDs and durations.
3. Define prerequisites for each task.
4. Calculate the project schedule.
5. View the valid task execution order.
6. Review earliest start and finish times.
7. Identify the critical path.
8. Check the minimum project completion time.

If circular dependencies exist, TaskFlow reports that the project cannot be scheduled.

## Complexity Analysis

Let:

- V = Number of tasks (vertices).
- E = Number of dependencies (edges).

| Operation | Time Complexity |
|---|---|
| Calculate in-degree | O(V + E) |
| Topological sorting | O(V + E) |
| Earliest start and finish calculation | O(V + E) |
| Critical path reconstruction | O(V + E) |
| Overall algorithm | O(V + E) |

The algorithm is efficient for scheduling tasks in a Directed Acyclic Graph (DAG).

## Future Enhancements

- User authentication
- Project sharing and collaboration
- Interactive Gantt charts
- Resource allocation
- Task editing
- Export schedules to PDF and Excel
- Project progress tracking
- Deadline and delay analysis
- Cloud deployment
- Database integration for larger projects

## Limitations

- JSON storage is intended for local development and small projects.
- Concurrent writes may require additional handling.
- The application currently does not provide multi-user authentication.
- Data backups must be managed by the user.

## License

MIT
