// Maps a typed or spoken query to a route already registered in App.jsx.
// Add a new entry here whenever a screen should become reachable from search.
const SEARCH_ROUTES = [
  { path: "/home", keywords: ["home", "dashboard"] },
  { path: "/wallet", keywords: ["wallet", "money", "balance", "add money"] },
  { path: "/rewards", keywords: ["reward", "rewards", "redeem", "subscription"] },
  { path: "/leaderboard", keywords: ["leaderboard", "rank", "ranking"] },
  { path: "/benefits-plus", keywords: ["benefit", "benefits", "plus", "coupon", "coupons"] },
  { path: "/profile", keywords: ["profile", "account", "settings"] },
  { path: "/notifications", keywords: ["notification", "notifications", "alert"] },
  { path: "/energy-index", keywords: ["energy"] },
  { path: "/work-life", keywords: ["work life", "work-life", "wellness"] },
  { path: "/hidden-money", keywords: ["hidden money", "leakage", "savings"] },
  { path: "/future-you", keywords: ["future you", "future", "prediction"] },
  { path: "/stories", keywords: ["wrapped", "story", "stories"] },
  { path: "/loan-offers", keywords: ["loan", "loans", "salary advance"] },
  { path: "/progress", keywords: ["progress", "life score"] },
];

export function resolveSearchRoute(rawQuery) {
  const query = rawQuery.trim().toLowerCase();
  if (!query) return null;

  const match = SEARCH_ROUTES.find(({ keywords }) =>
    keywords.some((keyword) => query.includes(keyword)),
  );

  return match?.path || null;
}
