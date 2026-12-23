
import { z } from "zod";

export const FindingSchema = z.object({
  category: z.enum([
    "security",
    "business_logic",
    "error_handling",
    "scope",
    "tests",
  ]),

  severity: z.enum([
    "critical",
    "high",
    "medium",
    "low",
  ]),

  file: z.string(),

  line: z.number().int().positive().optional(),

  message: z.string(),

  reason: z.string(),

  rule: z.string().optional(),
});

export const ReviewSchema = z.object({
  findings: z.array(FindingSchema),
});

export type ReviewResult = z.infer<typeof ReviewSchema>;
