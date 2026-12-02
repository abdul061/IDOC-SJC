function normalizeText(text = "") {
  return text
    .toLowerCase()
    .replace(/[•·]/g, " ")
    .replace(/[.,;:!?()[\]{}]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

/**
 * Convert any syllabus content into searchable text.
 */
function flattenContent(content) {
  if (!content) return "";

  if (typeof content === "string") {
    return content;
  }

  if (Array.isArray(content)) {
    return content.join(" ");
  }

  return String(content);
}

/**
 * Extract meaningful terms from a syllabus line.
 *
 * Example:
 *
 * HTML basics - Elements - Attributes - Forms - Tables
 *
 * becomes:
 *
 * [
 *   "HTML basics",
 *   "Elements",
 *   "Attributes",
 *   "Forms",
 *   "Tables"
 * ]
 */
function extractItems(text) {
  if (!text) return [];

  return text
    .split(/[-–—•]/)
    .map((item) => item.trim())
    .filter(Boolean)
    .filter((item) => item.length > 1);
}

/**
 * Collect all text represented by the AI structure.
 */
function collectAnalyzedText(result) {
  const items = [];

  for (const unit of result?.units || []) {
    items.push(unit.unit?.title || "");

    for (const topic of unit.topics || []) {
      items.push(topic.title || "");

      for (const subtopic of topic.subtopics || []) {
        items.push(subtopic || "");
      }
    }
  }

  return items;
}

/**
 * Validate that important syllabus content
 * has not disappeared during AI analysis.
 */
function validateStructure(originalStructure, analyzedStructure) {
  const originalUnits = originalStructure?.sections || [];
  const analyzedUnits = analyzedStructure?.units || [];

  const missing = [];
  const represented = [];

  for (const originalUnit of originalUnits) {
    const originalContent = flattenContent(
      originalUnit.content
    );

    const analyzedUnit = analyzedUnits.find(
      (unit) =>
        unit.unit?.number === originalUnit.number ||
        unit.unit?.identifier === originalUnit.identifier
    );

    if (!analyzedUnit) {
      missing.push({
        unit: originalUnit.title,
        reason: "Unit missing from AI analysis",
      });

      continue;
    }

    const analyzedText = normalizeText(
      collectAnalyzedText({
        units: [analyzedUnit],
      }).join(" ")
    );

    const originalItems = extractItems(originalContent);

    for (const item of originalItems) {
      const normalizedItem = normalizeText(item);

      if (!normalizedItem) continue;

      if (analyzedText.includes(normalizedItem)) {
        represented.push({
          unit: originalUnit.identifier,
          item,
        });
      } else {
        missing.push({
          unit: originalUnit.identifier,
          item,
        });
      }
    }
  }

  const totalItems =
    represented.length + missing.length;

  const coverage =
    totalItems === 0
      ? 1
      : represented.length / totalItems;

  return {
    valid: missing.length === 0,

    coverage: Number(
      coverage.toFixed(2)
    ),

    totalItems,

    representedItems: represented.length,

    missingItems: missing,

    represented,
  };
}

function getUnitFromStructure(structure, identifier, number) {
  return (structure?.sections || []).find(
    (section) =>
      section.number === number ||
      section.identifier === identifier
  );
}

function getAnalyzedUnit(result, identifier, number) {
  return (result?.units || []).find(
    (unit) =>
      unit.unit?.number === number ||
      unit.unit?.identifier === identifier
  );
}

/**
 * Build a repair context containing ONLY information
 * that exists in the original syllabus.
 */
function buildRepairContext(
  originalStructure,
  analyzedStructure,
  validation
) {
  const repairUnits = [];

  for (const missing of validation.missingItems || []) {
    const originalUnit = getUnitFromStructure(
      originalStructure,
      missing.unit,
      null
    );

    if (!originalUnit) continue;

    const analyzedUnit = getAnalyzedUnit(
      analyzedStructure,
      missing.unit,
      originalUnit.number
    );

    repairUnits.push({
      unit: {
        number: originalUnit.number,
        identifier: originalUnit.identifier,
        title: originalUnit.title,
        hours: originalUnit.hours,
      },

      originalContent: originalUnit.content,

      currentStructure: analyzedUnit || null,

      missingItem: missing.item,
    });
  }

  return repairUnits;
}

module.exports = {
  validateStructure,
  extractItems,
  normalizeText,
  buildRepairContext,
};