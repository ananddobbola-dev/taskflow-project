const { calculateSchedule } = require("./scheduler");

const TASK_COUNT = 100000;
const EDGE_COUNT = 500000;
const iterations = 10;

const tasks = [];
for (let i = 0; i < TASK_COUNT; i++) {
  tasks.push({
    id: String(i),
    name: `Task ${i}`,
    duration: 1,
    dependencies: [],
  });
}

// Build a deterministic DAG with exactly EDGE_COUNT dependencies.
let edgeCount = 0;

for (let i = 1; i < TASK_COUNT && edgeCount < EDGE_COUNT; i++) {
  tasks[i].dependencies.push(String(i - 1));
  edgeCount++;
}

for (let i = 5; i < TASK_COUNT && edgeCount < EDGE_COUNT; i++) {
  const step = 5;
  for (let j = i - step; j >= 0 && edgeCount < EDGE_COUNT; j -= step) {
    const dependency = String(j);
    if (!tasks[i].dependencies.includes(dependency)) {
      tasks[i].dependencies.push(dependency);
      edgeCount++;
    }
  }
}

const actualEdgeCount = tasks.reduce(
  (total, task) => total + task.dependencies.length,
  0
);

if (actualEdgeCount !== EDGE_COUNT) {
  throw new Error(
    `Benchmark requested ${EDGE_COUNT} edges but generated ${actualEdgeCount}`
  );
}

const timings = [];
let result;

for (let i = 0; i < iterations; i++) {
  if (global.gc) global.gc();

  const start = process.hrtime.bigint();
  result = calculateSchedule(tasks);
  const elapsed = Number(process.hrtime.bigint() - start) / 1e6;
  timings.push(elapsed);
}

timings.sort((a, b) => a - b);

const average =
  timings.reduce((total, time) => total + time, 0) / timings.length;
const median = timings[Math.floor(timings.length / 2)];
const p95 = timings[Math.ceil(timings.length * 0.95) - 1];
const memory = process.memoryUsage();

const accuracy =
  result.success &&
  result.executionOrder.length === TASK_COUNT &&
  result.projectDuration === TASK_COUNT &&
  result.criticalPath.length === TASK_COUNT;

console.log({
  dataset: {
    tasks: TASK_COUNT,
    edges: actualEdgeCount,
  },
  runtimeMs: {
    min: timings[0].toFixed(3),
    average: average.toFixed(3),
    median: median.toFixed(3),
    p95: p95.toFixed(3),
    max: timings[timings.length - 1].toFixed(3),
  },
  throughput: {
    tasksPerSecond: Math.round(TASK_COUNT / (average / 1000)),
    edgesPerSecond: Math.round(actualEdgeCount / (average / 1000)),
  },
  accuracy,
  output: {
    success: result.success,
    executionOrderLength: result.executionOrder.length,
    criticalPathLength: result.criticalPath.length,
    projectDuration: result.projectDuration,
  },
  memoryMB: {
    rss: (memory.rss / 1024 / 1024).toFixed(2),
    heapUsed: (memory.heapUsed / 1024 / 1024).toFixed(2),
  },
});