const axios = require("axios");

const OLLAMA_URL =
  process.env.OLLAMA_URL ||
  "http://localhost:11434";

const OLLAMA_MODEL =
  process.env.OLLAMA_MODEL ||
  "llama3.2";

function cleanJsonResponse(text) {
  let cleaned = text.trim();

  // Remove markdown code fences
  cleaned = cleaned
    .replace(/^```json\s*/i, "")
    .replace(/^```\s*/i, "")
    .replace(/\s*```$/i, "")
    .trim();

  return cleaned;
}

async function repairSyllabusStructure(
  repairContext
) {
  if (
    !Array.isArray(repairContext) ||
    repairContext.length === 0
  ) {
    return {
      units: [],
    };
  }

  const prompt = `
You are an academic syllabus structure repair system.

Your job is ONLY to repair missing syllabus information.

STRICT RULES:

1. Do NOT invent information.
2. Do NOT add information from your general knowledge.
3. Do NOT rename syllabus terminology unnecessarily.
4. Do NOT remove existing topics or subtopics.
5. Every repaired item MUST come from the provided original syllabus content.
6. Preserve the original meaning and terminology.
7. Return ONLY valid JSON.
8. Do not return markdown.
9. Do not include explanations.

The existing AI structure may be incomplete.

ORIGINAL SYLLABUS DATA:
${JSON.stringify(repairContext, null, 2)}

Repair the missing items and return:

{
  "units": [
    {
      "unit": {
        "number": 1,
        "identifier": "I",
        "title": "UNIT - I",
        "hours": 15
      },
      "topics": [
        {
          "title": "Topic title",
          "subtopics": [
            "Subtopic 1",
            "Subtopic 2"
          ]
        }
      ]
    }
  ]
}

Only return the repaired units.
`;

  const response = await axios.post(
    `${OLLAMA_URL}/api/generate`,
    {
      model: OLLAMA_MODEL,
      prompt,
      stream: false,
      format: "json",
      options: {
        temperature: 0,
      },
    },
    {
      timeout: 120000,
    }
  );

  const raw = response.data?.response;

  if (!raw) {
    throw new Error(
      "Ollama returned an empty response"
    );
  }

  const cleaned = cleanJsonResponse(raw);

  try {
    return JSON.parse(cleaned);
  } catch (error) {
    console.error(
      "Invalid Ollama repair JSON:",
      raw
    );

    throw new Error(
      "Ollama returned invalid JSON"
    );
  }
}

module.exports = {
  repairSyllabusStructure,
};