import { render } from "@react-email/render";
import { Resend } from "resend";
import { WeeklyDigest } from "../../emails/weekly-digest";
import { buildDigest } from "./digest";
import { getActiveSponsor, getCatalog } from "./store";

export function resendConfigured(): boolean {
  return Boolean(process.env.RESEND_API_KEY);
}

export function fromAddress(): string {
  const raw = process.env.RESEND_FROM_EMAIL || "newsletter@getprothink.com";
  return raw.includes("<") ? raw : `ProTh!nk <${raw}>`;
}

function client(): Resend | null {
  const key = process.env.RESEND_API_KEY;
  if (!key) return null;
  return new Resend(key);
}

export async function renderDigest(mode: "broadcast" | "test") {
  const [catalog, sponsor] = await Promise.all([getCatalog(), getActiveSponsor()]);
  const digest = buildDigest(catalog.entries, sponsor, new Date(), catalog.fx);
  const rendered = await render(WeeklyDigest({ digest, mode }));
  const html =
    mode === "broadcast"
      ? rendered.replaceAll(
          "https://getprothink.com/unsubscribe-placeholder",
          "{{{RESEND_UNSUBSCRIBE_URL}}}",
        )
      : rendered;
  return { digest, html, catalogSource: catalog.source };
}

export async function addContact(email: string): Promise<{ id: string | null; skipped: boolean; error?: string }> {
  const resend = client();
  const audienceId = process.env.RESEND_AUDIENCE_ID;
  if (!resend || !audienceId) return { id: null, skipped: true };
  const created = await resend.contacts.create({
    email,
    unsubscribed: false,
    segments: [{ id: audienceId }],
  });
  if (!created.error) return { id: created.data?.id ?? null, skipped: false };
  const message = created.error.message.toLowerCase();
  if (message.includes("already") || message.includes("exist")) {
    return { id: null, skipped: false };
  }
  return { id: null, skipped: false, error: created.error.message };
}

export async function sendTestDigest(to: string): Promise<{ id?: string; error?: string }> {
  const resend = client();
  if (!resend) return { error: "RESEND_API_KEY is not set." };
  const { digest, html } = await renderDigest("test");
  const sent = await resend.emails.send(
    {
      from: fromAddress(),
      to: [to],
      subject: `[test] ${digest.subject}`,
      html,
    },
    { idempotencyKey: `newsletter-test/${new Date().toISOString().slice(0, 13)}/${to}`.slice(0, 256) },
  );
  if (sent.error) return { error: sent.error.message };
  return { id: sent.data?.id };
}

export async function sendBroadcast(): Promise<{ id?: string; error?: string }> {
  const resend = client();
  const audienceId = process.env.RESEND_AUDIENCE_ID;
  if (!resend) return { error: "RESEND_API_KEY is not set." };
  if (!audienceId) return { error: "RESEND_AUDIENCE_ID is not set. Use the Resend segment id (audiences are now segments)." };
  const { digest, html } = await renderDigest("broadcast");
  const week = new Date().toISOString().slice(0, 10);
  const created = await resend.broadcasts.create({
    name: `ProTh!nk ${week}`,
    from: fromAddress(),
    subject: digest.subject,
    html,
    previewText: digest.preview,
    segmentId: audienceId,
    send: true,
  });
  if (created.error) return { error: created.error.message };
  return { id: created.data?.id };
}

export async function emailOwner(input: { subject: string; text: string; replyTo: string }): Promise<{ sent: boolean; error?: string }> {
  const resend = client();
  const owner = process.env.OWNER_EMAIL;
  if (!resend || !owner) return { sent: false };
  const sent = await resend.emails.send({
    from: fromAddress(),
    to: [owner],
    replyTo: input.replyTo,
    subject: input.subject,
    text: input.text,
  });
  if (sent.error) return { sent: false, error: sent.error.message };
  return { sent: true };
}
