import { apiClient } from "@/lib/apiClient";

export interface StudentSubject {
  _id: string;
  code: string;
  name: string;
  academicYear: string;
  year: string;
  semester: string;
  faculty: string;
  credits: number;
  topics: number;
  completed: number;
  status: "current" | "previous";
}

interface StudentSubjectsResponse {
  success: boolean;
  subjects?: StudentSubject[];
  message?: string;
}
export async function getStudentSubjectDetails(
  subjectId: string
) {
  return apiClient(
    `/api/subjects/subject/${subjectId}`,
    {
      method: "GET",
    }
  );
}
export async function getStudentSubjects(): Promise<StudentSubject[]> {
  const data = (await apiClient(
    "/api/subjects"
  )) as StudentSubjectsResponse | null;

  console.log("STUDENT SUBJECT API RESPONSE:", data);

  if (!data) {
    throw new Error("Student subjects API returned no response");
  }

  if (!data.success) {
    throw new Error(
      data.message || "Failed to load student subjects"
    );
  }

  return data.subjects ?? [];
}

export const generateTopicExplanation = async ({
  subjectId,
  unitTitle,
  mainTopicTitle,
  subtopicTitle,
  subtopicContent,
  teacherContent,
}: {
  subjectId: string;
  unitTitle: string;
  mainTopicTitle: string;
  subtopicTitle: string;
  subtopicContent: string;
  teacherContent: string;
}) => {
  return apiClient(
    "/api/ai/subjects/topic/explanation",
    {
      method: "POST",
      body: JSON.stringify({
        subjectId,
        unitTitle,
        mainTopicTitle,
        subtopicTitle,
        subtopicContent,
        teacherContent,
      }),
    }
  );
};