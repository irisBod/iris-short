import { z } from "zod";

export const contactSubmissionSchema = z.object({
  name: z.string().trim().min(1).max(100),
  phone: z.string().trim().min(1).max(40),
  email: z.string().trim().min(1).max(120).email(),
  subject: z.string().trim().min(1).max(200),
  message: z.string().trim().max(2000),
  language: z.enum(["he", "en"]),
});

export type ContactSubmission = z.infer<typeof contactSubmissionSchema>;

type ContactSubmissionOperations = {
  backup: (submission: ContactSubmission) => Promise<string>;
  deliver: (submission: ContactSubmission) => Promise<void>;
  markDelivered: (backupId: string) => Promise<void>;
  markFailed: (backupId: string) => Promise<void>;
};

export async function backupAndDeliverContactInquiry(
  submission: ContactSubmission,
  operations: ContactSubmissionOperations,
) {
  const backupId = await operations.backup(submission);

  try {
    await operations.deliver(submission);
  } catch {
    await operations.markFailed(backupId);
    return { backupId, delivered: false as const };
  }

  await operations.markDelivered(backupId);
  return { backupId, delivered: true as const };
}
