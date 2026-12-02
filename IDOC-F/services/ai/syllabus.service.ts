import { apiClient } from "@/lib/apiClient";

export interface SyllabusSubtopic {
  title: string;
}

export interface SyllabusTopic {
  title: string;
  subtopics: SyllabusSubtopic[];
}

export interface SyllabusUnit {
  identifier: string;
  number: number;
  title: string;
  hours: number;
  topics: SyllabusTopic[];
}

export interface Syllabus {
  _id: string;
  subject: string;
  status: string;
  originalFileName: string;
  units: SyllabusUnit[];
}

interface SyllabusResponse {
  success: boolean;
  syllabus: Syllabus;
  message?: string;
}

export async function getSyllabusBySubject(
  subjectId: string
): Promise<Syllabus> {
  const data: SyllabusResponse = await apiClient(
    `/api/syllabus/subject/${subjectId}`
  );

  return data.syllabus;
}