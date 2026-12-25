export type PostStatus = "draft" | "scheduled" | "published" | "failed";
export type Frequency = "once" | "daily" | "weekly" | "custom";

export interface User {
  id: string;
  fullName: string;
  email: string;
  createdAt: string;
}
export interface BusinessInput {
  businessName: string;
  category: string;
  description: string;
  services: string[];
  location: string;
  keywords: string[];
}
export interface Business extends BusinessInput { id: string }
export interface ContentInput {
  topic: string;
  contentCategory: string;
  writingStyle: string;
  additionalInstructions: string;
}
export interface GeneratedContent {
  title: string;
  description: string;
  callToAction: string;
  hashtags: string[];
  imagePrompt: string;
}
export interface GeneratedImage { imageId: string; imageUrl: string }
export interface PostInput extends ContentInput, GeneratedContent { imageId: string | null }
export interface Post extends PostInput {
  id: string;
  businessId: string;
  imageUrl: string | null;
  status: PostStatus;
  scheduleId: string | null;
  nextRunAt: string | null;
  scheduleTimezone: string | null;
  createdAt: string;
  updatedAt: string;
}
export interface ScheduleInput {
  localDate: string;
  localTime: string;
  timezone: string;
  frequency: Frequency;
  customInterval?: number;
  selectedWeekdays?: number[];
}
export interface Schedule extends Omit<ScheduleInput, "customInterval" | "selectedWeekdays"> {
  id: string;
  postId: string;
  title: string;
  postStatus: PostStatus;
  scheduledAt: string;
  nextRunAt: string | null;
  customInterval: number | null;
  selectedWeekdays: number[];
  isActive: boolean;
  updatedAt: string;
}
export interface Occurrence extends Schedule { occurrenceAt: string }
export interface Activity {
  id: string;
  postId: string | null;
  action: string;
  status: PostStatus;
  message: string;
  createdAt: string;
}
export interface FailedJob {
  scheduleId: string;
  postId: string;
  title: string;
  lastError: string;
  attempts: number;
}
export interface Stats extends Record<PostStatus, number> {
  total: number;
  publicationCount: number;
  failedJobs: FailedJob[];
}
export interface Publication {
  id: string;
  postId: string;
  scheduledOccurrence: string;
  publishedAt: string;
  content: Pick<GeneratedContent, "title" | "description" | "callToAction" | "hashtags"> & {
    businessName: string; imageUrl: string | null;
  };
}
export interface Page<T> { items: T[]; total: number; page: number; pageSize: number }
