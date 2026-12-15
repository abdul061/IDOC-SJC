const test = require("node:test");
const assert = require("node:assert/strict");
const { generateAIExplanation } = require("../../src/services/ai/openrouter.service");

const sampleInput = {
  unitTitle: "Unit 1",
  mainTopicTitle: "Normalization",
  subtopicTitle: "3NF",
  subtopicContent: "Third normal form",
  teacherContent: "Eliminate transitive dependencies",
};

test("openrouter.service surfaces network EAI_AGAIN errors instead of succeeding silently", async () => {
  const originalFetch = global.fetch;
  const netErr = new TypeError("fetch failed");
  netErr.cause = Object.assign(new Error("getaddrinfo EAI_AGAIN openrouter.ai"), {
    code: "EAI_AGAIN",
    hostname: "openrouter.ai",
  });
  global.fetch = async () => {
    throw netErr;
  };

  try {
    await assert.rejects(() => generateAIExplanation(sampleInput), /fetch failed/);
  } finally {
    global.fetch = originalFetch;
  }
});

test("openrouter.service rejects non-OK HTTP responses, empty content, and malformed JSON", async () => {
  const originalFetch = global.fetch;
  try {
    global.fetch = async () => ({
      ok: false,
      status: 503,
      json: async () => ({ error: { message: "Upstream unavailable" } }),
    });
    await assert.rejects(() => generateAIExplanation(sampleInput), /Upstream unavailable/);

    global.fetch = async () => ({
      ok: true,
      json: async () => ({ choices: [{ message: { content: "" } }] }),
    });
    await assert.rejects(() => generateAIExplanation(sampleInput), /empty response/i);

    global.fetch = async () => ({
      ok: true,
      json: async () => ({ choices: [{ message: { content: "not-json" } }] }),
    });
    await assert.rejects(() => generateAIExplanation(sampleInput), /invalid JSON/i);
  } finally {
    global.fetch = originalFetch;
  }
});
