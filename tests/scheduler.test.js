const test = require("node:test");
const assert = require("node:assert/strict");

const { calculateSchedule } = require("../server/scheduler");

test("calculates a critical path and project duration", () => {
  const result = calculateSchedule([
    { id: "T1", name: "Plan", duration: 2, dependencies: [] },
    { id: "T2", name: "Build", duration: 3, dependencies: ["T1"] },
    { id: "T3", name: "Launch", duration: 1, dependencies: ["T2"] }
  ]);

  assert.equal(result.success, true);
  assert.equal(result.projectDuration, 6);
  assert.deepEqual(result.criticalPath, ["T1", "T2", "T3"]);
  assert.deepEqual(result.executionOrder, ["T1", "T2", "T3"]);
});

test("reports an actual cycle path", () => {
  const result = calculateSchedule([
    { id: "A", name: "A", duration: 1, dependencies: ["C"] },
    { id: "B", name: "B", duration: 1, dependencies: ["A"] },
    { id: "C", name: "C", duration: 1, dependencies: ["B"] }
  ]);

  assert.equal(result.success, false);
  assert.equal(result.hasCycle, true);
  assert.deepEqual(result.cycle, ["A", "C", "B", "A"]);
});

test("rejects missing dependencies and invalid durations", () => {
  assert.throws(
    () => calculateSchedule([
      { id: "A", name: "A", duration: 1, dependencies: ["missing"] }
    ]),
    /missing task/
  );

  assert.throws(
    () => calculateSchedule([
      { id: "A", name: "A", duration: -1, dependencies: [] }
    ]),
    /Invalid duration/
  );
});
