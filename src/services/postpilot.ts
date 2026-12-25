import { client, isWeb, request } from "./api";
import type {
  Activity, Business, BusinessInput, ContentInput, GeneratedContent, GeneratedImage, Occurrence,
  Page, Post, PostInput, PostStatus, Publication, Schedule, ScheduleInput, Stats, User,
} from "@/types/api";

type Session = { user: User; token?: string };
type Credentials = { email: string; password: string; fullName?: string };
type Regeneration = ContentInput & {
  previous?: Pick<GeneratedContent, "title" | "description" | "callToAction">;
};
type ImageInput = Pick<GeneratedContent, "imagePrompt" | "title" | "description">;
const get = <T,>(url: string, params?: object) => request<T>({ url, params });

export const authApi = {
  authenticate: (mode: "register" | "login", data: Credentials) => request<Session>({
    url: `/auth/${mode}`, method: "POST", data, publicAuth: true,
    headers: isWeb ? { "X-PostPilot-Client": "web" } : undefined,
  }),
  me: () => get<User>("/auth/me"),
  logout: () => request<void>({ url: "/auth/logout", method: "POST" }),
  update: (data: Pick<User, "fullName" | "email"> & { currentPassword?: string }) =>
    request<User>({ url: "/users/profile", method: "PUT", data }),
};

export const businessApi = {
  get: () => get<Business | null>("/business"),
  save: (data: BusinessInput, exists: boolean) =>
    request<Business>({ url: "/business", method: exists ? "PUT" : "POST", data }),
};

export const aiApi = {
  content: (data: Regeneration, regenerate: boolean) =>
    request<GeneratedContent>({
      url: `/ai/${regenerate ? "regenerate" : "generate"}-content`, method: "POST", data, timeout: 45000,
    }),
  async image(data: ImageInput, regenerate: boolean) {
    const started = await request<GeneratedImage | { jobId: string; status: "pending" }>({
      url: `/ai/${regenerate ? "regenerate" : "generate"}-image`, method: "POST", data, timeout: 20000,
    });
    if (!("jobId" in started)) return started;

    const deadline = Date.now() + 13 * 60 * 1000;
    while (Date.now() < deadline) {
      await new Promise((resolve) => setTimeout(resolve, 1500));
      const job = await get<{ status: "pending" | "completed" | "failed"; imageId?: string; imageUrl?: string; message?: string }>(
        `/ai/image-jobs/${started.jobId}`,
      );
      if (job.status === "completed" && job.imageId && job.imageUrl) {
        return { imageId: job.imageId, imageUrl: job.imageUrl };
      }
      if (job.status === "failed") throw new Error(job.message || "Image generation failed. Try again.");
    }
    throw new Error("Image generation is taking too long. Check your posts before trying again.");
  },
};

export const postsApi = {
  list: (params: { status?: PostStatus; search?: string; page: number }) => get<Page<Post>>("/posts", params),
  get: (id: string) => get<Post>(`/posts/${id}`),
  async save(data: PostInput, id: string | null, clientRequestId: string) {
    if (id) return request<Post>({ url: `/posts/${id}`, method: "PUT", data });
    const response = await client.post<{ data: Post }>("/posts", { ...data, clientRequestId });
    const existing = response.data.data;
    if (response.status === 200 && Object.entries(data).some(
      ([key, value]) => JSON.stringify(value) !== JSON.stringify(existing[key as keyof PostInput]),
    )) return request<Post>({ url: `/posts/${existing.id}`, method: "PUT", data });
    return existing;
  },
  remove: (id: string) => request<void>({ url: `/posts/${id}`, method: "DELETE" }),
};

export const schedulesApi = {
  get: (id: string) => get<Schedule>(`/schedules/${id}`),
  calendar: (from: string, to: string) => get<Occurrence[]>("/schedules/calendar", { from, to }),
  save: (postId: string, data: ScheduleInput, id?: string) => request<Schedule>({
    url: id ? `/schedules/${id}` : "/schedules", method: id ? "PUT" : "POST",
    data: id ? data : { ...data, postId },
  }),
  remove: (id: string) => request<void>({ url: `/schedules/${id}`, method: "DELETE" }),
  retry: (id: string) => request<Schedule>({ url: `/schedules/${id}/retry`, method: "POST" }),
};

export const dashboardApi = {
  stats: () => get<Stats>("/dashboard/stats"),
  upcoming: () => get<Schedule[]>("/dashboard/upcoming"),
  activity: (page = 1, pageSize = 20) => get<Page<Activity>>("/dashboard/activity", { page, pageSize }),
  feed: (page: number) => get<Page<Publication>>("/published-posts", { page }),
};
