import assert from "node:assert/strict";
import { test } from "node:test";
import { GradingError, gradeAssessment, publicAssessment } from "../lib/grading.mjs";

const assessment = {
  id: "demo",
  passScore: 50,
  questions: [
    { id: "q1", type: "single", prompt: { en: "one" }, options: [{ en: "a" }, { en: "b" }], correct: 1 },
    { id: "q2", type: "multi", prompt: { en: "two" }, options: [{ en: "a" }, { en: "b" }, { en: "c" }], correct: [0, 2] },
  ],
};

test("single choice scores one point", () => {
  const result = gradeAssessment(assessment, { q1: 1 });
  assert.equal(result.correct, 1);
  assert.equal(result.total, 2);
  assert.equal(result.score, 50);
  assert.equal(result.passed, true);
});

test("multi choice requires the exact set", () => {
  assert.equal(gradeAssessment(assessment, { q2: [0, 2] }).correct, 1);
  assert.equal(gradeAssessment(assessment, { q2: [0] }).correct, 0);
  assert.equal(gradeAssessment(assessment, { q2: [0, 1, 2] }).correct, 0);
});

test("order and duplicates in a multi answer do not matter", () => {
  assert.equal(gradeAssessment(assessment, { q2: [2, 0, 2] }).correct, 1);
});

test("missing answers count as wrong instead of crashing", () => {
  const result = gradeAssessment(assessment, {});
  assert.equal(result.correct, 0);
  assert.equal(result.passed, false);
});

test("unknown question ids are rejected", () => {
  assert.throws(() => gradeAssessment(assessment, { nope: 1 }), GradingError);
});

test("answers that are not an object are rejected", () => {
  assert.throws(() => gradeAssessment(assessment, [1, 2]), GradingError);
});

test("public assessment hides the answer key", () => {
  const exposed = JSON.stringify(publicAssessment(assessment));
  assert.equal(exposed.includes("\"correct\""), false);
  assert.equal(publicAssessment(assessment).questions.length, 2);
});
