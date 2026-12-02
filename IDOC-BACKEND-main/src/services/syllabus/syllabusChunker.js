function splitSyllabusIntoChunks(structure) {
  if (!structure?.sections) {
    throw new Error("Invalid syllabus structure");
  }

  return structure.sections
    .filter((section) => section.type === "unit")
    .map((unit) => ({
      unit: {
        number: unit.number,
        identifier: unit.identifier,
        title: unit.title,
        hours: unit.hours,
      },
      content: unit.content,
    }));
}

module.exports = {
  splitSyllabusIntoChunks,
};