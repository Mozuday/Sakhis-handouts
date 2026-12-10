
"use client";

import Link from "next/link";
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
    }
  }, []);

  async function handleLogin(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();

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

  async function handlePasswordReset() {
    const normalizedEmail = email.trim().toLowerCase();

    setError("");
    setNotice("");

    if (!normalizedEmail) {
      setError("Enter your registered email address first.");
      return;
    }

    setResetLoading(true);

    try {
      const supabase = createClient();

      const redirectTo =
        `${window.location.origin}/auth/callback?next=%2Fseller%2Fset-password`;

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
    <main className="flex min-h-screen items-center justify-center bg-[#faf9f6] px-6 py-12">
      <div className="w-full max-w-md">
        <div className="mb-8 text-center">
          <Link
            href="/"
            className="text-2xl font-semibold tracking-wide text-gray-900"
          >
            Sakhi's Handouts
          </Link>

          <p className="mt-3 text-xs uppercase tracking-[0.3em] text-[#c79a4a]">
            Seller Portal
          </p>
        </div>

        <div className="rounded-2xl border border-gray-200 bg-white p-7 shadow-sm sm:p-9">
          <h1 className="text-2xl font-medium text-gray-900">
            Welcome Back
          </h1>

          <p className="mt-2 text-sm text-gray-500">
            Sign in to manage your products and inventory.
          </p>

          {error && (
            <div
              role="alert"
              className="mt-5 rounded-lg bg-red-50 p-3 text-sm text-red-700"
            >
              {error}
            </div>
          )}

          {notice && (
            <div
              role="status"
              className="mt-5 rounded-lg bg-green-50 p-3 text-sm text-green-700"
            >
              {notice}
            </div>
          )}

          <form onSubmit={handleLogin} className="mt-8 space-y-5">
            <div>
              <label
                htmlFor="email"
                className="mb-2 block text-sm font-medium text-gray-700"
              >
                Email Address
              </label>

              <input
                id="email"
                name="email"
                type="email"
                autoComplete="email"
                required
                value={email}
                onChange={(event) => setEmail(event.target.value)}
                placeholder="Enter your registered email"
                className="w-full rounded-lg border border-gray-200 px-4 py-3 text-sm outline-none focus:border-[#c79a4a]"
              />
            </div>

            <div>
              <div className="mb-2 flex items-center justify-between">
                <label
                  htmlFor="password"
                  className="block text-sm font-medium text-gray-700"
                >
                  Password
                </label>

                <button
                  type="button"
                  onClick={handlePasswordReset}
                  disabled={resetLoading || loading}
                  className="text-xs font-medium text-[#b88a3d] hover:underline disabled:opacity-50"
                >
                  {resetLoading ? "Sending..." : "Forgot Password?"}
                </button>
              </div>

              <input
                id="password"
                name="password"
                type="password"
                autoComplete="current-password"
                required
                value={password}
                onChange={(event) => setPassword(event.target.value)}
                placeholder="Enter your password"
                className="w-full rounded-lg border border-gray-200 px-4 py-3 text-sm outline-none focus:border-[#c79a4a]"
              />
            </div>

            <button
              type="submit"
              disabled={loading || resetLoading}
              className="w-full rounded-lg bg-[#c79a4a] px-5 py-3 text-sm font-medium text-white transition hover:bg-[#b88a3d] disabled:cursor-not-allowed disabled:opacity-60"
            >
              {loading ? "Signing in..." : "Login"}
            </button>
          </form>

          <p className="mt-6 text-center text-xs leading-5 text-gray-400">
            Seller accounts are created by the platform administrator.
            Public seller registration is not available.
          </p>
        </div>

        <p className="mt-6 text-center text-sm text-gray-500">
          <Link href="/" className="hover:text-gray-900">
            ← Return to Store
          </Link>
        </p>
      </div>
    </main>
  );
}
