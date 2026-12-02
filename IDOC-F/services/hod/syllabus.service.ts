const API_URL = process.env.NEXT_PUBLIC_API_URL;

export interface SyllabusSubtopic {
  title: string;
}

export interface SyllabusTopic {
  title: string;
  subtopics: string[];
}

export interface SyllabusSection {
  type: string;
  identifier: string;
  number: number;
  title: string;
  hours?: number;
  topics?: SyllabusTopic[];
  content?: string;
}

export interface SyllabusStructure {
  sections: SyllabusSection[];
}

export interface ExtractSyllabusResponse {
  success: boolean;
  file: {
    name: string;
    type: string;
    size?: number;
  };
  rawText?: string;
  structure: SyllabusStructure;
}

export async function extractSyllabus(
  file: File
): Promise<ExtractSyllabusResponse> {
  const formData = new FormData();

  formData.append("syllabus", file);

  const response = await fetch(
    "http://localhost:5000/api/syllabus/extract",
    {
      method: "POST",
      body: formData,
    }
  );

  const data = await response.json();

  if (!response.ok || !data.success) {
    throw new Error(
      data.message || "Failed to extract syllabus"
    );
  }

  return data;
}

export async function saveSyllabus(
  subjectId: string,
  structure: SyllabusStructure,
  originalFileName?: string
) {
  const response = await fetch(
    `${API_URL}/api/syllabus/save`,
    {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        subjectId,
        structure,
        originalFileName,
      }),
    }
  );

  const data = await response.json();

  if (!response.ok) {
    throw new Error(
      data.message || "Failed to save syllabus"
    );
  }

  return data;
}