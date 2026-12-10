
"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";

export default function Login() {
  const router = useRouter();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const [showReset, setShowReset] = useState(false);
  const [resetLoading, setResetLoading] = useState(false);
  const [resetMessage, setResetMessage] = useState("");
  const [resetError, setResetError] = useState("");

  async function login(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();

    if (loading) return;

    setLoading(true);
    setError("");

    try {
      const res = await fetch("/api/admin/login", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ email, password }),
      });

      const data = await res.json();

      if (!res.ok || !data.success) {
        setError(data.message || "Login failed.");
        return;
      }

      router.replace("/admin");
      router.refresh();
    } catch (error) {
      console.error("Login error:", error);
      setError("Unable to connect. Please try again.");
    } finally {
      setLoading(false);
    }
  }

  async function requestPasswordReset(
    e: React.FormEvent<HTMLFormElement>
  ) {
    e.preventDefault();

    if (resetLoading) return;

    setResetLoading(true);
    setResetMessage("");
    setResetError("");

    try {
      const supabase = createClient();

      const { error } = await supabase.auth.resetPasswordForEmail(
        email.trim(),
        {
          redirectTo: `${window.location.origin}/auth/reset-password`,
        }
      );

      if (error) {
        setResetError(error.message);
        return;
      }

      setResetMessage(
        "If an account exists for this email, a password recovery link has been sent. Check your inbox."
      );
    } catch (error) {
      console.error("Password recovery request failed:", error);
      setResetError("Unable to send the recovery email. Please try again.");
    } finally {
      setResetLoading(false);
    }
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-[#faf7f2] px-4">
      <div className="w-full max-w-md rounded-[32px] border bg-white p-8">
        <h1 className="mb-2 text-3xl">Admin Login</h1>

        <p className="mb-6 text-sm text-gray-500">
          Sign in using your administrator account.
        </p>

        <label className="mb-2 block text-sm font-medium">
          Email
        </label>

        <input
          type="email"
          placeholder="Email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          autoComplete="username"
          required
          className="mb-4 w-full rounded-xl border p-4"
        />

        {!showReset ? (
          <>
            <form onSubmit={login}>
              <label className="mb-2 block text-sm font-medium">
                Password
              </label>

              <input
                type="password"
                placeholder="Password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                autoComplete="current-password"
                required
                className="w-full rounded-xl border p-4"
              />

              {error && (
                <p className="mt-4 text-sm text-red-600" role="alert">
                  {error}
                </p>
              )}

              <button
                type="submit"
                disabled={loading}
                className="mt-5 w-full rounded-full bg-black py-4 text-white disabled:opacity-50"
              >
                {loading ? "Checking..." : "Login"}
              </button>
            </form>

            <button
              type="button"
              onClick={() => {
                setShowReset(true);
                setError("");
                setResetMessage("");
                setResetError("");
              }}
              className="mt-5 w-full text-center text-sm text-gray-600 underline"
            >
              Forgot password?
            </button>
          </>
        ) : (
          <form onSubmit={requestPasswordReset}>
            <p className="mb-4 text-sm text-gray-600">
              Enter your administrator email address. We will send a
              password recovery link if an account exists.
            </p>

            {resetMessage && (
              <p className="mb-4 text-sm text-green-700" role="status">
                {resetMessage}
              </p>
            )}

            {resetError && (
              <p className="mb-4 text-sm text-red-600" role="alert">
                {resetError}
              </p>
            )}

            <button
              type="submit"
              disabled={resetLoading || !email.trim()}
              className="w-full rounded-full bg-black py-4 text-white disabled:opacity-50"
            >
              {resetLoading ? "Sending..." : "Send Recovery Link"}
            </button>

            <button
              type="button"
              onClick={() => {
                setShowReset(false);
                setResetMessage("");
                setResetError("");
              }}
              className="mt-4 w-full text-center text-sm text-gray-600 underline"
            >
              Back to Login
            </button>
          </form>
        )}
      </div>
    </div>
  );
}
