import { describe, expect, it } from "vitest";

import {
  backupAndDeliverContactInquiry,
  type ContactSubmission,
} from "./contact-submission";

const submission: ContactSubmission = {
  name: "Test Sender",
  phone: "050-0000000",
  email: "sender@example.com",
  subject: "Website inquiry",
  message: "Test message",
  language: "en",
};

describe("backupAndDeliverContactInquiry", () => {
  it("saves the complete inquiry before attempting Formspree delivery", async () => {
    const calls: string[] = [];
    let savedSubmission: ContactSubmission | undefined;

    const result = await backupAndDeliverContactInquiry(submission, {
      backup: async (value) => {
        calls.push("backup");
        savedSubmission = value;
        return "backup-123";
      },
      deliver: async () => {
        calls.push("deliver");
        expect(savedSubmission).toEqual(submission);
      },
      markDelivered: async (backupId) => {
        calls.push(`delivered:${backupId}`);
      },
      markFailed: async () => {
        throw new Error("A successful delivery must not be marked failed");
      },
    });

    expect(result).toEqual({ backupId: "backup-123", delivered: true });
    expect(calls).toEqual(["backup", "deliver", "delivered:backup-123"]);
  });

  it("keeps the backup and marks delivery failed when Formspree fails", async () => {
    const calls: string[] = [];

    const result = await backupAndDeliverContactInquiry(submission, {
      backup: async () => {
        calls.push("backup");
        return "backup-456";
      },
      deliver: async () => {
        calls.push("deliver");
        throw new Error("Formspree unavailable");
      },
      markDelivered: async () => {
        throw new Error("A failed delivery must not be marked delivered");
      },
      markFailed: async (backupId) => {
        calls.push(`failed:${backupId}`);
      },
    });

    expect(result).toEqual({ backupId: "backup-456", delivered: false });
    expect(calls).toEqual(["backup", "deliver", "failed:backup-456"]);
  });
});
