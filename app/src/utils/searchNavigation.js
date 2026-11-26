// Maps a typed or spoken query to a route already registered in App.jsx.
// Add a new entry here whenever a screen should become reachable from search.
//
// Each entry's `path` is the ACTUAL screen that phrase should mean — verify
// against the real page, not the route name. (`/benefits-plus` used to catch
// "coupon"/"deal" queries purely because of its name, but that page is a
// ₹399/year subscription upsell, not a coupons or deals listing — a wrong
// destination, not just an unranked one.)
const SEARCH_ROUTES = [
  { path: "/home", keywords: ["home", "dashboard"] },

  // Home screen tabs — deep-linked via ?tab= (see HomePage.jsx). Keep these
  // keywords distinct from the dedicated pages below: e.g. "money" (broad,
  // the Money tab's loans+SIP+ITR+wallet-preview hub) vs "wallet" (the
  // specific balance/topup/withdraw page).
  { path: "/home?tab=money", keywords: ["money", "chat bot", "chatbot", "financial agent", "ai assistant"] },
  // The one thing in this app actually labeled "Offers" is this tab — it
  // shows both coupon codes and expiring deals, so "coupon" and "deal"
  // are treated as synonyms for the same destination, not two different
  // pages we'd have to invent a distinction between.
  {
    path: "/home?tab=offers",
    keywords: [
      "coupon", "coupons", "coupon code", "coupon codes",
      "deal", "deals", "offer", "offers", "discount", "discounts", "cashback",
    ],
  },
  { path: "/home?tab=wellness", keywords: ["wellness", "mood", "energy", "energy trend", "burnout", "stress", "check-in", "checkin"] },

  { path: "/wallet", keywords: ["wallet", "balance", "add money", "top up", "topup", "payment"] },
  { path: "/rewards", keywords: ["reward", "rewards", "redeem", "subscription"] },
  { path: "/store", keywords: ["store", "shop", "shopping"] },
  { path: "/leaderboard", keywords: ["leaderboard", "rank", "ranking"] },

  // The AI-ranked brand-discount grid (Swiggy/cult.fit/Zee5/Zomato % off) —
  // a more specific page than the Offers tab above, reached by its own name.
  { path: "/personalized-benefits", keywords: ["personalized benefits", "brand offers"] },

  // Coupons expiring within 7 days + their total value — more specific
  // than the Offers tab above, reached by its own name.
  { path: "/expiring-soon", keywords: ["expiring soon", "expiring", "expire", "expiry"] },

  // The premium-subscription upsell screen — only for people actually
  // asking about "Benefits Plus" itself.
  { path: "/benefits-plus", keywords: ["benefit", "benefits", "benefits plus", "plus membership"] },

  { path: "/profile", keywords: ["profile", "account", "settings"] },
  { path: "/notifications", keywords: ["notification", "notifications", "alert"] },
  // Legacy prototype screen with static placeholder data, not wired to real
  // metrics — kept reachable only by its exact name so casual "energy" /
  // "stress" queries go to the real, data-backed Wellness tab above instead.
  { path: "/energy-index", keywords: ["energy index"] },
  { path: "/work-life", keywords: ["work life", "work-life", "work life balance"] },
  { path: "/hidden-money", keywords: ["hidden money", "leakage", "savings"] },
  { path: "/future-you", keywords: ["future you", "future", "prediction"] },
  { path: "/stories", keywords: ["wrapped", "story", "stories"] },
  { path: "/loan-offers", keywords: ["loan", "loans", "salary advance", "emi", "borrow", "credit"] },
  { path: "/progress", keywords: ["progress", "life score"] },
];

// Search is scoped to this app's own screens, so anything with zero
// keyword overlap still lands somewhere useful instead of a dead end.
// Home is the one screen that's never a wrong guess.
const FALLBACK_ROUTE = "/home";

function tokenize(text) {
  return text.toLowerCase().trim().split(/\s+/).filter(Boolean);
}

// QWERTY neighbor map — lets isCloseTypo tell an actual fat-finger slip
// (adjacent key) apart from two different real words that happen to be one
// substitution apart. Real bug this fixes: "store" vs "story" — 'e' and
// 'y' aren't adjacent keys, so that pair is correctly rejected, instead of
// "store" incorrectly resolving to the Stories page.
const KEYBOARD_ROWS = ["qwertyuiop", "asdfghjkl", "zxcvbnm"];
const KEY_NEIGHBORS = (() => {
  const map = {};
  for (const row of KEYBOARD_ROWS) {
    for (let i = 0; i < row.length; i++) {
      map[row[i]] = new Set([row[i - 1], row[i + 1]].filter(Boolean));
    }
  }
  return map;
})();

function isAdjacentKey(a, b) {
  return KEY_NEIGHBORS[a]?.has(b) || KEY_NEIGHBORS[b]?.has(a) || false;
}

// Tiny edit-distance check (capped at 1) so a one-character typo — "walet",
// "rewrds" — still resolves instead of falling through to the fallback.
// A dropped/doubled letter (different lengths) is accepted regardless of
// which letter, since that's an unambiguous typo shape either way. A
// same-length substitution is only accepted between keyboard-adjacent
// keys, precisely to reject same-length coincidences between two
// legitimately different words (store/story, wallet/mallet).
function isCloseTypo(a, b) {
  if (Math.abs(a.length - b.length) > 1) return false;
  if (a === b) return true;

  const [shorter, longer] = a.length <= b.length ? [a, b] : [b, a];
  const isSubstitution = shorter.length === longer.length;
  let i = 0, j = 0, edits = 0;

  while (i < shorter.length && j < longer.length) {
    if (shorter[i] === longer[j]) {
      i++; j++;
      continue;
    }
    edits++;
    if (edits > 1) return false;
    if (isSubstitution) {
      if (!isAdjacentKey(shorter[i], longer[j])) return false;
      i++;
    }
    j++; // insertion/deletion
  }
  return true;
}

// Scores how well one keyword phrase matches the query — highest signal
// first: exact phrase, then per-word exact/prefix, then near-miss typo.
function keywordScore(query, queryTokens, keyword) {
  const keywordLower = keyword.toLowerCase();
  const keywordTokens = tokenize(keywordLower);

  if (query.includes(keywordLower)) {
    // A longer, more specific phrase match should outrank a shorter,
    // more generic one when both match (e.g. "add money" should beat a
    // bare "money" keyword on a different route) — otherwise a tie is
    // broken by array order, which is accidental, not intent.
    return 4 + (keywordTokens.length - 1);
  }

  let score = 0;

  for (const qToken of queryTokens) {
    for (const kToken of keywordTokens) {
      if (qToken === kToken) score += 3;
      else if (qToken.length >= 3 && (kToken.startsWith(qToken) || qToken.startsWith(kToken))) score += 2;
      else if (qToken.length >= 4 && kToken.length >= 4 && isCloseTypo(qToken, kToken)) score += 1;
    }
  }
  return score;
}

/**
 * Resolves a search query to the best-matching route. Always returns a
 * route — `matched: false` marks the low-confidence fallback case so the
 * caller can decide whether that's worth mentioning, rather than dead-ending
 * the user with a "couldn't find anything" message.
 */
export function resolveSearchRoute(rawQuery) {
  const query = rawQuery.trim().toLowerCase();
  if (!query) return null;

  const queryTokens = tokenize(query);

  let bestPath = null;
  let bestScore = 0;

  for (const route of SEARCH_ROUTES) {
    const score = Math.max(...route.keywords.map((k) => keywordScore(query, queryTokens, k)));
    if (score > bestScore) {
      bestScore = score;
      bestPath = route.path;
    }
  }

  return bestPath
    ? { path: bestPath, matched: true }
    : { path: FALLBACK_ROUTE, matched: false };
}
