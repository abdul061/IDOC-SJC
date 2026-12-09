import { apiClient } from "@/lib/apiClient";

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

  const data = await apiClient("/api/syllabus/extract", {
    method: "POST",
    body: formData,
  });

  if (!data?.success) {
    throw new Error(data?.message || "Failed to extract syllabus");
  }

  return data;
}

export async function saveSyllabus(
  subjectId: string,
  structure: SyllabusStructure,
  originalFileName?: string
) {
  const data = await apiClient("/api/syllabus/save", {
    method: "POST",
    body: JSON.stringify({
      subjectId,
      structure,
      originalFileName,
    }),
  });

  if (!data?.success) {
    throw new Error(data?.message || "Failed to save syllabus");
  }

  return data;
}
