// src/services/syllabus/structureDetector.js
function parseTopics(content) {
  if (!content || typeof content !== "string") {
    return [];
  }

  const topics = [];

  /*
   * A topic generally appears before ":".
   *
   * Example:
   *
   * Building Blocks of PHP:
   * Basic syntax - Variables - Data Types
   *
   * becomes:
   *
   * {
   *   title: "Building Blocks of PHP",
   *   subtopics: [
   *     "Basic syntax",
   *     "Variables",
   *     "Data Types"
   *   ]
   * }
   */

  const topicBlocks = content
    .split(/\s*-\s*(?=[A-Z][A-Za-z])/)
    .map((item) => item.trim())
    .filter(Boolean);

  let currentTopic = null;

  for (const block of topicBlocks) {
    const colonIndex = block.indexOf(":");

    if (colonIndex !== -1) {
      const title = block
        .slice(0, colonIndex)
        .trim();

      const remainder = block
        .slice(colonIndex + 1)
        .trim();

      if (title) {
        currentTopic = {
          title,
          subtopics: [],
        };

        if (remainder) {
          currentTopic.subtopics.push(remainder);
        }

        topics.push(currentTopic);
        continue;
      }
    }

    if (currentTopic) {
      currentTopic.subtopics.push(block);
    } else {
      currentTopic = {
        title: block,
        subtopics: [],
      };

      topics.push(currentTopic);
    }
  }

  return topics;
}
function normalizeText(text) {
  return text
    // Normalize line endings
    .replace(/\r\n/g, "\n")
    .replace(/\r/g, "\n")

    // Replace non-breaking spaces
    .replace(/\u00a0/g, " ")

    // Remove HTML entities that sometimes appear in DOCX/PDF extraction
    .replace(/&#x20;/gi, " ")
    .replace(/&nbsp;/gi, " ")

    // Normalize tabs
    .replace(/\t+/g, " ")

    // Collapse multiple spaces
    .replace(/[ ]{2,}/g, " ")

    // Remove excessive empty lines
    .replace(/\n{3,}/g, "\n\n")

    .trim();
}


/**
 * Convert Roman numerals to numbers.
 *
 * I     -> 1
 * II    -> 2
 * III   -> 3
 * IV    -> 4
 * V     -> 5
 * VI    -> 6
 */
function romanToNumber(value) {
  const roman = value.toUpperCase();

  const map = {
    I: 1,
    V: 5,
    X: 10,
    L: 50,
    C: 100,
  };

  let result = 0;

  for (let i = 0; i < roman.length; i++) {
    const current = map[roman[i]];
    const next = map[roman[i + 1]];

    if (!current) {
      return null;
    }

    if (next && current < next) {
      result -= current;
    } else {
      result += current;
    }
  }

  return result;
}


/**
 * Detect UNIT / MODULE / CHAPTER headings.
 *
 * Supports:
 *
 * UNIT I
 * UNIT - I
 * UNIT: I
 * UNIT 1
 * UNIT - 1
 * UNIT I [15 Hrs]
 * UNIT - I [15 Hrs]
 *
 * MODULE I
 * MODULE - I
 *
 * CHAPTER I
 * CHAPTER - I
 */
function detectSection(line) {
  const value = line
    .trim()
    .replace(/\s+/g, " ");

  if (!value) {
    return null;
  }


  // --------------------------------------------------
  // UNIT
  // --------------------------------------------------

  const unitMatch = value.match(
    /^UNIT\s*[-:]?\s*(I|II|III|IV|V|VI|VII|VIII|IX|X|\d+)\b/i
  );

  if (unitMatch) {
    const identifier = unitMatch[1];

    const number = /^\d+$/.test(identifier)
      ? Number(identifier)
      : romanToNumber(identifier);

    return {
      type: "unit",
      identifier,
      number,
      title: value,
    };
  }


  // --------------------------------------------------
  // MODULE
  // --------------------------------------------------

  const moduleMatch = value.match(
    /^MODULE\s*[-:]?\s*(I|II|III|IV|V|VI|VII|VIII|IX|X|\d+)\b/i
  );

  if (moduleMatch) {
    const identifier = moduleMatch[1];

    const number = /^\d+$/.test(identifier)
      ? Number(identifier)
      : romanToNumber(identifier);

    return {
      type: "module",
      identifier,
      number,
      title: value,
    };
  }


  // --------------------------------------------------
  // CHAPTER
  // --------------------------------------------------

  const chapterMatch = value.match(
    /^CHAPTER\s*[-:]?\s*(I|II|III|IV|V|VI|VII|VIII|IX|X|\d+)\b/i
  );

  if (chapterMatch) {
    const identifier = chapterMatch[1];

    const number = /^\d+$/.test(identifier)
      ? Number(identifier)
      : romanToNumber(identifier);

    return {
      type: "chapter",
      identifier,
      number,
      title: value,
    };
  }


  return null;
}


/**
 * Extract teaching hours.
 *
 * Examples:
 *
 * [15 Hrs]
 * [15 HRS]
 * [15 Hours]
 * 15 Hrs
 * 15 Hours
 */
function extractHours(text) {
  const match = text.match(
    /\[?\s*(\d+(?:\.\d+)?)\s*(?:HRS?|HOURS?)\s*\]?/i
  );

  if (!match) {
    return null;
  }

  return Number(match[1]);
}


/**
 * Remove UNIT heading metadata from the title.
 *
 * Example:
 *
 * UNIT - I [15 Hrs]
 *
 * becomes:
 *
 * UNIT - I
 */
function cleanSectionTitle(title) {
  return title
    .replace(
      /\[?\s*\d+(?:\.\d+)?\s*(?:HRS?|HOURS?)\s*\]?/gi,
      ""
    )
    .replace(/\s+/g, " ")
    .trim();
}


/**
 * Detect academic structure.
 */
function detectStructure(text) {
  const normalized = normalizeText(text);

  const lines = normalized
    .split("\n")
    .map((line) => line.trim())
    .filter(Boolean);

  const sections = [];

  let currentSection = null;

  for (const line of lines) {

    const detected = detectSection(line);

    // ------------------------------------------------
    // New UNIT / MODULE / CHAPTER
    // ------------------------------------------------

    if (detected) {

      // Save previous section
      if (currentSection) {
        currentSection.content =
          currentSection.content.join(" ");

        currentSection.topics =
          parseTopics(currentSection.content);

        sections.push(currentSection);
      }

      currentSection = {
        type: detected.type,

        identifier:
          detected.identifier,

        number:
          detected.number,

        title:
          cleanSectionTitle(
            detected.title
          ),

        hours:
          extractHours(line),

        content: [],
      };

      continue;
    }


    // ------------------------------------------------
    // Content belonging to current section
    // ------------------------------------------------

    if (currentSection) {
      currentSection.content.push(line);
    }
  }


  // --------------------------------------------------
  // Save final section
  // --------------------------------------------------

  if (currentSection) {
    currentSection.content =
      currentSection.content.join(" ");

    currentSection.topics =
      parseTopics(currentSection.content);

    sections.push(currentSection);
  }


  return {
    text: normalized,

    sectionCount:
      sections.length,

    sections,
  };
}


module.exports = {
  normalizeText,
  detectSection,
  detectStructure,
  extractHours,
  parseTopics,
};