import config from "./firebaseConfig";
import { adopt, getState, subscribe } from "./store";

export const cloudEnabled = Boolean(config?.apiKey);
let api = null;

async function load() {
  if (api) return api;
  const [{ initializeApp }, auth, db] = await Promise.all([
    import("firebase/app"),
    import("firebase/auth"),
    import("firebase/firestore"),
  ]);
  const app = initializeApp(config);
  api = { auth, db, authInstance: auth.getAuth(app), store: db.getFirestore(app) };
  return api;
}

/** Calls onUser(user|null) and keeps the signed-in user's data in sync. */
export async function watchAccount(onUser, onError) {
  if (!cloudEnabled) return () => {};
  const { auth, db, authInstance, store } = await load();
  let stop = null;
  let timer = null;
  const unsubscribe = auth.onAuthStateChanged(authInstance, async (user) => {
    stop?.();
    stop = null;
    clearTimeout(timer);
    onUser(user);
    if (!user) return;
    const ref = db.doc(store, "users", user.uid);
    const push = () => {
      const { titles, files } = getState();
      db.setDoc(ref, { data: JSON.stringify({ titles, files }) }).catch(onError);
    };
    try {
      const snap = await db.getDoc(ref);
      adopt(user.uid, snap.exists() ? JSON.parse(snap.data().data) : null);
      push();
      stop = subscribe(() => {
        clearTimeout(timer);
        timer = setTimeout(push, 2000);
      });
    } catch (err) {
      onError(err);
    }
  });
  // Warm the SDK before the click so the popup is not blocked.
  return unsubscribe;
}

export async function signIn() {
  const { auth, authInstance } = await load();
  await auth.signInWithPopup(authInstance, new auth.GoogleAuthProvider());
}
export async function signOut() {
  const { auth, authInstance } = await load();
  await auth.signOut(authInstance);
}
