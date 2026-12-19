# HB+ Workspace

[Open the web app](https://hbplus-workspace-2d9d.netlify.app/)

A small employee portal built with Expo, React Native for Web and Supabase. Members sign in with Google to see their account. Admins also see a team directory. The mobile and web apps use the same screens and database policies.

## Run locally

1. Install Node 22.13+ and npm. From the project directory run `npm install`.
2. Create a fresh Supabase project. In SQL Editor, run `supabase/workspace.sql`, then `supabase/signup.sql`, once each.
3. In Authentication  Hooks, enable **Before User Created** with `public.workspace_signup` and **Custom Access Token** with `public.workspace_token`. Both hooks are required.
4. In Google Cloud, configure the OAuth consent screen and create a **Web application** OAuth client. Add the exact authorized redirect URI shown in Supabase's Google provider settings (normally `https://PROJECT_REF.supabase.co/auth/v1/callback`). For an external app in testing, add each Google account you will test, including the Gmail account used for the rejection case.
5. Enable Google in Supabase Authentication  Sign In / Providers. Enter the Google client ID and client secret there. Disable email/password, anonymous sign-ins and all other providers. Keep new user signups enabled so eligible employees can join.
6. In Authentication  URL Configuration set Site URL to `http://localhost:8081`. Add exact redirect URLs `http://localhost:8081/` and `hbplus://callback`. Google returns to Supabase first. Supabase then redirects to one of these app URLs.
7. Copy `.env.example` to `.env` (PowerShell: `Copy-Item .env.example .env`). Fill in the project URL and **publishable key** from Supabase. The Google secret and Supabase service-role key belong outside the app.
8. Run `npm run web`. Open `http://localhost:8081`. Restart Expo after editing environment variables. To generate a production web bundle run `npm run build:web`.

### Android and iOS

Install Android Studio, JDK 17 and an Android SDK compatible with Expo SDK 54. Start an emulator, then run `npm run android`. On macOS with Xcode, CocoaPods and an available simulator, run `npm run ios`. These commands build a native app with the registered callback scheme. Use the installed app for OAuth testing. The simulator needs access to Google and your hosted Supabase project.

## How a login works

1. The login button calls `src/auth/google.js`. Supabase starts Google OAuth using PKCE. Web redirects the current tab. Mobile opens the system authentication browser.
2. Before creating a user, the signup hook checks the provider and exact email domain, case-insensitively. A subdomain or lookalike suffix fails.
3. On token issuance and refresh, the token hook checks the server-managed Google identity, its verified email flag, and its match with the account email. It creates or updates a profile, preserving any assigned role. Both hooks return the assignment's domain error when access is denied.
4. The callback exchanges the code for a session. The client uses tab-scoped session storage on web and Expo SecureStore on mobile. Supabase manages token refresh. The app does not request Google API access beyond sign-in.
5. `App.js` responds to session changes and reads the member's profile. It renders the dashboard only after an authorized read succeeds. Opening or refreshing `/dashboard` goes through the same guard. Logging out clears the local session.
6. PostgreSQL row-level security independently checks membership on profile reads. Users can read their own rows. Admins can read the directory. Client accounts have no profile-write privileges.

## Code map

| File | Responsibility |
| --- | --- |
| App.js | Session lifecycle, protected screen selection, profile loading and logout |
| src/auth/client.js | Supabase configuration and platform storage |
| src/auth/google.js | Start OAuth and finish the callback |
| src/screens/WorkspaceScreen.js | Responsive login and dashboard presentation |
| supabase/signup.sql | Reject ineligible new signups |
| supabase/workspace.sql | Validate token issuance, store profiles and enforce access policies |

New users receive the user role. After a member signs in once, a project administrator can promote that account in SQL Editor:

```sql
update public.profiles set role = 'admin' where email = 'example@hbplus.fit';
```

Refresh the dashboard to see the directory. To change the allowed domain, update the exact-domain regex in both SQL functions and the domain label in the screen.

## Acceptance checks

| Action | Expected result |
| --- | --- |
| Open /dashboard in a fresh browser tab without a session | Login screen, no profile data |
| Sign in with a verified @hbplus.fit Google account | Dashboard shows email and role |
| Select a Gmail account | "Access restricted. Please login using your official domain email." |
| Cancel Google sign-in | Login remains available |
| Refresh the signed-in tab or restart the native app | Valid session opens dashboard |
| Promote a member and reload | Team directory becomes visible |
| Query profiles with a regular user's token | Only the user's own row is visible |
| Log out and revisit /dashboard | Login screen |
| Repeat login and logout on an emulator | System browser returns control to the app |

A successful end-to-end acceptance test requires an actual Google account in the allowed domain. Netlify builds main using netlify.toml. Add https://hbplus-workspace-2d9d.netlify.app/ to the Supabase Auth redirect URLs for production sign-in.
