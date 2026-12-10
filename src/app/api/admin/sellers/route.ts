
import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";

import { requireAdmin } from "@/lib/auth/admin";
import { createAdminClient } from "@/lib/supabase/admin";

export async function GET() {
  const auth = await requireAdmin();

  if (!auth.authorized) {
    return NextResponse.json(
      { success: false, message: auth.message },
      { status: auth.status }
    );
  }

  try {
    const supabase = createAdminClient();

    const [{ data: sellers, error: sellersError }, { data: products, error: productsError }] =
      await Promise.all([
        supabase
          .from("sellers")
          .select(
            "id, user_id, business_name, contact_name, email, phone, address, status, is_platform, invited_at, activated_at, created_at"
          )
          .order("created_at", { ascending: false }),

        supabase
          .from("products")
          .select("seller_id"),
      ]);

    if (sellersError || productsError) {
      console.error("Admin seller listing error:", sellersError || productsError);

      return NextResponse.json(
        { success: false, message: "Unable to load sellers." },
        { status: 500 }
      );
    }

    const productCounts = new Map<number, number>();

    for (const product of products ?? []) {
      productCounts.set(
        product.seller_id,
        (productCounts.get(product.seller_id) ?? 0) + 1
      );
    }

    const result = (sellers ?? []).map((seller) => ({
      ...seller,
      product_count: productCounts.get(seller.id) ?? 0,
    }));

    return NextResponse.json({
      success: true,
      sellers: result,
    });
  } catch (error) {
    console.error("Admin seller listing error:", error);

    return NextResponse.json(
      { success: false, message: "Unable to load sellers." },
      { status: 500 }
    );
  }
}

const createSellerSchema = z
  .object({
    business_name: z.string().trim().min(2).max(150),
    contact_name: z.string().trim().min(2).max(150),
    email: z.string().trim().email().max(254),
    phone: z.string().trim().max(30).optional().default(""),
    address: z.string().trim().max(500).optional().default(""),
    password: z.string().min(12).max(128),
    confirm_password: z.string().min(12).max(128),
  })
  .strict()
  .refine((data) => data.password === data.confirm_password, {
    message: "Passwords do not match.",
    path: ["confirm_password"],
  });

export async function POST(request: NextRequest) {
  const auth = await requireAdmin();

  if (!auth.authorized) {
    return NextResponse.json(
      { success: false, message: auth.message },
      { status: auth.status }
    );
  }

  const body = await request.json().catch(() => null);
  const validation = createSellerSchema.safeParse(body);

  if (!validation.success) {
    return NextResponse.json(
      {
        success: false,
        message: validation.error.issues[0]?.message ?? "Invalid input.",
      },
      { status: 400 }
    );
  }

  const {
    business_name,
    contact_name,
    email,
    phone,
    address,
    password,
  } = validation.data;

  const normalizedEmail = email.toLowerCase();

  const supabase = createAdminClient();

  let createdUserId: string | null = null;
  let createdSellerId: number | null = null;

  // Compensating cleanup for partially completed account creation.
  async function rollbackCreation() {
    let cleanupFailed = false;

    if (createdSellerId !== null) {
      const { error } = await supabase
        .from("sellers")
        .delete()
        .eq("id", createdSellerId);

      if (error) {
        console.error("Seller rollback failed:", error);
        cleanupFailed = true;
      } else {
        createdSellerId = null;
      }
    }

    // Delete the Auth user only after the seller profile is removed.
    if (createdUserId && createdSellerId === null) {
      const { error } = await supabase.auth.admin.deleteUser(
        createdUserId
      );

      if (error) {
        console.error("Auth user rollback failed:", error);
        cleanupFailed = true;
      } else {
        createdUserId = null;
      }
    }

    return !cleanupFailed;
  }

  try {
    // 1. Create the Supabase Auth account.
    const { data: authData, error: authError } =
      await supabase.auth.admin.createUser({
        email: normalizedEmail,
        password,
        email_confirm: true,
      });

    if (authError || !authData.user) {
      console.error("Seller Auth account creation failed:", authError);

      const isDuplicate =
        authError?.message.toLowerCase().includes("already") ||
        authError?.message.toLowerCase().includes("registered");

      return NextResponse.json(
        {
          success: false,
          message: isDuplicate
            ? "An Auth account with this email may already exist. Check existing accounts before proceeding."
            : "Unable to create the seller login account. Please check the email and try again.",
        },
        { status: isDuplicate ? 409 : 400 }
      );
    }

    createdUserId = authData.user.id;

    // 2. Create the seller profile.
    const { data: seller, error: sellerError } = await supabase
      .from("sellers")
      .insert({
        user_id: createdUserId,
        business_name,
        contact_name,
        email: normalizedEmail,
        phone: phone || null,
        address: address || null,
        status: "pending",
        is_platform: false,
        must_change_password: true,
      })
      .select(
        "id, user_id, business_name, contact_name, email, phone, address, status, must_change_password, created_at"
      )
      .single();

    if (sellerError || !seller) {
      console.error("Seller profile creation failed:", sellerError);

      const rollbackSucceeded = await rollbackCreation();

      return NextResponse.json(
        {
          success: false,
          message: rollbackSucceeded
            ? "Seller profile could not be created. The temporary Auth account was cleaned up."
            : "Seller profile creation failed and automatic cleanup was incomplete. Check Supabase Auth and the sellers table before retrying.",
        },
        { status: 500 }
      );
    }

    createdSellerId = seller.id;

    // 3. Assign the seller role.
    const { error: roleError } = await supabase
      .from("user_roles")
      .insert({
        user_id: createdUserId,
        role: "seller",
      });

    if (roleError) {
      console.error("Seller role assignment failed:", roleError);

      const rollbackSucceeded = await rollbackCreation();

      return NextResponse.json(
        {
          success: false,
          message: rollbackSucceeded
            ? "Seller permissions could not be assigned. The incomplete account was cleaned up."
            : "Seller permission assignment failed and automatic cleanup was incomplete. Check the seller record and Auth account before retrying.",
        },
        { status: 500 }
      );
    }

    // 4. Successful creation.
    // Never return or log the initial password.
    return NextResponse.json(
      {
        success: true,
        message:
          "Seller account created successfully. The seller is pending activation and must change their password on first login.",
        seller: {
          id: seller.id,
          business_name: seller.business_name,
          contact_name: seller.contact_name,
          email: seller.email,
          phone: seller.phone,
          address: seller.address,
          status: seller.status,
          must_change_password: seller.must_change_password,
          created_at: seller.created_at,
        },
      },
      { status: 201 }
    );
  } catch (error) {
    console.error("Seller creation endpoint error:", error);

    const rollbackSucceeded = await rollbackCreation();

    return NextResponse.json(
      {
        success: false,
        message: rollbackSucceeded
          ? "Unable to complete seller creation. Any incomplete account was cleaned up."
          : "Seller creation failed and automatic cleanup was incomplete. Check Supabase before retrying.",
      },
      { status: 500 }
    );
  }
}