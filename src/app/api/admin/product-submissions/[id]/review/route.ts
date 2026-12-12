
import { NextResponse } from "next/server";
import { requireAdmin } from "@/lib/auth/admin";
import { createAdminClient } from "@/lib/supabase/admin";
import { createSlug } from "@/lib/slug";

type ReviewAction =
  | "approve"
  | "request_changes"
  | "reject"
  | "mark_under_review";

interface ReviewBody {
  action: ReviewAction;
  approved_price?: number;
  approved_discount_price?: number | null;
  feedback?: string;
}

export async function POST(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const auth = await requireAdmin();

    if (!auth.authorized) {
      return NextResponse.json(
        { success: false, message: auth.message },
        { status: auth.status }
      );
    }

    const { id } = await context.params;
    const submissionId = Number(id);

    if (!Number.isSafeInteger(submissionId) || submissionId <= 0) {
      return NextResponse.json(
        { success: false, message: "Invalid submission ID." },
        { status: 400 }
      );
    }

    const body = (await request.json()) as ReviewBody;

    const allowedActions: ReviewAction[] = [
      "approve",
      "request_changes",
      "reject",
      "mark_under_review",
    ];

    if (!allowedActions.includes(body.action)) {
      return NextResponse.json(
        { success: false, message: "Invalid review action." },
        { status: 400 }
      );
    }

    const feedback = body.feedback?.trim() ?? null;

    if (
      ["request_changes", "reject"].includes(body.action) &&
      (!feedback || feedback.length < 5 || feedback.length > 3000)
    ) {
      return NextResponse.json(
        {
          success: false,
          message: "Please provide feedback between 5 and 3000 characters.",
        },
        { status: 400 }
      );
    }

    let approvedPrice: number | null = null;
    let approvedDiscountPrice: number | null = null;
    let slug = "";

    const adminClient = createAdminClient();

    if (body.action === "approve") {
      approvedPrice = body.approved_price ?? NaN;
      approvedDiscountPrice = body.approved_discount_price ?? 0;

      if (
        !Number.isSafeInteger(approvedPrice) ||
        approvedPrice <= 0 ||
        !Number.isSafeInteger(approvedDiscountPrice) ||
        approvedDiscountPrice < 0 ||
        approvedDiscountPrice >= approvedPrice
      ) {
        // A zero discount means no discount.
        if (
          !Number.isSafeInteger(approvedPrice) ||
          approvedPrice <= 0 ||
          approvedDiscountPrice !== 0
        ) {
          return NextResponse.json(
            {
              success: false,
              message:
                "Enter a valid customer price. The discount must be zero or less than the customer price.",
            },
            { status: 400 }
          );
        }
      }

      const { data: submission, error: submissionError } =
        await adminClient
          .from("seller_product_submissions")
          .select("name")
          .eq("id", submissionId)
          .maybeSingle();

      if (submissionError || !submission) {
        return NextResponse.json(
          { success: false, message: "Submission not found." },
          { status: 404 }
        );
      }

      slug = createSlug(submission.name);

      if (!slug) {
        return NextResponse.json(
          { success: false, message: "Unable to generate product URL." },
          { status: 400 }
        );
      }
    }

    const { data, error } = await adminClient.rpc(
      "admin_review_seller_submission",
      {
        p_submission_id: submissionId,
        p_action: body.action,
        p_approved_price: approvedPrice,
        p_approved_discount_price: approvedDiscountPrice,
        p_feedback: feedback,
        p_reviewed_by: auth.user.id,
        p_slug: slug,
      }
    );

    if (error) {
      console.error("Seller submission review failed:", error);

      return NextResponse.json(
        {
          success: false,
          message: error.message || "Unable to process this review.",
        },
        { status: 400 }
      );
    }

    return NextResponse.json({
      success: true,
      message:
        body.action === "approve"
          ? "Product approved and published successfully."
          : body.action === "request_changes"
            ? "Changes requested successfully."
            : body.action === "reject"
              ? "Submission rejected."
              : "Submission moved to under review.",
      result: data,
    });
  } catch (error) {
    console.error("Review API error:", error);

    return NextResponse.json(
      { success: false, message: "An unexpected server error occurred." },
      { status: 500 }
    );
  }
}
