import type { Priority, TaskStatus, TaskType } from "@prisma/client";

export interface TaskAssigneeDTO {
  id: string;
  name: string;
}

export interface TaskCommentDTO {
  id: string;
  body: string;
  authorName: string;
  createdAt: string;
}

export interface TaskAttachmentDTO {
  id: string;
  fileName: string;
  url: string;
  sizeBytes: number | null;
}

export interface TaskActivityDTO {
  id: string;
  action: string;
  actorName: string;
  createdAt: string;
}

export interface TaskListItemDTO {
  id: string;
  title: string;
  type: TaskType;
  priority: Priority;
  status: TaskStatus;
  isOverdue: boolean;
  dueDate: string | null;
  departmentId: string | null;
  departmentName: string | null;
  assignedById: string;
  assignedByName: string;
  assignees: TaskAssigneeDTO[];
  commentCount: number;
  attachmentCount: number;
}

export interface TaskDetailDTO extends TaskListItemDTO {
  description: string | null;
  startDate: string | null;
  completionDate: string | null;
  comments: TaskCommentDTO[];
  attachments: TaskAttachmentDTO[];
  activity: TaskActivityDTO[];
}

export interface TaskPermissions {
  canEdit: boolean;
  canDelete: boolean;
  canComplete: boolean;
  canClaim: boolean;
  canReassign: boolean;
}
