import { FormEvent, useEffect, useState } from "react";
import { loginUser, registerUser } from "../api";
import { AuthSession } from "../types";

interface AuthBarProps {
  session: AuthSession | null;
  onAuthChange: (session: AuthSession | null) => void;
  onNotify?: (type: "success" | "error", message: string) => void;
}

export function AuthBar({ session, onAuthChange, onNotify }: AuthBarProps) {
  const [mode, setMode] = useState<"closed" | "login" | "register">("closed");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [authError, setAuthError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  // Preserve typed values if the user accidentally clicks outside or presses Escape
  function dismissModal() {
    setMode("closed");
  }

  function clearAndCloseModal() {
    setName("");
    setEmail("");
    setPassword("");
    setAuthError(null);
    setMode("closed");
  }

  useEffect(() => {
    if (mode === "closed") return;
    function onKeyDown(e: KeyboardEvent) {
      if (e.key === "Escape") dismissModal();
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [mode]);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setAuthError(null);

    const normalizedEmail = email.trim().toLowerCase();
    if (!normalizedEmail.endsWith("@fpt.edu.vn")) {
      setAuthError("Email must be an @fpt.edu.vn address (e.g. longde191106@fpt.edu.vn).");
      return;
    }

    if (mode === "register" && !name.trim()) {
      setAuthError("Full name is required.");
      return;
    }

    if (mode === "register" && password.length < 8) {
      setAuthError("Password must be at least 8 characters.");
      return;
    }

    setSubmitting(true);
    try {
      const nextSession =
        mode === "register"
          ? await registerUser(name.trim(), normalizedEmail, password)
          : await loginUser(normalizedEmail, password);
      onAuthChange(nextSession);
      onNotify?.(
        "success",
        mode === "register"
          ? `Welcome, ${nextSession.user.name}! Account created.`
          : `Signed in as ${nextSession.user.name}.`
      );
      clearAndCloseModal();
    } catch (err) {
      setAuthError(err instanceof Error ? err.message : "Authentication failed");
    } finally {
      setSubmitting(false);
    }
  }

  if (session) {
    const initial = session.user.name.trim().charAt(0).toUpperCase() || "S";
    return (
      <div className="auth-bar">
        <div className="auth-user-pill">
          <span className="auth-avatar" aria-hidden="true">
            {initial}
          </span>
          <span className="auth-user-name">
            Signed in as <strong>{session.user.name}</strong>
          </span>
        </div>
        <button
          type="button"
          className="btn-secondary"
          onClick={() => {
            onAuthChange(null);
            onNotify?.("success", "Signed out successfully.");
          }}
        >
          Logout
        </button>
      </div>
    );
  }

  return (
    <>
      <div className="auth-bar">
        <button
          type="button"
          className="btn-secondary"
          onClick={() => {
            setAuthError(null);
            setMode("login");
          }}
        >
          Sign In
        </button>
        <button
          type="button"
          className="btn-primary"
          onClick={() => {
            setAuthError(null);
            setMode("register");
          }}
        >
          Register
        </button>
      </div>

      {mode !== "closed" && (
        <div
          className="modal-backdrop"
          role="dialog"
          aria-modal="true"
          aria-labelledby="auth-modal-title"
          onClick={(e) => {
            if (e.target === e.currentTarget) dismissModal();
          }}
        >
          <div className="modal-card">
            <div className="modal-header">
              <div>
                <h2 id="auth-modal-title">
                  {mode === "register" ? "Create Student Account" : "Welcome Back"}
                </h2>
                <p className="modal-subtitle">
                  {mode === "register"
                    ? "Use your @fpt.edu.vn email to manage and protect your posts."
                    : "Sign in with your @fpt.edu.vn email to manage your posts."}
                </p>
              </div>
              <button
                type="button"
                className="modal-close"
                aria-label="Close modal"
                onClick={dismissModal}
              >
                ×
              </button>
            </div>

            <div className="modal-tabs" role="tablist">
              <button
                type="button"
                role="tab"
                aria-selected={mode === "login"}
                className={`modal-tab ${mode === "login" ? "active" : ""}`}
                onClick={() => {
                  setAuthError(null);
                  setMode("login");
                }}
              >
                Sign In
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={mode === "register"}
                className={`modal-tab ${mode === "register" ? "active" : ""}`}
                onClick={() => {
                  setAuthError(null);
                  setMode("register");
                }}
              >
                Register
              </button>
            </div>

            <form className="modal-form" onSubmit={(e) => void handleSubmit(e)} noValidate>
              {authError && (
                <p className="error-msg" role="alert">
                  {authError}
                </p>
              )}

              {mode === "register" && (
                <div className="field">
                  <label htmlFor="auth-name">Full Name</label>
                  <input
                    id="auth-name"
                    type="text"
                    autoFocus
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="Nguyễn Lê Tiểu Long"
                  />
                </div>
              )}

              <div className="field">
                <label htmlFor="auth-email">FPT Email (@fpt.edu.vn)</label>
                <input
                  id="auth-email"
                  type="email"
                  autoFocus={mode === "login"}
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="student@fpt.edu.vn"
                />
              </div>

              <div className="field">
                <label htmlFor="auth-password">Password (min 8 chars)</label>
                <input
                  id="auth-password"
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                />
              </div>

              <div className="modal-actions">
                <button type="submit" className="btn-primary btn-full" disabled={submitting}>
                  {submitting
                    ? "Please wait..."
                    : mode === "register"
                      ? "Create Account"
                      : "Sign In"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </>
  );
}
