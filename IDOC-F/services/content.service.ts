import { apiClient } from "@/lib/apiClient";

export interface Content {
  _id: string;
  title: string;
  description?: string;
  content?: string;
  topic?: string;
}

export async function getContent(): Promise<Content[]> {
  const data = await apiClient("/api/content");

  return data.content;
}

export async function getContentByTopic(
  topicId: string
): Promise<Content[]> {
  const data = await apiClient(
    `/api/content?topic=${topicId}`
  );

  return data.content;
}

export async function getContentById(
  contentId: string
): Promise<Content> {
  const data = await apiClient(
    `/api/content/${contentId}`
  );

  return data.content;
}