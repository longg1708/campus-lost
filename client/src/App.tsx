import { FormEvent, useCallback, useEffect, useState } from "react";
import {
  createComment,
  createPost,
  deletePost,
  fetchComments,
  fetchPosts,
  PostFilters,
  updatePost,
  updatePostStatus
} from "./api";
import { CommentItem, Post, PostInput, PostStatus, PostType } from "./types";

const EMPTY_FORM: PostInput = {
  title: "",
  type: "lost",
  category: "ID Card",
  location: "",
  description: "",
  contactInfo: ""
};

export default function App() {
  const [posts, setPosts] = useState<Post[]>([]);
  const [form, setForm] = useState<PostInput>(EMPTY_FORM);
  const [editingId, setEditingId] = useState<number | null>(null);
  const [filters, setFilters] = useState<PostFilters>({ q: "", type: "", status: "" });
  const [hideResolved, setHideResolved] = useState(false);
  const [openCommentsPostId, setOpenCommentsPostId] = useState<number | null>(null);
  const [commentsByPost, setCommentsByPost] = useState<Record<number, CommentItem[]>>({});
  const [commentDraft, setCommentDraft] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async (activeFilters: PostFilters, shouldHideResolved: boolean) => {
    try {
      setLoading(true);
      const effectiveFilters: PostFilters = {
        ...activeFilters,
        status: shouldHideResolved ? "open" : activeFilters.status
      };
      const data = await fetchPosts(effectiveFilters);
      setPosts(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load posts");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load(filters, hideResolved);
  }, [filters, hideResolved, load]);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setError(null);
    try {
      if (editingId !== null) {
        const updated = await updatePost(editingId, form);
        setPosts((prev) => prev.map((p) => (p.id === updated.id ? updated : p)));
        setEditingId(null);
      } else {
        const created = await createPost(form);
        setPosts((prev) => [created, ...prev]);
      }
      setForm(EMPTY_FORM);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong");
    }
  }

  function startEdit(post: Post) {
    setEditingId(post.id);
    setForm({
      title: post.title,
      type: post.type,
      category: post.category,
      location: post.location,
      description: post.description,
      contactInfo: post.contactInfo
    });
    setError(null);
  }

  function cancelEdit() {
    setEditingId(null);
    setForm(EMPTY_FORM);
    setError(null);
  }

  async function handleToggleStatus(post: Post) {
    const nextStatus: PostStatus = post.status === "open" ? "resolved" : "open";
    setError(null);
    try {
      const updated = await updatePostStatus(post.id, nextStatus);
      setPosts((prev) => {
        if (hideResolved && updated.status === "resolved") {
          return prev.filter((p) => p.id !== updated.id);
        }
        return prev.map((p) => (p.id === updated.id ? updated : p));
      });
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to update post status");
    }
  }

  async function handleToggleComments(postId: number) {
    if (openCommentsPostId === postId) {
      setOpenCommentsPostId(null);
      return;
    }
    setOpenCommentsPostId(postId);
    setCommentDraft("");
    setError(null);
    try {
      const list = await fetchComments(postId);
      setCommentsByPost((prev) => ({ ...prev, [postId]: list }));
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load comments");
    }
  }

  async function handleAddComment(e: FormEvent, postId: number) {
    e.preventDefault();
    setError(null);
    try {
      const created = await createComment(postId, commentDraft);
      setCommentsByPost((prev) => ({
        ...prev,
        [postId]: [...(prev[postId] ?? []), created]
      }));
      setCommentDraft("");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to post comment");
    }
  }

  async function handleDelete(id: number) {
    if (!window.confirm("Delete this post?")) return;
    setError(null);
    try {
      await deletePost(id);
      setPosts((prev) => prev.filter((p) => p.id !== id));
      if (editingId === id) cancelEdit();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to delete post");
    }
  }

  return (
    <div className="container">
      <a href="#main-content" className="skip-link">
        Skip to main content
      </a>

      <header className="header">
        <div>
          <h1>CampusLost</h1>
          <p className="subtitle">Campus Lost &amp; Found Board</p>
        </div>
      </header>

      <main id="main-content">
        <section className="card" aria-labelledby="post-form-heading">
          <h2 id="post-form-heading">
            {editingId !== null ? `Edit Post #${editingId}` : "Create New Post"}
          </h2>
          {error && (
            <p className="error-msg" role="alert">
              {error}
            </p>
          )}

          <form className="post-form" onSubmit={handleSubmit} noValidate>
            <div className="row">
              <div className="field">
                <label htmlFor="post-title">Title *</label>
                <input
                  id="post-title"
                  type="text"
                  value={form.title}
                  onChange={(e) => setForm({ ...form, title: e.target.value })}
                  placeholder="e.g. Thẻ sinh viên DE191106"
                />
              </div>

              <div className="field">
                <label htmlFor="post-type">Type *</label>
                <select
                  id="post-type"
                  value={form.type}
                  onChange={(e) => setForm({ ...form, type: e.target.value as PostType })}
                >
                  <option value="lost">Lost (Mất đồ)</option>
                  <option value="found">Found (Nhặt được)</option>
                </select>
              </div>
            </div>

            <div className="row">
              <div className="field">
                <label htmlFor="post-category">Category *</label>
                <input
                  id="post-category"
                  type="text"
                  value={form.category}
                  onChange={(e) => setForm({ ...form, category: e.target.value })}
                  placeholder="ID Card, Keys, Electronics..."
                />
              </div>

              <div className="field">
                <label htmlFor="post-location">Location *</label>
                <input
                  id="post-location"
                  type="text"
                  value={form.location}
                  onChange={(e) => setForm({ ...form, location: e.target.value })}
                  placeholder="e.g. Thư viện tầng 2"
                />
              </div>
            </div>

            <div className="row">
              <div className="field">
                <label htmlFor="post-description">Description</label>
                <input
                  id="post-description"
                  type="text"
                  value={form.description}
                  onChange={(e) => setForm({ ...form, description: e.target.value })}
                  placeholder="Color, brand, extra details..."
                />
              </div>

              <div className="field">
                <label htmlFor="post-contact">Contact Info</label>
                <input
                  id="post-contact"
                  type="text"
                  value={form.contactInfo}
                  onChange={(e) => setForm({ ...form, contactInfo: e.target.value })}
                  placeholder="Email or Zalo"
                />
              </div>
            </div>

            <div className="actions">
              <button type="submit" className="btn-primary">
                {editingId !== null ? "Save Changes" : "Create Post"}
              </button>
              {editingId !== null && (
                <button type="button" className="btn-secondary" onClick={cancelEdit}>
                  Cancel
                </button>
              )}
            </div>
          </form>
        </section>

        <section className="list-section" aria-labelledby="recent-posts-heading">
          <div className="list-header">
            <h2 id="recent-posts-heading" aria-live="polite">
              Recent Posts ({posts.length})
            </h2>
          <div className="filter-bar">
            <input
              type="search"
              aria-label="Search posts"
              placeholder="Search title, location, category..."
              value={filters.q ?? ""}
              onChange={(e) => setFilters((prev) => ({ ...prev, q: e.target.value }))}
            />
            <select
              aria-label="Filter by type"
              value={filters.type ?? ""}
              onChange={(e) =>
                setFilters((prev) => ({ ...prev, type: e.target.value as PostType | "" }))
              }
            >
              <option value="">All types</option>
              <option value="lost">Lost</option>
              <option value="found">Found</option>
            </select>
            <select
              aria-label="Filter by status"
              disabled={hideResolved}
              value={hideResolved ? "open" : (filters.status ?? "")}
              onChange={(e) =>
                setFilters((prev) => ({ ...prev, status: e.target.value as PostStatus | "" }))
              }
            >
              <option value="">All statuses</option>
              <option value="open">Open</option>
              <option value="resolved">Resolved</option>
            </select>
            <label className="hide-resolved-toggle">
              <input
                type="checkbox"
                checked={hideResolved}
                onChange={(e) => setHideResolved(e.target.checked)}
              />
              Hide resolved
            </label>
            {(filters.q || filters.type || filters.status || hideResolved) && (
              <button
                type="button"
                className="btn-secondary"
                onClick={() => {
                  setFilters({ q: "", type: "", status: "" });
                  setHideResolved(false);
                }}
              >
                Clear
              </button>
            )}
          </div>
        </div>
        {loading ? (
          <p className="muted">Loading posts...</p>
        ) : posts.length === 0 ? (
          <p className="muted">No posts yet. Create the first one above!</p>
        ) : (
          <div className="post-grid">
            {posts.map((post) => (
              <article
                className={`post-card ${post.status === "resolved" ? "is-resolved" : ""}`}
                key={post.id}
              >
                <div className="post-top">
                  <div className="badge-group">
                    <span className={`badge ${post.type}`}>{post.type.toUpperCase()}</span>
                    <span className={`badge status-${post.status}`}>
                      {post.status === "resolved" ? "Resolved" : "Open"}
                    </span>
                  </div>
                  <span className="category">{post.category}</span>
                </div>
                <h3>{post.title}</h3>
                <p className="meta">
                  <strong>Location:</strong> {post.location}
                </p>
                {post.description && <p className="desc">{post.description}</p>}
                {post.contactInfo && (
                  <p className="meta">
                    <strong>Contact:</strong> {post.contactInfo}
                  </p>
                )}
                <div className="post-footer">
                  <span className="date">{new Date(post.createdAt).toLocaleString()}</span>
                  <div className="card-btns">
                    <button
                      type="button"
                      aria-expanded={openCommentsPostId === post.id}
                      onClick={() => void handleToggleComments(post.id)}
                    >
                      Comments
                    </button>
                    <button
                      type="button"
                      className="btn-resolve"
                      onClick={() => void handleToggleStatus(post)}
                    >
                      {post.status === "open" ? "Mark as Resolved" : "Reopen"}
                    </button>
                    <button type="button" onClick={() => startEdit(post)}>
                      Edit
                    </button>
                    <button
                      type="button"
                      className="btn-danger"
                      onClick={() => handleDelete(post.id)}
                    >
                      Delete
                    </button>
                  </div>
                </div>
                {openCommentsPostId === post.id && (
                  <div className="comments-box">
                    <ul className="comment-list">
                      {(commentsByPost[post.id] ?? []).length === 0 ? (
                        <li className="muted">No comments yet.</li>
                      ) : (
                        (commentsByPost[post.id] ?? []).map((c) => (
                          <li key={c.id} className="comment-item">
                            <strong>{c.authorName}:</strong> {c.content}
                          </li>
                        ))
                      )}
                    </ul>
                    <form
                      className="comment-form"
                      onSubmit={(e) => void handleAddComment(e, post.id)}
                    >
                      <input
                        type="text"
                        aria-label="Add a comment"
                        placeholder="Write a comment (max 300 chars)..."
                        value={commentDraft}
                        onChange={(e) => setCommentDraft(e.target.value)}
                      />
                      <button type="submit" className="btn-primary">
                        Post Comment
                      </button>
                    </form>
                  </div>
                )}
              </article>
            ))}
          </div>
        )}
        </section>
      </main>
    </div>
  );
}
