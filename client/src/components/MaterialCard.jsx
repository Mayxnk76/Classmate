import { FileText, Download, Eye, User, Calendar } from 'lucide-react';
import { Link } from 'react-router-dom';
import StatusBadge from './StatusBadge';

/** Authorized file URL: backend (not the UI) enforces access on every request. */
export const materialFileUrl = (id, download = false) =>
  `${import.meta.env.VITE_API_URL || ''}/api/materials/${id}/file${download ? '?download=1' : ''}`;

const formatBytes = (bytes) => {
  if (!bytes && bytes !== 0) return '';
  const mb = bytes / (1024 * 1024);
  return mb >= 1 ? `${mb.toFixed(1)} MB` : `${Math.max(1, Math.round(bytes / 1024))} KB`;
};

const formatDate = (iso) =>
  new Date(iso).toLocaleDateString(undefined, { year: 'numeric', month: 'short', day: 'numeric' });

const MaterialCard = ({ material, footer, showStatus = false }) => (
  <div className="card flex h-full flex-col p-4 transition hover:shadow-md">
    <div className="mb-2 flex items-start justify-between gap-3">
      <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-brand-50 text-brand-600 dark:bg-brand-900/40 dark:text-brand-300">
        <FileText className="h-5 w-5" aria-hidden="true" />
      </div>
      <div className="flex flex-wrap items-center gap-1.5">
        <span className="rounded-full bg-slate-100 px-2 py-0.5 text-xs font-medium text-slate-600 dark:bg-slate-800 dark:text-slate-300">
          {material.file?.fileType?.toUpperCase()}
        </span>
        {showStatus && <StatusBadge status={material.status} />}
      </div>
    </div>

    <Link to={`/materials/${material._id}`} className="font-semibold text-slate-900 hover:text-brand-600 dark:text-slate-100 dark:hover:text-brand-300">
      {material.title}
    </Link>

    {material.subject?.name && (
      <p className="mt-0.5 text-xs font-medium text-brand-600 dark:text-brand-300">
        Sem {material.semester} · {material.subject.name}
        {material.unit ? ` · ${material.unit}` : ''}
      </p>
    )}
    {material.description && (
      <p className="mt-2 line-clamp-2 text-sm text-slate-500 dark:text-slate-400">{material.description}</p>
    )}

    {material.tags?.length > 0 && (
      <div className="mt-2 flex flex-wrap gap-1.5">
        {material.tags.slice(0, 4).map((t) => (
          <span key={t} className="rounded-md bg-slate-100 px-1.5 py-0.5 text-[11px] text-slate-500 dark:bg-slate-800 dark:text-slate-400">
            #{t}
          </span>
        ))}
      </div>
    )}

    <div className="mt-3 flex items-center gap-3 text-xs text-slate-500 dark:text-slate-400">
      <span className="inline-flex items-center gap-1">
        <User className="h-3.5 w-3.5" /> {material.uploadedBy?.name || 'Student'}
      </span>
      <span className="inline-flex items-center gap-1">
        <Calendar className="h-3.5 w-3.5" /> {formatDate(material.createdAt)}
      </span>
      <span>{formatBytes(material.file?.size)}</span>
    </div>

    {footer || (
      <div className="mt-4 flex gap-2">
        <Link to={`/materials/${material._id}`} className="btn-secondary flex-1 px-3 py-2 text-xs">
          <Eye className="h-4 w-4" /> View
        </Link>
        <a
          href={materialFileUrl(material._id, true)}
          className="btn-primary flex-1 px-3 py-2 text-xs"
          download
        >
          <Download className="h-4 w-4" /> Download
        </a>
      </div>
    )}
  </div>
);

export default MaterialCard;
