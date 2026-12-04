import { NextResponse } from "next/server";
import { emailProblem, normalizeEmail } from "@/lib/email-guard";
import { emailOwner } from "@/lib/resend-mail";
import { saveInquiry } from "@/lib/store";

export async function POST(request: Request) {
  const form = await request.formData();
  if (String(form.get("company_url") || "").trim()) {
    return NextResponse.json({ ok: true, message: "Got it. We'll write back." });
  }
  const name = String(form.get("name") || "").trim();
  const email = normalizeEmail(String(form.get("email") || ""));
  const company = String(form.get("company") || "").trim();
  const message = String(form.get("message") || "").trim();
  if (name.length < 2) return NextResponse.json({ error: "Add your name." }, { status: 400 });
  const problem = emailProblem(email);
  if (problem) return NextResponse.json({ error: problem }, { status: 400 });
  if (message.length < 8 || message.length > 4000) {
    return NextResponse.json({ error: "Add a short note about the sponsorship." }, { status: 400 });
  }

  try {
    const saved = await saveInquiry({ name, email, company: company || null, message });
    const mailed = await emailOwner({
      subject: `ProTh!nk sponsor inquiry from ${name}`,
      replyTo: email,
      text: `${name} <${email}>${company ? ` (${company})` : ""}\n\n${message}`,
    });
    if (mailed.error) {
      return NextResponse.json({ error: "Saved, but the email to the owner failed." }, { status: 502 });
    }
    return NextResponse.json({
      ok: true,
      stored: saved.stored,
      emailed: mailed.sent,
      message: saved.stored
        ? mailed.sent
          ? "Got it. We'll write back."
          : "Saved. Email to the owner is off until RESEND_API_KEY and OWNER_EMAIL are set."
        : "The database is not connected, so this inquiry was not stored.",
    });
  } catch (error) {
    console.error(error);
    return NextResponse.json({ error: "Could not save that inquiry." }, { status: 500 });
  }
}
