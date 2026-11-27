import { useEffect, useState, useCallback } from 'react';
import { Edit2, CheckCircle2, XCircle, FileDown, Inbox } from 'lucide-react';
import api, { getErrorMessage } from '../../services/api';
import { useToast } from '../../hooks/useToast';
import Spinner from '../../components/Spinner';
import EmptyState from '../../components/EmptyState';
import Pagination from '../../components/Pagination';
import { formatBytes, formatDate, fileUrl } from '../../utils/format';

const ReviewCard = ({ material, onDecision }) => {
  const [reason, setReason] = useState('');
  const [busy, setBusy] = useState(false);
  const toast = useToast();

  const decide = async (decision) => {
    setBusy(true);
    try {
      await onDecision(material, decision, reason);
    } finally {
      setBusy(false);
    }
  };

  return (
    <article className="card p-5">
      <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
        <div className="min-w-0 flex-1">
          <h3 className="font-semibold text-slate-900 dark:text-white">{material.title}</h3>
          <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
            Sem {material.semester} · {material.subject?.name} {material.unit ? `· ${material.unit}` : ''} · {material.file?.fileType?.toUpperCase()} ({formatBytes(material.file?.size)}) · by {material.uploadedBy?.name} on {formatDate(material.createdAt)}
          </p>
          {material.description && <p className="mt-2 text-sm text-slate-600 dark:text-slate-300">{material.description}</p>}
          {material.tags?.length > 0 && (
            <p className="mt-2 flex flex-wrap gap-1">
              {material.tags.map((t) => (
                <span key={t} className="rounded bg-slate-100 px-1.5 py-0.5 text-[11px] text-slate-500 dark:bg-slate-800 dark:text-slate-400">#{t}</span>
              ))}
            </p>
          )}
          <a href={fileUrl(material._id, true)} className="mt-3 inline-flex items-center gap-1.5 text-xs font-semibold text-brand-600 hover:underline dark:text-brand-300" download>
            <FileDown className="h-3.5 w-3.5" /> Download & inspect the file
          </a>
        </div>

        <div className="w-full max-w-sm shrink-0 space-y-2 lg:w-80">
          <div className="relative">
            <Edit2 className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
            <input
              className="input pl-9 text-sm"
              placeholder="Rejection reason (required to reject)"
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              aria-label={`Rejection reason for ${material.title}`}
            />
          </div>
          <div className="grid grid-cols-2 gap-2">
            <button onClick={() => decide('approved')} className="btn-primary px-3 text-xs" disabled={busy}>
              <CheckCircle2 className="h-4 w-4" /> Approve
            </button>
            <button onClick={() => decide('rejected')} className="btn-danger px-3 text-xs" disabled={busy}>
              <XCircle className="h-4 w-4" /> Reject
            </button>
          </div>
        </div>
      </div>
    </article>
  );
};

export default function AdminPending() {
  const toast = useToast();
  const [items, setItems] = useState(null);
  const [meta, setMeta] = useState({ total: 0, totalPages: 1 });
  const [page, setPage] = useState(1);

  const load = useCallback(async (p = 1) => {
    try {
      const res = await api.get('/admin/materials', { params: { status: 'pending', page: p, limit: 10 } });
      setItems(res.data.data.items);
      setMeta({ total: res.data.data.total, totalPages: res.data.data.totalPages });
      setPage(p);
    } catch (err) {
      toast.error(getErrorMessage(err));
      setItems([]);
    }
  }, [toast]);

  useEffect(() => {
    load(1);
  }, [load]);

  const handleDecision = async (material, decision, reason) => {
    if (decision === 'rejected' && !reason.trim()) {
      toast.error('Please give the student a rejection reason first.');
      return;
    }
    try {
      await api.patch(`/admin/materials/${material._id}/review`, { decision, rejectionReason: reason });
      toast.success(`"${material.title}" ${decision}.`);
      load(page);
    } catch (err) {
      toast.error(getErrorMessage(err));
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900 dark:text-white">Pending submissions</h1>
        <p className="text-sm text-slate-500 dark:text-slate-400">
          {meta.total} upload{meta.total === 1 ? '' : 's'} waiting for review. Download each file to inspect it before deciding.
        </p>
      </div>

      {items === null ? (
        <Spinner className="min-h-[30vh]" />
      ) : items.length === 0 ? (
        <EmptyState
          icon={Inbox}
          title="Queue is clear 🎉"
          description="No pending uploads right now. New student submissions will appear here."
          action={
            <button onClick={() => load(page)} className="btn-secondary mt-2">Refresh</button>
          }
        />
      ) : (
        <>
          <div className="space-y-4">
            {items.map((m) => (
              <ReviewCard key={m._id} material={m} onDecision={handleDecision} />
            ))}
          </div>
          <Pagination page={page} totalPages={meta.totalPages} onPageChange={(p) => load(p)} />
        </>
      )}
    </div>
  );
}
