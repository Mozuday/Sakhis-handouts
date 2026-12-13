import { NextResponse } from "next/server";

export async function POST() {
  return NextResponse.json(
    {
      success: false,
      error:
        "Direct Telegram notifications are disabled. Notifications are sent after server-side payment verification.",
    },
    { status: 410 }
  );
}