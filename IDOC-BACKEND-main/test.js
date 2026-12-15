require("dotenv").config();

const OpenAI = require("openai");

const client = new OpenAI({
  baseURL: "https://openrouter.ai/api/v1",
  apiKey: process.env.OPENROUTER_API_KEY,
});

async function testGeneration() {
  try {
    const start = Date.now();

    const response = await client.chat.completions.create({
      model: "minimax/minimax-m3:free",

      messages: [
        {
          role: "system",
          content: `
You are RELEARN, an AI teaching assistant.

Generate approximately 1500 words of
student-friendly teaching content.

Use:
- simple explanations
- examples
- real-world analogies
- step-by-step explanations
- common mistakes
- a short recap

Keep the content educational and technically accurate.
          `,
        },
        {
          role: "user",
          content: `
Topic: Database Normalization

Explain this topic to a university student
who is learning it for the first time.
          `,
        },
      ],

      reasoning: {
        enabled: true,
      },

      max_tokens: 2500,
    });

    const end = Date.now();

    const seconds = (end - start) / 1000;

    const output =
      response.choices[0].message.content || "";

    console.log("\n========== MINIMAX TEST ==========");
    console.log("Time:", seconds.toFixed(2), "seconds");
    console.log(
      "Characters:",
      output.length
    );
    console.log(
      "Words:",
      output.split(/\s+/).filter(Boolean).length
    );

    if (response.usage) {
      console.log(
        "Output tokens:",
        response.usage.completion_tokens
      );

      console.log(
        "Tokens/sec:",
        (
          response.usage.completion_tokens /
          seconds
        ).toFixed(2)
      );
    }

    console.log("==================================");

    console.log("\nGENERATED CONTENT:\n");
    console.log(output);

  } catch (error) {
    console.error("MiniMax test failed:");
    console.error(error);
    process.exitCode = 1;
  }
}

testGeneration();