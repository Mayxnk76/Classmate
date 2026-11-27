import { useEffect, useState, useCallback } from 'react';
import { UserRound, Search, Ban, CheckCircle2 } from 'lucide-react';
import api, { getErrorMessage } from '../../services/api';
import { useToast } from '../../hooks/useToast';
import StatusBadge from '../../components/StatusBadge';
import Spinner from '../../components/Spinner';
import EmptyState from '../../components/EmptyState';
import Pagination from '../../components/Pagination';
import { formatDate } from '../../utils/format';

export default function AdminUsers() {
  const toast = useToast();
  const [items, setItems] = useState(null);
  const [meta, setMeta] = useState({ total: 0, totalPages: 1 });
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState('');
  const [searchInput, setSearchInput] = useState('');
  const [busyId, setBusyId] = useState(null);

  const load = useCallback(
    async (p = 1, s = search) => {
      try {
        const res = await api.get('/admin/users', { params: { page: p, limit: 12, search: s } });
        setItems(res.data.data.items);
        setMeta({ total: res.data.data.total, totalPages: res.data.data.totalPages });
        setPage(p);
      } catch (err) {
        toast.error(getErrorMessage(err));
        setItems([]);
      }
    },
    [search, toast]
  );

  useEffect(() => {
    load(1);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const toggleStatus = async (user) => {
    setBusyId(user._id);
    try {
      await api.patch(`/admin/users/${user._id}/status`, { isActive: !user.isActive });
      toast.success(user.isActive ? `${user.name} disabled.` : `${user.name} re-enabled.`);
      load(page, search);
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setBusyId(null);
    }
  };

  const UserCard = ({ u }) => (
    <div className="card flex items-center justify-between gap-3 p-4">
      <div className="flex min-w-0 items-center gap-3">
        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-slate-200 font-bold text-slate-600 dark:bg-slate-700 dark:text-slate-200">
          {(u.name || '?')[0].toUpperCase()}
        </div>
        <div className="min-w-0">
          <p className="flex flex-wrap items-center gap-1.5 font-medium text-slate-900 dark:text-slate-100">
            {u.name} <StatusBadge status={u.isActive ? 'active' : 'disabled'} />
            {u.role === 'admin' && <span className="rounded-full bg-brand-50 px-2 py-0.5 text-[11px] font-semibold text-brand-700 dark:bg-brand-900/40 dark:text-brand-200">admin</span>}
          </p>
          <p className="truncate text-xs text-slate-500 dark:text-slate-400">{u.email} · joined {formatDate(u.createdAt)}</p>
        </div>
      </div>
      {u.role !== 'admin' && (
        <button
          onClick={() => toggleStatus(u)}
          disabled={busyId === u._id}
          className={`shrink-0 px-3 py-2 text-xs ${u.isActive ? 'btn-danger' : 'btn-primary'}`}
          title={u.isActive ? 'Disable account' : 'Enable account'}
        >
          {u.isActive ? <><Ban className="h-3.5 w-3.5" /> Disable</> : <><CheckCircle2 className="h-3.5 w-3.5" /> Enable</>}
        </button>
      )}
    </div>
  );

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900 dark:text-white">User management</h1>
        <p className="text-sm text-slate-500 dark:text-slate-400">Disabled students can no longer log in or keep their session.</p>
      </div>

      <form
        onSubmit={(e) => {
          e.preventDefault();
          setSearch(searchInput);
          load(1, searchInput);
        }}
        className="flex max-w-md gap-2"
      >
        <div className="relative flex-1">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input className="input pl-9" placeholder="Search name or email…" value={searchInput} onChange={(e) => setSearchInput(e.target.value)} aria-label="Search users" />
        </div>
        <button type="submit" className="btn-primary px-4">Search</button>
      </form>

      {items === null ? (
        <Spinner className="min-h-[30vh]" />
      ) : items.length === 0 ? (
        <EmptyState icon={UserRound} title="No users found" description="Try a different search." />
      ) : (
        <>
          <div className="space-y-3">
            {items.map((u) => (
              <UserCard key={u._id} u={u} />
            ))}
          </div>
          <Pagination page={page} totalPages={meta.totalPages} onPageChange={(p) => load(p)} />
        </>
      )}
    </div>
  );
}
