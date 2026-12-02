# DIGITAL IQ 2026 — Student Portal

Responsive student portal with two games, individual best scores and separate leaderboards.

- Cyber Escape: 3D endless runner
- Word Deduction: five-letter computer words, six attempts and colour clues. Guess entry uses the device's native keyboard on phones; there is no custom on-screen keyboard.

## Backend
The portal uses the separate Supabase project `digital-iq-student-portal` and its `student-portal-api` Edge Function. The service-role key stays server-side.

## Required before launch
1. Configure `REGISTRATION_SYNC_SECRET` in Supabase Edge Function secrets.
2. Integrate `sync_registration` into the main registration backend after successful registration.
3. Add OTP or unique student PIN verification and rate limiting. Three-field login is only a basic identity match, not strong authentication.
4. Connect Cloudflare Pages or GitHub Pages hosting.
5. Client-submitted scores are not cheat-proof. Do not use them for prize adjudication until server-side gameplay validation is added.

API actions: `sync_registration`, `login`, `me`, `logout`, `start_game`, `submit_score`, `my_scores`, `leaderboard`.