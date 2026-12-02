import { apiClient } from "@/lib/apiClient";

export interface SavedTeachingPlan {
  _id: string;

  subject: {
    _id: string;
    name: string;
    code?: string;
  };

  subjectName: string;
  unit: string;
  topic: string;
  subtopic: string;
  duration: number;
  level: string;

  plan: {
    methodology: {
      title: string;
      description: string;
    };

    minutePlan: {
      time: string;
      title: string;
      description: string;
    }[];

    activity: {
      title: string;
      description: string;
      whyItWorks: string;
    };

    focus: {
      label: string;
      value: string;
    }[];

    difficulties: string[];
    assessment: string[];
    explanation: string;
    examples: string[];
  };

  createdAt: string;
  updatedAt: string;
}

interface SavedTeachingPlansResponse {
  success: boolean;
  teachingPlans: SavedTeachingPlan[];
  message?: string;
}

export async function getMyTeachingPlans(): Promise<
  SavedTeachingPlan[]
> {
  const data = (await apiClient(
    "/api/teaching-plans/my",
    {
      method: "GET",
    }
  )) as SavedTeachingPlansResponse;

  if (!data.success) {
    throw new Error(
      data.message ||
        "Failed to fetch teaching plans"
    );
  }

  return data.teachingPlans;
}