# Learner accounts setup

The site is static, so sign up, login, courses, invoices and messages are stored in a Supabase project.

1. Create a project at supabase.com. Choose an EU region.
2. Open the SQL editor, paste `schema.sql` and run it.
3. Authentication, URL configuration: set Site URL to `https://simplitechacademy.com` and add `https://simplitechacademy.com/**` to the redirect URLs.
4. Authentication, Providers: keep Email on and "Confirm email" on.
5. Project settings, API: copy the Project URL and the `anon` public key into `SUPA_URL` and `SUPA_KEY` at the top of the script in `index.html`. The anon key is public by design; the row level security rules in `schema.sql` protect the data. Never put the `service_role` key in the site.
6. Sign up on the site once, then run the admin statement at the bottom of `schema.sql` with your own email.

## Day to day (Table editor)

- **Enroll a learner:** in `enrollments`, set the learner's row to `active` (or add one).
- **Release material:** add rows to `materials` for the course (`kind` is `elearning`, `github`, `lab` or `other`, `url` must start with https). Learners see them only once their enrollment is active.
- **Invoice:** add a row to `invoices` and, optionally, upload the PDF to the private `invoices` bucket under `<user id>/<file>.pdf` and put that path in `pdf_path`.
- **Reply to a message:** add a row to `messages` with `sender` = `academy` and the learner's `user_id`. New learner messages also arrive in your inbox through the contact form service.

## Social login (Google, LinkedIn, GitHub, Microsoft)

The Log in page shows a "Continue with ..." button for each provider you enable in Supabase, and none for the others.

1. In Supabase open Authentication, Sign In / Providers, and pick the provider. Copy the **Callback URL** shown there (it ends in `/auth/v1/callback`).
2. Create an OAuth app at the provider and paste that callback URL as the redirect URI:
   - Google: Google Cloud Console, APIs and Services, Credentials, OAuth client ID (web application). Set up the consent screen first.
   - LinkedIn: LinkedIn developer portal, create an app, add the product "Sign In with LinkedIn using OpenID Connect".
   - GitHub: GitHub, Settings, Developer settings, OAuth Apps.
   - Microsoft: Azure portal, Microsoft Entra ID, App registrations.
3. Paste the provider's Client ID and Secret into Supabase, enable the provider and save. Reload the Log in page and the button appears.

## Emails (confirmation and welcome)

Supabase's built-in email sender only delivers to your own team members, so learners get nothing until you set up your own sender.

1. **Sender:** create a Resend account, add and verify your domain, create an API key. In Supabase, Authentication, Emails, SMTP Settings: enable custom SMTP with host `smtp.resend.com`, port `465`, username `resend`, password = the API key, sender `no-reply@your-domain`.
2. **Confirmation email (email sign-ups):** Authentication, Emails, Templates, "Confirm sign up". Edit the subject and text. Keep `{{ .ConfirmationURL }}`.
3. **Welcome email (Google, LinkedIn and other social sign-ups):** these are verified by the provider, so Supabase sends no email. Deploy `functions/welcome-email` (Edge Functions, Deploy a new function, paste `index.ts`). Add secrets `RESEND_API_KEY`, `MAIL_FROM` (for example `Simplitech Academy <no-reply@your-domain>`) and `WEBHOOK_SECRET` (any long random string). Turn off JWT verification for this function; it checks the secret itself. Then add a Database Webhook (Integrations, Database Webhooks) on `public.profiles`, event INSERT, type HTTP Request, to the function URL, with header `x-webhook-secret` set to the same secret.
