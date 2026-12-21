import assert from "node:assert/strict";
import { createServer } from "node:http";
import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { after, before, test } from "node:test";
import { createApp } from "../server.mjs";
import { createStore } from "../lib/store.mjs";
import catalog from "../data/catalog.json" with { type: "json" };

const secret = "api-test-secret";
let server;
let base;
let directory;

before(async () => {
  directory = await mkdtemp(join(tmpdir(), "skillstopia-"));
  const store = createStore(join(directory, "store.json"));
  server = createServer(createApp({ catalog, store, secret }));
  await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));
  base = `http://127.0.0.1:${server.address().port}`;
});

after(async () => {
  await new Promise((resolve) => server.close(resolve));
  await rm(directory, { recursive: true, force: true });
});

const correctAnswers = {
  "git-basics-quiz": { q1: 1, q2: [0, 1], q3: 0 },
  "balance-sheet-quiz": { q1: 0, q2: [0, 1] },
};

test("health reports the catalogue size", async () => {
  const response = await fetch(`${base}/api/health`);
  assert.equal(response.status, 200);
  const body = await response.json();
  assert.equal(body.status, "ok");
  assert.equal(body.skills, catalog.skills.length);
});

test("the catalogue never ships the answer key", async () => {
  const response = await fetch(`${base}/api/catalog`);
  const body = await response.json();
  assert.equal(JSON.stringify(body).includes("\"correct\""), false);
});

test("a perfect attempt passes and issues a verifiable certificate", async () => {
  const response = await fetch(`${base}/api/assessments/git-basics-quiz/submit`, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ learner: "Youssef", answers: correctAnswers["git-basics-quiz"] }),
  });
  assert.equal(response.status, 200);
  const body = await response.json();
  assert.equal(body.score, 100);
  assert.equal(body.passed, true);
  assert.match(body.certificate.code, /^[A-Z2-9]{10}$/);

  const check = await fetch(`${base}/api/certificates/${body.certificate.code}`);
  assert.equal(check.status, 200);
  const verified = await check.json();
  assert.equal(verified.valid, true);
  assert.equal(verified.certificate.learner, "Youssef");
});

test("a weak attempt fails and issues nothing", async () => {
  const response = await fetch(`${base}/api/assessments/git-basics-quiz/submit`, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ learner: "Youssef", answers: { q1: 0 } }),
  });
  const body = await response.json();
  assert.equal(body.passed, false);
  assert.equal(body.certificate, undefined);
});

test("an unknown certificate code returns 404", async () => {
  const response = await fetch(`${base}/api/certificates/ZZZZZZZZZZ`);
  assert.equal(response.status, 404);
  assert.equal((await response.json()).valid, false);
});

test("a missing learner name is rejected", async () => {
  const response = await fetch(`${base}/api/assessments/git-basics-quiz/submit`, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ answers: correctAnswers["git-basics-quiz"] }),
  });
  assert.equal(response.status, 400);
});

test("malformed JSON is a 400, not a crash", async () => {
  const response = await fetch(`${base}/api/assessments/git-basics-quiz/submit`, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: "{not json",
  });
  assert.equal(response.status, 400);
});

test("unknown question ids are a 400", async () => {
  const response = await fetch(`${base}/api/assessments/git-basics-quiz/submit`, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ learner: "Youssef", answers: { q99: 1 } }),
  });
  assert.equal(response.status, 400);
});

test("the home page is served", async () => {
  const response = await fetch(`${base}/`);
  assert.equal(response.status, 200);
  assert.match(await response.text(), /Skillstopia/);
});

test("path traversal is refused", async () => {
  const response = await fetch(`${base}/../server.mjs`);
  assert.equal([403, 404].includes(response.status), true);
});
