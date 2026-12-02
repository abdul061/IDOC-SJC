const { PDFParse } = require("pdf-parse");
const mammoth = require("mammoth");

async function extractDocumentText(file) {
  if (!file) {
    throw new Error("No syllabus file provided");
  }

  const extension = file.originalname
    .split(".")
    .pop()
    .toLowerCase();

  if (extension === "pdf") {
    const parser = new PDFParse({
      data: file.buffer,
    });

    const result = await parser.getText();

    await parser.destroy();

    
    return {
      type: "pdf",
      filename: file.originalname,
      text: result.text,
      pages: result.total,
    };
  }

  if (extension === "docx") {
    const result = await mammoth.extractRawText({
      buffer: file.buffer,
    });

    return {
      type: "docx",
      filename: file.originalname,
      text: result.value,
      pages: null,
    };
  }

  throw new Error(
    "Unsupported file type. Only PDF and DOCX are supported."
  );
}

module.exports = {
  extractDocumentText,
};