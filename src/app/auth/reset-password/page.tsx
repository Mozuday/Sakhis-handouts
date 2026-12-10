
"use client";

import { useEffect, useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";

type PageStatus = "checking" | "ready" | "invalid";

export default function ResetPasswordPage() {
  const router = useRouter();

  const [status, setStatus] = useState<PageStatus>("checking");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  useEffect(() => {
    const supabase = createClient();
    let active = true;

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((event, session) => {
      if (!active) return;

      if (
        session &&
        (event === "PASSWORD_RECOVERY" || event === "SIGNED_IN")
      ) {
        setStatus("ready");
      }
    });

    async function initializeRecovery() {
      try {
        // Support PKCE recovery links containing ?code=...
        const code = new URLSearchParams(
          window.location.search
        ).get("code");

        if (code) {
          const { error: exchangeError } =
            await supabase.auth.exchangeCodeForSession(code);

          if (exchangeError) {
            throw exchangeError;
          }
        }

        // Also supports implicit-flow links containing
        // #access_token=...&type=recovery.
        const {
          data: { session },
          error: sessionError,
        } = await supabase.auth.getSession();

        if (sessionError || !session) {
          throw sessionError || new Error("Recovery session not found.");
        }

        if (!active) return;

        setStatus("ready");

        // Remove authentication credentials from the visible URL.
        window.history.replaceState(
          {},
          document.title,
          window.location.pathname
        );
      } catch (error) {
        console.error("Recovery session initialization failed:", error);

        if (active) {
          setStatus("invalid");
        }
      }
    }

    initializeRecovery();

    return () => {
      active = false;
      subscription.unsubscribe();
    };
  }, []);

  async function updatePassword(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();

    if (loading) return;

    setError("");
    setSuccess("");

    if (password.length < 12) {
      setError("Password must contain at least 12 characters.");
      return;
    }

    if (password.length > 128) {
      setError("Password must not exceed 128 characters.");
      return;
    }

    if (password !== confirmPassword) {
      setError("Passwords do not match.");
      return;
    }

    setLoading(true);

    try {
      const supabase = createClient();

      const { error: updateError } = await supabase.auth.updateUser({
        password,
      });

      if (updateError) {
        throw updateError;
      }

      setSuccess(
        "Your password has been updated. Signing you out of existing sessions..."
      );

      // Revoke existing sessions, including the exposed recovery session.
      const { error: signOutError } = await supabase.auth.signOut({
        scope: "global",
      });

      if (signOutError) {
        console.error("Global sign-out failed:", signOutError);
      }

      router.replace("/admin/login?password=updated");
      router.refresh();
    } catch (error) {
      console.error("Password update failed:", error);

      setError(
        error instanceof Error
          ? error.message
          : "Unable to update your password. Request a fresh recovery link."
      );
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-[#faf7f2] px-4">
      <div className="w-full max-w-md rounded-[32px] border bg-white p-8">
        <h1 className="mb-2 text-3xl">Reset Password</h1>

        {status === "checking" && (
          <p className="mt-5 text-sm text-gray-600">
            Verifying your password recovery link...
          </p>
        )}

        {status === "invalid" && (
          <>
            <p className="mt-5 text-sm text-red-600" role="alert">
              This recovery link is invalid, expired, or has already been
              used.
            </p>

            <button
              type="button"
              onClick={() => router.replace("/admin/login")}
              className="mt-6 w-full rounded-full bg-black py-4 text-white"
            >
              Return to Admin Login
            </button>
          </>
        )}

        {status === "ready" && (
          <>
            <p className="mb-6 mt-3 text-sm text-gray-500">
              Choose a new administrator password.
            </p>

            <form onSubmit={updatePassword}>
              <label className="mb-2 block text-sm font-medium">
                New Password
              </label>

              <input
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                autoComplete="new-password"
                minLength={12}
                maxLength={128}
                required
                className="mb-4 w-full rounded-xl border p-4"
                placeholder="At least 12 characters"
              />

              <label className="mb-2 block text-sm font-medium">
                Confirm New Password
              </label>

              <input
                type="password"
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                autoComplete="new-password"
                minLength={12}
                maxLength={128}
                required
                className="w-full rounded-xl border p-4"
                placeholder="Confirm your password"
              />

              {error && (
                <p className="mt-4 text-sm text-red-600" role="alert">
                  {error}
                </p>
              )}

              {success && (
                <p className="mt-4 text-sm text-green-700" role="status">
                  {success}
                </p>
              )}

              <button
                type="submit"
                disabled={loading}
                className="mt-6 w-full rounded-full bg-black py-4 text-white disabled:opacity-50"
              >
                {loading ? "Updating..." : "Update Password"}
              </button>
            </form>
          </>
        )}
      </div>
    </div>
  );
}
