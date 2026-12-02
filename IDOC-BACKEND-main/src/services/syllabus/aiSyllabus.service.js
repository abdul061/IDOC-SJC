const OLLAMA_URL =
  process.env.OLLAMA_URL ||
  "http://localhost:11434";

const OLLAMA_MODEL =
  process.env.OLLAMA_MODEL ||
  "llama3.1:8b";


async function analyzeUnit(unit) {
  if (!unit || !unit.content) {
    throw new Error("Invalid unit data");
  }

  const content = Array.isArray(unit.content)
    ? unit.content.join("\n")
    : unit.content;


  const prompt = `
You are an academic syllabus structuring assistant.

Your task is to extract the academic topics and subtopics
from the syllabus content provided below.

IMPORTANT RULES:

1. Do NOT invent topics.
2. Do NOT add information that is not present in the syllabus.
3. Preserve the meaning and terminology of the syllabus.
4. A major concept should become a topic.
5. Items describing concepts under a major concept should become subtopics.
6. Ignore page numbers, formatting artifacts and teaching-hour information.
7. Return ONLY valid JSON.
8. Do not use Markdown.
9. Do not add explanations outside the JSON.

UNIT:
${unit.title}

CONTENT:
${content}

Return exactly this structure:

{
  "unit": {
    "number": ${unit.number},
    "identifier": "${unit.identifier}",
    "title": "${unit.title}",
    "hours": ${unit.hours ?? "null"}
  },
  "topics": [
    {
      "title": "Topic name",
      "subtopics": [
        "Subtopic 1",
        "Subtopic 2"
      ]
    }
  ]
}
`;


  const response = await fetch(
    `${OLLAMA_URL}/api/generate`,
    {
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
    }
  );


  if (!response.ok) {
    const errorText = await response.text();

    throw new Error(
      `Ollama request failed: ${response.status} ${errorText}`
    );
  }


  const data = await response.json();

  if (!data.response) {
    throw new Error(
      "Ollama returned an empty response"
    );
  }


  try {
    return JSON.parse(data.response);
  } catch (error) {
    console.error(
      "Invalid JSON returned by Ollama:",
      data.response
    );

    throw new Error(
      "Ollama returned invalid JSON"
    );
  }
}


async function analyzeSyllabus(structure) {
  if (
    !structure ||
    !Array.isArray(structure.sections)
  ) {
    throw new Error(
      "Invalid syllabus structure"
    );
  }


  const units = [];

  for (const section of structure.sections) {

    const result = await analyzeUnit(section);

    units.push(result);
  }


  return {
    units,
  };
}


module.exports = {
  analyzeUnit,
  analyzeSyllabus,
};