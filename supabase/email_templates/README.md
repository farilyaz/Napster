# Supabase Email Templates

`otp.html` is the Nap Code Magic Link / OTP email template for Supabase Auth.

For a hosted Supabase project, paste this file into:

Authentication -> Email Templates -> Magic Link / OTP -> Message body

Use this subject line:

```text
Your Nap Code login code
```

The template uses Supabase's official `{{ .Token }}` variable so the email sends the 6-digit code used by `supabase.auth.verifyOtp`.
