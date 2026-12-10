import { FormEvent, useCallback, useEffect, useState } from "react";
import {
  createComment,
  createPost,
  deleteComment,
  deletePost,
  fetchComments,
  fetchMatches,
  fetchPosts,
  PostFilters,
  updatePost,
  updatePostStatus
} from "./api";
import { AuthBar } from "./components/AuthBar";
import { AuthSession, CommentItem, MatchResult, Post, PostInput, PostStatus, PostType } from "./types";

const AUTH_STORAGE_KEY = "campus-lost-auth-v1";

const EMPTY_FORM: PostInput = {
  title: "",
  type: "lost",
  category: "ID Card",
  location: "",
  description: "",
  contactInfo: ""
};

function loadSession(): AuthSession | null {
  try {
    const raw = localStorage.getItem(AUTH_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as AuthSession;
    return parsed?.token && parsed?.user?.id ? parsed : null;
  } catch {
    return null;
  }
}

export default function App() {
  const [session, setSession] = useState<AuthSession | null>(() => loadSession());
  const [posts, setPosts] = useState<Post[]>([]);
  const [form, setForm] = useState<PostInput>(EMPTY_FORM);
  const [editingId, setEditingId] = useState<number | null>(null);
  const [filters, setFilters] = useState<PostFilters>({ q: "", type: "", status: "" });
  const [hideResolved, setHideResolved] = useState(false);
  const [openCommentsPostId, setOpenCommentsPostId] = useState<number | null>(null);
  const [commentsByPost, setCommentsByPost] = useState<Record<number, CommentItem[]>>({});
  const [commentDraft, setCommentDraft] = useState("");
  const [openMatchesPostId, setOpenMatchesPostId] = useState<number | null>(null);
  const [matchesByPost, setMatchesByPost] = useState<Record<number, MatchResult[]>>({});
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  function handleAuthChange(next: AuthSession | null) {
    setSession(next);
    try {
      if (next) {
        localStorage.setItem(AUTH_STORAGE_KEY, JSON.stringify(next));
      } else {
        localStorage.removeItem(AUTH_STORAGE_KEY);
      }
    } catch {
      // Ignore storage errors in restricted environments
    }
  }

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
    const token = session?.token ?? null;
    try {
      if (editingId !== null) {
        const updated = await updatePost(editingId, form, token);
        setPosts((prev) => prev.map((p) => (p.id === updated.id ? updated : p)));
        setEditingId(null);
      } else {
        const created = await createPost(form, token);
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
    window.scrollTo({ top: 0, behavior: "smooth" });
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
      const updated = await updatePostStatus(post.id, nextStatus, session?.token ?? null);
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
      const created = await createComment(
        postId,
        commentDraft,
        session?.user.name,
        session?.token ?? null
      );
      setCommentsByPost((prev) => ({
        ...prev,
        [postId]: [...(prev[postId] ?? []), created]
      }));
      setCommentDraft("");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to post comment");
    }
  }

  async function handleDeleteComment(postId: number, commentId: number) {
    setError(null);
    try {
      await deleteComment(postId, commentId);
      setCommentsByPost((prev) => ({
        ...prev,
        [postId]: (prev[postId] ?? []).filter((c) => c.id !== commentId)
      }));
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to delete comment");
    }
  }

  async function handleToggleMatches(postId: number) {
    if (openMatchesPostId === postId) {
      setOpenMatchesPostId(null);
      return;
    }
    setOpenMatchesPostId(postId);
    setError(null);
    try {
      const matches = await fetchMatches(postId);
      setMatchesByPost((prev) => ({ ...prev, [postId]: matches }));
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to find matches");
    }
  }

  async function handleDelete(id: number) {
    if (!window.confirm("Delete this post?")) return;
    setError(null);
    try {
      await deletePost(id, session?.token ?? null);
      setPosts((prev) => prev.filter((p) => p.id !== id));
      if (editingId === id) cancelEdit();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to delete post");
    }
  }

  const totalCount = posts.length;
  const lostCount = posts.filter((p) => p.type === "lost").length;
  const foundCount = posts.filter((p) => p.type === "found").length;
  const resolvedCount = posts.filter((p) => p.status === "resolved").length;

  return (
    <div className="page-shell">
      <a href="#main-content" className="skip-link">
        Skip to main content
      </a>

      <header className="navbar">
        <div className="navbar-inner">
          <div className="brand">
            <span className="brand-mark" aria-hidden="true">
              CL
            </span>
            <div>
              <h1>CampusLost</h1>
              <p className="subtitle">Campus Lost &amp; Found Board</p>
            </div>
          </div>
          <AuthBar session={session} onAuthChange={handleAuthChange} />
        </div>
      </header>

      <main id="main-content" className="container">
        <section className="stats-grid" aria-label="Board summary statistics">
          <div className="stat-card stat-total">
            <span className="stat-label">Total Posts</span>
            <strong className="stat-value">{totalCount}</strong>
          </div>
          <div className="stat-card stat-lost">
            <span className="stat-label">Lost Items</span>
            <strong className="stat-value">{lostCount}</strong>
          </div>
          <div className="stat-card stat-found">
            <span className="stat-label">Found Items</span>
            <strong className="stat-value">{foundCount}</strong>
          </div>
          <div className="stat-card stat-resolved">
            <span className="stat-label">Resolved</span>
            <strong className="stat-value">{resolvedCount}</strong>
          </div>
        </section>

        {error && (
          <div className="error-banner" role="alert">
            <span>{error}</span>
            <button
              type="button"
              className="banner-close"
              aria-label="Dismiss error"
              onClick={() => setError(null)}
            >
              ×
            </button>
          </div>
        )}

        <div className="workspace-grid">
          <aside className="sidebar">
            <section className="card form-card" aria-labelledby="post-form-heading">
              <div className="card-heading">
                <h2 id="post-form-heading">
                  {editingId !== null ? `Edit Post #${editingId}` : "Create New Post"}
                </h2>
                <p className="card-hint">
                  {session
                    ? `Posting as ${session.user.name} (owner-protected)`
                    : "Sign in to lock edits & deletes to your account"}
                </p>
              </div>

              <form className="post-form" onSubmit={handleSubmit} noValidate>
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

                <div className="row">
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

                  <div className="field">
                    <label htmlFor="post-category">Category *</label>
                    <input
                      id="post-category"
                      type="text"
                      value={form.category}
                      onChange={(e) => setForm({ ...form, category: e.target.value })}
                      placeholder="ID Card, Keys..."
                    />
                  </div>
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

                <div className="actions">
                  <button type="submit" className="btn-primary btn-full">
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
          </aside>

          <section className="feed-column" aria-labelledby="recent-posts-heading">
            <div className="toolbar-card">
              <div className="toolbar-top">
                <h2 id="recent-posts-heading" aria-live="polite">
                  Recent Posts ({posts.length})
                </h2>
                <label className="hide-resolved-toggle">
                  <input
                    type="checkbox"
                    checked={hideResolved}
                    onChange={(e) => setHideResolved(e.target.checked)}
                  />
                  Hide resolved
                </label>
              </div>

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
              <div className="empty-state">
                <p className="muted">Loading posts...</p>
              </div>
            ) : posts.length === 0 ? (
              <div className="empty-state">
                <p className="muted">No posts yet. Create the first one above!</p>
              </div>
            ) : (
              <div className="post-grid">
                {posts.map((post) => (
                  <article
                    className={`post-card post-type-${post.type} ${
                      post.status === "resolved" ? "is-resolved" : ""
                    }`}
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

                    <h3 className="post-title">{post.title}</h3>

                    {post.owner && (
                      <p className="owner-tag">
                        Posted by <strong>{post.owner.name}</strong>
                      </p>
                    )}

                    <div className="post-details">
                      <p className="meta">
                        <strong>Location:</strong> {post.location}
                      </p>
                      {post.description && <p className="desc">{post.description}</p>}
                      {post.contactInfo && (
                        <p className="meta">
                          <strong>Contact:</strong> {post.contactInfo}
                        </p>
                      )}
                    </div>

                    <div className="post-footer">
                      <span className="date">{new Date(post.createdAt).toLocaleString()}</span>
                      <div className="card-btns">
                        {post.status === "open" && (
                          <button
                            type="button"
                            className="btn-match"
                            aria-expanded={openMatchesPostId === post.id}
                            onClick={() => void handleToggleMatches(post.id)}
                          >
                            Smart Match
                          </button>
                        )}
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

                    {openMatchesPostId === post.id && (
                      <div className="matches-box">
                        <p className="matches-title">
                          Smart Match Suggestions ({post.type === "lost" ? "Found" : "Lost"} items):
                        </p>
                        {(matchesByPost[post.id] ?? []).length === 0 ? (
                          <p className="muted">No matching opposite-type posts found yet.</p>
                        ) : (
                          <ul className="match-list">
                            {(matchesByPost[post.id] ?? []).map((m) => (
                              <li key={m.post.id} className="match-item">
                                <strong>{m.post.title}</strong> ({m.post.location})
                                <div className="match-reasons">{m.reasons.join(" · ")}</div>
                              </li>
                            ))}
                          </ul>
                        )}
                      </div>
                    )}

                    {openCommentsPostId === post.id && (
                      <div className="comments-box">
                        <ul className="comment-list">
                          {(commentsByPost[post.id] ?? []).length === 0 ? (
                            <li className="muted">No comments yet.</li>
                          ) : (
                            (commentsByPost[post.id] ?? []).map((c) => (
                              <li key={c.id} className="comment-item">
                                <span>
                                  <strong>{c.authorName}:</strong> {c.content}
                                </span>
                                <button
                                  type="button"
                                  className="btn-comment-del"
                                  aria-label={`Delete comment by ${c.authorName}`}
                                  onClick={() => void handleDeleteComment(post.id, c.id)}
                                >
                                  ×
                                </button>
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
        </div>
      </main>
    </div>
  );
}
