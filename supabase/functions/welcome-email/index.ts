// Sends a welcome email when a new account is created and its email is verified
// (Google, LinkedIn and other social sign-ins are verified immediately).
// Email sign-ups get the "Confirm signup" email from Supabase Auth instead.
// Triggered by a Database Webhook on INSERT into public.profiles.
import { createClient } from "jsr:@supabase/supabase-js@2";

const esc = (s: string) =>
  s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

Deno.serve(async (req) => {
  if (req.headers.get("x-webhook-secret") !== Deno.env.get("WEBHOOK_SECRET")) {
    return new Response("forbidden", { status: 403 });
  }
  const payload = await req.json().catch(() => null);
  const record = payload?.record;
  if (!record?.id) return new Response("no record", { status: 400 });

  const admin = createClient(
    Deno.env.get("SUPABASE_URL")!,
    Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!,
  );
  const { data, error } = await admin.auth.admin.getUserById(record.id);
  if (error || !data?.user?.email) return new Response("no user", { status: 200 });
  const user = data.user;
  if (!user.email_confirmed_at) return new Response("not verified yet, skipped", { status: 200 });

  const first = String(record.full_name || user.user_metadata?.name || "").trim().split(" ")[0];
  const site = "https://simplitechacademy.com/#account";
  const hello = first ? `Hi ${esc(first)},` : "Hi,";
  const html = `<div style="font-family:Arial,Helvetica,sans-serif;max-width:520px;margin:0 auto;color:#2F4A66;line-height:1.55">
<h2 style="margin:0 0 12px">Welcome to Simplitech Academy</h2>
<p>${hello}</p>
<p>Your account is ready. You can now log in to see your courses, invoices and messages.</p>
<p><a href="${site}" style="display:inline-block;padding:12px 22px;border-radius:10px;background:#3CCBB8;color:#0B2239;text-decoration:none;font-weight:bold">Open my account</a></p>
<p>When you enroll, your e-learning material, GitHub repository and labs are released in your account.</p>
<p>Questions? Write to us from the Messages tab in your account.</p>
<p style="color:#5B7288;font-size:13px">If you did not create this account, you can ignore this email.</p>
</div>`;
  const text = `${first ? `Hi ${first},` : "Hi,"}\n\nYour Simplitech Academy account is ready. Log in to see your courses, invoices and messages: ${site}\n\nWhen you enroll, your e-learning material, GitHub repository and labs are released in your account.\nQuestions? Write to us from the Messages tab in your account.\n\nIf you did not create this account, you can ignore this email.`;

  const r = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: { Authorization: `Bearer ${Deno.env.get("RESEND_API_KEY")}`, "Content-Type": "application/json" },
    body: JSON.stringify({
      from: Deno.env.get("MAIL_FROM"),
      to: [user.email],
      subject: "Welcome to Simplitech Academy",
      html,
      text,
    }),
  });
  return new Response(r.ok ? "sent" : `mail error ${r.status}`, { status: r.ok ? 200 : 502 });
});
