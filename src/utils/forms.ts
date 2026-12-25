import type { GeneratedContent } from "@/types/api";

export const splitTags = (value: string) => [...new Set(value.split(",").map((tag) => tag.trim()).filter(Boolean))];
export const initials = (value: string) => value.trim().split(/\s+/).slice(0, 2).map((word) => word[0]?.toUpperCase()).join("");

export function checkContent(content: Pick<GeneratedContent, "title" | "description" | "callToAction">) {
  if (!content.title.trim() || !content.description.trim() || !content.callToAction.trim()) {
    throw new Error("Add a title, description, and call to action.");
  }
}

export function emailValid(email: string) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim());
}
