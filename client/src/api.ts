import {
  AuthSession,
  CommentItem,
  MatchResult,
  Post,
  PostInput,
  PostStatus,
  PostType
} from "./types";

const API_ORIGIN = (import.meta.env.VITE_API_URL ?? "").replace(/\/+$/, "");
const BASE = `${API_ORIGIN}/api/posts`;
const AUTH_BASE = `${API_ORIGIN}/api/auth`;

export interface PostFilters {
  q?: string;
  type?: PostType | "";
  status?: PostStatus | "";
}

function authHeaders(token?: string | null, includeJson = false): Record<string, string> {
  const headers: Record<string, string> = {};
  if (includeJson) headers["Content-Type"] = "application/json";
  if (token) headers.Authorization = `Bearer ${token}`;
  return headers;
}

async function handleResponse<T>(res: Response): Promise<T> {
  if (res.status === 204) {
    return undefined as T;
  }
  const data = await res.json();
  if (!res.ok) {
    throw new Error(data.error || "Request failed");
  }
  return data as T;
}

export async function registerUser(
  name: string,
  email: string,
  password: string
): Promise<AuthSession> {
  const res = await fetch(`${AUTH_BASE}/register`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ name, email, password })
  });
  return handleResponse<AuthSession>(res);
}

export async function loginUser(email: string, password: string): Promise<AuthSession> {
  const res = await fetch(`${AUTH_BASE}/login`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ email, password })
  });
  return handleResponse<AuthSession>(res);
}

export async function fetchPosts(filters?: PostFilters): Promise<Post[]> {
  const params = new URLSearchParams();
  if (filters?.q?.trim()) params.set("q", filters.q.trim());
  if (filters?.type) params.set("type", filters.type);
  if (filters?.status) params.set("status", filters.status);

  const query = params.toString();
  const url = query ? `${BASE}?${query}` : BASE;
  const res = await fetch(url);
  return handleResponse<Post[]>(res);
}

export async function createPost(input: PostInput, token?: string | null): Promise<Post> {
  const res = await fetch(BASE, {
    method: "POST",
    headers: authHeaders(token, true),
    body: JSON.stringify(input)
  });
  return handleResponse<Post>(res);
}

export async function updatePost(
  id: number,
  input: Partial<PostInput>,
  token?: string | null
): Promise<Post> {
  const res = await fetch(`${BASE}/${id}`, {
    method: "PUT",
    headers: authHeaders(token, true),
    body: JSON.stringify(input)
  });
  return handleResponse<Post>(res);
}

export async function updatePostStatus(
  id: number,
  status: PostStatus,
  token?: string | null
): Promise<Post> {
  const res = await fetch(`${BASE}/${id}/status`, {
    method: "PATCH",
    headers: authHeaders(token, true),
    body: JSON.stringify({ status })
  });
  return handleResponse<Post>(res);
}

export async function deletePost(id: number, token?: string | null): Promise<void> {
  const res = await fetch(`${BASE}/${id}`, {
    method: "DELETE",
    headers: authHeaders(token)
  });
  return handleResponse<void>(res);
}

export async function fetchComments(postId: number): Promise<CommentItem[]> {
  const res = await fetch(`${BASE}/${postId}/comments`);
  return handleResponse<CommentItem[]>(res);
}

export async function createComment(
  postId: number,
  content: string,
  authorName?: string,
  token?: string | null
): Promise<CommentItem> {
  const res = await fetch(`${BASE}/${postId}/comments`, {
    method: "POST",
    headers: authHeaders(token, true),
    body: JSON.stringify({ content, authorName: authorName?.trim() || undefined })
  });
  return handleResponse<CommentItem>(res);
}

export async function deleteComment(postId: number, commentId: number): Promise<void> {
  const res = await fetch(`${BASE}/${postId}/comments/${commentId}`, {
    method: "DELETE"
  });
  return handleResponse<void>(res);
}

export async function fetchMatches(postId: number): Promise<MatchResult[]> {
  const res = await fetch(`${BASE}/${postId}/matches`);
  return handleResponse<MatchResult[]>(res);
}
