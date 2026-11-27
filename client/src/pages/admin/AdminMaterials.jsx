import { useEffect, useState, useCallback } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { FolderOpen, Trash2, ChevronDown } from 'lucide-react';
import api, { getErrorMessage } from '../../services/api';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../hooks/useToast';
import StatusBadge from '../../components/StatusBadge';
import Spinner from '../../components/Spinner';
import EmptyState from '../../components/EmptyState';
import Pagination from '../../components/Pagination';
import { formatBytes, formatDate, fileUrl } from '../../utils/format';

const STATUS_FILTERS = ['', 'pending', 'approved', 'rejected'];
const SEMESTERS = ['', 1, 2, 3, 4];

export default function AdminMaterials() {
  const { user } = useAuth();
  const toast = useToast();
  const [searchParams, setSearchParams] = useSearchParams();

  const status = searchParams.get('status') || '';
  const [items, setItems] = useState(null);
  const [meta, setMeta] = useState({ total: 0, totalPages: 1 });
  const [page, setPage] = useState(1);
  const [semester, setSemester] = useState('');

  const load = useCallback(
    async (p = 1) => {
      try {
        const params = { page: p, limit: 12 };
        if (status) params.status = status;
        if (semester) params.semester = semester;
        const res = await api.get('/admin/materials', { params });
        setItems(res.data.data.items);
        setMeta({ total: res.data.data.total, totalPages: res.data.data.totalPages });
        setPage(p);
      } catch (err) {
        toast.error(getErrorMessage(err));
        setItems([]);
      }
    },
    [status, semester, toast]
  );

  useEffect(() => {
    load(1);
  }, [load]);

  const handleDelete = async (m) => {
    if (!window.confirm(`Permanently delete "${m.title}" and its file? This cannot be undone.`)) return;
    try {
      await api.delete(`/admin/materials/${m._id}`);
      toast.success('Material deleted (file cleaned up too).');
      load(page);
    } catch (err) {
      toast.error(getErrorMessage(err));
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900 dark:text-white">Material management</h1>
        <p className="text-sm text-slate-500 dark:text-slate-400">All materials in every status. Delete anything inappropriate or unauthorized.</p>
      </div>

      <div className="flex flex-wrap gap-2">
        {STATUS_FILTERS.map((s) => (
          <button
            key={s || 'all'}
            onClick={() => setSearchParams(s ? { status: s } : {})}
            className={`rounded-full px-4 py-2 text-sm font-medium capitalize transition ${
              status === s
                ? 'bg-brand-600 text-white'
                : 'border border-slate-300 bg-white text-slate-600 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300 dark:hover:bg-slate-800'
            }`}
          >
            {s || 'All'}
          </button>
        ))}
        <div className="ml-auto flex items-center gap-2">
          <label className="text-xs font-medium text-slate-500 dark:text-slate-400" htmlFor="sem-filter">Semester</label>
          <select
            id="sem-filter"
            className="input w-36 py-2"
            value={semester}
            onChange={(e) => setSemester(e.target.value)}
          >
            {SEMESTERS.map((s) => (
              <option key={String(s)} value={s}>{s === '' ? 'All' : `Semester ${s}`}</option>
            ))}
          </select>
        </div>
      </div>

      {items === null ? (
        <Spinner className="min-h-[30vh]" />
      ) : items.length === 0 ? (
        <EmptyState icon={FolderOpen} title="No materials" description="Nothing matches this filter yet." />
      ) : (
        <>
          {/* Desktop table */}
          <div className="table-wrap">
            <table className="w-full divide-y divide-slate-200 dark:divide-slate-800">
              <thead className="bg-slate-50 dark:bg-slate-950/60">
                <tr>
                  <th className="th">Title</th>
                  <th className="th">Student</th>
                  <th className="th">Sem/Subject</th>
                  <th className="th">Status</th>
                  <th className="th">Uploaded</th>
                  <th className="th text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200 bg-white dark:divide-slate-800 dark:bg-slate-900">
                {items.map((m) => (
                  <tr key={m._id}>
                    <td className="td max-w-xs">
                      <Link to={`/materials/${m._id}`} className="font-medium hover:text-brand-600 dark:hover:text-brand-300">{m.title}</Link>
                      <p className="text-xs text-slate-400">{m.file?.fileType?.toUpperCase()} · {formatBytes(m.file?.size)}</p>
                    </td>
                    <td className="td">{m.uploadedBy?.name}</td>
                    <td className="td">S{m.semester} · {m.subject?.name}</td>
                    <td className="td"><StatusBadge status={m.status} /></td>
                    <td className="td whitespace-nowrap">{formatDate(m.createdAt)}</td>
                    <td className="td">
                      <div className="flex justify-end gap-1.5">
                        <a href={fileUrl(m._id, true)} className="btn-secondary px-2 py-1.5 text-xs" download>File</a>
                        <button onClick={() => handleDelete(m)} className="btn-danger px-2 py-1.5 text-xs" aria-label={`Delete ${m.title}`}>
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Mobile cards */}
          <div className="space-y-3 md:hidden">
            {items.map((m) => (
              <div key={m._id} className="card p-4">
                <div className="flex items-start justify-between gap-2">
                  <Link to={`/materials/${m._id}`} className="font-medium text-slate-900 dark:text-slate-100">{m.title}</Link>
                  <StatusBadge status={m.status} />
                </div>
                <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                  {m.uploadedBy?.name} · S{m.semester} {m.subject?.name} · {formatDate(m.createdAt)}
                </p>
                <div className="mt-3 flex gap-2">
                  <a href={fileUrl(m._id, true)} className="btn-secondary flex-1 justify-center px-3 py-2 text-xs" download>Download file</a>
                  <button onClick={() => handleDelete(m)} className="btn-danger px-3 py-2 text-xs">Delete</button>
                </div>
              </div>
            ))}
          </div>

          <Pagination page={page} totalPages={meta.totalPages} onPageChange={(p) => load(p)} />
        </>
      )}
    </div>
  );
}
