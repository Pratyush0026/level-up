import { useCallback, useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { ArrowLeft, History } from "lucide-react";
import { resolveSearchRoute } from "../../utils/searchNavigation";
import "./SmartSearchBar.css";

// ── Icon imports — drop your Figma SVGs into src/assets/icons/ ──
import aiSparkleIcon from "../../assets/icons/ai-sparkle.svg";
import searchIcon from "../../assets/icons/search-icon.svg";

const RECENT_SEARCHES_KEY = "lu_recent_searches";
const DEFAULT_RECENT_SEARCHES = [
  "Show my rewards",
  "Any good deals?",
  "Facing a problem",
  "Latest offers",
];

function loadRecentSearches() {
  try {
    const raw = localStorage.getItem(RECENT_SEARCHES_KEY);
    return raw === null ? DEFAULT_RECENT_SEARCHES : JSON.parse(raw);
  } catch {
    return DEFAULT_RECENT_SEARCHES;
  }
}

export default function SmartSearchBar() {
  const navigate = useNavigate();
  const inputRef = useRef(null);

  const [isOpen, setIsOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [hint, setHint] = useState("");
  const [recentSearches, setRecentSearches] = useState(loadRecentSearches);

  useEffect(() => {
    if (!isOpen) return;

    const frame = requestAnimationFrame(() => inputRef.current?.focus());
    const handleKeyDown = (event) => {
      if (event.key === "Escape") setIsOpen(false);
    };
    window.addEventListener("keydown", handleKeyDown);

    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [isOpen]);

  const saveRecentSearch = useCallback((text) => {
    setRecentSearches((prev) => {
      const next = [
        text,
        ...prev.filter((item) => item.toLowerCase() !== text.toLowerCase()),
      ].slice(0, 4);
      localStorage.setItem(RECENT_SEARCHES_KEY, JSON.stringify(next));
      return next;
    });
  }, []);

  const goToQuery = useCallback(
    (text) => {
      const route = resolveSearchRoute(text);
      if (!route) {
        setHint("Couldn't find a matching screen for that yet.");
        return;
      }
      saveRecentSearch(text);
      setQuery("");
      setHint("");
      setIsOpen(false);
      navigate(route);
    },
    [navigate, saveRecentSearch],
  );

  const handleSubmit = (event) => {
    event.preventDefault();
    if (query.trim()) goToQuery(query.trim());
  };

  const handleClearRecent = () => {
    setRecentSearches([]);
    localStorage.setItem(RECENT_SEARCHES_KEY, JSON.stringify([]));
  };

  const closeOverlay = () => {
    setIsOpen(false);
    setHint("");
  };

  return (
    <>
      <button
        type="button"
        className="smart-search-trigger"
        onClick={() => setIsOpen(true)}
      >
        <img className="smart-search-trigger__icon" src={aiSparkleIcon} alt="" />
        <span className="smart-search-trigger__placeholder">
          Ask me anything about benefits
        </span>
        <img className="smart-search-trigger__search-icon" src={searchIcon} alt="" />
      </button>

      <div className={`search-overlay ${isOpen ? "is-open" : ""}`}>
        <div className="search-overlay__scrim" onClick={closeOverlay} />

        <div className="search-overlay__sheet">
          <div className="search-overlay__header">
            <button
              type="button"
              className="search-overlay__back"
              onClick={closeOverlay}
              aria-label="Close search"
            >
              <ArrowLeft size={20} />
            </button>
            <h2 className="search-overlay__title">Ask anything</h2>
          </div>

          <form className="search-overlay__bar" onSubmit={handleSubmit}>
            <img className="search-overlay__bar-icon" src={aiSparkleIcon} alt="" />
            <input
              ref={inputRef}
              className="search-overlay__input"
              type="text"
              value={query}
              onChange={(event) => {
                setQuery(event.target.value);
                if (hint) setHint("");
              }}
              placeholder="Ask me anything about benefits"
            />
            <button
              type="submit"
              className="search-overlay__submit"
              aria-label="Search"
            >
              <img src={searchIcon} alt="" />
            </button>
          </form>

          {hint && <p className="search-overlay__hint">{hint}</p>}

          {recentSearches.length > 0 && (
            <div className="search-overlay__recent">
              <div className="search-overlay__recent-header">
                <span>Recent searches</span>
                <button
                  type="button"
                  className="search-overlay__clear"
                  onClick={handleClearRecent}
                >
                  Clear
                </button>
              </div>

              <div className="search-overlay__chips">
                {recentSearches.map((text) => (
                  <button
                    key={text}
                    type="button"
                    className="search-overlay__chip"
                    onClick={() => goToQuery(text)}
                  >
                    <History size={14} className="search-overlay__chip-icon" />
                    {text}
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    </>
  );
}
