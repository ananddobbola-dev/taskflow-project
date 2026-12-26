function naiveMethod(tasks) {
    let max = 0;
    let path = [];

    function dfs(id, time, current) {
        let task = tasks.find(t => t.id === id);

        if (!task) return;

        time += task.duration;
        current = [...current, id];

        if (time > max) {
            max = time;
            path = current;
        }

        tasks.filter(t =>
            (t.dependencies || []).includes(id)
        ).forEach(t => {
            dfs(t.id, time, current);
        });
    }

    // Start from tasks having no dependencies
    tasks.filter(t =>
        (t.dependencies || []).length === 0
    ).forEach(t => {
        dfs(t.id, 0, []);
    });

    return {
        criticalPath: path,
        projectDuration: max
    };
}

// Sample input
const tasks = [
    { id: 1, duration: 3, dependencies: [] },
    { id: 2, duration: 4, dependencies: [1] },
    { id: 3, duration: 2, dependencies: [1] },
    { id: 4, duration: 5, dependencies: [2, 3] }
];

// Execute algorithm
const result = naiveMethod(tasks);

console.log("Critical Path:", result.criticalPath);
console.log("Project Duration:", result.projectDuration);