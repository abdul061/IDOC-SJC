const pdfParse = require("pdf-parse");

/**
 * Extract text from a PDF buffer
 */
async function extractPdfText(buffer) {
  const data = await pdfParse(buffer);

  if (!data.text || !data.text.trim()) {
    throw new Error(
      "No readable text found in the PDF. The PDF may be scanned/image-based."
    );
  }

  return data.text;
}

/**
 * Split syllabus text into UNIT sections.
 *
 * Example:
 *
 * UNIT I
 * Introduction...
 *
 * UNIT II
 * Linear Data Structures...
 *
 * becomes:
 *
 * [
 *   {
 *     unit: "UNIT I",
 *     content: "Introduction..."
 *   },
 *   {
 *     unit: "UNIT II",
 *     content: "Linear Data Structures..."
 *   }
 * ]
 */
function splitIntoUnits(text) {
  // Normalize the extracted PDF text
  const normalizedText = text
    .replace(/\r\n/g, "\n")
    .replace(/\r/g, "\n")
    .replace(/[ \t]+/g, " ")
    .replace(/\n{3,}/g, "\n\n")
    .trim();

  /*
   * Detect:
   *
   * UNIT I
   * UNIT II
   * UNIT III
   *
   * Also supports:
   *
   * UNIT-I
   * UNIT-II
   * UNIT 1
   * UNIT-1
   */
  const unitRegex =
    /\bUNIT\s*[-:]?\s*(I|II|III|IV|V|VI|VII|VIII|IX|X|1|2|3|4|5|6|7|8|9|10)\b/gi;

  const matches = [
    ...normalizedText.matchAll(unitRegex),
  ];

  if (matches.length === 0) {
    return [
      {
        unit: null,
        content: normalizedText,
      },
    ];
  }

  const units = [];

  for (let i = 0; i < matches.length; i++) {
    const match = matches[i];

    const start = match.index;

    const end =
      i + 1 < matches.length
        ? matches[i + 1].index
        : normalizedText.length;

    const rawUnit = match[0].trim();

    const content = normalizedText
      .slice(start + rawUnit.length, end)
      .trim();

    units.push({
      unit: rawUnit.toUpperCase(),
      content,
    });
  }

  return units;
}

async function processSyllabusPdf(buffer) {
  const text = await extractPdfText(buffer);

  const units = splitIntoUnits(text);

  return {
    text,
    units,
  };
}

module.exports = {
  extractPdfText,
  splitIntoUnits,
  processSyllabusPdf,
};