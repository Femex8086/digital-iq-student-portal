# DIGITAL IQ 2026 — Student Portal

Responsive student portal with individual best scores and separate Cyber Escape and Word Deduction leaderboards.

Backend: separate Supabase project `digital-iq-student-portal`, Edge Function `student-portal-api`.

Before public launch: configure `REGISTRATION_SYNC_SECRET`, connect post-registration sync from the main event registration backend, add OTP/PIN verification and rate limiting. Browser-reported scores are not anti-cheat validated and should not be used for prize adjudication.