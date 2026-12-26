
"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";

export default function SellerLoginPage() {
  const router = useRouter();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [resetLoading, setResetLoading] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  const [showReset, setShowReset] = useState(false);

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);

    if (params.get("error") === "account_inactive") {
      setError(
        "Your seller account is awaiting activation or has been suspended. Please contact the administrator."
      );
    } else if (params.get("error") === "access_denied") {
      setError("This account does not have seller permissions.");
    } else if (params.get("error") === "invite") {
      setError(
        "Your invitation link is invalid or expired. Please use password recovery or contact the administrator."
      );
    }

    if (params.get("password") === "updated") {
  setNotice(
    "Your password has been created. You can sign in once your seller account is activated."
  );
} else if (params.get("password") === "reset") {
  setNotice("Your password has been reset. You can now sign in.");
}
  }, []);

  async function handleLogin(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (loading) return;

    setError("");
    setNotice("");
    setLoading(true);

    try {
      const supabase = createClient();

      const { error: loginError } =
        await supabase.auth.signInWithPassword({
          email: email.trim().toLowerCase(),
          password,
        });

      if (loginError) {
        setError("Invalid email address or password.");
        return;
      }

      router.replace("/seller/dashboard");
      router.refresh();
    } catch (error) {
      console.error("Seller login error:", error);
      setError("Unable to sign in. Please try again.");
    } finally {
      setLoading(false);
    }
  }

  async function handlePasswordReset(
    event: React.FormEvent<HTMLFormElement>
  ) {
    event.preventDefault();

    const normalizedEmail = email.trim().toLowerCase();

    setError("");
    setNotice("");

    if (!normalizedEmail) {
      setError("Enter your registered email address first.");
      return;
    }

    if (resetLoading) return;

    setResetLoading(true);

    try {
      const supabase = createClient();

     const redirectTo =
        `${window.location.origin}/auth/callback?next=%2Fseller%2Freset-password`;

      const { error: resetError } =
        await supabase.auth.resetPasswordForEmail(normalizedEmail, {
          redirectTo,
        });

      if (resetError) {
        console.error("Seller password recovery error:", resetError);
        setError(
          "Unable to send the recovery email. Please try again or contact the administrator."
        );
        return;
      }

      setNotice(
        "If an account exists for this email, a password recovery link has been sent. Check your inbox and spam folder."
      );
    } catch (error) {
      console.error("Seller password recovery error:", error);
      setError("Unable to process your request. Please try again.");
    } finally {
      setResetLoading(false);
    }
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-[#faf7f2] px-4">
      <div className="w-full max-w-md rounded-[32px] border bg-white p-8">
        <h1 className="mb-2 text-3xl">
          {showReset ? "Seller Password Recovery" : "Seller Login"}
        </h1>

        <p className="mb-6 text-sm text-gray-500">
          {showReset
            ? "Enter your registered seller email address to receive a password recovery link."
            : "Sign in using your registered seller account."}
        </p>

        {!showReset ? (
          <>
            <form onSubmit={handleLogin}>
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

              {notice && (
                <p className="mt-4 text-sm text-green-700" role="status">
                  {notice}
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
                setNotice("");
              }}
              className="mt-5 w-full text-center text-sm text-gray-600 underline"
            >
              Forgot password?
            </button>
          </>
        ) : (
          <form onSubmit={handlePasswordReset}>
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

            {notice && (
              <p className="mb-4 text-sm text-green-700" role="status">
                {notice}
              </p>
            )}

            {error && (
              <p className="mb-4 text-sm text-red-600" role="alert">
                {error}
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
                setError("");
                setNotice("");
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
