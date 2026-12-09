import { CommentItem, Post, PostInput, PostStatus, PostType } from "./types";

const API_ORIGIN = (import.meta.env.VITE_API_URL ?? "").replace(/\/+$/, "");
const BASE = `${API_ORIGIN}/api/posts`;

export interface PostFilters {
  q?: string;
  type?: PostType | "";
  status?: PostStatus | "";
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

export async function createPost(input: PostInput): Promise<Post> {
  const res = await fetch(BASE, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(input)
  });
  return handleResponse<Post>(res);
}

export async function updatePost(id: number, input: Partial<PostInput>): Promise<Post> {
  const res = await fetch(`${BASE}/${id}`, {
    method: "PUT",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(input)
  });
  return handleResponse<Post>(res);
}

export async function updatePostStatus(id: number, status: PostStatus): Promise<Post> {
  const res = await fetch(`${BASE}/${id}/status`, {
    method: "PATCH",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ status })
  });
  return handleResponse<Post>(res);
}

export async function deletePost(id: number): Promise<void> {
  const res = await fetch(`${BASE}/${id}`, { method: "DELETE" });
  return handleResponse<void>(res);
}

export async function fetchComments(postId: number): Promise<CommentItem[]> {
  const res = await fetch(`${BASE}/${postId}/comments`);
  return handleResponse<CommentItem[]>(res);
}

export async function createComment(
  postId: number,
  content: string,
  authorName?: string
): Promise<CommentItem> {
  const res = await fetch(`${BASE}/${postId}/comments`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ content, authorName: authorName?.trim() || undefined })
  });
  return handleResponse<CommentItem>(res);
}
