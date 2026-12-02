import { apiClient } from "@/lib/apiClient";

export interface AnalysisSubtopic {
  title: string;

  status:
  | "covered"
  | "partial"
  | "missing";

  confidence: number;

  // Actual material/definition found
  // in the uploaded teaching notes
  content: string;

  reason: string;
}

export interface AnalysisTopic {
  title: string;
  subtopics: AnalysisSubtopic[];
}

export interface AnalysisUnit {
  number: number;
  identifier: string;
  title: string;

  topics: AnalysisTopic[];
}

export interface OutsideSyllabusItem {
  title: string;
  content: string;
  confidence: number;
  reason: string;
}

export interface TeachingAnalysis {
  total: number;
  covered: number;
  partial: number;
  missing: number;

  coveragePercentage: number;

  units: AnalysisUnit[];

  outsideSyllabus: OutsideSyllabusItem[];
}

export interface TeachingContentAnalysisResponse {
  success: boolean;
  message: string;
  unitNumbers: number[],
  originalFileName: string;
  mimeType: string;
  note: {
    id: string;
    originalFileName: string;
    status: string;
  };

  subject: {
    _id: string;
    name: string;
    code: string;
  };

  syllabus: {
    _id: string;
    subject: string;

    units: {
      identifier: string;
      number: number;
      title: string;
      hours: number | null;

      topics: {
        title: string;

        subtopics: {
          title: string;
        }[];
      }[];
    }[];
  };

  extractedText: string;

  // ⭐ THIS WAS MISSING
  analysis: TeachingAnalysis;
}
export async function getTeachingContent(
  subjectId: string
) {
  return apiClient(
    `/api/teaching-content?subjectId=${encodeURIComponent(
      subjectId
    )}`,
    {
      method: "GET",
    }
  );
}

export async function analyzeTeachingContent(
  subjectId: string,
  unitNumbers: number[],
  file: File
): Promise<TeachingContentAnalysisResponse> {
  const formData = new FormData();

  formData.append(
    "subjectId",
    subjectId
  );

  formData.append(
    "unitNumbers",
    JSON.stringify(unitNumbers)
  );

  formData.append(
    "notes",
    file
  );

  console.log(
    "Sending units:",
    unitNumbers
  );

  return apiClient(
    "/api/teaching-content/analyze",
    {
      method: "POST",
      body: formData,
    }
  );
}
export interface SaveTeachingContentRequest {
  file: File;
  subjectId: string;
  syllabusId: string;
  unitNumbers: number[];
  extractedText?: string;
  analysis?: unknown;
}

export const saveTeachingContent = async ({
  file,
  subjectId,
  syllabusId,
  unitNumbers,
  extractedText,
  analysis,
}: SaveTeachingContentRequest) => {
  const formData = new FormData();

  formData.append("file", file);
  formData.append("subjectId", subjectId);
  formData.append("syllabusId", syllabusId);
  formData.append(
    "unitNumbers",
    JSON.stringify(unitNumbers)
  );

  if (extractedText) {
    formData.append("extractedText", extractedText);
  }

  if (analysis) {
    formData.append(
      "analysis",
      JSON.stringify(analysis)
    );
  }

  console.log(
    "FORM FILE:",
    formData.get("file")
  );

  return apiClient("/api/teaching-content/save", {
    method: "POST",
    body: formData,
  });
};
export async function getSyllabusBySubject(
  subjectId: string
) {
  return apiClient(
    `/api/syllabus/subject/${subjectId}`
  );
}
export const getStudentTeachingContent = async (
  subjectId: string
) => {
  return apiClient(
    `/api/teaching-content/student?subjectId=${subjectId}`,
    {
      method: "GET",
    }
  );
};
const API_URL = process.env.NEXT_PUBLIC_API_URL;

export async function downloadTeachingNote(noteId: string) {
  console.log("DOWNLOAD NOTE ID:", noteId);

  const blob = await apiClient(
    `/api/teaching-content/${noteId}/download`,
    {
      method: "GET",
      responseType: "blob",
    }
  );

  const url = window.URL.createObjectURL(blob);

  const link = document.createElement("a");
  link.href = url;
  link.download = "teaching-note.pdf";

  document.body.appendChild(link);
  link.click();
  link.remove();

  window.URL.revokeObjectURL(url);
}