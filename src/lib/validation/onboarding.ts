import { z } from "zod";

/**
 * The simplified onboarding payload. University students pick a faculty only
 * (never a study year); school students pick grade 10/11/baccalaureate plus
 * the baccalaureate branch; "other" sends nothing else.
 */
export const profileSetupSchema = z.object({
  student_category: z.enum(["school", "medicine", "pharmacy", "dentistry", "other"]),
  grade_level: z.string().optional(),
  school_branch: z.string().optional().or(z.literal("")),
  specialization: z.string().optional().or(z.literal("")),
  study_goal: z.string().optional().or(z.literal("")),
  daily_study_hours: z.number().min(1).max(24).optional(),
});
export type ProfileSetupInput = z.infer<typeof profileSetupSchema>;
