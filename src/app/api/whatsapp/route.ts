import { NextRequest, NextResponse } from "next/server";
export async function GET(req: NextRequest) {
  const token = req.nextUrl.searchParams.get("hub.verify_token");
  const challenge = req.nextUrl.searchParams.get("hub.challenge");
  if (token === process.env.WHATSAPP_VERIFY_TOKEN) return new NextResponse(challenge);
  return new NextResponse("forbidden", { status: 403 });
}
export async function POST(req: NextRequest) {
  const body = await req.json().catch(() => ({}));
  // STOP handling: mark do_not_contact (DB wiring in Phase 4)
  return NextResponse.json({ received: true, body });
}
