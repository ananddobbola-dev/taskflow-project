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
        ).forEach(t => dfs(t.id, time, current));
    }

    tasks.filter(t => !tasks.some(x =>
        (x.dependencies || []).includes(t.id)
    )).forEach(t => dfs(t.id, 0, []));

    return {
        criticalPath: path,
        projectDuration: max
    };
}
