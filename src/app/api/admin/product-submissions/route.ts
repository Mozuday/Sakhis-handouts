
import { NextResponse } from "next/server";
import { requireAdmin } from "@/lib/auth/admin";
import { createAdminClient } from "@/lib/supabase/admin";

export async function GET() {
  try {
    const auth = await requireAdmin();

    if (!auth.authorized) {
      return NextResponse.json(
        { success: false, message: auth.message },
        { status: auth.status }
      );
    }

    const supabase = createAdminClient();

    const { data: submissions, error } = await supabase
      .from("seller_product_submissions")
      .select("*")
      .order("submitted_at", { ascending: false });

    if (error) {
      console.error("Admin submissions fetch error:", error);
      return NextResponse.json(
        { success: false, message: "Unable to load submissions." },
        { status: 500 }
      );
    }

    const sellerIds = [
      ...new Set((submissions ?? []).map((item) => item.seller_id)),
    ];

    let sellersById: Record<
      number,
      { business_name: string; contact_name: string; email: string }
    > = {};

    if (sellerIds.length > 0) {
      const { data: sellers, error: sellersError } = await supabase
        .from("sellers")
        .select("id, business_name, contact_name, email")
        .in("id", sellerIds);

      if (sellersError) {
        console.error("Admin seller lookup error:", sellersError);
        return NextResponse.json(
          { success: false, message: "Unable to load seller information." },
          { status: 500 }
        );
      }

      sellersById = Object.fromEntries(
        (sellers ?? []).map((seller) => [
          seller.id,
          {
            business_name: seller.business_name,
            contact_name: seller.contact_name,
            email: seller.email,
          },
        ])
      );
    }

    const enrichedSubmissions = (submissions ?? []).map((submission) => ({
      ...submission,
      seller: sellersById[submission.seller_id] ?? null,
    }));

    return NextResponse.json({
      success: true,
      submissions: enrichedSubmissions,
    });
  } catch (error) {
    console.error("Admin submissions API error:", error);
    return NextResponse.json(
      { success: false, message: "An unexpected server error occurred." },
      { status: 500 }
    );
  }
}
