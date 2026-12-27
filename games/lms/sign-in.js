// Opens the Google sign-in page (games/lms-signin.html, docs/lms/google.md) in a browser of its own: Google does not
// allow its sign-in inside an app's web view, and the app's pages never leave the app.
// ".app" behind the ticket: this app can be opened again from there (SignInLink.java), so nobody has to type the number.
//   openSignIn(ticket)   false: the browser kept the window shut
const SITE = 'https://phexdsa-ui.github.io/pointella/lms/games/lms-signin.html';   // the released page: the one address Google knows for the apps

export function openSignIn(ticket) {
  if (window.Android?.openOutside) {
    let back = false; try { back = window.Android.signInLink?.() === true; } catch { /* an older app */ }
    window.Android.openOutside(`${SITE}#${ticket}${back ? '.app' : ''}`);
    return true;
  }
  return !!window.open(`${new URL('../lms-signin.html', import.meta.url).href.split('?')[0]}#${ticket}`, '_blank');
}
