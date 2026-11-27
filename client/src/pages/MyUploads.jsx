import { useEffect, useState, useCallback } from 'react';
import { Link } from 'react-router-dom';
import { FolderOpen, Clock, CheckCircle2, XCircle, Pencil, Trash2, FileText } from 'lucide-react';
import api from '../services/api';
import { getErrorMessage } from '../context/AuthContext';
import { useToast } from '../hooks/useToast';
import StatusBadge from '../components/StatusBadge';
import Pagination from '../components/Pagination';
import Spinner from '../components/Spinner';
import EmptyState from '../components/EmptyState';

const TABS = [
  { value: '', label: 'All', icon: FolderOpen },
  { value: 'pending', label: 'Pending', icon: Clock },
  { value: 'approved', label: 'Approved', icon: CheckCircle2 },
  { value: 'rejected', label: 'Rejected', icon: XCircle },
];

export default function MyUploads() {
  const toast = useToast();
  const [items, setItems] = useState(null);
  const [meta, setMeta] = useState({ total: 0, totalPages: 1 });
  const [page, setPage] = useState(1);
  const [status, setStatus] = useState('');
  const [deleting, setDeleting] = useState(null);

  const load = useCallback(
    async (p = 1, s = status) => {
      try {
        const res = await api.get('/materials/mine', { params: { page: p, limit: 10, status: s } });
        setItems(res.data.data.items);
        setMeta({ total: res.data.data.total, totalPages: res.data.data.totalPages });
        setPage(p);
      } catch (err) {
        toast.error(getErrorMessage(err));
        setItems([]);
      }
    },
    [status, toast]
  );

  useEffect(() => {
    load(1, status);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [status]);

  const handleDelete = async (material) => {
    if (!window.confirm(`Delete "${material.title}"? This cannot be undone.`)) return;
    setDeleting(material._id);
    try {
      await api.delete(`/materials/${material._id}`);
      toast.success('Material deleted.');
      load(page, status);
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setDeleting(null);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 dark:text-white">My uploads</h1>
          <p className="text-sm text-slate-500 dark:text-slate-400">Track every submission, its approval status and admin feedback.</p>
        </div>
        <Link to="/upload" className="btn-primary">Upload material</Link>
      </div>

      {/* Status tabs */}
      <div className="flex gap-1.5 overflow-x-auto pb-1" role="tablist" aria-label="Filter by status">
        {TABS.map(({ value, label, icon: Icon }) => (
          <button
            key={label}
            onClick={() => setStatus(value)}
            role="tab"
            aria-selected={status === value}
            className={`inline-flex items-center gap-1.5 whitespace-nowrap rounded-full px-4 py-2 text-sm font-medium transition ${
              status === value
                ? 'bg-brand-600 text-white'
                : 'border border-slate-300 bg-white text-slate-600 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300 dark:hover:bg-slate-800'
            }`}
          >
            <Icon className="h-4 w-4" /> {label}
          </button>
        ))}
      </div>

      {items === null ? (
        <Spinner className="min-h-[30vh]" />
      ) : items.length === 0 ? (
        <EmptyState
          icon={FileText}
          title={status ? `No ${status} uploads` : 'No uploads yet'}
          description={status ? 'Nothing with this status right now.' : 'Share your first note or presentation with the class.'}
          action={
            <Link to="/upload" className="btn-primary mt-2">
              Upload material
            </Link>
          }
        />
      ) : (
        <div className="space-y-3">
          {items.map((m) => (
            <div key={m._id} className="card flex flex-col gap-3 p-4 sm:flex-row sm:items-center sm:justify-between">
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-2">
                  <Link to={`/materials/${m._id}`} className="font-semibold text-slate-900 hover:text-brand-600 dark:text-slate-100 dark:hover:text-brand-300">
                    {m.title}
                  </Link>
                  <StatusBadge status={m.status} />
                </div>
                <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                  Sem {m.semester} · {m.subject?.name || 'Subject'} · {m.file?.fileType?.toUpperCase()} · {new Date(m.createdAt).toLocaleDateString()}
                </p>
                {m.status === 'rejected' && m.rejectionReason && (
                  <p className="mt-2 rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-700 dark:border-red-800 dark:bg-red-900/30 dark:text-red-200">
                    <span className="font-semibold">Reason: </span>
                    {m.rejectionReason}
                  </p>
                )}
                {m.status === 'pending' && (
                  <p className="mt-2 text-xs text-amber-600 dark:text-amber-400">Waiting for administrator approval.</p>
                )}
              </div>

              {m.status !== 'approved' && m.status !== 'pending' && (
                <div className="flex shrink-0 gap-2">
                  <Link to={`/materials/${m._id}`} className="btn-secondary px-3 text-xs">
                    <Pencil className="h-3.5 w-3.5" /> Edit & resubmit
                  </Link>
                  <button
                    onClick={() => handleDelete(m)}
                    className="btn-danger px-3 text-xs"
                    disabled={deleting === m._id}
                    aria-label={`Delete ${m.title}`}
                  >
                    <Trash2 className="h-3.5 w-3.5" /> Delete
                  </button>
                </div>
              )}
            </div>
          ))}
        </div>
      )}

      <Pagination page={page} totalPages={meta.totalPages} onPageChange={(p) => load(p, status)} />
    </div>
  );
}
