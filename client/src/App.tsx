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
const PAGE_SIZE = 4;

const EMPTY_FORM: PostInput = {
  title: "",
  type: "lost",
  category: "ID Card",
  location: "",
  description: "",
  contactInfo: ""
};

interface ToastMessage {
  type: "success" | "error";
  text: string;
}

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
  const [pendingDeletePost, setPendingDeletePost] = useState<Post | null>(null);
  const [filters, setFilters] = useState<PostFilters>({ q: "", type: "", status: "" });
  const [hideResolved, setHideResolved] = useState(false);
  const [currentPage, setCurrentPage] = useState(1);
  const [openCommentsPostId, setOpenCommentsPostId] = useState<number | null>(null);
  const [commentsByPost, setCommentsByPost] = useState<Record<number, CommentItem[]>>({});
  const [commentDraft, setCommentDraft] = useState("");
  const [openMatchesPostId, setOpenMatchesPostId] = useState<number | null>(null);
  const [matchesByPost, setMatchesByPost] = useState<Record<number, MatchResult[]>>({});
  const [loading, setLoading] = useState(true);
  const [toast, setToast] = useState<ToastMessage | null>(null);

  const notify = useCallback((type: "success" | "error", text: string) => {
    setToast({ type, text });
  }, []);

  useEffect(() => {
    if (!toast) return;
    const timer = window.setTimeout(() => setToast(null), 5000);
    return () => window.clearTimeout(timer);
  }, [toast]);

  useEffect(() => {
    if (!pendingDeletePost) return;
    function onKeyDown(e: KeyboardEvent) {
      if (e.key === "Escape") setPendingDeletePost(null);
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [pendingDeletePost]);

  function canModifyPost(post: Post): boolean {
    if (post.ownerId == null) return true;
    return session?.user.id === post.ownerId;
  }

  function showForbiddenToast(post: Post, actionLabel: string) {
    const ownerLabel = post.owner?.name ? ` (owned by ${post.owner.name})` : "";
    notify("error", `Forbidden: you do not have permission to ${actionLabel} this post${ownerLabel}.`);
  }

  function handleAuthChange(next: AuthSession | null) {
    setSession(next);
    setEditingId(null);
    setPendingDeletePost(null);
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

  const load = useCallback(
    async (activeFilters: PostFilters, shouldHideResolved: boolean) => {
      try {
        setLoading(true);
        const effectiveFilters: PostFilters = {
          ...activeFilters,
          status: shouldHideResolved ? "open" : activeFilters.status
        };
        const data = await fetchPosts(effectiveFilters);
        setPosts(data);
      } catch (err) {
        notify("error", err instanceof Error ? err.message : "Failed to load posts");
      } finally {
        setLoading(false);
      }
    },
    [notify]
  );

  useEffect(() => {
    setCurrentPage(1);
    void load(filters, hideResolved);
  }, [filters, hideResolved, load]);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    const token = session?.token ?? null;
    try {
      if (editingId !== null) {
        const updated = await updatePost(editingId, form, token);
        setPosts((prev) => prev.map((p) => (p.id === updated.id ? updated : p)));
        setEditingId(null);
        notify("success", "Post updated successfully.");
      } else {
        const created = await createPost(form, token);
        setPosts((prev) => [created, ...prev]);
        setCurrentPage(1);
        notify("success", "Post created successfully.");
      }
      setForm(EMPTY_FORM);
    } catch (err) {
      notify("error", err instanceof Error ? err.message : "Something went wrong");
    }
  }

  function startEdit(post: Post) {
    if (!canModifyPost(post)) {
      showForbiddenToast(post, "edit");
      return;
    }
    setEditingId(post.id);
    setForm({
      title: post.title,
      type: post.type,
      category: post.category,
      location: post.location,
      description: post.description,
      contactInfo: post.contactInfo
    });
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  function cancelEdit() {
    setEditingId(null);
    setForm(EMPTY_FORM);
  }

  async function handleToggleStatus(post: Post) {
    if (!canModifyPost(post)) {
      showForbiddenToast(post, "update status of");
      return;
    }
    const nextStatus: PostStatus = post.status === "open" ? "resolved" : "open";
    try {
      const updated = await updatePostStatus(post.id, nextStatus, session?.token ?? null);
      setPosts((prev) => {
        if (hideResolved && updated.status === "resolved") {
          return prev.filter((p) => p.id !== updated.id);
        }
        return prev.map((p) => (p.id === updated.id ? updated : p));
      });
      notify(
        "success",
        updated.status === "resolved" ? "Post marked as Resolved." : "Post reopened."
      );
    } catch (err) {
      notify("error", err instanceof Error ? err.message : "Failed to update post status");
    }
  }

  function requestDelete(post: Post) {
    if (!canModifyPost(post)) {
      showForbiddenToast(post, "delete");
      return;
    }
    setPendingDeletePost(post);
  }

  async function confirmDeletePost() {
    if (!pendingDeletePost) return;
    const target = pendingDeletePost;
    setPendingDeletePost(null);
    try {
      await deletePost(target.id, session?.token ?? null);
      setPosts((prev) => prev.filter((p) => p.id !== target.id));
      if (editingId === target.id) cancelEdit();
      notify("success", "Post deleted successfully.");
    } catch (err) {
      notify("error", err instanceof Error ? err.message : "Failed to delete post");
    }
  }

  async function handleToggleComments(postId: number) {
    if (openCommentsPostId === postId) {
      setOpenCommentsPostId(null);
      return;
    }
    setOpenCommentsPostId(postId);
    setCommentDraft("");
    try {
      const list = await fetchComments(postId);
      setCommentsByPost((prev) => ({ ...prev, [postId]: list }));
    } catch (err) {
      notify("error", err instanceof Error ? err.message : "Failed to load comments");
    }
  }

  async function handleAddComment(e: FormEvent, postId: number) {
    e.preventDefault();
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
      notify("success", "Comment added.");
    } catch (err) {
      notify("error", err instanceof Error ? err.message : "Failed to post comment");
    }
  }

  async function handleDeleteComment(postId: number, commentId: number) {
    try {
      await deleteComment(postId, commentId);
      setCommentsByPost((prev) => ({
        ...prev,
        [postId]: (prev[postId] ?? []).filter((c) => c.id !== commentId)
      }));
      notify("success", "Comment deleted.");
    } catch (err) {
      notify("error", err instanceof Error ? err.message : "Failed to delete comment");
    }
  }

  async function handleToggleMatches(postId: number) {
    if (openMatchesPostId === postId) {
      setOpenMatchesPostId(null);
      return;
    }
    setOpenMatchesPostId(postId);
    try {
      const matches = await fetchMatches(postId);
      setMatchesByPost((prev) => ({ ...prev, [postId]: matches }));
    } catch (err) {
      notify("error", err instanceof Error ? err.message : "Failed to find matches");
    }
  }

  const totalCount = posts.length;
  const lostCount = posts.filter((p) => p.type === "lost").length;
  const foundCount = posts.filter((p) => p.type === "found").length;
  const resolvedCount = posts.filter((p) => p.status === "resolved").length;

  const totalPages = Math.max(1, Math.ceil(posts.length / PAGE_SIZE));
  const safePage = Math.min(currentPage, totalPages);
  const paginatedPosts = posts.slice((safePage - 1) * PAGE_SIZE, safePage * PAGE_SIZE);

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
          <AuthBar session={session} onAuthChange={handleAuthChange} onNotify={notify} />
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
                    : "Sign in with @fpt.edu.vn to lock edits & deletes to your account"}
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
              <>
              <div className="post-grid">
                {paginatedPosts.map((post) => (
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
                          onClick={() => requestDelete(post)}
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
              {totalPages > 1 && (
                <nav className="pagination" aria-label="Posts pagination">
                  <button
                    type="button"
                    className="btn-secondary"
                    disabled={safePage <= 1}
                    onClick={() => setCurrentPage(safePage - 1)}
                  >
                    ← Previous
                  </button>
                  <div className="pagination-pages">
                    {Array.from({ length: totalPages }, (_, idx) => idx + 1).map((pageNum) => (
                      <button
                        key={pageNum}
                        type="button"
                        aria-current={pageNum === safePage ? "page" : undefined}
                        className={pageNum === safePage ? "btn-primary" : "btn-secondary"}
                        onClick={() => setCurrentPage(pageNum)}
                      >
                        {pageNum}
                      </button>
                    ))}
                  </div>
                  <button
                    type="button"
                    className="btn-secondary"
                    disabled={safePage >= totalPages}
                    onClick={() => setCurrentPage(safePage + 1)}
                  >
                    Next →
                  </button>
                </nav>
              )}
              </>
            )}
          </section>
        </div>
      </main>

      {pendingDeletePost && (
        <div
          className="modal-backdrop"
          role="dialog"
          aria-modal="true"
          aria-labelledby="delete-modal-title"
          onClick={(e) => {
            if (e.target === e.currentTarget) setPendingDeletePost(null);
          }}
        >
          <div className="modal-card modal-card-sm">
            <div className="modal-header">
              <div>
                <h2 id="delete-modal-title">Delete Post?</h2>
                <p className="modal-subtitle">
                  Are you sure you want to permanently delete{" "}
                  <strong>&ldquo;{pendingDeletePost.title}&rdquo;</strong>? This cannot be undone.
                </p>
              </div>
              <button
                type="button"
                className="modal-close"
                aria-label="Close delete dialog"
                onClick={() => setPendingDeletePost(null)}
              >
                ×
              </button>
            </div>
            <div className="actions">
              <button
                type="button"
                className="btn-secondary btn-full"
                onClick={() => setPendingDeletePost(null)}
              >
                Cancel
              </button>
              <button
                type="button"
                className="btn-danger-solid btn-full"
                onClick={() => void confirmDeletePost()}
              >
                Confirm Delete
              </button>
            </div>
          </div>
        </div>
      )}

      {toast && (
        <div className={`toast toast-${toast.type}`} role="alert" aria-live="assertive">
          <span className="toast-text">{toast.text}</span>
          <button
            type="button"
            className="toast-close"
            aria-label="Dismiss notification"
            onClick={() => setToast(null)}
          >
            ×
          </button>
        </div>
      )}
    </div>
  );
}
