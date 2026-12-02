import { Post, PostInput } from "./types";

const BASE = "/api/posts";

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

export async function fetchPosts(): Promise<Post[]> {
  const res = await fetch(BASE);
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

export async function deletePost(id: number): Promise<void> {
  const res = await fetch(`${BASE}/${id}`, { method: "DELETE" });
  return handleResponse<void>(res);
}
