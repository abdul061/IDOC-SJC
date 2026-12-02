const OPENROUTER_URL =
  "https://openrouter.ai/api/v1/chat/completions";

const OPENROUTER_API_KEY =
  process.env.OPENROUTER_API_KEY;

const OPENROUTER_MODEL =
  process.env.OPENROUTER_MODEL ||
  "qwen/qwen3-4b:free";


/* =========================================================
   OPENROUTER REQUEST
========================================================= */

const callOpenRouter = async ({
  messages,
  temperature = 0.3,
}) => {
  if (!OPENROUTER_API_KEY) {
    throw new Error(
      "OPENROUTER_API_KEY is not configured"
    );
  }

  const response = await fetch(
    OPENROUTER_URL,
    {
      method: "POST",

      headers: {
        "Content-Type": "application/json",

        Authorization:
          `Bearer ${OPENROUTER_API_KEY}`,

        "HTTP-Referer":
          process.env.OPENROUTER_SITE_URL ||
          "http://localhost:3000",

        "X-Title":
          process.env.OPENROUTER_APP_NAME ||
          "RELEARN",
      },

      body: JSON.stringify({
        model: OPENROUTER_MODEL,

        messages,

        temperature,
      }),
    }
  );


  const data =
    await response.json();


  if (!response.ok) {
    console.error(
      "OPENROUTER ERROR:",
      data
    );

    throw new Error(
      data?.error?.message ||
      `OpenRouter request failed (${response.status})`
    );
  }


  const content =
    data?.choices?.[0]?.message?.content;


  if (!content) {
    throw new Error(
      "OpenRouter returned an empty response"
    );
  }


  return content;
};


/* =========================================================
   AI CONTENT
========================================================= */

const generateAIContent = async ({
  topicTitle,
  subjectName,
  contentType,
}) => {

  const prompt = `
You are an academic teaching assistant.

Subject: ${subjectName}
Topic: ${topicTitle}
Content type: ${contentType}

Create clear and student-friendly academic material.

Include:

1. Introduction
2. Important concepts
3. Detailed explanation
4. Examples where useful
5. Key points
6. Short summary

Use simple language.
Use headings and bullet points.
Avoid unnecessary information.
`;


  const content =
    await callOpenRouter({
      messages: [
        {
          role: "system",
          content:
            "You are an expert academic teaching assistant.",
        },

        {
          role: "user",
          content: prompt,
        },
      ],

      temperature: 0.5,
    });


  return {
    title:
      `${topicTitle} - AI Generated Notes`,

    content,

    type: contentType,
  };
};


/* =========================================================
   AI RECALL QUESTION
========================================================= */

const generateAIRecallQuestion = async ({
  unitTitle,
  mainTopicTitle,
  subtopicTitle,
  subtopicContent,
}) => {

  const prompt = `
You are RELEARN's learning assessment engine.

A student has just completed a learning topic.

Generate ONE multiple-choice recall question
to determine whether the student understood
the material.

LEARNING CONTEXT

Unit:
${unitTitle || "Unknown"}

Topic:
${mainTopicTitle || "Unknown"}

Subtopic:
${subtopicTitle || "Unknown"}

Learning material:
${subtopicContent || "No specific material was provided."}


RULES

- Generate exactly ONE question.
- Generate exactly FOUR options.
- Only one option is correct.
- The question must test understanding, not trivia.
- Prefer conceptual questions over memorization.
- The question must be answerable from the supplied material.
- Do not invent facts unrelated to the material.
- Do not make the question confusing or tricky.
- Use simple college-level language.
- Do not use markdown.
- Return ONLY valid JSON.
- correctAnswer must be a zero-based integer.


RETURN EXACTLY:

{
  "question": "Question here?",
  "options": [
    "Option A",
    "Option B",
    "Option C",
    "Option D"
  ],
  "correctAnswer": 0,
  "explanation": "Brief explanation."
}
`;


  const raw =
    await callOpenRouter({
      messages: [
        {
          role: "system",
          content:
            "You generate reliable educational assessments. Always return valid JSON when requested.",
        },

        {
          role: "user",
          content: prompt,
        },
      ],

      temperature: 0.2,
    });


  /* -------------------------------------------------------
     Remove accidental markdown fences
  ------------------------------------------------------- */

  const cleaned =
    raw
      .replace(/^```json\s*/i, "")
      .replace(/^```\s*/i, "")
      .replace(/\s*```$/i, "")
      .trim();


let parsed;

try {
  parsed = JSON.parse(cleaned);
} catch (error) {
  /*
   * Some models occasionally return JSON-like
   * output with trailing commas.
   *
   * Example:
   *
   * {
   *   "options": [
   *      "A",
   *      "B",
   *   ]
   * }
   *
   * Remove those trailing commas before parsing.
   */

  const repaired = cleaned.replace(
    /,\s*([}\]])/g,
    "$1"
  );

  try {
    parsed = JSON.parse(repaired);
  } catch (secondError) {

    console.error(
      "OPENROUTER RECALL RAW RESPONSE:",
      raw
    );

    console.error(
      "REPAIRED RECALL RESPONSE:",
      repaired
    );

    throw new Error(
      "OpenRouter returned invalid recall JSON"
    );
  }
}


  /* -------------------------------------------------------
     Validate response
  ------------------------------------------------------- */

  if (
    typeof parsed.question !==
      "string" ||

    !Array.isArray(
      parsed.options
    ) ||

    parsed.options.length !== 4 ||

    typeof parsed.correctAnswer !==
      "number" ||

    typeof parsed.explanation !==
      "string"
  ) {
    throw new Error(
      "OpenRouter returned an invalid recall question"
    );
  }


  if (
    parsed.correctAnswer < 0 ||
    parsed.correctAnswer > 3
  ) {
    throw new Error(
      "OpenRouter returned an invalid answer index"
    );
  }


  return {
    question:
      parsed.question.trim(),

    options:
      parsed.options.map(
        (option) =>
          String(option).trim()
      ),

    correctAnswer:
      parsed.correctAnswer,

    explanation:
      parsed.explanation.trim(),
  };
};


/* =========================================================
   EXPORT
========================================================= */

module.exports = {
  callOpenRouter,
  generateAIContent,
  generateAIRecallQuestion,
};