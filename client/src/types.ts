export type PostType = "lost" | "found";
export type PostStatus = "open" | "resolved";

export interface Post {
  id: number;
  title: string;
  type: PostType;
  category: string;
  location: string;
  description: string;
  contactInfo: string;
  status: PostStatus;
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
