import { createServerFn } from "@tanstack/react-start";

import {
  backupAndDeliverContactInquiry,
  contactSubmissionSchema,
} from "./contact-submission";

const FORMSPREE_ENDPOINT = "https://formspree.io/f/xjywdrgw";

export const submitContactInquiry = createServerFn({ method: "POST" })
  .inputValidator(contactSubmissionSchema)
  .handler(async ({ data }) => {
    const { supabaseAdmin } = await import(
      "@/integrations/supabase/client.server"
    );

    return backupAndDeliverContactInquiry(data, {
      backup: async (submission) => {
        const { data: backup, error } = await supabaseAdmin
          .from("contact_submissions")
          .insert({
            name: submission.name,
            phone: submission.phone,
            email: submission.email,
            subject: submission.subject,
            message: submission.message,
            language: submission.language,
            formspree_status: "pending",
          })
          .select("id")
          .single();

        if (error || !backup) {
          console.error("Unable to back up contact inquiry", error);
          throw new Error("Unable to save contact inquiry");
        }

        return backup.id;
      },
      deliver: async (submission) => {
        const response = await fetch(FORMSPREE_ENDPOINT, {
          method: "POST",
          headers: {
            Accept: "application/json",
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            name: submission.name,
            phone: submission.phone,
            email: submission.email,
            subject: submission.subject,
            message: submission.message,
            _subject: `${submission.language === "he" ? "פנייה מהאתר" : "Website inquiry"} — ${submission.subject}`,
            _replyto: submission.email,
          }),
        });

        if (!response.ok) {
          throw new Error(`Formspree request failed: ${response.status}`);
        }
      },
      markDelivered: async (backupId) => {
        const { error } = await supabaseAdmin
          .from("contact_submissions")
          .update({
            formspree_status: "delivered",
            formspree_error: null,
            updated_at: new Date().toISOString(),
          })
          .eq("id", backupId);

        if (error) {
          console.error("Unable to mark contact inquiry delivered", error);
        }
      },
      markFailed: async (backupId) => {
        const { error } = await supabaseAdmin
          .from("contact_submissions")
          .update({
            formspree_status: "failed",
            formspree_error: "Formspree delivery failed",
            updated_at: new Date().toISOString(),
          })
          .eq("id", backupId);

        if (error) {
          console.error("Unable to mark contact inquiry failed", error);
        }
      },
    });
  });
