import React, { useState } from "react";
import { ArrowRight, Eye, EyeOff } from "lucide-react";
import { Logo } from "./common.jsx";
import WorkspaceBackdrop from "../layout/WorkspaceBackdrop.jsx";
import { request } from "../api.js";

export default function Auth({ onLogin, message }) {
  const [signup, setSignup] = useState(false);
  const [visible, setVisible] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(message);
  async function submit(event) {
    event.preventDefault();
    if (busy) return;
    setBusy(true);
    setError("");
    try {
      const values = Object.fromEntries(new FormData(event.currentTarget));
      onLogin(await request(signup ? "signup" : "login", values));
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }
  return (
    <main className="auth-screen">
      <WorkspaceBackdrop />
      <div className="auth-brand">
        <Logo />
      </div>
      <section className="auth-layout">
        <form className="auth-card panel" onSubmit={submit}>
          <div className="workspace-label">
            <i /> Trade operations
          </div>
          <h1>{signup ? "Create account" : "Welcome back"}</h1>
          <p>
            {signup
              ? "Start with 1,000 sample trades in your own workspace."
              : "Sign in to your reconciliation workspace."}
          </p>
          {signup && (
            <label>
              Full name
              <input name="name" autoComplete="name" placeholder="Your name" required maxLength={80} />
            </label>
          )}
          <label>
            Email address
            <input
              type="email"
              name="email"
              autoComplete="email"
              placeholder="you@company.com"
              required
              maxLength={254}
            />
          </label>
          <label>
            Password
            <div className="password-box">
              <input
                name="password"
                type={visible ? "text" : "password"}
                autoComplete={signup ? "new-password" : "current-password"}
                required
                minLength={8}
                maxLength={128}
                placeholder={signup ? "At least 8 characters" : "Enter your password"}
              />
              <button
                type="button"
                className="icon-btn"
                aria-label={visible ? "Hide password" : "Show password"}
                onClick={() => setVisible(!visible)}
              >
                {visible ? <EyeOff size={17} /> : <Eye size={17} />}
              </button>
            </div>
          </label>
          {error && (
            <p className="form-error" role="alert">
              {error}
            </p>
          )}
          <button className="btn primary" disabled={busy}>
            {busy ? "Please wait…" : signup ? "Create account" : "Sign in"} <ArrowRight size={17} />
          </button>
          <div className="auth-switch">
            {signup ? "Already have an account?" : "New to TradeVeriqo?"}{" "}
            <button
              type="button"
              disabled={busy}
              onClick={() => {
                setSignup(!signup);
                setError("");
                setVisible(false);
              }}
            >
              {signup ? "Sign in" : "Sign up"}
            </button>
          </div>
        </form>
      </section>
    </main>
  );
}
