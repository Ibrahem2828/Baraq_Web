export type NotificationCategory = "system" | "study" | "quiz" | "plan" | "ai" | "subscription";

export interface AppNotification {
  id: number;
  category: NotificationCategory;
  title: string;
  body: string;
  data: Record<string, unknown>;
  action_url: string | null;
  read_at: string | null;
  is_read: boolean;
  created_at: string;
}
