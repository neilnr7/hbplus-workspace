# HB+ Workspace

[Live app](https://hbplus-workspace-2d9d.netlify.app/)

A small team portal for people with an `@hbplus.fit` Google account. Members can see their email and role and sign out. Admins can also see the team directory. The browser and mobile apps share the same React Native screens.

## Run it locally

Use Node.js 22.13 or later. From the project folder, run `npm ci`. Copy `.env.example` to `.env` and fill in the URL and publishable key for your Supabase project.

For a backend:

1. In the Supabase SQL Editor, run [workspace.sql](supabase/workspace.sql), then [signup.sql](supabase/signup.sql), once each.
2. Under **Authentication → Hooks**, connect **Before User Created** to `public.workspace_signup` and **Custom Access Token** to `public.workspace_token`.
3. In Google Cloud, configure the consent screen and create a **Web application** OAuth client. Register the callback URL shown by Supabase's Google provider. If the consent screen is in testing mode, add your test accounts in Google Cloud.
4. In Supabase, enable Google and enter the client ID and secret. Keep new signups enabled and turn off other sign-in providers, including email and anonymous login.
5. Under **Authentication → URL Configuration**, add `http://localhost:8081/` and `hbplus://callback` to the redirect list. Use the local web address as the Site URL for development. For deployment, set the Site URL to your live web address and add that address, including its trailing slash, to the list.

| Platform | Command | What you need |
| --- | --- | --- |
| Web | `npm run web` | Open the local URL printed by Expo |
| Android | `npm run android` | Android SDK, JDK 17 and a running emulator or connected device |
| iOS | `npm run ios` | macOS, Xcode, CocoaPods and an iOS simulator |

For an installable Android APK, the `preview` profile in `eas.json` builds with `npx eas-cli build --platform android --profile preview`. Set the two variables from `.env.example` in the EAS preview environment. Netlify builds the web app from `main` with `npm run build:web` and serves `dist`.

## What happens at sign-in

[src/auth/google.js](src/auth/google.js) opens Google through Supabase. The browser returns to the web app, while Android and iOS return through `hbplus://callback`. The app exchanges the authorization code for a session using PKCE. The Supabase client uses session storage in the browser and SecureStore on mobile.

Supabase enforces the domain rule. Before signup, it checks that the provider is Google and the email domain is exactly `hbplus.fit`, ignoring case. Before issuing or refreshing a token, it checks the verified email on the Google identity against the account email. A personal Gmail account receives “Access restricted. Please login using your official domain email.”

[App.js](App.js) listens for session changes and loads the member's profile before showing the dashboard. Opening `/dashboard` while signed out returns to login. Row-level security lets members read their own profile and admins read the directory. New profiles start with the `user` role. To promote an existing member, run this in the Supabase SQL Editor with their email:

```sql
update public.profiles
set role = 'admin'
where email = 'example@hbplus.fit';
```

## Testing

Gmail rejection was checked in the deployed web app and on a physical Android phone. Opening the live dashboard while signed out also returned to login. To check the member flow, use a verified HB+ Google account, open the dashboard, refresh, then sign out and revisit `/dashboard`. This last check requires an official account.


## Configure the allowed domain

After running the two setup scripts, run [domain.sql](supabase/domain.sql) in the Supabase SQL Editor. Existing installations only need this last script. Both authentication hooks and the login screen use the same database function. To change the domain, edit the lowercase domain in the first function of that script and rerun it as the project administrator. Enter the domain without an @ prefix. The default is `hbplus.fit`.

