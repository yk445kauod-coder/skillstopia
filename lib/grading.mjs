export class GradingError extends Error {}

function normalise(answer) {
  if (Array.isArray(answer)) return [...new Set(answer.map(Number))].sort((a, b) => a - b);
  if (answer === undefined || answer === null) return null;
  return Number(answer);
}

function isCorrect(question, answer) {
  const value = normalise(answer);
  if (value === null) return false;
  if (question.type === "single") {
    return typeof value === "number" && Number.isInteger(value) && value === question.correct;
  }
  if (question.type === "multi") {
    if (!Array.isArray(value)) return false;
    const expected = [...new Set(question.correct)].sort((a, b) => a - b);
    return value.length === expected.length && value.every((v, i) => v === expected[i]);
  }
  throw new GradingError(`Unknown question type: ${question.type}`);
}

export function gradeAssessment(assessment, answers) {
  if (!answers || typeof answers !== "object" || Array.isArray(answers)) {
    throw new GradingError("answers must be an object keyed by question id");
  }
  const known = new Set(assessment.questions.map((q) => q.id));
  for (const id of Object.keys(answers)) {
    if (!known.has(id)) throw new GradingError(`Unknown question id: ${id}`);
  }
  const results = assessment.questions.map((question) => ({
    id: question.id,
    correct: isCorrect(question, answers[question.id]),
  }));
  const total = results.length;
  const correct = results.filter((r) => r.correct).length;
  const score = total === 0 ? 0 : Math.round((correct / total) * 100);
  return {
    total,
    correct,
    score,
    passed: score >= assessment.passScore,
    results,
  };
}

export function publicAssessment(assessment) {
  return {
    id: assessment.id,
    skillId: assessment.skillId,
    title: assessment.title,
    passScore: assessment.passScore,
    questions: assessment.questions.map((q) => ({
      id: q.id,
      type: q.type,
      prompt: q.prompt,
      options: q.options,
    })),
  };
}
