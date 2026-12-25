import { configureStore, createSlice, PayloadAction } from "@reduxjs/toolkit";
import { randomUUID } from "expo-crypto";
import * as SecureStore from "expo-secure-store";
import { useDispatch, useSelector } from "react-redux";
import { apiError, hasStatus, isWeb, replaceCredentials, setExpiryHandler } from "@/services/api";
import { authApi, businessApi, postsApi } from "@/services/postpilot";
import type { Business, Post, PostInput, User } from "@/types/api";

type SessionState = {
  phase: "loading" | "guest" | "ready" | "error";
  user: User | null;
  business: Business | null;
  message: string | null;
};
const sessionInitial: SessionState = { phase: "loading", user: null, business: null, message: null };
const session = createSlice({
  name: "session",
  initialState: sessionInitial,
  reducers: {
    loading: () => sessionInitial,
    ready: (_state, { payload }: PayloadAction<{ user: User; business: Business | null }>): SessionState =>
      ({ phase: "ready", ...payload, message: null }),
    guest: (_state, { payload }: PayloadAction<string | null>): SessionState =>
      ({ ...sessionInitial, phase: "guest", message: payload }),
    error: (_state, { payload }: PayloadAction<string>): SessionState =>
      ({ ...sessionInitial, phase: "error", message: payload }),
    setBusiness: (state, { payload }: PayloadAction<Business>) => { state.business = payload; },
    setUser: (state, { payload }: PayloadAction<User>) => { state.user = payload; },
  },
});

export type Composer = PostInput & { id: string | null; clientRequestId: string | null; imageUrl: string | null };
const composerInitial: Composer = {
  id: null, clientRequestId: null, imageId: null, imageUrl: null, topic: "", contentCategory: "Educational",
  writingStyle: "Professional", additionalInstructions: "", title: "", description: "", callToAction: "",
  hashtags: [], imagePrompt: "",
};
const composer = createSlice({
  name: "composer",
  initialState: composerInitial,
  reducers: {
    reset: () => composerInitial,
    change: (state, { payload }: PayloadAction<Partial<Composer>>) => Object.assign(state, payload),
    edit: (_state, { payload }: PayloadAction<Post>): Composer => ({
      ...composerInitial,
      id: payload.id, imageId: payload.imageId, imageUrl: payload.imageUrl, topic: payload.topic,
      contentCategory: payload.contentCategory, writingStyle: payload.writingStyle,
      additionalInstructions: payload.additionalInstructions, title: payload.title, description: payload.description,
      callToAction: payload.callToAction, hashtags: payload.hashtags, imagePrompt: payload.imagePrompt,
    }),
  },
});

export const store = configureStore({ reducer: { session: session.reducer, composer: composer.reducer } });
export const useAppDispatch = useDispatch.withTypes<typeof store.dispatch>();
export const useAppSelector = useSelector.withTypes<ReturnType<typeof store.getState>>();
export const sessionActions = session.actions;
export const composerActions = composer.actions;

const tokenKey = "postpilot.accessToken";
let sessionOperation = 0;

function clearSession(message: string | null) {
  sessionOperation += 1;
  replaceCredentials(null);
  store.dispatch(sessionActions.guest(message));
  store.dispatch(composerActions.reset());
  if (!isWeb) void SecureStore.deleteItemAsync(tokenKey).catch(() => undefined);
}

setExpiryHandler(() => {
  const { phase } = store.getState().session;
  clearSession(phase === "ready" ? "Your session ended. Sign in again." : null);
});

export async function restoreSession() {
  const operation = ++sessionOperation;
  store.dispatch(sessionActions.loading());
  try {
    const token = isWeb ? null : await SecureStore.getItemAsync(tokenKey);
    if (operation !== sessionOperation) return;
    if (!isWeb && !token) {
      clearSession(null);
      return;
    }
    replaceCredentials(token);
    const user = await authApi.me();
    const business = await businessApi.get();
    if (operation === sessionOperation) store.dispatch(sessionActions.ready({ user, business }));
  } catch (error) {
    if (operation === sessionOperation) store.dispatch(sessionActions.error(apiError(error)));
  }
}

export async function authenticate(mode: "register" | "login", data: Parameters<typeof authApi.authenticate>[1]) {
  const { token, user } = await authApi.authenticate(mode, data);
  if (!isWeb) {
    if (!token) throw new Error("The server did not provide an access token.");
    await SecureStore.setItemAsync(tokenKey, token);
  }
  const operation = ++sessionOperation;
  replaceCredentials(token ?? null);
  store.dispatch(sessionActions.loading());
  try {
    const business = await businessApi.get();
    if (operation === sessionOperation) store.dispatch(sessionActions.ready({ user, business }));
  } catch (error) {
    if (operation === sessionOperation) store.dispatch(sessionActions.error(apiError(error)));
  }
}

export async function logout() {
  try {
    await authApi.logout();
  } catch (error) {
    if (!hasStatus(error, 401)) throw error;
  }
  clearSession(null);
}

export async function saveComposer() {
  const { id, clientRequestId, imageUrl: _imageUrl, ...data } = store.getState().composer;
  const requestId = clientRequestId ?? randomUUID();
  if (!clientRequestId) store.dispatch(composerActions.change({ clientRequestId: requestId }));
  const post = await postsApi.save(data, id, requestId);
  if (store.getState().composer.clientRequestId === requestId) {
    store.dispatch(composerActions.change({ id: post.id }));
  }
  return post;
}
