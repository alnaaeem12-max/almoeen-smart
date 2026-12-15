# Membership foundation / المرحلة الأولى للعضويات

This branch is not deployed to production. Existing public lessons remain unchanged on main.
1. Create a NEW Supabase project owned by the committee, enable MFA on administrator accounts, and restrict initial access to adult test users.
2. Run supabase/migrations/001_membership.sql in the new project's SQL editor (once). Verify RLS policies with two different test accounts; anonymous access must be denied and account A cannot read/write account B.
3. In Authentication, enable email/password and email confirmation, set minimum password length >=10 and secure rate limits. Configure SMTP before public signups. Configure Site URL and allowed redirect URL for account.html at the actual test deployment URL (production only after testing).
4. In membership-config.js set the project HTTPS URL and publishable key ONLY, then enabled:true. Never commit database passwords, secret or service_role keys. Pin and audit JS dependency before public launch.
5. Test account creation, confirmation, sign-in/out, password recovery, profile rename, full and remedial attempts, cross-device history, failed network requests, and shared device isolation. Guest history remains separate; no automatic import. Only 500 latest rows are retrieved in the dashboard. No real student data until privacy notice and retention/deletion workflow are approved.
6. Scores are client-calculated practice metrics, not authoritative grades; server-side scoring and paid content authorization are separate later stages. Current lessons and answer bank remain public; the account feature is not a paywall.
7. Do not merge into main until verification. For now, configuration is deliberately disabled. No video, payment, or administrator dashboard added.
