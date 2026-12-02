const OPENROUTER_URL =
    process.env.OPENROUTER_URL ||
    "https://openrouter.ai/api/v1/chat/completions";

const OPENROUTER_MODEL =
    process.env.OPENROUTER_MODEL ||
    "minimax/minimax-m2.7";

function cleanText(text) {
    return String(text || "")
        .replace(/\r/g, "")
        .replace(/[ \t]+/g, " ")
        .replace(/\n{3,}/g, "\n\n")
        .trim();
}

function extractJson(text) {
    let cleaned = String(text || "").trim();

    cleaned = cleaned
        .replace(/^```json\s*/i, "")
        .replace(/^```\s*/i, "")
        .replace(/\s*```$/i, "")
        .trim();

    try {
        return JSON.parse(cleaned);
    } catch (_) { }

    const firstBrace =
        cleaned.indexOf("{");

    const lastBrace =
        cleaned.lastIndexOf("}");

    if (
        firstBrace !== -1 &&
        lastBrace !== -1
    ) {
        const jsonText =
            cleaned.slice(
                firstBrace,
                lastBrace + 1
            );

        try {
            return JSON.parse(jsonText);
        } catch (_) { }
    }

    console.error(
        "Invalid OpenRouter response:"
    );

    console.error(cleaned);

    throw new Error(
        "OpenRouter returned invalid JSON"
    );
}

/*
|--------------------------------------------------------------------------
| OPENROUTER
|--------------------------------------------------------------------------
*/

async function callOpenRouter({ system, user }) {
    const url =
        process.env.OPENROUTER_URL ||
        "https://openrouter.ai/api/v1/chat/completions";

    const model =
        process.env.OPENROUTER_MODEL ||
        "minimax/minimax-m3:free";

    if (!process.env.OPENROUTER_API_KEY) {
        throw new Error(
            "OPENROUTER_API_KEY is missing"
        );
    }

    console.log("OpenRouter URL:", url);
    console.log("OpenRouter model:", model);

    const response = await fetch(url, {
        method: "POST",

        headers: {
            Authorization:
                `Bearer ${process.env.OPENROUTER_API_KEY}`,

            "Content-Type": "application/json",

            "HTTP-Referer":
                "http://localhost:3000",

            "X-Title":
                "RELEARN",
        },

        body: JSON.stringify({
            model,

            messages: [
                {
                    role: "system",
                    content: system,
                },
                {
                    role: "user",
                    content: user,
                },
            ],

            temperature: 0.1,

            max_tokens: 5000,
        }),
    });

    // IMPORTANT:
    // Read text first instead of response.json()
    const raw = await response.text();

    console.log(
        "OpenRouter status:",
        response.status
    );

    console.log(
        "OpenRouter content-type:",
        response.headers.get(
            "content-type"
        )
    );

    if (!response.ok) {
        console.error(
            "OpenRouter raw error:",
            raw
        );

        throw new Error(
            `OpenRouter error ${response.status}: ${raw.slice(
                0,
                1000
            )}`
        );
    }

    let data;

    try {
        data = JSON.parse(raw);
    } catch (error) {
        console.error(
            "OpenRouter returned non-JSON:",
            raw.slice(0, 2000)
        );

        throw new Error(
            "OpenRouter returned non-JSON response"
        );
    }

    const content =
        data?.choices?.[0]?.message?.content;

    if (!content) {
        console.error(
            "Unexpected OpenRouter response:",
            JSON.stringify(
                data,
                null,
                2
            )
        );

        throw new Error(
            "OpenRouter returned no model content"
        );
    }

    return content;
}

/*
|--------------------------------------------------------------------------
| SYLLABUS UNIT
|--------------------------------------------------------------------------
*/

function buildUnitForAI(unit) {
    return {
        number: unit.number,

        identifier:
            unit.identifier,

        title:
            unit.title,

        topics:
            (unit.topics || []).map(
                (topic) => ({
                    title:
                        topic.title,

                    subtopics:
                        (topic.subtopics || [])
                            .map(
                                (subtopic) =>
                                    subtopic.title
                            ),
                })
            ),
    };
}

function extractUnitSection(text, unitNumber) {
    const cleaned = cleanText(text);

    const unitRegex =
        /(?:^|\n)\s*UNIT\s*[-–—]?\s*(I|II|III|IV|V|1|2|3|4|5)\b[^\n]*/gi;

    const matches = [];
    let match;

    while ((match = unitRegex.exec(cleaned)) !== null) {
        matches.push({
            index: match.index,
            heading: match[0],
            unit: romanToNumber(match[1]),
        });
    }

    if (!matches.length) {
        console.warn(
            "No unit headings detected. Using full teaching text."
        );

        return cleaned;
    }

    const currentIndex =
        matches.findIndex(
            (item) =>
                item.unit === Number(unitNumber)
        );

    if (currentIndex === -1) {
        console.warn(
            `UNIT ${unitNumber} heading not found.`
        );

        return "";
    }

    const start =
        matches[currentIndex].index;

    const end =
        currentIndex + 1 < matches.length
            ? matches[currentIndex + 1].index
            : cleaned.length;

    return cleaned
        .slice(start, end)
        .trim();
}

function romanToNumber(value) {
    const map = {
        I: 1,
        II: 2,
        III: 3,
        IV: 4,
        V: 5,
    };

    const normalized =
        String(value)
            .trim()
            .toUpperCase();

    if (map[normalized]) {
        return map[normalized];
    }

    const number = Number(normalized);

    return Number.isInteger(number)
        ? number
        : NaN;
}
/*
|--------------------------------------------------------------------------
| MATCH ONE UNIT
|--------------------------------------------------------------------------
*/

async function analyzeUnit({
    unit,
    teachingText,
}) {
    const syllabusUnit =
        buildUnitForAI(unit);

    const systemPrompt = `
You are RELEARN's academic syllabus
alignment engine.

You compare teacher teaching notes
against an approved syllabus.

The syllabus is authoritative.

RULES:

1. Never invent syllabus topics.

2. Every syllabus subtopic must appear
   exactly once in the output.

3. Match teaching content by semantic
   meaning, not only by exact keywords.

4. Different wording can represent the
   same concept.

5. A single section, heading, paragraph,
   or explanation in the teaching notes
   may cover multiple syllabus subtopics.

6. When one piece of teaching content
   covers multiple syllabus subtopics,
   evaluate EACH syllabus subtopic
   independently.

   Example:

   SYLLABUS:
   - Requests
   - Responses

   TEACHING NOTES:
   "Requests and Responses"

   If the notes explain requests and
   responses, BOTH syllabus subtopics
   must be marked "covered".

7. Do not require the exact syllabus
   wording to appear in the notes.

8. Related terminology, combined headings,
   abbreviations, grammatical variations,
   and different but equivalent expressions
   should be considered when determining
   semantic coverage.

9. "covered" means the teaching notes
   contain meaningful teaching material
   that explains, defines, demonstrates,
   or discusses the syllabus subtopic.

10. "partial" means relevant teaching
    material exists, but the concept is
    only briefly mentioned or incompletely
    explained.

11. "missing" means there is no meaningful
    teaching material for that syllabus
    subtopic.

12. A keyword appearing alone is NOT enough
    to mark a subtopic as covered.

13. Do not mark a subtopic as covered using
    general knowledge that is not present
    in the teaching notes.

14. Evidence MUST come from the teaching
    notes.

15. Never invent evidence.

16. Evidence should be the most relevant
    passage from the teaching notes that
    supports the classification.

17. Do not create new syllabus topics.

18. Do not merge different syllabus
    subtopics into one output item.

19. Analyze ONLY the syllabus units and
    subtopics provided in the current
    request.

20. If the teaching notes contain topics
    that are not part of the syllabus,
    do NOT add them as syllabus topics.
    They may be classified separately as
    additional/outside-syllabus content
    only if the requested output structure
    supports it.

21. Be conservative. If the notes do not
    provide enough evidence to confidently
    say "covered", use "partial" or
    "missing" as appropriate.

IMPORTANT OUTPUT RULE:

Every topic and every subtopic from the supplied
syllabus MUST appear in the response exactly once.

Never omit a syllabus topic or subtopic.

If there is no matching teaching material,
return it with:

"status": "missing"

and:

"evidence": ""

The syllabus structure is authoritative.
The AI must never decide to remove a syllabus item.

Return ONLY valid JSON.
`;

    const userPrompt = `
APPROVED SYLLABUS UNIT:

${JSON.stringify(
        syllabusUnit,
        null,
        2
    )}

TEACHING NOTES:

${cleanText(teachingText)}

Return exactly this structure:

{
  "number": ${unit.number},
  "identifier": "${unit.identifier}",
  "title": "${unit.title}",
  "topics": [
    {
      "title": "EXACT SYLLABUS TOPIC",
      "subtopics": [
        {
          "title": "EXACT SYLLABUS SUBTOPIC",
          "status": "covered",
          "confidence": 0.95,
          "evidence": [
            "Actual relevant teaching-note text"
          ],
          "reason": "Why this was matched"
        }
      ]
    }
  ]
}

Allowed status:

covered
partial
missing

For missing:

{
  "status": "missing",
  "confidence": 1,
  "evidence": [],
  "reason": "No relevant teaching content was found."
}

Do not rename anything.
Do not add anything.
`;

    const raw =
        await callOpenRouter({
            system:
                systemPrompt,

            user:
                userPrompt,
        });

    return extractJson(raw);
}

/*
|--------------------------------------------------------------------------
| NORMALIZE
|--------------------------------------------------------------------------
*/

function normalizeUnit(syllabusUnit, aiUnit) {
  const aiTopics = Array.isArray(aiUnit?.topics)
    ? aiUnit.topics
    : [];

  return {
    number: syllabusUnit.number,
    title: syllabusUnit.title,
    hours: syllabusUnit.hours ?? null,

    topics: syllabusUnit.topics.map(
      (syllabusTopic) => {

        const aiTopic = aiTopics.find(
          (item) =>
            normalizeForMatch(item.title) ===
            normalizeForMatch(syllabusTopic.title)
        );

        return {
          title: syllabusTopic.title,

          status:
            aiTopic?.status || "missing",

          evidence:
            aiTopic?.evidence || "",

          subtopics:
            syllabusTopic.subtopics.map(
              (syllabusSubtopic) => {

                const aiSubtopic =
                  aiTopic?.subtopics?.find(
                    (item) =>
                      normalizeForMatch(
                        item.title
                      ) ===
                      normalizeForMatch(
                        syllabusSubtopic.title
                      )
                  );

                return {
                  title:
                    syllabusSubtopic.title,

                  status:
                    aiSubtopic?.status ||
                    "missing",

                  evidence:
                    aiSubtopic?.evidence ||
                    "",
                };
              }
            ),
        };
      }
    ),
  };
}
function normalizeForMatch(value) {
  return String(value || "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}
/*
|--------------------------------------------------------------------------
| OUTSIDE SYLLABUS
|--------------------------------------------------------------------------
*/

async function detectOutsideSyllabus({
    syllabus,
    teachingText,
}) {
    const syllabusMap =
        (syllabus.units || [])
            .map(
                (unit) => ({
                    title:
                        unit.title,

                    topics:
                        (unit.topics || [])
                            .map(
                                (topic) => ({
                                    title:
                                        topic.title,

                                    subtopics:
                                        (
                                            topic.subtopics ||
                                            []
                                        ).map(
                                            (subtopic) =>
                                                subtopic.title
                                        ),
                                })
                            ),
                })
            );

    const systemPrompt = `
You are RELEARN's outside-syllabus
detector.

Find meaningful concepts taught in
the teacher notes that are NOT represented
by the approved syllabus.

Important:

- Do not classify wording variations
  as outside syllabus.
- Only identify genuinely additional
  concepts.
- Evidence must come from the notes.
- Return an empty array if nothing
  additional exists.

Return ONLY JSON.
`;

    const userPrompt = `
APPROVED SYLLABUS:

${JSON.stringify(
        syllabusMap,
        null,
        2
    )}

TEACHING NOTES:

${cleanText(teachingText)}

Return:

{
  "outsideSyllabus": [
    {
      "title": "Additional concept",
      "content": "Relevant teaching-note content",
      "confidence": 0.95,
      "reason": "Why it is outside the syllabus"
    }
  ]
}
`;

    const raw =
        await callOpenRouter({
            system:
                systemPrompt,

            user:
                userPrompt,
        });

    const result =
        extractJson(raw);

    if (
        !Array.isArray(
            result?.outsideSyllabus
        )
    ) {
        return [];
    }

    return result
        .outsideSyllabus
        .filter(
            (item) =>
                item &&
                typeof item.title ===
                "string"
        )
        .map(
            (item) => ({
                title:
                    item.title.trim(),

                content:
                    typeof item.content ===
                        "string"
                        ? item.content.trim()
                        : "",

                confidence:
                    typeof item.confidence ===
                        "number"
                        ? Math.max(
                            0,
                            Math.min(
                                1,
                                item.confidence
                            )
                        )
                        : 0.5,

                reason:
                    typeof item.reason ===
                        "string"
                        ? item.reason.trim()
                        : "This content could not be mapped to the approved syllabus.",
            })
        );
}

/*
|--------------------------------------------------------------------------
| COVERAGE
|--------------------------------------------------------------------------
*/

function calculateCoverage(
    units
) {
    let total = 0;
    let covered = 0;
    let partial = 0;
    let missing = 0;

    for (const unit of units) {
        for (const topic of unit.topics) {
            for (
                const subtopic of
                topic.subtopics
            ) {
                total++;

                if (
                    subtopic.status ===
                    "covered"
                ) {
                    covered++;
                } else if (
                    subtopic.status ===
                    "partial"
                ) {
                    partial++;
                } else {
                    missing++;
                }
            }
        }
    }

    const coveragePercentage =
        total === 0
            ? 0
            : Math.round(
                (
                    (
                        covered +
                        partial * 0.5
                    ) /
                    total
                ) *
                100
            );

    return {
        total,
        covered,
        partial,
        missing,
        coveragePercentage,
    };
}

/*
|--------------------------------------------------------------------------
| MAIN
|--------------------------------------------------------------------------
*/

async function analyzeTeachingContentAgainstSyllabus({
    syllabus,
    extractedText,
}) {
    if (!syllabus) {
        throw new Error(
            "Syllabus is required"
        );
    }

    if (
        !extractedText ||
        !extractedText.trim()
    ) {
        throw new Error(
            "Teaching content is empty"
        );
    }

    const units = [];

    for (
        const syllabusUnit of
        syllabus.units || []
    ) {
        console.log(
            `Analyzing UNIT ${syllabusUnit.number} with OpenRouter / MiniMax...`
        );

        try {
            const unitTeachingText =
                extractUnitSection(
                    extractedText,
                    syllabusUnit.number
                );

            console.log(
                `UNIT ${syllabusUnit.number} teaching text length:`,
                unitTeachingText.length
            );

            console.log(
                "================================"
            );

            console.log(
                `UNIT ${syllabusUnit.number}`
            );

            console.log(
                unitTeachingText
            );

            console.log(
                "================================"
            );;

            const aiUnit =
                await analyzeUnit({
                    unit: syllabusUnit,

                    teachingText:
                        unitTeachingText,
                });
            const normalized =
                normalizeUnit(
                    syllabusUnit,
                    aiUnit
                );

            units.push(
                normalized
            );

        } catch (error) {
            console.error(
                `UNIT ${syllabusUnit.number} failed:`,
                error.message
            );

            /*
             * Don't invent matches if the
             * model fails.
             */
            units.push(
                normalizeUnit(
                    syllabusUnit,
                    {
                        topics: [],
                    }
                )
            );
        }
    }

    let outsideSyllabus = [];

    try {
        outsideSyllabus =
            await detectOutsideSyllabus({
                syllabus,
                teachingText:
                    extractedText,
            });

    } catch (error) {
        console.error(
            "Outside syllabus detection failed:",
            error.message
        );
    }

    const coverage =
        calculateCoverage(
            units
        );

    return {
        ...coverage,

        units,

        outsideSyllabus,
    };
}

module.exports = {
    analyzeTeachingContentAgainstSyllabus,
};