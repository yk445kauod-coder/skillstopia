import { createHmac, randomUUID, timingSafeEqual } from "node:crypto";

const ALPHABET = "ABCDEFGHJKMNPQRSTVWXYZ23456789";

function signature(secret, payload) {
  return createHmac("sha256", secret).update(payload).digest();
}

function encode(buffer, length) {
  let out = "";
  for (let i = 0; i < length; i += 1) out += ALPHABET[buffer[i] % ALPHABET.length];
  return out;
}

export function certificateCode(secret, { learner, assessmentId, score, issuedAt }) {
  const payload = `${learner}|${assessmentId}|${score}|${issuedAt}`;
  return encode(signature(secret, payload), 10);
}

export function issueCertificate(secret, { learner, assessmentId, score }) {
  if (!secret) throw new Error("a certificate secret is required");
  const issuedAt = new Date().toISOString();
  const base = { learner, assessmentId, score, issuedAt };
  return { ...base, code: certificateCode(secret, base), id: randomUUID() };
}

export function verifyCertificate(secret, certificate) {
  if (!certificate || !secret) return false;
  const expected = Buffer.from(certificateCode(secret, certificate));
  const given = Buffer.from(String(certificate.code ?? ""));
  if (expected.length !== given.length) return false;
  return timingSafeEqual(expected, given);
}
