
function calculateSchedule(tasks) {
  const taskMap = new Map();

  // Validate tasks and create lookup map
  for (const task of tasks) {
    if (!task.id || taskMap.has(task.id)) {
      throw new Error(`Invalid or duplicate task ID: ${task.id}`);
    }

    if (
      !Number.isFinite(task.duration) ||
      task.duration < 0
    ) {
      throw new Error(`Invalid duration for task ${task.id}`);
    }

    taskMap.set(task.id, {
      ...task,
      dependencies: [...new Set(task.dependencies || [])]
    });
  }

  // Build graph
  const inDegree = new Map();
  const dependents = new Map();

  for (const id of taskMap.keys()) {
    inDegree.set(id, 0);
    dependents.set(id, []);
  }

  for (const task of taskMap.values()) {
    for (const dependency of task.dependencies) {
      if (!taskMap.has(dependency)) {
        throw new Error(
          `Task ${task.id} depends on missing task ${dependency}`
        );
      }

      inDegree.set(task.id, inDegree.get(task.id) + 1);
      dependents.get(dependency).push(task.id);
    }
  }

  // Kahn's Topological Sort
  const queue = [];

  for (const [id, degree] of inDegree) {
    if (degree === 0) queue.push(id);
  }

  const executionOrder = [];
  const earliestStart = new Map();
  const earliestFinish = new Map();
  const predecessor = new Map();

  for (const id of taskMap.keys()) {
    earliestStart.set(id, 0);
    earliestFinish.set(id, taskMap.get(id).duration);
    predecessor.set(id, null);
  }

  while (queue.length > 0) {
    const current = queue.shift();
    const task = taskMap.get(current);

    executionOrder.push(current);

    for (const dependentId of dependents.get(current)) {
      const dependent = taskMap.get(dependentId);

      const candidateFinish = earliestFinish.get(current);

      if (
        candidateFinish > earliestStart.get(dependentId)
      ) {
        earliestStart.set(dependentId, candidateFinish);
        earliestFinish.set(
          dependentId,
          candidateFinish + dependent.duration
        );

        predecessor.set(dependentId, current);
      }

      inDegree.set(
        dependentId,
        inDegree.get(dependentId) - 1
      );

      if (inDegree.get(dependentId) === 0) {
        queue.push(dependentId);
      }
    }
  }

  // Detect cycle and extract an actual cycle path
  if (executionOrder.length !== tasks.length) {
    const remaining = new Set(
      [...taskMap.keys()].filter(
        id => inDegree.get(id) > 0
      )
    );

    const visited = new Set();
    const active = new Set();
    const path = [];
    let cycle = null;

    function findCycle(id) {
      visited.add(id);
      active.add(id);
      path.push(id);

      for (const dependency of taskMap.get(id).dependencies) {
        if (!remaining.has(dependency)) continue;

        if (!visited.has(dependency)) {
          if (findCycle(dependency)) return true;
        } else if (active.has(dependency)) {
          const start = path.indexOf(dependency);
          cycle = [...path.slice(start), dependency];
          return true;
        }
      }

      path.pop();
      active.delete(id);

      return false;
    }

    for (const id of remaining) {
      if (!visited.has(id) && findCycle(id)) break;
    }

    return {
      success: false,
      hasCycle: true,
      error: "Cannot schedule project: circular dependency detected.",
      message: "Circular dependency detected.",
      cycle: cycle || [],
      executionOrder,
      projectDuration: null,
      criticalPath: [],
      schedule: []
    };
  }

  // Calculate project completion time
  let projectDuration = 0;
  let lastTask = null;

  for (const id of executionOrder) {
    if (earliestFinish.get(id) > projectDuration) {
      projectDuration = earliestFinish.get(id);
      lastTask = id;
    }
  }

  // Reconstruct critical path
  const criticalPath = [];
  let current = lastTask;

  while (current !== null) {
    criticalPath.unshift(current);
    current = predecessor.get(current);
  }

  const criticalSet = new Set(criticalPath);

  // Generate schedule
  const schedule = executionOrder.map(id => {
    const task = taskMap.get(id);

    return {
      id,
      name: task.name,
      duration: task.duration,
      dependencies: task.dependencies,
      earliestStart: earliestStart.get(id),
      earliestFinish: earliestFinish.get(id),
      isCritical: criticalSet.has(id)
    };
  });

  return {
    success: true,
    hasCycle: false,
    executionOrder,
    projectDuration,
    criticalPath,
    schedule
  };
}

module.exports = { calculateSchedule };
