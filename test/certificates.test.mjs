import assert from "node:assert/strict";
import { test } from "node:test";
import { certificateCode, issueCertificate, verifyCertificate } from "../lib/certificates.mjs";

const secret = "test-secret";

test("a certificate verifies with the issuing secret", () => {
  const certificate = issueCertificate(secret, { learner: "Youssef", assessmentId: "git-basics-quiz", score: 100 });
  assert.match(certificate.code, /^[A-Z2-9]{10}$/);
  assert.equal(verifyCertificate(secret, certificate), true);
});

test("a tampered certificate does not verify", () => {
  const certificate = issueCertificate(secret, { learner: "Youssef", assessmentId: "git-basics-quiz", score: 100 });
  assert.equal(verifyCertificate(secret, { ...certificate, score: 0 }), false);
  assert.equal(verifyCertificate("other-secret", certificate), false);
});

test("the code depends on every field", () => {
  const base = { learner: "A", assessmentId: "x", score: 80, issuedAt: "2026-01-01T00:00:00.000Z" };
  const changed = { ...base, learner: "B" };
  assert.notEqual(certificateCode(secret, base), certificateCode(secret, changed));
});

test("verification fails closed", () => {
  assert.equal(verifyCertificate(secret, null), false);
  assert.equal(verifyCertificate("", issueCertificate(secret, { learner: "A", assessmentId: "x", score: 1 })), false);
});
