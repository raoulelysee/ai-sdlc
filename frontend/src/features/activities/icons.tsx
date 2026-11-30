import { ArrowLeftRight, Mail, NotebookPen, Phone } from "lucide-react";
import type { ActivityType } from "../../api/types";

export const ACTIVITY_ICON = { note: NotebookPen, call: Phone, email: Mail, stage_change: ArrowLeftRight };
export const ACTIVITY_LABEL: Record<ActivityType, string> = {
  note: "Note",
  call: "Call",
  email: "Email",
  stage_change: "Stage change",
};
