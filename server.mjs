import { createServer } from "node:http";
import { readFile } from "node:fs/promises";
import { extname, join, normalize, sep } from "node:path";
import { fileURLToPath } from "node:url";
import { GradingError, gradeAssessment, publicAssessment } from "./lib/grading.mjs";
import { createStore, defaultStorePath } from "./lib/store.mjs";
import { issueCertificate, verifyCertificate } from "./lib/certificates.mjs";

const ROOT = fileURLToPath(new URL(".", import.meta.url));
const PUBLIC = join(ROOT, "public");
const ALIASES = new Map([["/i18n.js", join(ROOT, "lib", "i18n.mjs")]]);
const MAX_BODY = 64 * 1024;
const TYPES = {
  ".html": "text/html; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".svg": "image/svg+xml",
};

function send(res, status, body, headers = {}) {
  const payload = typeof body === "string" ? body : JSON.stringify(body);
  res.writeHead(status, {
    "content-type": typeof body === "string" ? "text/plain; charset=utf-8" : "application/json; charset=utf-8",
    "x-content-type-options": "nosniff",
    ...headers,
  });
  res.end(payload);
}

async function readJson(req) {
  let size = 0;
  const chunks = [];
  for await (const chunk of req) {
    size += chunk.length;
    if (size > MAX_BODY) throw new GradingError("request body too large");
    chunks.push(chunk);
  }
  if (size === 0) return {};
  return JSON.parse(Buffer.concat(chunks).toString("utf8"));
}

async function serveStatic(res, pathname) {
  const aliased = ALIASES.get(pathname);
  if (aliased) {
    res.writeHead(200, { "content-type": TYPES[".js"], "x-content-type-options": "nosniff" });
    res.end(await readFile(aliased));
    return;
  }
  const relative = normalize(pathname === "/" ? "index.html" : pathname.slice(1));
  if (relative.startsWith("..") || relative.split(sep).includes("..")) {
    send(res, 403, "forbidden");
    return;
  }
  try {
    const body = await readFile(join(PUBLIC, relative));
    res.writeHead(200, {
      "content-type": TYPES[extname(relative)] ?? "application/octet-stream",
      "x-content-type-options": "nosniff",
      "cache-control": "no-cache",
    });
    res.end(body);
  } catch {
    send(res, 404, "not found");
  }
}

export function createApp({ catalog, store, secret }) {
  const assessments = new Map(catalog.assessments.map((a) => [a.id, a]));

  return async function handle(req, res) {
    const url = new URL(req.url, "http://localhost");
    const path = url.pathname;

    try {
      if (path === "/api/health") {
        send(res, 200, { status: "ok", skills: catalog.skills.length, assessments: assessments.size });
        return;
      }

      if (path === "/api/catalog") {
        send(res, 200, {
          skills: catalog.skills,
          paths: catalog.paths,
          assessments: catalog.assessments.map(publicAssessment),
        });
        return;
      }

      const assessmentMatch = path.match(/^\/api\/assessments\/([\w-]+)$/);
      if (assessmentMatch && req.method === "GET") {
        const assessment = assessments.get(assessmentMatch[1]);
        if (!assessment) return send(res, 404, { error: "unknown assessment" });
        return send(res, 200, publicAssessment(assessment));
      }

      const submitMatch = path.match(/^\/api\/assessments\/([\w-]+)\/submit$/);
      if (submitMatch && req.method === "POST") {
        const assessment = assessments.get(submitMatch[1]);
        if (!assessment) return send(res, 404, { error: "unknown assessment" });
        const body = await readJson(req);
        const learner = String(body.learner ?? "").trim();
        if (!learner || learner.length > 80) {
          return send(res, 400, { error: "learner must be 1-80 characters" });
        }
        const result = gradeAssessment(assessment, body.answers);
        await store.addAttempt({
          learner,
          assessmentId: assessment.id,
          score: result.score,
          passed: result.passed,
          at: new Date().toISOString(),
        });
        const response = {
          score: result.score,
          correct: result.correct,
          total: result.total,
          passed: result.passed,
          results: result.results,
        };
        if (result.passed) {
          const certificate = issueCertificate(secret, {
            learner,
            assessmentId: assessment.id,
            score: result.score,
          });
          await store.addCertificate(certificate);
          response.certificate = certificate;
        }
        return send(res, 200, response);
      }

      const certificateMatch = path.match(/^\/api\/certificates\/([A-Z0-9]+)$/);
      if (certificateMatch) {
        const certificate = await store.findCertificate(certificateMatch[1]);
        if (!certificate) return send(res, 404, { valid: false });
        return send(res, 200, {
          valid: verifyCertificate(secret, certificate),
          certificate: {
            code: certificate.code,
            learner: certificate.learner,
            assessmentId: certificate.assessmentId,
            score: certificate.score,
            issuedAt: certificate.issuedAt,
          },
        });
      }

      if (path.startsWith("/api/")) return send(res, 404, { error: "not found" });
      if (req.method !== "GET") return send(res, 405, "method not allowed");
      await serveStatic(res, path);
    } catch (error) {
      if (error instanceof GradingError) return send(res, 400, { error: error.message });
      if (error instanceof SyntaxError) return send(res, 400, { error: "invalid JSON" });
      console.error(error);
      send(res, 500, { error: "internal error" });
    }
  };
}

export async function startServer({ port = 3000, secret = process.env.CERT_SECRET, catalogPath } = {}) {
  const catalog = JSON.parse(await readFile(catalogPath ?? join(ROOT, "data", "catalog.json"), "utf8"));
  if (!secret) {
    console.warn("CERT_SECRET is not set; certificates use a development secret and must not be trusted.");
  }
  const store = createStore(process.env.STORE_PATH ?? defaultStorePath(ROOT));
  const server = createServer(createApp({ catalog, store, secret: secret ?? "dev-secret" }));
  await new Promise((resolve) => server.listen(port, resolve));
  return server;
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const port = Number(process.env.PORT ?? 3000);
  startServer({ port }).then(() => console.log(`Skillstopia on http://localhost:${port}`));
}
