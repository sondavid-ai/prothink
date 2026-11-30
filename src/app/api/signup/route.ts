import { NextResponse } from "next/server";
import { emailProblem, normalizeEmail } from "@/lib/email-guard";
import { addContact } from "@/lib/resend-mail";
import { saveSignup } from "@/lib/store";

export async function POST(request: Request) {
  const form = await request.formData();
  if (String(form.get("company_url") || "").trim()) {
    return NextResponse.json({ ok: true, message: "You're on the list." });
  }
  const email = normalizeEmail(String(form.get("email") || ""));
  const problem = emailProblem(email);
  if (problem) return NextResponse.json({ error: problem }, { status: 400 });

  try {
    const contact = await addContact(email);
    if (contact.error) {
      return NextResponse.json({ error: "Could not add that address to the list." }, { status: 502 });
    }
    const searchQuery = String(form.get("search_query") || "").trim();
    const saved = await saveSignup(email, contact.id, searchQuery || null);
    if (!contact.skipped) {
      return NextResponse.json({
        ok: true,
        message: saved.stored ? "You're on the list." : "You're on the Resend list.",
      });
    }
    if (saved.stored) {
      return NextResponse.json({
        ok: true,
        message: "Saved. Resend is not configured, so this address is not on the audience yet.",
      });
    }
    return NextResponse.json({
      ok: true,
      message: "Email isn't connected in this environment, so this address was not added to the newsletter.",
    });
  } catch (error) {
    console.error(error);
    return NextResponse.json({ error: "Could not save that signup." }, { status: 500 });
  }
}
