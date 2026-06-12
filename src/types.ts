export type ConnectionState = "disconnected" | "connecting" | "idle" | "listening" | "speaking" | "error";

export interface ToolCall {
  name: string;
  args: any;
  id: string;
}

export interface ActivityLog {
  timestamp: string;
  type: "status" | "info" | "action" | "error" | "gemini";
  message: string;
}
