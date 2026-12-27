const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const os = require("node:os");
const path = require("node:path");

const tempDirectory = fs.mkdtempSync(path.join(os.tmpdir(), "taskflow-test-"));
process.env.TASKFLOW_DATA_FILE = path.join(tempDirectory, "data.json");

const { app } = require("../server/index");

test.after(() => {
  fs.rmSync(tempDirectory, { recursive: true, force: true });
});

test("serves health and project endpoints", async (t) => {
  const server = app.listen(0);
  t.after(() => server.close());

  await new Promise((resolve) => server.once("listening", resolve));
  const baseUrl = `http://127.0.0.1:${server.address().port}`;

  const healthResponse = await fetch(`${baseUrl}/api/health`);
  assert.equal(healthResponse.status, 200);
  assert.equal((await healthResponse.json()).status, "OK");

  const createResponse = await fetch(`${baseUrl}/api/projects`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ name: "Deployment Test", description: "" })
  });
  assert.equal(createResponse.status, 201);

  const project = await createResponse.json();
  assert.equal(project.name, "Deployment Test");

  const projectsResponse = await fetch(`${baseUrl}/api/projects`);
  assert.equal(projectsResponse.status, 200);
  assert.equal((await projectsResponse.json()).length, 1);
});
