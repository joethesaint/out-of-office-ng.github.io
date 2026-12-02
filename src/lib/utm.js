// UTM capture for paid and shared links (Instagram Boost, collab posts, bio link).
// Stores the campaign tags for the session so a pass purchase can be traced to
// the ad that brought the visitor. No cookies, no third-party pixel: this is
// sessionStorage on the visitor's own device, cleared when the tab closes.
//
// Link format, e.g. the Games Day Boost:
//   https://out-of-office-ng.github.io/?utm_source=instagram&utm_medium=boost&utm_campaign=games-day&utm_content=reel-1
const KEYS = ['utm_source', 'utm_medium', 'utm_campaign', 'utm_content'];
const STORE = 'ooo_utm';

export function parseUtm(search) {
  const params = new URLSearchParams(search || '');
  const out = {};
  for (const key of KEYS) {
    const value = (params.get(key) || '').trim();
    if (value) out[key] = value.slice(0, 100);
  }
  return out;
}

export function captureUtm(search = typeof window !== 'undefined' ? window.location.search : '') {
  const found = parseUtm(search);
  if (Object.keys(found).length === 0) return;
  try {
    sessionStorage.setItem(STORE, JSON.stringify(found));
  } catch {
    // Storage blocked (private mode, etc.): attribution is skipped, nothing breaks.
  }
}

export function savedUtm() {
  try {
    return JSON.parse(sessionStorage.getItem(STORE) || '{}');
  } catch {
    return {};
  }
}
