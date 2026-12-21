import { strings } from "/i18n.js";

let locale = localStorage.getItem("skillstopia.locale") === "ar" ? "ar" : "en";
let catalog = null;

const $ = (id) => document.getElementById(id);
const t = (key) => strings[locale][key] ?? strings.en[key] ?? key;
const pick = (value) => value?.[locale] ?? value?.en ?? "";

function applyLanguage() {
  document.documentElement.lang = locale;
  document.documentElement.dir = locale === "ar" ? "rtl" : "ltr";
  $("title").textContent = t("appTitle");
  $("tagline").textContent = t("tagline");
  $("skills-heading").textContent = t("skills");
  $("paths-heading").textContent = t("paths");
  $("assessments-heading").textContent = t("assessments");
  $("verify-heading").textContent = t("verify");
  $("verify-input").placeholder = t("verifyPlaceholder");
  $("lang").textContent = t("language");
  if (catalog) renderCatalog();
}

function renderCatalog() {
  $("skills").replaceChildren(
    ...catalog.skills.map((skill) => {
      const li = document.createElement("li");
      li.innerHTML = `<h3></h3><p></p><span class="meta"></span>`;
      li.querySelector("h3").textContent = pick(skill.title);
      li.querySelector("p").textContent = pick(skill.summary);
      li.querySelector(".meta").textContent = `${skill.level} · ${skill.minutes} min`;
      return li;
    }),
  );

  $("paths").replaceChildren(
    ...catalog.paths.map((path) => {
      const li = document.createElement("li");
      li.innerHTML = `<h3></h3><p></p><span class="meta"></span>`;
      li.querySelector("h3").textContent = pick(path.title);
      li.querySelector("p").textContent = pick(path.summary);
      li.querySelector(".meta").textContent = path.skillIds.length + " skills";
      return li;
    }),
  );

  $("assessments").replaceChildren(
    ...catalog.assessments.map((assessment) => {
      const li = document.createElement("li");
      li.innerHTML = `<h3></h3><p></p><button type="button"></button>`;
      li.querySelector("h3").textContent = pick(assessment.title);
      li.querySelector("p").textContent = `${assessment.questions.length} ${t("questions")} · ${assessment.passScore}%`;
      const button = li.querySelector("button");
      button.textContent = t("start");
      button.addEventListener("click", () => openQuiz(assessment.id));
      return li;
    }),
  );
}

async function openQuiz(id) {
  const response = await fetch(`/api/assessments/${id}`);
  if (!response.ok) return;
  const assessment = await response.json();
  const section = $("quiz");
  section.hidden = false;
  $("quiz-title").textContent = pick(assessment.title);

  const form = $("quiz-form");
  form.replaceChildren();
  for (const question of assessment.questions) {
    const block = document.createElement("div");
    block.className = "question";
    const prompt = document.createElement("p");
    prompt.textContent = pick(question.prompt);
    block.append(prompt);
    question.options.forEach((option, index) => {
      const label = document.createElement("label");
      label.className = "option";
      const input = document.createElement("input");
      input.type = question.type === "multi" ? "checkbox" : "radio";
      input.name = question.id;
      input.value = String(index);
      label.append(input, document.createTextNode(" " + pick(option)));
      block.append(label);
    });
    form.append(block);
  }

  const name = document.createElement("input");
  name.id = "learner";
  name.placeholder = t("yourName");
  name.required = true;
  const submit = document.createElement("button");
  submit.type = "submit";
  submit.textContent = t("submit");
  const row = document.createElement("div");
  row.className = "row";
  row.append(name, submit);
  form.append(row);

  form.onsubmit = async (event) => {
    event.preventDefault();
    const answers = {};
    for (const question of assessment.questions) {
      const inputs = [...form.querySelectorAll(`input[name="${question.id}"]`)];
      const picked = inputs.filter((i) => i.checked).map((i) => Number(i.value));
      answers[question.id] = question.type === "multi" ? picked : picked[0];
    }
    const result = await fetch(`/api/assessments/${assessment.id}/submit`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ learner: name.value, answers }),
    }).then((r) => r.json());

    const out = document.createElement("div");
    out.className = "certificate";
    out.innerHTML = `<p class="score"></p>`;
    const score = out.querySelector(".score");
    score.className = result.passed ? "pass" : "fail";
    score.textContent = `${t("score")}: ${result.score}% — ${result.passed ? t("passed") : t("failed")}`;
    if (result.certificate) {
      const cert = document.createElement("p");
      cert.innerHTML = `<strong></strong> <code></code>`;
      cert.querySelector("strong").textContent = `${t("certificateCode")}:`;
      cert.querySelector("code").textContent = result.certificate.code;
      out.append(cert);
    }
    form.append(out);
    section.scrollIntoView({ behavior: "smooth" });
  };

  section.scrollIntoView({ behavior: "smooth" });
}

$("lang").addEventListener("click", () => {
  locale = locale === "ar" ? "en" : "ar";
  localStorage.setItem("skillstopia.locale", locale);
  applyLanguage();
});

$("verify-form").addEventListener("submit", async (event) => {
  event.preventDefault();
  const code = $("verify-input").value.trim().toUpperCase();
  const result = $("verify-result");
  if (!code) return;
  const response = await fetch(`/api/certificates/${encodeURIComponent(code)}`);
  const body = await response.json();
  if (response.ok && body.valid) {
    result.className = "pass";
    result.textContent = `${t("valid")} ${body.certificate.learner} · ${body.certificate.score}%`;
  } else {
    result.className = "fail";
    result.textContent = t("invalid");
  }
});

async function boot() {
  catalog = await fetch("/api/catalog").then((r) => r.json());
  applyLanguage();
}

boot();
