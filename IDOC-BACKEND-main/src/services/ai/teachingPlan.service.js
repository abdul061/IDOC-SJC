const OpenAI = require("openai");

const client = new OpenAI({
  baseURL: "https://openrouter.ai/api/v1",
  apiKey: process.env.OPENROUTER_API_KEY,
});

const generateTeachingPlan = async ({
  subject,
  topic,
  duration,
  level,
  context = "",
}) => {
  const prompt = `
You are RELEARN, an AI Teaching Assistant for university teachers.

Your job is to create a classroom-ready teaching plan for the selected topic.

SUBJECT:
${subject}

TOPIC:
${topic}

AVAILABLE CLASS TIME:
${duration} minutes

STUDENT LEVEL:
${level}

ADDITIONAL CONTEXT:
${context || "No additional context provided."}

Create a practical teaching plan.

The plan must contain:

1. A recommended teaching methodology.
2. A realistic minute-by-minute classroom plan.
3. One strong classroom activity.
4. Teaching focus.
5. Common student difficulties.
6. Quick assessment questions.
7. A simple explanation of the topic.
8. Useful examples.

IMPORTANT:
- Teach rather than merely summarize.
- Use simple language appropriate for the selected level.
- Preserve technical accuracy.
- Use practical examples.
- Adapt the plan to the available class duration.
- Identify likely misconceptions.
- Do not invent syllabus-specific information that was not supplied.
- The output must be valid JSON.

Return exactly this JSON structure:

{
  "methodology": {
    "title": "string",
    "description": "string"
  },
  "minutePlan": [
    {
      "time": "00-05",
      "title": "string",
      "description": "string"
    }
  ],
  "activity": {
    "title": "string",
    "description": "string",
    "whyItWorks": "string"
  },
  "focus": [
    {
      "label": "Method",
      "value": "string"
    },
    {
      "label": "Difficulty",
      "value": "string"
    },
    {
      "label": "Interaction",
      "value": "string"
    },
    {
      "label": "Theory",
      "value": "string"
    }
  ],
  "difficulties": [
    "string"
  ],
  "assessment": [
    "string"
  ],
  "explanation": "string",
  "examples": [
    "string"
  ]
}
`;

  const response = await client.chat.completions.create({
    model: "minimax/minimax-m3:free",

    messages: [
      {
        role: "system",
        content:
          "You are RELEARN, an expert university teaching assistant. Return valid JSON only.",
      },
      {
        role: "user",
        content: prompt,
      },
    ],

    reasoning: {
      enabled: true,
    },

    max_tokens: 5000,
  });

  const content = response.choices?.[0]?.message?.content;

  if (!content) {
    throw new Error("AI returned empty response");
  }

  // Remove accidental markdown fences.
  const cleaned = content
    .replace(/^```json\s*/i, "")
    .replace(/^```\s*/i, "")
    .replace(/\s*```$/i, "")
    .trim();

  try {
    return JSON.parse(cleaned);
  } catch (error) {
    console.error("AI JSON parse error:", error);
    console.error("AI response:", content);

    throw new Error("AI returned invalid teaching plan");
  }
};

module.exports = {
  generateTeachingPlan,
};