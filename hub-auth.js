// SKYLANE hub — one shared Google sign-in for every hub page.
// Add to a page:  <script type="module" src="hub-auth.js"></script>   (in <head>)
// Pages that use the database then start with:  await window.HubAuth.ready;
// Sign in once (on the hub home page) and the other pages stay signed in on this browser.
// NOTE: this screen only hides the pages. What actually protects the data is the Firestore
// rules for the hub project (see hub-firestore.rules) — publish those too.

const CFG = {
  apiKey: "AIzaSyAun3Pl1UzjFATAFCb8SxuXqOfw0qsmuko", authDomain: "skylane-515de.firebaseapp.com", projectId: "skylane-515de",
  storageBucket: "skylane-515de.firebasestorage.app", messagingSenderId: "391640319800", appId: "1:391640319800:web:7699f961f6fd73ebb0a3cd"
};
const OWNERS = ['mpratt1809@gmail.com', 'skybealll@gmail.com', 'byskylane@gmail.com'];
const FB = 'https://www.gstatic.com/firebasejs/12.10.0/';

let resolveReady;
const ready = new Promise(r => { resolveReady = r; });
const HubAuth = { ready, user: null, owners: OWNERS, config: CFG, signOut: async () => {} };
window.HubAuth = HubAuth;

// ── the sign-in screen ──────────────────────────────────────
const css = `
#hub-gate{position:fixed;inset:0;z-index:99999;background:#fff5d9;display:flex;align-items:center;justify-content:center;padding:1.2rem;font-family:'Space Grotesk',system-ui,sans-serif;color:#182241}
#hub-gate .card{background:#fffbee;border:2px solid #182241;border-radius:24px;max-width:400px;width:100%;padding:2rem 1.5rem;text-align:center}
#hub-gate img{width:200px;max-width:80%;margin-bottom:1rem}
#hub-gate h2{font-family:'Archivo Black','Space Grotesk',sans-serif;font-weight:400;text-transform:uppercase;font-size:20px;margin:0 0 .5rem}
#hub-gate p{font-size:14px;color:#536c7c;margin:0 0 1.1rem}
#hub-gate button{font:inherit;font-weight:700;font-size:14px;padding:11px 22px;border-radius:999px;border:2px solid #182241;background:#182241;color:#fff5d9;cursor:pointer}
#hub-gate .msg{color:#b0412f;font-weight:700;font-size:13px;margin-top:.9rem;min-height:1em}
#hub-chip{position:fixed;left:12px;bottom:12px;z-index:9000;background:#182241;color:#fff5d9;border-radius:999px;padding:6px 8px 6px 14px;font:700 11px 'Space Grotesk',system-ui,sans-serif;display:flex;gap:8px;align-items:center;opacity:.9}
#hub-chip button{font:inherit;border:0;background:#fff5d9;color:#182241;border-radius:999px;padding:4px 10px;cursor:pointer}
@media print{#hub-chip{display:none}}`;

function el(html) { const d = document.createElement('div'); d.innerHTML = html.trim(); return d.firstChild; }
const style = document.createElement('style'); style.textContent = css; document.head.appendChild(style);
const gate = el(`<div id="hub-gate" role="dialog" aria-label="Sign in"><div class="card">
  <img src="assets/wordmark-navy.png" alt="skylane"/>
  <h2 id="hg-title">checking sign-in…</h2><p id="hg-text">One moment.</p>
  <button id="hg-btn" type="button" style="display:none">sign in with Google</button><div class="msg" id="hg-msg"></div></div></div>`);
function mount() { if (!gate.isConnected) document.body.appendChild(gate); }
if (document.body) mount(); else document.addEventListener('DOMContentLoaded', mount);
const $g = id => gate.querySelector('#' + id);
function showSignIn(msg) {
  mount(); gate.style.display = 'flex';
  $g('hg-title').textContent = 'sign in to the hub'; $g('hg-text').textContent = 'Only Sky and Meagan’s Google accounts can open this.';
  $g('hg-btn').style.display = ''; $g('hg-btn').textContent = 'sign in with Google'; $g('hg-msg').textContent = msg || '';
}
function showError(msg) {
  mount(); gate.style.display = 'flex';
  $g('hg-title').textContent = 'can’t reach sign-in'; $g('hg-text').textContent = msg;
  $g('hg-btn').style.display = ''; $g('hg-btn').textContent = 'try again'; $g('hg-btn').onclick = () => location.reload();
}

// ── Firebase Auth ───────────────────────────────────────────
(async () => {
  let app, auth, A;
  try {
    const appMod = await import(FB + 'firebase-app.js'); A = await import(FB + 'firebase-auth.js');
    app = appMod.getApps().length ? appMod.getApp() : appMod.initializeApp(CFG);
    auth = A.getAuth(app);
  } catch (e) { console.warn('hub sign-in unavailable', e); showError('Check your internet connection and try again.'); return; }

  HubAuth.signOut = () => A.signOut(auth);
  let chip;
  function showChip(u) {
    if (chip) chip.remove();
    chip = el(`<div id="hub-chip"><span></span><button type="button">sign out</button></div>`);
    chip.firstChild.textContent = u.email; chip.querySelector('button').onclick = () => A.signOut(auth).then(() => location.reload());
    document.body.appendChild(chip);
  }
  $g('hg-btn').onclick = async () => {
    $g('hg-msg').textContent = '';
    try { await A.signInWithPopup(auth, new A.GoogleAuthProvider()); }
    catch (e) {
      if (e && (e.code === 'auth/popup-blocked' || e.code === 'auth/operation-not-supported-in-this-environment')) { try { await A.signInWithRedirect(auth, new A.GoogleAuthProvider()); return; } catch (e2) { e = e2; } }
      if (e && e.code === 'auth/popup-closed-by-user') return;
      $g('hg-msg').textContent = 'Sign-in didn’t finish (' + ((e && (e.code || e.message)) || 'unknown') + ').';
    }
  };
  A.onAuthStateChanged(auth, u => {
    if (u && u.emailVerified && OWNERS.includes((u.email || '').toLowerCase())) {
      HubAuth.user = u; gate.style.display = 'none'; showChip(u); resolveReady(u);
    } else if (u) {
      A.signOut(auth); showSignIn((u.email || 'That account') + ' isn’t allowed here. Try another account.');
    } else if (!HubAuth.user) { showSignIn(); }
  });
})();
