import { useEffect, useState, useCallback, useRef } from 'react';
import { FolderOpen, Search, SlidersHorizontal, X, Upload } from 'lucide-react';
import api from '../services/api';
import MaterialCard from '../components/MaterialCard';
import Pagination from '../components/Pagination';
import Spinner from '../components/Spinner';
import EmptyState from '../components/EmptyState';

const SEMESTERS = [1, 2, 3, 4];
const FILE_TYPES = ['pdf', 'ppt', 'pptx'];
const SORTS = [
  { value: 'newest', label: 'Newest first' },
  { value: 'oldest', label: 'Oldest first' },
  { value: 'title', label: 'Title (A–Z)' },
];

export default function BrowseMaterials() {
  const [subjects, setSubjects] = useState([]);
  const [items, setItems] = useState(null);
  const [meta, setMeta] = useState({ total: 0, totalPages: 1 });
  const [showFilters, setShowFilters] = useState(false);
  const [keywordInput, setKeywordInput] = useState('');
  const [error, setError] = useState('');
  const abortRef = useRef(null);

  const [filters, setFilters] = useState({ keyword: '', semester: '', subject: '', unit: '', fileType: '', tag: '', sort: 'newest' });
  const [page, setPage] = useState(1);

  useEffect(() => {
    api
      .get('/subjects')
      .then((res) => setSubjects(res.data.data))
      .catch(() => {});
  }, []);

  const load = useCallback(async (p = 1) => {
    if (abortRef.current) abortRef.current.abort();
    abortRef.current = new AbortController();
    try {
      const res = await api.get('/materials', {
        params: { ...filters, page: p, limit: 12 },
        signal: abortRef.current.signal,
      });
      const data = res.data.data;
      setItems(data.items || []);
      setMeta({ total: data.total, totalPages: data.totalPages });
      setPage(p);
      setError('');
    } catch (err) {
      if (axiosAborted(err)) return;
      setError('Could not load materials. Please check your connection and try again.');
      setItems((prev) => prev || []);
    }
  }, [filters]);

  useEffect(() => {
    load(1);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [filters]);

  const applyKeyword = (e) => {
    e.preventDefault();
    setFilters((f) => ({ ...f, keyword: keywordInput }));
  };

  const clearAll = () => {
    setKeywordInput('');
    setFilters({ keyword: '', semester: '', subject: '', unit: '', fileType: '', tag: '', sort: 'newest' });
    setShowFilters(false);
  };

  const activeCount = Object.entries(filters).filter(([k, v]) => k !== 'sort' && v).length;
  const subjectOptions = filters.semester ? subjects.filter((s) => s.semester === Number(filters.semester)) : subjects;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900 dark:text-white">Browse materials</h1>
        <p className="text-sm text-slate-500 dark:text-slate-400">Approved study material from your class. {meta.total ? `${meta.total} available.` : ''}</p>
      </div>

      {/* Search bar */}
      <form onSubmit={applyKeyword} className="flex gap-2">
        <div className="relative flex-1">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" aria-hidden="true" />
          <input
            type="search"
            className="input pl-9"
            placeholder="Search by title, description or tag…"
            aria-label="Search materials"
            value={keywordInput}
            onChange={(e) => setKeywordInput(e.target.value)}
          />
        </div>
        <button type="submit" className="btn-primary px-4">Search</button>
        <button
          type="button"
          onClick={() => setShowFilters((s) => !s)}
          className="btn-secondary px-3 relative"
          aria-expanded={showFilters}
        >
          <SlidersHorizontal className="h-4 w-4 sm:mr-1" />
          <span className="hidden sm:inline">Filters</span>
          {activeCount > 0 && (
            <span className="absolute -right-1 -top-1 flex h-5 w-5 items-center justify-center rounded-full bg-brand-600 text-[10px] font-bold text-white">
              {activeCount}
            </span>
          )}
        </button>
      </form>

      {/* Filters */}
      {showFilters && (
        <div className="card grid gap-3 p-4 sm:grid-cols-2 lg:grid-cols-4">
          <Select label="Semester" value={filters.semester} onChange={(v) => setFilters((f) => ({ ...f, semester: v, subject: '' }))} options={SEMESTERS.map((s) => ({ value: String(s), label: `Semester ${s}` }))} placeholder="All semesters" />
          <Select label="Subject" value={filters.subject} onChange={(v) => setFilters((f) => ({ ...f, subject: v }))} options={subjectOptions.map((s) => ({ value: s._id, label: s.name }))} placeholder="All subjects" />
          <Select label="File type" value={filters.fileType} onChange={(v) => setFilters((f) => ({ ...f, fileType: v }))} options={FILE_TYPES.map((t) => ({ value: t, label: t.toUpperCase() }))} placeholder="All types" />
          <div>
            <label className="label" htmlFor="browse-unit">Unit</label>
            <input id="browse-unit" className="input" placeholder="e.g. Unit 3" value={filters.unit} onChange={(e) => setFilters((f) => ({ ...f, unit: e.target.value }))} />
          </div>
          <div>
            <label className="label" htmlFor="browse-tag">Tag</label>
            <input id="browse-tag" className="input" placeholder="e.g. dsa" value={filters.tag} onChange={(e) => setFilters((f) => ({ ...f, tag: e.target.value }))} />
          </div>
          <div>
            <label className="label" htmlFor="browse-sort">Sort by</label>
            <select id="browse-sort" className="input" value={filters.sort} onChange={(e) => setFilters((f) => ({ ...f, sort: e.target.value }))}>
              {SORTS.map((o) => (
                <option key={o.value} value={o.value}>{o.label}</option>
              ))}
            </select>
          </div>
          <div className="flex items-end">
            <button type="button" onClick={clearAll} className="btn-secondary w-full">
              <X className="h-4 w-4" /> Clear filters
            </button>
          </div>
        </div>
      )}

      {error ? (
        <EmptyState icon={X} title="Something went wrong" description={error} action={<button onClick={() => load(1)} className="btn-primary">Retry</button>} />
      ) : items === null ? (
        <Spinner className="min-h-[30vh]" label="Searching materials…" />
      ) : items.length === 0 ? (
        <EmptyState
          icon={FolderOpen}
          title="No materials found"
          description="Try different keywords or filters — or share the first note for this topic yourself."
          action={
            <button onClick={clearAll} className="btn-secondary mt-2">
              <X className="h-4 w-4" /> Clear filters
            </button>
          }
        />
      ) : (
        <>
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
            {items.map((m) => (
              <MaterialCard key={m._id} material={m} />
            ))}
          </div>
          <Pagination page={page} totalPages={meta.totalPages} onPageChange={(p) => load(p)} />
        </>
      )}
    </div>
  );
}

function axiosAborted(err) {
  return err?.code === 'ERR_CANCELED' || err?.name === 'CanceledError' || err?.name === 'AbortError';
}

function Select({ label, value, onChange, options, placeholder }) {
  const id = `browse-${label.toLowerCase().replace(/\s+/g, '-')}`;
  return (
    <div>
      <label className="label" htmlFor={id}>{label}</label>
      <select id={id} className="input" value={value} onChange={(e) => onChange(e.target.value)}>
        <option value="">{placeholder}</option>
        {options.map((o) => (
          <option key={o.value} value={o.value}>{o.label}</option>
        ))}
      </select>
    </div>
  );
}
