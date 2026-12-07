import { useEffect, useMemo, useRef, useState } from 'react';
import {
  BrowserRouter,
  Link,
  Route,
  Routes,
  useLocation,
  useNavigate,
} from 'react-router-dom';
import {
  ArrowLeft,
  ArrowRight,
  Brain,
  Clock,
  ExternalLink,
  Menu,
  Moon,
  Search,
  Sun,
  X,
} from 'lucide-react';
import rawManifest from './data/manifest.json';
import type { DocMeta, Manifest, TocHeading } from './types';
import { Sidebar } from './components/Sidebar';
import { MarkdownViewer } from './components/MarkdownViewer';
import { TableOfContents } from './components/TableOfContents';
import { SearchModal } from './components/SearchModal';

const manifest = rawManifest as Manifest;

function GuideLayout() {
  const location = useLocation();
  const navigate = useNavigate();

  const [theme, setTheme] = useState<'light' | 'dark'>(() => {
    const saved = localStorage.getItem('aisd-theme');
    if (saved === 'light' || saved === 'dark') return saved;
    return window.matchMedia('(prefers-color-scheme: dark)').matches
      ? 'dark'
      : 'light';
  });

  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [markdown, setMarkdown] = useState<string>('');
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);
  const [headings, setHeadings] = useState<TocHeading[]>([]);
  const articleRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme);
    localStorage.setItem('aisd-theme', theme);
  }, [theme]);

  // Global keyboard shortcut Cmd+K / Ctrl+K for search
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setSearchOpen((prev) => !prev);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  // Normalize pathname to match doc.slug
  const normalizedSlug = useMemo(() => {
    let p = location.pathname.replace(/^\/+|\/+$/g, '');
    if (p.endsWith('.md')) {
      p = p.slice(0, -3);
    }
    if (p === 'README') return '';
    return p;
  }, [location.pathname]);

  const currentIndex = useMemo(() => {
    const idx = manifest.docs.findIndex((d) => d.slug === normalizedSlug);
    if (idx !== -1) return idx;
    // Check if it's a folder path like "00-interview-prep" -> match README inside it
    const folderIdx = manifest.docs.findIndex(
      (d) =>
        d.slug === `${normalizedSlug}/README` ||
        d.slug.startsWith(`${normalizedSlug}/`)
    );
    return folderIdx;
  }, [normalizedSlug]);

  const currentDoc: DocMeta | null =
    currentIndex >= 0 ? manifest.docs[currentIndex] : null;
  const prevDoc = currentIndex > 0 ? manifest.docs[currentIndex - 1] : null;
  const nextDoc =
    currentIndex >= 0 && currentIndex < manifest.docs.length - 1
      ? manifest.docs[currentIndex + 1]
      : null;

  // Fetch markdown content
  useEffect(() => {
    if (!currentDoc) {
      setLoading(false);
      setError('Document not found.');
      setMarkdown('');
      return;
    }

    let cancelled = false;
    setLoading(true);
    setError(null);

    fetch(`/content/${currentDoc.filePath}`)
      .then((res) => {
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        return res.text();
      })
      .then((text) => {
        if (!cancelled) {
          setMarkdown(text);
          setLoading(false);
        }
      })
      .catch((err) => {
        if (!cancelled) {
          setError(
            err instanceof Error ? err.message : 'Failed to load document'
          );
          setLoading(false);
        }
      });

    return () => {
      cancelled = true;
    };
  }, [currentDoc]);

  // Extract headings for Table of Contents & handle hash scrolling
  useEffect(() => {
    if (loading || !articleRef.current) {
      setHeadings([]);
      return;
    }

    const timer = setTimeout(() => {
      const container = articleRef.current;
      if (!container) return;

      const els = container.querySelectorAll('h2[id], h3[id]');
      const extracted: TocHeading[] = Array.from(els).map((el) => ({
        id: el.id,
        text: el.textContent || '',
        level: el.tagName === 'H2' ? 2 : 3,
      }));
      setHeadings(extracted);

      if (location.hash) {
        const targetId = decodeURIComponent(location.hash.slice(1));
        const target = document.getElementById(targetId);
        if (target) {
          target.scrollIntoView({ behavior: 'smooth', block: 'start' });
          return;
        }
      }
      window.scrollTo({ top: 0 });
    }, 30);

    return () => clearTimeout(timer);
  }, [markdown, loading, location.hash]);

  return (
    <div className="app-shell">
      <header className="top-header">
        <div className="header-left">
          <button
            type="button"
            className="mobile-menu-btn"
            onClick={() => setMobileMenuOpen((v) => !v)}
            aria-label="Toggle navigation menu"
          >
            {mobileMenuOpen ? <X size={20} /> : <Menu size={20} />}
          </button>

          <Link to="/" className="brand-link">
            <span className="brand-icon">
              <Brain size={20} />
            </span>
            <span className="brand-text">AI System Design Guide</span>
          </Link>
        </div>

        <div className="header-center">
          <button
            type="button"
            className="search-trigger"
            onClick={() => setSearchOpen(true)}
          >
            <Search size={15} />
            <span>Search 143 notes...</span>
            <kbd className="kbd">⌘K</kbd>
          </button>
        </div>

        <div className="header-right">
          <a
            href="https://github.com/lokesh046"
            target="_blank"
            rel="noopener noreferrer"
            className="header-icon-link"
            title="GitHub"
          >
            <span>GitHub</span>
            <ExternalLink size={14} />
          </a>

          <button
            type="button"
            className="theme-toggle-btn"
            onClick={() => setTheme((t) => (t === 'dark' ? 'light' : 'dark'))}
            aria-label={`Switch to ${theme === 'dark' ? 'light' : 'dark'} mode`}
            title={`Switch to ${theme === 'dark' ? 'light' : 'dark'} mode`}
          >
            {theme === 'dark' ? <Sun size={18} /> : <Moon size={18} />}
          </button>
        </div>
      </header>

      <div className="main-grid">
        {/* Left Sidebar */}
        <aside className={`left-sidebar ${mobileMenuOpen ? 'open' : ''}`}>
          <Sidebar
            sections={manifest.sections}
            activeSlug={currentDoc ? currentDoc.slug : ''}
            stats={manifest.stats}
            onNavigate={() => setMobileMenuOpen(false)}
          />
        </aside>

        {mobileMenuOpen && (
          <div
            className="mobile-backdrop"
            onClick={() => setMobileMenuOpen(false)}
          />
        )}

        {/* Main Content */}
        <main className="content-area">
          {currentDoc ? (
            <div className="content-wrapper">
              <div className="doc-meta-bar">
                <span className="doc-breadcrumb">
                  {currentDoc.sectionTitle}
                </span>
                <span className="doc-reading-time">
                  <Clock size={13} />
                  <span>{currentDoc.readingMinutes} min read</span>
                  <span>·</span>
                  <span>{currentDoc.words.toLocaleString()} words</span>
                </span>
              </div>

              {loading ? (
                <div className="doc-loading">Loading note...</div>
              ) : error ? (
                <div className="doc-error">
                  <h2>Unable to load document</h2>
                  <p>{error}</p>
                  <button
                    type="button"
                    className="btn-primary"
                    onClick={() => navigate('/')}
                  >
                    Return to Overview
                  </button>
                </div>
              ) : (
                <article ref={articleRef}>
                  <MarkdownViewer
                    content={markdown}
                    currentFilePath={currentDoc.filePath}
                    theme={theme}
                  />
                </article>
              )}

              {/* Previous / Next Navigation */}
              {!loading && !error && (
                <nav className="doc-pager" aria-label="Chapter navigation">
                  {prevDoc ? (
                    <Link
                      to={prevDoc.slug ? `/${prevDoc.slug}` : '/'}
                      className="pager-card prev"
                    >
                      <span className="pager-label">
                        <ArrowLeft size={14} /> Previous
                      </span>
                      <span className="pager-title">{prevDoc.title}</span>
                      <span className="pager-section">
                        {prevDoc.sectionTitle}
                      </span>
                    </Link>
                  ) : (
                    <div />
                  )}

                  {nextDoc ? (
                    <Link
                      to={nextDoc.slug ? `/${nextDoc.slug}` : '/'}
                      className="pager-card next"
                    >
                      <span className="pager-label">
                        Next <ArrowRight size={14} />
                      </span>
                      <span className="pager-title">{nextDoc.title}</span>
                      <span className="pager-section">
                        {nextDoc.sectionTitle}
                      </span>
                    </Link>
                  ) : (
                    <div />
                  )}
                </nav>
              )}
            </div>
          ) : (
            <div className="doc-error">
              <h2>Page Not Found</h2>
              <p>
                No note matched <code>{location.pathname}</code>.
              </p>
              <button
                type="button"
                className="btn-primary"
                onClick={() => navigate('/')}
              >
                Go to Overview
              </button>
            </div>
          )}
        </main>

        {/* Right Table of Contents */}
        <TableOfContents headings={headings} />
      </div>

      <SearchModal isOpen={searchOpen} onClose={() => setSearchOpen(false)} />
    </div>
  );
}

export function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="*" element={<GuideLayout />} />
      </Routes>
    </BrowserRouter>
  );
}

export default App;
