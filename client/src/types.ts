export type PostType = "lost" | "found";
export type PostStatus = "open" | "resolved";

export interface AuthUser {
  id: number;
  email: string;
  name: string;
}

export interface AuthSession {
  token: string;
  user: AuthUser;
}

export interface Post {
  id: number;
  title: string;
  type: PostType;
  category: string;
  location: string;
  description: string;
  contactInfo: string;
  status: PostStatus;
  ownerId?: number | null;
  owner?: { id: number; name: string } | null;
  createdAt: string;
  updatedAt: string;
}

export interface PostInput {
  title: string;
  type: PostType;
  category: string;
  location: string;
  description: string;
  contactInfo: string;
}

export interface CommentItem {
  id: number;
  postId: number;
  authorName: string;
  content: string;
  createdAt: string;
}

export interface MatchResult {
  post: Post;
  score: number;
  reasons: string[];
}
