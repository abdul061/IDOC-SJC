import { apiClient } from "@/lib/apiClient";

export interface Topic {
  _id: string;
  title: string;
  subject: string;
  description?: string;
  order: number;
  isActive: boolean;
  createdAt?: string;
  updatedAt?: string;
}

interface TopicResponse {
  success: boolean;
  topics: Topic[];
  message?: string;
}

export async function getTopics(): Promise<Topic[]> {
  const data: TopicResponse = await apiClient("/api/topics");

  return data.topics;
}

export async function getTopicsBySubject(
  subjectId: string
): Promise<Topic[]> {
  const data: TopicResponse = await apiClient(
    `/api/topics?subject=${subjectId}`
  );

  return data.topics;
}

export async function getTopicById(
  topicId: string
): Promise<Topic> {
  const data = await apiClient(
    `/api/topics/${topicId}`
  );

  return data.topic;
}