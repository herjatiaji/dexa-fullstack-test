import React, { useEffect, useRef, useState } from 'react';
import { Loader2, Search, X } from 'lucide-react';

export interface SearchSuggestion {
  id: string;
  title: string;
  subtitle?: string;
  meta?: string;
  value: string;
}

export interface SearchAutocompleteProps {
  label?: string;
  placeholder?: string;
  value: string;
  onChange: (value: string) => void;
  onSelect?: (item: SearchSuggestion) => void;
  fetchSuggestions: (query: string) => Promise<SearchSuggestion[]>;
  minChars?: number;
  debounceMs?: number;
  emptyText?: string;
}

function HighlightMatch({ text, query }: { text: string; query: string }) {
  const clean = query.trim();
  if (!clean) return <>{text}</>;

  const lowerText = text.toLowerCase();
  const lowerQuery = clean.toLowerCase();
  const idx = lowerText.indexOf(lowerQuery);
  if (idx === -1) return <>{text}</>;

  return (
    <>
      {text.slice(0, idx)}
      <mark className="rounded bg-brand-100 px-0.5 font-semibold text-brand-900">
        {text.slice(idx, idx + clean.length)}
      </mark>
      {text.slice(idx + clean.length)}
    </>
  );
}

export const SearchAutocomplete: React.FC<SearchAutocompleteProps> = ({
  label,
  placeholder = 'Cari...',
  value,
  onChange,
  onSelect,
  fetchSuggestions,
  minChars = 1,
  debounceMs = 180,
  emptyText = 'Tidak ada karyawan yang cocok',
}) => {
  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [suggestions, setSuggestions] = useState<SearchSuggestion[]>([]);
  const [activeIndex, setActiveIndex] = useState(-1);

  const containerRef = useRef<HTMLDivElement>(null);
  const reqIdRef = useRef(0);
  const skipNextFetchRef = useRef(false);

  // Close dropdown when clicking outside
  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  // Fetch debounced suggestions whenever input value changes
  useEffect(() => {
    if (skipNextFetchRef.current) {
      skipNextFetchRef.current = false;
      return;
    }

    const trimmed = value.trim();
    if (trimmed.length < minChars) {
      setSuggestions([]);
      setLoading(false);
      setActiveIndex(-1);
      return;
    }

    const currentReqId = ++reqIdRef.current;
    setLoading(true);

    const timer = setTimeout(async () => {
      try {
        const results = await fetchSuggestions(trimmed);
        if (currentReqId !== reqIdRef.current) return;
        setSuggestions(results);
        setActiveIndex(-1);
      } catch {
        if (currentReqId !== reqIdRef.current) return;
        setSuggestions([]);
      } finally {
        if (currentReqId === reqIdRef.current) {
          setLoading(false);
        }
      }
    }, debounceMs);

    return () => clearTimeout(timer);
  }, [value, minChars, debounceMs, fetchSuggestions]);

  const selectItem = (item: SearchSuggestion) => {
    skipNextFetchRef.current = true;
    onChange(item.value);
    onSelect?.(item);
    setOpen(false);
    setActiveIndex(-1);
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (!open) return;

    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setActiveIndex((prev) => (prev < suggestions.length - 1 ? prev + 1 : 0));
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setActiveIndex((prev) => (prev > 0 ? prev - 1 : suggestions.length - 1));
    } else if (e.key === 'Enter' && activeIndex >= 0 && suggestions[activeIndex]) {
      e.preventDefault();
      selectItem(suggestions[activeIndex]);
    } else if (e.key === 'Escape') {
      setOpen(false);
    }
  };

  const showDropdown = open && value.trim().length >= minChars;

  return (
    <div ref={containerRef} className="relative space-y-1">
      {label && <label className="block text-sm font-medium text-slate-700">{label}</label>}

      <div className="relative">
        <div className="pointer-events-none absolute inset-y-0 left-0 flex items-center pl-3 text-slate-400">
          {loading ? (
            <Loader2 className="h-4 w-4 animate-spin text-brand-600" />
          ) : (
            <Search className="h-4 w-4" />
          )}
        </div>

        <input
          type="text"
          value={value}
          placeholder={placeholder}
          autoComplete="off"
          onFocus={() => {
            if (value.trim().length >= minChars) setOpen(true);
          }}
          onChange={(e) => {
            const next = e.target.value;
            onChange(next);
            setOpen(next.trim().length >= minChars);
          }}
          onKeyDown={handleKeyDown}
          className="block w-full rounded-lg border border-slate-300 bg-white py-2 pl-9 pr-8 text-sm text-slate-900 placeholder-slate-400 transition-colors focus:border-brand-600 focus:outline-none focus:ring-2 focus:ring-brand-500/20"
        />

        {value && (
          <button
            type="button"
            aria-label="Hapus pencarian"
            onClick={() => {
              onChange('');
              setSuggestions([]);
              setOpen(false);
            }}
            className="absolute inset-y-0 right-0 flex items-center pr-2.5 text-slate-400 hover:text-slate-600"
          >
            <X className="h-4 w-4" />
          </button>
        )}
      </div>

      {showDropdown && (
        <div className="absolute left-0 right-0 z-30 mt-1 max-h-64 overflow-y-auto rounded-lg border border-slate-200 bg-white py-1 shadow-lg">
          {loading && suggestions.length === 0 ? (
            <div className="px-3.5 py-2.5 text-xs text-slate-500">Mencari karyawan...</div>
          ) : suggestions.length === 0 ? (
            <div className="px-3.5 py-2.5 text-xs text-slate-500">{emptyText}</div>
          ) : (
            suggestions.map((item, idx) => (
              <button
                key={item.id}
                type="button"
                onMouseDown={(e) => {
                  e.preventDefault();
                  selectItem(item);
                }}
                onMouseEnter={() => setActiveIndex(idx)}
                className={`flex w-full items-center justify-between gap-3 px-3.5 py-2 text-left transition-colors ${
                  idx === activeIndex ? 'bg-brand-50 text-brand-900' : 'hover:bg-slate-50'
                }`}
              >
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-medium text-slate-900">
                    <HighlightMatch text={item.title} query={value} />
                  </p>
                  {item.subtitle && (
                    <p className="truncate text-xs text-slate-500">
                      <HighlightMatch text={item.subtitle} query={value} />
                    </p>
                  )}
                </div>
                {item.meta && (
                  <span className="shrink-0 rounded bg-slate-100 px-2 py-0.5 font-mono text-[11px] font-medium text-slate-700">
                    <HighlightMatch text={item.meta} query={value} />
                  </span>
                )}
              </button>
            ))
          )}
        </div>
      )}
    </div>
  );
};
