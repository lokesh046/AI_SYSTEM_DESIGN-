import { useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Search, X, FileText, ArrowRight } from 'lucide-react';
import type { SearchEntry } from '../types';

interface SearchModalProps {
  isOpen: boolean;
  onClose: () => void;
}

interface SearchResult extends SearchEntry {
  snippet: string;
  score: number;
}

export function SearchModal({ isOpen, onClose }: SearchModalProps) {
  const [query, setQuery] = useState('');
  const [entries, setEntries] = useState<SearchEntry[] | null>(null);
  const [selectedIndex, setSelectedIndex] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);
  const navigate = useNavigate();

  useEffect(() => {
    if (!isOpen) return;
    setTimeout(() => inputRef.current?.focus(), 20);

    if (!entries) {
      fetch('/search-index.json')
        .then((res) => res.json())
        .then((data: SearchEntry[]) => setEntries(data))
        .catch(() => setEntries([]));
    }
  }, [isOpen, entries]);

  useEffect(() => {
    if (!isOpen) {
      setQuery('');
      setSelectedIndex(0);
    }
  }, [isOpen]);

  const results = useMemo<SearchResult[]>(() => {
    if (!entries) return [];
    const q = query.trim().toLowerCase();
    if (!q) {
      return entries.slice(0, 12).map((e) => ({
        ...e,
        snippet: e.text.slice(0, 140) + (e.text.length > 140 ? '…' : ''),
        score: 0,
      }));
    }

    const terms = q.split(/\s+/).filter(Boolean);
    const matched: SearchResult[] = [];

    for (const entry of entries) {
      const titleLower = entry.title.toLowerCase();
      const sectionLower = entry.sectionTitle.toLowerCase();
      const textLower = entry.text.toLowerCase();

      const allMatch = terms.every(
        (t) =>
          titleLower.includes(t) ||
          sectionLower.includes(t) ||
          textLower.includes(t)
      );

      if (!allMatch) continue;

      let score = 0;
      for (const t of terms) {
        if (titleLower.includes(t)) score += 10;
        if (sectionLower.includes(t)) score += 3;
        if (textLower.includes(t)) score += 1;
      }

      const firstTerm = terms[0];
      const idx = textLower.indexOf(firstTerm);
      let snippet = '';
      if (idx !== -1) {
        const start = Math.max(0, idx - 50);
        const end = Math.min(entry.text.length, idx + 120);
        snippet =
          (start > 0 ? '…' : '') +
          entry.text.slice(start, end) +
          (end < entry.text.length ? '…' : '');
      } else {
        snippet = entry.text.slice(0, 140) + (entry.text.length > 140 ? '…' : '');
      }

      matched.push({ ...entry, snippet, score });
    }

    matched.sort((a, b) => b.score - a.score);
    return matched.slice(0, 20);
  }, [entries, query]);

  useEffect(() => {
    setSelectedIndex(0);
  }, [query]);

  if (!isOpen) return null;

  const goToResult = (item: SearchResult) => {
    navigate(item.slug ? `/${item.slug}` : '/');
    onClose();
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Escape') {
      onClose();
    } else if (e.key === 'ArrowDown') {
      e.preventDefault();
      setSelectedIndex((i) => Math.min(i + 1, Math.max(0, results.length - 1)));
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setSelectedIndex((i) => Math.max(i - 1, 0));
    } else if (e.key === 'Enter' && results[selectedIndex]) {
      e.preventDefault();
      goToResult(results[selectedIndex]);
    }
  };

  return (
    <div
      className="search-backdrop"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label="Search guide"
    >
      <div className="search-modal" onClick={(e) => e.stopPropagation()}>
        <div className="search-input-row">
          <Search size={18} className="search-icon" />
          <input
            ref={inputRef}
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            onKeyDown={handleKeyDown}
            placeholder="Search 143 notes (e.g., RAG, MCP, KV cache, LoRA, voice agents)..."
            className="search-input"
          />
          <button
            type="button"
            className="search-close-btn"
            onClick={onClose}
            aria-label="Close search"
          >
            <X size={18} />
          </button>
        </div>

        <div className="search-results">
          {!entries ? (
            <div className="search-empty">Loading search index...</div>
          ) : results.length === 0 ? (
            <div className="search-empty">
              No matching notes found for &ldquo;{query}&rdquo;.
            </div>
          ) : (
            results.map((item, idx) => (
              <button
                key={item.filePath}
                type="button"
                className={`search-result-item ${idx === selectedIndex ? 'selected' : ''}`}
                onMouseEnter={() => setSelectedIndex(idx)}
                onClick={() => goToResult(item)}
              >
                <div className="search-result-header">
                  <FileText size={15} />
                  <span className="search-result-title">{item.title}</span>
                  <span className="search-result-section">
                    {item.sectionTitle}
                  </span>
                  <ArrowRight size={14} className="search-result-arrow" />
                </div>
                <div className="search-result-snippet">{item.snippet}</div>
              </button>
            ))
          )}
        </div>

        <div className="search-footer">
          <span>↑↓ Navigate</span>
          <span>↵ Open</span>
          <span>Esc Close</span>
        </div>
      </div>
    </div>
  );
}
