const generateAIExplanation = async ({
  unitTitle,
  mainTopicTitle,
  subtopicTitle,
  subtopicContent,
  teacherContent,
}) => {
  const prompt = `
You are RELEARN, an AI teaching assistant for college students.

UNIT:
${unitTitle || "Not specified"}

MAIN TOPIC:
${mainTopicTitle}

CURRENT SUBTOPIC:
${subtopicTitle}

SUBTOPIC CONTENT:
${subtopicContent || "No additional content provided."}

TEACHER MATERIAL:
${teacherContent || "No teacher material available."}

Teach ONLY the CURRENT SUBTOPIC.

Return ONLY valid JSON:

{
  "introduction": "",
  "explanation": "",
  "keyPoints": [],
  "example": "",
  "commonMistakes": [],
  "remember": "",
  "quickCheck": {
    "question": "",
    "answer": ""
  }
}

Rules:
- Explain from the basics.
- Use simple college-level language.
- Teach only the selected subtopic.
- Give a useful example.
- Mention common mistakes.
- End with a short thing to remember.
- Do not invent information that conflicts with the provided syllabus.
`;

  const response = await fetch(
    "https://openrouter.ai/api/v1/chat/completions",
    {
      method: "POST",

      headers: {
        Authorization:
          `Bearer ${process.env.OPENROUTER_API_KEY}`,

        "Content-Type":
          "application/json",

        "HTTP-Referer":
          process.env.FRONTEND_URL ||
          "http://localhost:3000",

        "X-Title":
          "RELEARN Academic AI",
      },

      body: JSON.stringify({
        model:
          process.env.OPENROUTER_MODEL ||
          "openai/gpt-5.3-chat",

        messages: [
          {
            role: "system",
            content:
              "You are a college teaching assistant. Return only valid JSON.",
          },
          {
            role: "user",
            content: prompt,
          },
        ],

        temperature: 0.3,

        max_tokens: 1500,
      }),
    }
  );

  const data = await response.json();

  if (!response.ok) {
    console.error(
      "OPENROUTER ERROR:",
      data
    );

    throw new Error(
      data?.error?.message ||
        "OpenRouter request failed"
    );
  }

  const content =
    data?.choices?.[0]?.message?.content;

  if (!content) {
    throw new Error(
      "OpenRouter returned empty response"
    );
  }

  const cleaned = content
    .replace(/^```json\s*/i, "")
    .replace(/^```\s*/i, "")
    .replace(/\s*```$/i, "")
    .trim();

  try {
    return JSON.parse(cleaned);
  } catch (error) {
    console.error(
      "INVALID AI JSON:",
      content
    );

    throw new Error(
      "AI returned invalid JSON"
    );
  }
};

module.exports = {
  generateAIExplanation,
};