# Kharch

Kharch tracks INR expenses by bank account. It uses the Asia/Kolkata calendar for expense dates, month boundaries, and budget totals. The dashboard, ledger, and Quick Add work with both UPI and other spending.

## Run locally

1. Install Node.js 22 or later. Run `npm ci`, then copy `.env.example` to `.env.local` if it does not exist.
2. Create or select a Firebase project. In **Project settings → General → Your apps**, register a Web app and copy its web settings into `.env.local`.
3. Enable **Email/Password** and **Google** in **Firebase Authentication → Sign-in method**. In **Authentication → Settings → Authorized domains**, add `localhost` for local testing and your production hostname.
4. Create the default **Cloud Firestore** database in production mode. Publish [firestore.rules](firestore.rules) from the Firestore Rules tab, or run `firebase deploy --only firestore:rules --project YOUR_PROJECT_ID` with the Firebase CLI. Kharch accesses Firestore from the server after verifying each session.
5. Download a private service account key from **Project settings → Service accounts** and save it locally as `firebase-service-account.json`. Keep that file out of version control. Alternatively use `FIREBASE_SERVICE_ACCOUNT_JSON`, `GOOGLE_APPLICATION_CREDENTIALS`, or set `FIREBASE_USE_APPLICATION_DEFAULT_CREDENTIALS=true` for managed credentials.
6. Run `npm run dev` and open `http://localhost:3000`. Sign in with Google or create an email/password account and confirm the verification email. The server creates your profile and the six default banks on your first visit.

The required Firebase web values are `NEXT_PUBLIC_FIREBASE_API_KEY`, `NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN`, `NEXT_PUBLIC_FIREBASE_PROJECT_ID`, and `NEXT_PUBLIC_FIREBASE_APP_ID`. Set `NEXT_PUBLIC_SITE_URL` to the app origin. Kharch opens the sample workspace if the Firebase web settings or server credentials are missing.

Firebase hosts the email verification and password reset pages by default. To use Kharch’s own email action handler, set the action URL under **Firebase Authentication → Templates → Customize action URL** to `<your site URL>/auth/confirm`.

Run `npm run lint`, `npm run typecheck`, and `npm run build` before deployment. Start the production build with `npm run start` to test PWA installation and offline behavior. Rebuild after editing the public Firebase settings.

[Firebase web setup](https://firebase.google.com/docs/web/setup) · [Firebase email action handlers](https://firebase.google.com/docs/auth/custom-email-handler) · [Cloud Firestore setup](https://firebase.google.com/docs/firestore/quickstart)

### Deploy to Netlify

Import the repository as a Next.js project. Netlify uses its OpenNext adapter and reads the build command and Node version from `netlify.toml`. Set the public Firebase web variables and your canonical HTTPS `NEXT_PUBLIC_SITE_URL` for the build. Set the complete service account JSON in the private server variable `FIREBASE_SERVICE_ACCOUNT_JSON`. Add the deployed hostname to Firebase’s authorized domains and update the email action URL if you use Kharch’s handler.

[Netlify Next.js deployment](https://docs.netlify.com/build/frameworks/framework-setup-guides/nextjs/overview/)

## Phone setup

Open **Settings → Payment pop-up setup** on your phone. Follow the bank debit SMS or multi-app close instructions for Apple Shortcuts, MacroDroid, or Tasker. A browser or installed PWA needs a phone automation to launch a prompt from an SMS or another app. Bank alerts can arrive late, and app-close rules also trigger when you leave an app without paying. A locked phone or background launch restriction may require opening a notification yourself. A mobile browser may also require a tap before showing the keyboard.

For manual access, install Kharch using **Add to Home Screen** in Safari or the install action in a supported Android browser. The service worker provides an offline page and caches public assets. Account pages, API calls, and private financial records require a connection.

[Apple Message triggers](https://support.apple.com/en-bh/guide/shortcuts/apdd711f9dff/ios) · [Apple App triggers](https://support.apple.com/en-lamr/guide/shortcuts/apde31e9638b/ios) · [Tasker event guide](https://tasker.joaoapps.com/userguide/en/eventcontext.html)

### Webhook

Send a JSON POST to `/api/webhook/expense` with the per-account `x-api-key` copied from Settings. The `?key=` fallback is supported for clients that cannot set a header. Use the header when available so the secret stays out of the URL. If your phone automation only opens Quick Add, it needs the Quick Add URL and no API key.

```json
{
  "amount": 450,
  "purpose": "Dinner with friends",
  "bank": "HDFC",
  "date": "2026-12-13",
  "category": "Food"
}
```

Bank names match case-insensitively. With duplicate names, use `HDFC • 4821` or the bank UUID. Date and category are optional and default to the current IST date and a purpose-based category. A successful new entry returns **201**. An exact automation event can be retried with a stable `Idempotency-Key` header, returning the original entry with **200**. Invalid input or an unmatched or ambiguous bank returns **400**. Missing or invalid credentials return **401**. Use the Settings test button to submit a real ₹1 expense. It can be removed from Transactions afterward.

## Project structure

```text
app/
  (auth)/           Sign-in, signup, and password recovery
  (tracker)/        Dashboard, ledger, settings, and Quick Add
  api/webhook/      Phone automation endpoint
  auth/confirm/     Firebase email verification and password reset links
components/         UI, charts, forms, and demo state
lib/                Validation, server actions, Firebase Auth, and Firestore
public/             Manifest, service worker, app icons, and offline page
firestore.rules     Browser access rules
middleware.ts       Private-page cache headers
netlify.toml        Netlify build configuration
```
