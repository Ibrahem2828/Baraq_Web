export type SupportTicketCategory =
  "technical" | "account" | "billing" | "content" | "ai_result" | "other";
export type SupportTicketPriority = "low" | "medium" | "high" | "urgent";
export type SupportTicketStatus = "open" | "in_progress" | "waiting_user" | "resolved" | "closed";

export interface SupportMessage {
  id: number;
  /** The sending user's id. Compare against the current user's id to tell staff replies from the student's own messages — `is_internal` is always omitted/false here since staff-only notes never reach this endpoint. */
  sender: number;
  sender_name: string;
  body: string;
  created_at: string;
}

export interface SupportTicket {
  id: number;
  subject: string;
  category: SupportTicketCategory;
  priority: SupportTicketPriority;
  status: SupportTicketStatus;
  message_count: number;
  messages?: SupportMessage[];
  created_at: string;
  updated_at: string;
}
