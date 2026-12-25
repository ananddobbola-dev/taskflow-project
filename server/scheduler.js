
function calculateSchedule(tasks) {
  if (!Array.isArray(tasks) || tasks.length === 0) {
    throw new Error("Please provide at least one task.");
  }

  const taskMap = new Map();
  const inDegree = new Map();
  const graph = new Map();

  // Validate and register tasks
  for (const task of tasks) {
    if (!task.id || !task.name) {
      throw new Error("Every task must have an ID and name.");
    }

    if (taskMap.has(task.id)) {
      throw new Error(`Duplicate task ID: ${task.id}`);
    }

    if (!Number.isFinite(task.duration) || task.duration < 0) {
      throw new Error(
        `Invalid duration for task: ${task.name}`
      );
    }

    taskMap.set(task.id, {
      ...task,
      dependencies: task.dependencies || []
    });

    inDegree.set(task.id, 0);
    graph.set(task.id, []);
  }

  // Build dependency graph
  for (const task of taskMap.values()) {
    for (const dependency of task.dependencies) {
      if (!taskMap.has(dependency)) {
        throw new Error(
          `Unknown dependency ${dependency} for task ${task.name}`
        );
      }

      if (dependency === task.id) {
        throw new Error(
          `Task ${task.name} cannot depend on itself.`
        );
      }

      graph.get(dependency).push(task.id);
      inDegree.set(
        task.id,
        inDegree.get(task.id) + 1
      );
    }
  }

  // Kahn's Topological Sort
  const queue = [];

  for (const [id, degree] of inDegree.entries()) {
    if (degree === 0) {
      queue.push(id);
    }
  }

  const order = [];

  while (queue.length > 0) {
    const current = queue.shift();
    order.push(current);

    for (const neighbor of graph.get(current)) {
      inDegree.set(
        neighbor,
        inDegree.get(neighbor) - 1
      );

      if (inDegree.get(neighbor) === 0) {
        queue.push(neighbor);
      }
    }
  }

  // Detect circular dependencies
  if (order.length !== tasks.length) {
    throw new Error(
      "Circular dependency detected. Please fix the task dependencies."
    );
  }

  // Earliest Start and Finish calculations
  const earliestStart = new Map();
  const earliestFinish = new Map();
  const predecessor = new Map();

  for (const id of order) {
    earliestStart.set(id, 0);
    earliestFinish.set(
      id,
      taskMap.get(id).duration
    );
    predecessor.set(id, null);
  }

  for (const id of order) {
    const task = taskMap.get(id);

    for (const next of graph.get(id)) {
      const candidateFinish = earliestFinish.get(id);

      if (
        candidateFinish > earliestStart.get(next)
      ) {
        earliestStart.set(
          next,
          candidateFinish
        );

        predecessor.set(next, id);
      }

      earliestFinish.set(
        next,
        earliestStart.get(next) +
          taskMap.get(next).duration
      );
    }
  }

  // Find project completion time
  let projectDuration = 0;
  let finalTask = null;

  for (const id of order) {
    if (
      earliestFinish.get(id) > projectDuration
    ) {
      projectDuration = earliestFinish.get(id);
      finalTask = id;
    }
  }

  // Trace Critical Path
  const criticalPath = [];

  while (finalTask !== null) {
    criticalPath.unshift(finalTask);
    finalTask = predecessor.get(finalTask);
  }

  // Prepare task schedule
  const schedule = order.map((id) => {
    const task = taskMap.get(id);

    return {
      id: task.id,
      name: task.name,
      duration: task.duration,
      dependencies: task.dependencies,
      earliestStart: earliestStart.get(id),
      earliestFinish: earliestFinish.get(id),
      isCritical: criticalPath.includes(id)
    };
  });

  return {
    projectDuration,
    executionOrder: order,
    criticalPath,
    schedule
  };
}

module.exports = {
  calculateSchedule
};
