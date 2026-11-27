import { useEffect, useState, useCallback } from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import { FileText, Download, Eye, ArrowLeft, User, Calendar, Clock, ShieldCheck, Info, Loader2 } from 'lucide-react';
import api from '../services/api';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../hooks/useToast';
import { getErrorMessage } from '../context/AuthContext';
import StatusBadge from '../components/StatusBadge';
import Spinner from '../components/Spinner';
import EmptyState from '../components/EmptyState';
import { formatBytes, formatDate, fileUrl } from '../utils/format';

export default function MaterialDetails() {
  const { id } = useParams();
  const { isAdmin } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();

  const [material, setMaterial] = useState(null);
  const [loading, setLoading] = useState(true);
  const [previewUrl, setPreviewUrl] = useState('');
  const [previewLoading, setPreviewLoading] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const res = await api.get(`/materials/${id}`);
      setMaterial(res.data.data);
    } catch (err) {
      toast.error(getErrorMessage(err, 'Material not found.'));
      navigate('/materials', { replace: true });
    } finally {
      setLoading(false);
    }
  }, [id, navigate, toast]);

  useEffect(() => {
    load();
  }, [load]);

  // The backend authorizes every file request; Cloudinary returns a signed,
  // short-lived URL, local storage streams through an authenticated route.
  const openPreview = async () => {
    setPreviewLoading(true);
    try {
      const res = await api.get(`/materials/${id}/file`);
      const data = res.data.data;
      const url = typeof data === 'string' ? data : data.url || fileUrl(id);
      setPreviewUrl(url);
      window.open(url, '_blank', 'noopener');
    } catch (err) {
      toast.error(getErrorMessage(err, 'Unable to open the file right now.'));
    } finally {
      setPreviewLoading(false);
    }
  };

  if (loading) return <Spinner className="min-h-[40vh]" />;
  if (!material) return null;

  const isOwner = material.uploadedBy?._id;

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <Link to="/materials" className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-500 hover:text-brand-600 dark:text-slate-400 dark:hover:text-brand-300">
        <ArrowLeft className="h-4 w-4" /> Back to browse
      </Link>

      <div className="card p-6">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="min-w-0 flex-1">
            <div className="mb-2 flex flex-wrap items-center gap-2">
              <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-semibold text-slate-600 dark:bg-slate-800 dark:text-slate-300">
                {material.file?.fileType?.toUpperCase()}
              </span>
              {(isAdmin || isOwner) && <StatusBadge status={material.status} />}
            </div>
            <h1 className="text-2xl font-bold text-slate-900 dark:text-white">{material.title}</h1>
            <p className="mt-1 text-sm font-medium text-brand-600 dark:text-brand-300">
              Semester {material.semester} · {material.subject?.name}
              {material.unit ? ` · ${material.unit}` : ''}
            </p>
          </div>
          {material.status === 'approved' && (
            <div className="flex gap-2">
              <button onClick={openPreview} className="btn-secondary" disabled={previewLoading}>
                {previewLoading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Eye className="h-4 w-4" />} Preview
              </button>
              <a href={fileUrl(material._id, true)} className="btn-primary" download>
                <Download className="h-4 w-4" /> Download
              </a>
            </div>
          )}
        </div>

        {material.description && <p className="mt-4 whitespace-pre-line text-sm text-slate-600 dark:text-slate-300">{material.description}</p>}

        {material.tags?.length > 0 && (
          <div className="mt-4 flex flex-wrap gap-1.5">
            {material.tags.map((t) => (
              <span key={t} className="rounded-md bg-brand-50 px-2 py-0.5 text-xs text-brand-700 dark:bg-brand-900/40 dark:text-brand-200">#{t}</span>
            ))}
          </div>
        )}

        <dl className="mt-6 grid grid-cols-2 gap-4 border-t border-slate-200 pt-4 text-sm dark:border-slate-800 sm:grid-cols-4">
          <div>
            <dt className="text-xs text-slate-500 dark:text-slate-400">Uploaded by</dt>
            <dd className="mt-0.5 flex items-center gap-1 font-medium text-slate-800 dark:text-slate-200"><User className="h-3.5 w-3.5" /> {material.uploadedBy?.name}</dd>
          </div>
          <div>
            <dt className="text-xs text-slate-500 dark:text-slate-400">Uploaded on</dt>
            <dd className="mt-0.5 flex items-center gap-1 font-medium text-slate-800 dark:text-slate-200"><Calendar className="h-3.5 w-3.5" /> {formatDate(material.createdAt)}</dd>
          </div>
          <div>
            <dt className="text-xs text-slate-500 dark:text-slate-400">File size</dt>
            <dd className="mt-0.5 font-medium text-slate-800 dark:text-slate-200"><FileText className="mb-0.5 mr-1 inline h-3.5 w-3.5" />{formatBytes(material.file?.size)}</dd>
          </div>
          {material.reviewedAt && (
            <div>
              <dt className="text-xs text-slate-500 dark:text-slate-400">Reviewed</dt>
              <dd className="mt-0.5 flex items-center gap-1 font-medium text-slate-800 dark:text-slate-200"><Clock className="h-3.5 w-3.5" /> {formatDate(material.reviewedAt)}</dd>
            </div>
          )}
        </dl>

        {material.status === 'rejected' && (
          <div className="mt-4 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700 dark:border-red-800 dark:bg-red-900/30 dark:text-red-200">
            <p className="font-semibold">Rejected by {material.reviewedBy?.name || 'an administrator'}</p>
            {material.rejectionReason && <p className="mt-1">{material.rejectionReason}</p>}
          </div>
        )}
        {material.status === 'pending' && (
          <div className="mt-4 flex items-start gap-2 rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-800 dark:border-amber-800 dark:bg-amber-900/30 dark:text-amber-200">
            <Clock className="mt-0.5 h-4 w-4 shrink-0" />
            <span>Waiting for administrator review. Other students cannot see this material yet.</span>
          </div>
        )}
      </div>

      <p className="flex items-start gap-2 text-xs text-slate-400 dark:text-slate-500">
        <Info className="mt-0.5 h-3.5 w-3.5 shrink-0" />
        Only materials approved by an administrator are publicly visible to the class. Uploads stay private until review.
      </p>
    </div>
  );
}
