
"use client";

import { useEffect, useState, type FormEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";

import { createClient } from "@/lib/supabase/client";

export default function SellerChangePasswordPage() {
  const router = useRouter();

  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [authenticated, setAuthenticated] = useState(false);
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [pendingActivation, setPendingActivation] = useState(false);

  useEffect(() => {
    let mounted = true;

    async function verifySession() {
      try {
        const supabase = createClient();
        const {
          data: { user },
          error: authError,
        } = await supabase.auth.getUser();

        if (!mounted) return;

        if (authError || !user) {
          setAuthenticated(false);
          return;
        }

        setAuthenticated(true);
      } catch {
        if (mounted) {
          setError("Unable to verify your session. Please sign in again.");
        }
      } finally {
        if (mounted) {
          setLoading(false);
        }
      }
    }

    void verifySession();

    return () => {
      mounted = false;
    };
  }, []);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    setMessage("");

    if (password.length < 12 || password.length > 128) {
      setError("Password must be between 12 and 128 characters.");
      return;
    }

    if (password !== confirmPassword) {
      setError("Passwords do not match.");
      return;
    }

    setSubmitting(true);

    try {
      const response = await fetch("/api/seller/change-password", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          password,
          confirm_password: confirmPassword,
        }),
      });

      const result = await response.json().catch(() => null);

      if (!response.ok || !result?.success) {
        setError(result?.message ?? "Unable to change your password.");
        return;
      }

      setPassword("");
      setConfirmPassword("");

      if (result.seller_status === "active") {
        setMessage("Password changed successfully. Redirecting to your dashboard...");
        router.replace("/seller/dashboard");
        router.refresh();
        return;
      }

      if (result.seller_status === "pending") {
        const supabase = createClient();
        await supabase.auth.signOut();

        setPendingActivation(true);
        setMessage(
          "Your password has been changed successfully. Your account is awaiting administrator activation."
        );
        return;
      }

      setMessage("Password changed successfully. Please contact the administrator for account access.");
    } catch {
      setError("A network error occurred. Please try again.");
    } finally {
      setSubmitting(false);
    }
  }

  if (loading) {
    return (
      <main className="flex min-h-screen items-center justify-center p-6">
        <p>Verifying your account...</p>
      </main>
    );
  }

  if (!authenticated) {
    return (
      <main className="flex min-h-screen items-center justify-center p-6">
        <div className="w-full max-w-md rounded-xl border p-6 text-center">
          <h1 className="text-xl font-semibold">Sign in required</h1>
          <p className="mt-2 text-sm text-gray-600">
            Please sign in to change your seller account password.
          </p>
          <Link
            href="/seller/login"
            className="mt-5 inline-block rounded-lg bg-black px-5 py-2.5 text-white"
          >
            Go to seller login
          </Link>
        </div>
      </main>
    );
  }

  if (pendingActivation) {
    return (
      <main className="flex min-h-screen items-center justify-center p-6">
        <div className="w-full max-w-md rounded-xl border p-6 text-center">
          <h1 className="text-xl font-semibold">Password updated</h1>
          <p className="mt-3 text-sm text-gray-600">{message}</p>
          <p className="mt-2 text-sm text-gray-600">
            You can sign in and access your dashboard after the administrator activates your account.
          </p>
          <Link
            href="/seller/login"
            className="mt-5 inline-block rounded-lg bg-black px-5 py-2.5 text-white"
          >
            Go to seller login
          </Link>
        </div>
      </main>
    );
  }

  return (
    <main className="flex min-h-screen items-center justify-center bg-gray-50 p-6">
      <div className="w-full max-w-md rounded-xl border bg-white p-6 shadow-sm">
        <h1 className="text-2xl font-semibold">Change your password</h1>

        <p className="mt-2 text-sm text-gray-600">
          Before using your seller account, replace your temporary password
          with a new password.
        </p>

        {error && (
          <div
            role="alert"
            className="mt-4 rounded-lg bg-red-50 p-3 text-sm text-red-700"
          >
            {error}
          </div>
        )}

        {message && (
          <div
            role="status"
            className="mt-4 rounded-lg bg-green-50 p-3 text-sm text-green-700"
          >
            {message}
          </div>
        )}

        <form onSubmit={handleSubmit} className="mt-6 space-y-4">
          <div>
            <label htmlFor="password" className="mb-1 block text-sm font-medium">
              New password
            </label>
            <input
              id="password"
              type={showPassword ? "text" : "password"}
              autoComplete="new-password"
              minLength={12}
              maxLength={128}
              required
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              className="w-full rounded-lg border px-3 py-2.5 outline-none focus:ring-2 focus:ring-black"
              placeholder="Enter your new password"
            />
          </div>

          <div>
            <label
              htmlFor="confirmPassword"
              className="mb-1 block text-sm font-medium"
            >
              Confirm new password
            </label>
            <input
              id="confirmPassword"
              type={showPassword ? "text" : "password"}
              autoComplete="new-password"
              minLength={12}
              maxLength={128}
              required
              value={confirmPassword}
              onChange={(event) => setConfirmPassword(event.target.value)}
              className="w-full rounded-lg border px-3 py-2.5 outline-none focus:ring-2 focus:ring-black"
              placeholder="Confirm your new password"
            />
          </div>

          <label className="flex items-center gap-2 text-sm text-gray-600">
            <input
              type="checkbox"
              checked={showPassword}
              onChange={(event) => setShowPassword(event.target.checked)}
            />
            Show password
          </label>

          <p className="text-xs text-gray-500">
            Use between 12 and 128 characters. Choose a strong password you
            have not used elsewhere.
          </p>

          <button
            type="submit"
            disabled={submitting}
            className="w-full rounded-lg bg-black px-4 py-3 font-medium text-white disabled:cursor-not-allowed disabled:opacity-60"
          >
            {submitting ? "Updating password..." : "Update password"}
          </button>
        </form>
      </div>
    </main>
  );
}
