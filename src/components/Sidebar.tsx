import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ChevronDown, ChevronRight, BookOpen, FileText } from 'lucide-react';
import type { Section } from '../types';

interface SidebarProps {
  sections: Section[];
  activeSlug: string;
  stats: {
    totalDocs: number;
    totalChapters: number;
    totalWords: number;
  };
  onNavigate?: () => void;
}

export function Sidebar({
  sections,
  activeSlug,
  stats,
  onNavigate,
}: SidebarProps) {
  const [openSections, setOpenSections] = useState<Record<string, boolean>>({});

  // Auto-expand the section containing the active document
  useEffect(() => {
    const activeSection = sections.find((s) =>
      s.items.some((item) => item.slug === activeSlug)
    );
    if (activeSection) {
      setOpenSections((prev) => ({
        ...prev,
        [activeSection.id]: true,
      }));
    }
  }, [activeSlug, sections]);

  const toggleSection = (id: string) => {
    setOpenSections((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  return (
    <nav className="sidebar-nav" aria-label="Guide chapters">
      <div className="sidebar-stats">
        <span>{stats.totalDocs} Notes</span>
        <span>·</span>
        <span>{stats.totalChapters} Chapters</span>
        <span>·</span>
        <span>{Math.round(stats.totalWords / 1000)}k Words</span>
      </div>

      <div className="sidebar-sections">
        {sections.map((section) => {
          const isSingleOverview =
            section.id === 'overview' && section.items.length === 1;

          if (isSingleOverview) {
            const doc = section.items[0];
            const isActive = doc.slug === activeSlug;
            return (
              <div key={section.id} className="sidebar-group">
                <Link
                  to="/"
                  className={`sidebar-overview-link ${isActive ? 'active' : ''}`}
                  onClick={onNavigate}
                >
                  <BookOpen size={16} />
                  <span>Overview & Quick Start</span>
                </Link>
              </div>
            );
          }

          const isOpen = !!openSections[section.id];
          const hasActive = section.items.some((d) => d.slug === activeSlug);

          return (
            <div key={section.id} className="sidebar-group">
              <button
                type="button"
                className={`sidebar-section-btn ${hasActive ? 'has-active' : ''}`}
                onClick={() => toggleSection(section.id)}
                aria-expanded={isOpen}
              >
                <span className="sidebar-chevron">
                  {isOpen ? <ChevronDown size={15} /> : <ChevronRight size={15} />}
                </span>
                <span className="sidebar-section-title">{section.title}</span>
                <span className="sidebar-count">{section.items.length}</span>
              </button>

              {isOpen && (
                <ul className="sidebar-items">
                  {section.items.map((item) => {
                    const isActive = item.slug === activeSlug;
                    const to = item.slug ? `/${item.slug}` : '/';
                    return (
                      <li key={item.filePath}>
                        <Link
                          to={to}
                          className={`sidebar-item-link ${isActive ? 'active' : ''}`}
                          onClick={onNavigate}
                          title={item.title}
                        >
                          <FileText size={13} className="sidebar-item-icon" />
                          <span>{item.title}</span>
                        </Link>
                      </li>
                    );
                  })}
                </ul>
              )}
            </div>
          );
        })}
      </div>
    </nav>
  );
}
