const {
  splitSyllabusIntoChunks,
} = require("./syllabusChunker");

const {
  addAIJob,
} = require("./aiQueue");

const {
  analyzeUnit,
} = require("./ollama.service");

async function analyzeSyllabus(structure) {
  const chunks =
    splitSyllabusIntoChunks(structure);

  const results = [];

  for (const chunk of chunks) {
    const result = await addAIJob(() =>
      analyzeUnit(chunk)
    );

    results.push(result);
  }

  return {
    units: results,
  };
}

module.exports = {
  analyzeSyllabus,
};