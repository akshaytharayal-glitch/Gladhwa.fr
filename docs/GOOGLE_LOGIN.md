# Turn on Google sign-in (about 10 minutes, free)

Sign-in needs a Firebase project under **your** Google account, so only you can create it.
Until then the website works normally and saves history on each device.

1. Open <https://console.firebase.google.com> and choose **Create a project** (Analytics not needed).
2. **Build > Authentication > Get started > Sign-in method > Google > Enable**, pick your support email, save.
3. **Authentication > Settings > Authorized domains > Add domain**: `akshaytharayal-glitch.github.io`, and your Vercel address (`your-project.vercel.app`)
4. **Build > Firestore Database > Create database** (production mode).
5. In the **Rules** tab, paste the contents of [`firestore.rules`](../firestore.rules) and **Publish**.
6. **Project settings (gear) > Your apps > Web (`</>`)**, register an app, and copy the `firebaseConfig` object.
7. On GitHub, edit `UI-source/src/web/firebaseConfig.js` and replace `export default null;` with:

```js
export default {
  apiKey: "...",
  authDomain: "your-project.firebaseapp.com",
  projectId: "your-project",
  appId: "...",
};
```

8. Commit to `main`. The website redeploys by itself.

Synced: watch later, saved, chapter progress, view history and reader page positions.
The comic files themselves are never uploaded. Sign-in is on the website only, not the desktop or Android app.

Only these config values go in the repository. Never commit a service-account key.
