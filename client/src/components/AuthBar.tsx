import { FormEvent, useState } from "react";
import { loginUser, registerUser } from "../api";
import { AuthSession } from "../types";

interface AuthBarProps {
  session: AuthSession | null;
  onAuthChange: (session: AuthSession | null) => void;
}

export function AuthBar({ session, onAuthChange }: AuthBarProps) {
  const [mode, setMode] = useState<"closed" | "login" | "register">("closed");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [authError, setAuthError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  function resetForm() {
    setName("");
    setEmail("");
    setPassword("");
    setAuthError(null);
  }

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setAuthError(null);
    setSubmitting(true);
    try {
      const nextSession =
        mode === "register"
          ? await registerUser(name, email, password)
          : await loginUser(email, password);
      onAuthChange(nextSession);
      resetForm();
      setMode("closed");
    } catch (err) {
      setAuthError(err instanceof Error ? err.message : "Authentication failed");
    } finally {
      setSubmitting(false);
    }
  }

  if (session) {
    return (
      <div className="auth-bar">
        <span className="auth-user">
          Signed in as <strong>{session.user.name}</strong>
        </span>
        <button type="button" className="btn-secondary" onClick={() => onAuthChange(null)}>
          Logout
        </button>
      </div>
    );
  }

  return (
    <div className="auth-wrapper">
      <div className="auth-bar">
        <button
          type="button"
          className={mode === "login" ? "btn-primary" : "btn-secondary"}
          onClick={() => {
            resetForm();
            setMode(mode === "login" ? "closed" : "login");
          }}
        >
          Sign In
        </button>
        <button
          type="button"
          className={mode === "register" ? "btn-primary" : "btn-secondary"}
          onClick={() => {
            resetForm();
            setMode(mode === "register" ? "closed" : "register");
          }}
        >
          Register
        </button>
      </div>

      {mode !== "closed" && (
        <form className="auth-panel" onSubmit={(e) => void handleSubmit(e)} noValidate>
          <h3>{mode === "register" ? "Student Register" : "Student Sign In"}</h3>
          {authError && (
            <p className="error-msg" role="alert">
              {authError}
            </p>
          )}
          <div className="auth-fields">
            {mode === "register" && (
              <div className="field">
                <label htmlFor="auth-name">Full Name</label>
                <input
                  id="auth-name"
                  type="text"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Nguyễn Lê Tiểu Long"
                />
              </div>
            )}
            <div className="field">
              <label htmlFor="auth-email">Email</label>
              <input
                id="auth-email"
                type="email"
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
          </div>
          <div className="actions">
            <button type="submit" className="btn-primary" disabled={submitting}>
              {submitting ? "Please wait..." : mode === "register" ? "Create Account" : "Sign In"}
            </button>
            <button
              type="button"
              className="btn-secondary"
              onClick={() => {
                resetForm();
                setMode("closed");
              }}
            >
              Close
            </button>
          </div>
        </form>
      )}
    </div>
  );
}
