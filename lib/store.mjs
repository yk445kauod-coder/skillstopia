import { mkdir, readFile, rename, writeFile } from "node:fs/promises";
import { dirname, join } from "node:path";

const EMPTY = { attempts: [], certificates: [] };

export function createStore(file) {
  let cache = null;

  async function load() {
    if (cache) return cache;
    try {
      cache = JSON.parse(await readFile(file, "utf8"));
    } catch (error) {
      if (error.code !== "ENOENT") throw error;
      cache = structuredClone(EMPTY);
    }
    return cache;
  }

  async function save(state) {
    cache = state;
    await mkdir(dirname(file), { recursive: true });
    const tmp = `${file}.${process.pid}.tmp`;
    await writeFile(tmp, JSON.stringify(state, null, 2));
    await rename(tmp, file);
  }

  return {
    async addAttempt(attempt) {
      const state = await load();
      state.attempts.push(attempt);
      await save(state);
      return attempt;
    },
    async addCertificate(certificate) {
      const state = await load();
      state.certificates.push(certificate);
      await save(state);
      return certificate;
    },
    async findCertificate(code) {
      const state = await load();
      return state.certificates.find((c) => c.code === code) ?? null;
    },
    async listAttempts(learner) {
      const state = await load();
      return learner ? state.attempts.filter((a) => a.learner === learner) : state.attempts;
    },
  };
}

export function defaultStorePath(root) {
  return join(root, "data", "runtime", "store.json");
}
