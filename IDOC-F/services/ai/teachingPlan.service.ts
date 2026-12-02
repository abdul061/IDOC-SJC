import { apiClient } from "@/lib/apiClient";

export interface TeachingPlan {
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
}

interface GenerateTeachingPlanInput {
    subject: string;
    topic: string;
    duration: string;
    level: string;
    context: string;
}

interface TeachingPlanResponse {
    success: boolean;
    plan: TeachingPlan;
    message?: string;
}

export async function generateTeachingPlan(
    input: GenerateTeachingPlanInput
): Promise<TeachingPlan> {
    const data = (await apiClient(
        "/api/ai/teaching-plan",
        {
            method: "POST",
            body: JSON.stringify({
                subject: input.subject,
                topic: input.topic,
                duration: Number(input.duration),
                level: input.level,
                context: input.context,
            }),
        }
    )) as TeachingPlanResponse;
    if (!data.success || !data.plan) {
        throw new Error(
            data.message ||
            "Failed to generate teaching plan"
        );
    }

    return data.plan;
}
export interface SaveTeachingPlanInput {
  subjectId: string;
  subjectName: string;
  unit: string;
  topic: string;
  subtopic: string;
  duration: string;
  level: string;
  plan: unknown;
}

interface SaveTeachingPlanResponse {
  success: boolean;
  message?: string;
  teachingPlan?: {
    _id: string;
  };
}

export async function saveTeachingPlan(
  input: SaveTeachingPlanInput
) {
  const data =
    (await apiClient(
      "/api/teaching-plans",
      {
        method: "POST",
        body: JSON.stringify({
          ...input,
          duration: Number(input.duration),
        }),
      }
    )) as SaveTeachingPlanResponse;

  if (!data.success) {
    throw new Error(
      data.message ||
        "Failed to save teaching plan"
    );
  }

  return data.teachingPlan;
}