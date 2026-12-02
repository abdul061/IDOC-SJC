import { apiClient } from "@/lib/apiClient";

export const getStudentNotes = async () => {
  return apiClient("/api/students/notes", {
    method: "GET",
  });
};