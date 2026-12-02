const OLLAMA_URL =
  process.env.OLLAMA_URL || "http://127.0.0.1:11434";

const OLLAMA_MODEL =
  process.env.OLLAMA_MODEL || "your-model-name";

async function analyzeUnit(unit) {
  const prompt = `
You are an academic syllabus structure extractor.

Convert the following syllabus unit into JSON.

Rules:
- Preserve the original meaning.
- Do not invent topics.
- Do not remove topics.
- Separate topics from subtopics where possible.
- Return JSON only.

Required format:

{
  "unit": {
    "number": number,
    "identifier": "string",
    "title": "string",
    "hours": number
  },
  "topics": [
    {
      "title": "string",
      "subtopics": ["string"]
    }
  ]
}

SYLLABUS UNIT:

${JSON.stringify(unit)}
`;

  const response = await fetch(`${OLLAMA_URL}/api/generate`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      model: OLLAMA_MODEL,
      prompt,
      stream: false,
      format: "json",
      options: {
        temperature: 0,
      },
    }),
  });

  if (!response.ok) {
    throw new Error(
      `Ollama error: ${response.status}`
    );
  }

  const data = await response.json();

  return JSON.parse(data.response);
}

module.exports = {
  analyzeUnit,
};