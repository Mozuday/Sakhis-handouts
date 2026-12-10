
"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { createClient } from "@/lib/supabase/client";

export default function SellerSetPasswordPage() {
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [checking, setChecking] = useState(true);
  const [saving, setSaving] = useState(false);
  const [sessionValid, setSessionValid] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState(false);

  useEffect(() => {
    async function checkSession() {
      try {
        const supabase = createClient();
        const { data, error } = await supabase.auth.getUser();

        setSessionValid(!error && !!data.user);
      } catch {
        setSessionValid(false);
      } finally {
        setChecking(false);
      }
    }

    checkSession();
  }, []);

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();

    setError("");

    if (password.length < 12) {
      setError("Your password must contain at least 12 characters.");
      return;
    }

    if (password !== confirmPassword) {
      setError("Passwords do not match.");
      return;
    }

    setSaving(true);

    try {
      const supabase = createClient();

      const { error: updateError } =
        await supabase.auth.updateUser({ password });

      if (updateError) {
        setError(updateError.message);
        return;
      }

      // End the invitation session after password setup.
      await supabase.auth.signOut();

      setSuccess(true);
      setPassword("");
      setConfirmPassword("");
    } catch (error) {
      console.error("Seller password setup error:", error);
      setError("Unable to set your password. Please try again.");
    } finally {
      setSaving(false);
    }
  }

  if (checking) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-[#faf9f6] px-6">
        <p className="text-sm text-gray-500">Verifying invitation...</p>
      </main>
    );
  }

  if (!sessionValid && !success) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-[#faf9f6] px-6 py-12">
        <div className="w-full max-w-md rounded-2xl border border-gray-200 bg-white p-8 text-center">
          <h1 className="text-2xl font-medium text-gray-900">
            Invitation unavailable
          </h1>

          <p className="mt-3 text-sm leading-6 text-gray-500">
            This invitation is invalid, expired, or has already been used.
            Please contact the administrator for assistance.
          </p>

          <Link
            href="/seller/login"
            className="mt-6 inline-block rounded-lg bg-[#c79a4a] px-6 py-3 text-sm font-medium text-white"
          >
            Go to Login
          </Link>
        </div>
      </main>
    );
  }

  return (
    <main className="flex min-h-screen items-center justify-center bg-[#faf9f6] px-6 py-12">
      <div className="w-full max-w-md rounded-2xl border border-gray-200 bg-white p-7 shadow-sm sm:p-9">
        <div className="mb-8 text-center">
          <Link href="/" className="text-2xl font-semibold text-gray-900">
            Sakhi's Handouts
          </Link>

          <p className="mt-3 text-xs uppercase tracking-[0.3em] text-[#c79a4a]">
            Seller Account Setup
          </p>
        </div>

        {success ? (
          <div className="text-center">
            <h1 className="text-2xl font-medium text-gray-900">
              Password created
            </h1>

            <p className="mt-4 text-sm leading-6 text-gray-500">
              Your password has been saved. Your seller account must be
              activated by the administrator before you can access the
              seller workspace.
            </p>

            <Link
              href="/seller/login?password=updated"
              className="mt-7 inline-block rounded-lg bg-[#c79a4a] px-6 py-3 text-sm font-medium text-white"
            >
              Continue to Login
            </Link>
          </div>
        ) : (
          <>
            <h1 className="text-2xl font-medium text-gray-900">
              Create Your Password
            </h1>

            <p className="mt-2 text-sm text-gray-500">
              Set a secure password for your seller account.
            </p>

            {error && (
              <div role="alert" className="mt-5 rounded-lg bg-red-50 p-3 text-sm text-red-700">
                {error}
              </div>
            )}

            <form onSubmit={handleSubmit} className="mt-8 space-y-5">
              <div>
                <label
                  htmlFor="password"
                  className="mb-2 block text-sm font-medium text-gray-700"
                >
                  New Password
                </label>

                <input
                  id="password"
                  type="password"
                  autoComplete="new-password"
                  required
                  minLength={12}
                  value={password}
                  onChange={(event) => setPassword(event.target.value)}
                  className="w-full rounded-lg border border-gray-200 px-4 py-3 text-sm outline-none focus:border-[#c79a4a]"
                />
              </div>

              <div>
                <label
                  htmlFor="confirmPassword"
                  className="mb-2 block text-sm font-medium text-gray-700"
                >
                  Confirm Password
                </label>

                <input
                  id="confirmPassword"
                  type="password"
                  autoComplete="new-password"
                  required
                  minLength={12}
                  value={confirmPassword}
                  onChange={(event) => setConfirmPassword(event.target.value)}
                  className="w-full rounded-lg border border-gray-200 px-4 py-3 text-sm outline-none focus:border-[#c79a4a]"
                />
              </div>

              <p className="text-xs leading-5 text-gray-500">
                Use at least 12 characters. Avoid reusing passwords from
                other accounts.
              </p>

              <button
                type="submit"
                disabled={saving}
                className="w-full rounded-lg bg-[#c79a4a] px-5 py-3 text-sm font-medium text-white transition hover:bg-[#b88a3d] disabled:cursor-not-allowed disabled:opacity-60"
              >
                {saving ? "Saving Password..." : "Set Password"}
              </button>
            </form>
          </>
        )}
      </div>
    </main>
  );
}
