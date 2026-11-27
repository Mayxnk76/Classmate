export const formatBytes = (bytes) => {
  if (bytes === undefined || bytes === null) return '';
  const mb = bytes / (1024 * 1024);
  if (mb >= 1) return `${mb.toFixed(1)} MB`;
  return `${Math.max(1, Math.round(bytes / 1024))} KB`;
};

export const formatDate = (iso) =>
  iso ? new Date(iso).toLocaleDateString(undefined, { year: 'numeric', month: 'short', day: 'numeric' }) : '';

export const fileUrl = (id, download = false) =>
  `${import.meta.env.VITE_API_URL || ''}/api/materials/${id}/file${download ? '?download=1' : ''}`;
