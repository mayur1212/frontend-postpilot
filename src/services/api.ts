import { AxiosHeaders, AxiosRequestConfig, create, isAxiosError } from "axios";
import Constants from "expo-constants";
import { Platform } from "react-native";

export const isWeb = Platform.OS === "web";

function defaultHost() {
  if (isWeb) return "localhost";
  const metroHost = Constants.expoConfig?.hostUri?.split(":")[0];
  if (metroHost && !["localhost", "127.0.0.1"].includes(metroHost)) return metroHost;
  return Platform.OS === "android" ? "10.0.2.2" : "localhost";
}
const useNetlifySameOriginApi = isWeb && !__DEV__ && typeof window !== "undefined" &&
  window.location.hostname === "tangerine-marzipan-1187f3.netlify.app";
const endpoint = (useNetlifySameOriginApi
  ? "/api"
  : process.env.EXPO_PUBLIC_API_URL?.trim() || `http://${defaultHost()}:5000/api`).replace(/\/+$/, "");
export const API_URL = endpoint.endsWith("/api") ? endpoint : `${endpoint}/api`;

type Request = AxiosRequestConfig & { sessionEpoch?: number; publicAuth?: boolean };

export const client = create({ baseURL: API_URL, timeout: 15000, withCredentials: isWeb });
let accessToken: string | null = null;
let epoch = 0;
let onExpired: () => void = () => undefined;

export function replaceCredentials(token: string | null) {
  accessToken = token;
  epoch += 1;
  return epoch;
}

export function setExpiryHandler(handler: () => void) {
  onExpired = handler;
}

client.interceptors.request.use((config) => {
  const request: Request = config;
  request.sessionEpoch = epoch;
  if (accessToken && !request.publicAuth) {
    config.headers = AxiosHeaders.from(config.headers);
    config.headers.set("Authorization", `Bearer ${accessToken}`);
  }
  return config;
});

client.interceptors.response.use(undefined, (error: unknown) => {
  if (isAxiosError(error)) {
    const config: Request | undefined = error.config;
    if (error.response?.status === 401 && config?.sessionEpoch === epoch && !config.publicAuth) {
      onExpired();
    }
  }
  return Promise.reject(error);
});

export async function request<T>(config: Request) {
  const response = await client.request<{ data: T }>(config);
  return response.data?.data;
}

export function mediaHeaders(): Record<string, string> | undefined {
  return accessToken ? { Authorization: `Bearer ${accessToken}` } : undefined;
}

export function mediaUri(path: string) {
  return `${API_URL}${path.replace(/^\/api/, "")}`;
}

export function apiError(error: unknown) {
  if (isAxiosError<{ error?: { code?: string; message?: string; fields?: Record<string, string> } }>(error)) {
    if (!error.response) {
      if (error.code === "ECONNABORTED" || error.code === "ETIMEDOUT") return "The server took too long to respond. Try again.";
      return "Couldn’t reach PostPilot. Check your connection and API address, then try again.";
    }
    const body = error.response.data?.error;
    const issue = body?.fields && Object.values(body.fields)[0];
    return issue || body?.message || `PostPilot returned an error (${error.response.status}). Try again.`;
  }
  return error instanceof Error ? error.message : "Something went wrong. Try again.";
}

export function hasStatus(error: unknown, status: number) {
  return isAxiosError(error) && error.response?.status === status;
}
