
import { NextRequest, NextResponse } from "next/server";

import { requireAdmin } from "@/lib/auth/admin";
import { createAdminClient } from "@/lib/supabase/admin";

type RouteContext = {
  params: Promise<{ id: string }>;
};

export async function POST(
  _request: NextRequest,
  context: RouteContext
) {
  const auth = await requireAdmin();

  if (!auth.authorized) {
    return NextResponse.json(
      { success: false, message: auth.message },
      { status: auth.status }
    );
  }

  const { id } = await context.params;
  const sellerId = Number(id);

  if (!Number.isSafeInteger(sellerId) || sellerId <= 0) {
    return NextResponse.json(
      { success: false, message: "Invalid seller ID." },
      { status: 400 }
    );
  }

  const siteUrlValue = process.env.SITE_URL;

  if (!siteUrlValue) {
    return NextResponse.json(
      { success: false, message: "Site URL is not configured." },
      { status: 500 }
    );
  }

  let siteUrl: URL;

  try {
    siteUrl = new URL(siteUrlValue);

    if (
      siteUrl.pathname !== "/" ||
      siteUrl.search ||
      siteUrl.hash ||
      !["https:", "http:"].includes(siteUrl.protocol) ||
      (siteUrl.protocol === "http:" &&
        !["localhost", "127.0.0.1"].includes(siteUrl.hostname))
    ) {
      throw new Error("Invalid site URL.");
    }
  } catch {
    return NextResponse.json(
      { success: false, message: "Invalid site URL configuration." },
      { status: 500 }
    );
  }

  try {
    const supabase = createAdminClient();

    const { data: seller, error: sellerError } = await supabase
      .from("sellers")
      .select("id, user_id, email, business_name, status, is_platform")
      .eq("id", sellerId)
      .maybeSingle();

    if (sellerError) {
      console.error("Seller lookup failed:", sellerError);

      return NextResponse.json(
        { success: false, message: "Unable to load seller." },
        { status: 500 }
      );
    }

    if (!seller || seller.is_platform) {
      return NextResponse.json(
        { success: false, message: "Seller not found." },
        { status: 404 }
      );
    }

    if (seller.status !== "pending") {
      return NextResponse.json(
        {
          success: false,
          message: "Only pending sellers can receive an invitation.",
        },
        { status: 409 }
      );
    }

    let userId = seller.user_id;

    // If the Auth account is already linked, do not send another invitation.
    if (!userId) {
      const callbackUrl = new URL(
        "/auth/callback?next=%2Fseller%2Fset-password",
        siteUrl
      ).toString();

      const { data: invitation, error: invitationError } =
        await supabase.auth.admin.inviteUserByEmail(seller.email, {
          redirectTo: callbackUrl,
        });

      if (invitationError || !invitation.user) {
        console.error("Seller invitation failed:", invitationError);

        return NextResponse.json(
          {
            success: false,
            message:
              "Invitation could not be sent. The seller profile remains saved. Check the email address and Supabase Auth configuration before retrying.",
          },
          { status: 502 }
        );
      }

      userId = invitation.user.id;

      // Link the Auth account immediately after invitation.
      const { data: linkedSeller, error: linkError } = await supabase
        .from("sellers")
        .update({
          user_id: userId,
          invited_at: new Date().toISOString(),
        })
        .eq("id", sellerId)
        .is("user_id", null)
        .select("id")
        .maybeSingle();

      if (linkError || !linkedSeller) {
        // Check whether this same Auth user was linked despite a response error.
        const { data: currentSeller } = await supabase
          .from("sellers")
          .select("user_id")
          .eq("id", sellerId)
          .maybeSingle();

        if (currentSeller?.user_id !== userId) {
          console.error("Seller Auth linking failed:", linkError);

          return NextResponse.json(
            {
              success: false,
              message:
                "The invitation may have been sent, but the Auth account could not be linked. Do not send another invitation until this seller record has been checked.",
            },
            { status: 500 }
          );
        }
      }
    }

    // Upsert makes role assignment safe to retry without duplicating the role.
    const { error: roleError } = await supabase
      .from("user_roles")
      .upsert(
        {
          user_id: userId,
          role: "seller",
        },
        {
          onConflict: "user_id,role",
          ignoreDuplicates: true,
        }
      );

    if (roleError) {
      console.error("Seller role assignment failed:", roleError);

      return NextResponse.json(
        {
          success: false,
          message:
            "The invitation account is linked, but seller permissions could not be assigned. Retry this operation; it will not send another invitation.",
        },
        { status: 500 }
      );
    }

    return NextResponse.json({
      success: true,
      message: seller.user_id
        ? "Seller account is linked and seller permissions are ready. No new invitation was sent."
        : "Invitation sent and seller account linked successfully.",
      invited: !seller.user_id,
      seller_id: sellerId,
    });
  } catch (error) {
    console.error("Seller invitation endpoint error:", error);

    return NextResponse.json(
      { success: false, message: "Unable to process seller invitation." },
      { status: 500 }
    );
  }
}
