import { useEffect, useState, useCallback } from 'react';
import { Link } from 'react-router-dom';
import { LayoutDashboard, FolderOpen, Upload, Clock, CheckCircle2, XCircle, FileText } from 'lucide-react';
import api from '../services/api';
import { useAuth } from '../context/AuthContext';
import MaterialCard from '../components/MaterialCard';
import StatusBadge from '../components/StatusBadge';
import Pagination from '../components/Pagination';
import Spinner from '../components/Spinner';
import EmptyState from '../components/EmptyState';

const StatCard = ({ icon: Icon, label, value, accent }) => (
  <div className="card flex items-center gap-4 p-5">
    <div className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-xl ${accent}`}>
      <Icon className="h-6 w-6" aria-hidden="true" />
    </div>
    <div>
      <p className="text-2xl font-bold text-slate-900 dark:text-white">{value}</p>
      <p className="text-sm text-slate-500 dark:text-slate-400">{label}</p>
    </div>
  </div>
);

export default function Dashboard() {
  const { user } = useAuth();
  const [uploads, setUploads] = useState(null);
  const [page, setPage] = useState(1);
  const [meta, setMeta] = useState({ total: 0, totalPages: 1 });

  const loadUploads = useCallback(async (p = 1) => {
    setPage(p);
    const res = await api.get('/materials/mine', { params: { page: p, limit: 8, sort: 'newest' } });
    setUploads(res.data.data.items);
    setMeta({ total: res.data.data.total, totalPages: res.data.data.totalPages });
  }, []);

  useEffect(() => {
    loadUploads(1).catch(() => setUploads([]));
  }, [loadUploads]);

  if (uploads === null) return <Spinner className="min-h-[40vh]" />;

  const counts = uploads.reduce(
    (acc, m) => {
      acc[m.status] = (acc[m.status] || 0) + 1;
      return acc;
    },
    { pending: 0 }
  );
  const total = meta.total;

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 dark:text-white">Hi {user?.name?.split(' ')[0]} 👋</h1>
          <p className="text-sm text-slate-500 dark:text-slate-400">Here's the status of your shared study material.</p>
        </div>
        <Link to="/upload" className="btn-primary">
          <Upload className="h-4 w-4" /> Upload material
        </Link>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard icon={FolderOpen} label="My uploads" value={total} accent="bg-brand-50 text-brand-600 dark:bg-brand-900/40 dark:text-brand-300" />
        <StatCard icon={Clock} label="Pending review" value={counts.pending} accent="bg-amber-50 text-amber-600 dark:bg-amber-500/10 dark:text-amber-300" />
        <StatCard icon={CheckCircle2} label="Approved" value={uploads.filter((m) => m.status === 'approved').length} accent="bg-emerald-50 text-emerald-600 dark:bg-emerald-500/10 dark:text-emerald-300" />
        <StatCard icon={XCircle} label="Rejected" value={uploads.filter((m) => m.status === 'rejected').length} accent="bg-red-50 text-red-600 dark:bg-red-500/10 dark:text-red-300" />
      </div>

      <section>
        <div className="mb-3 flex items-center justify-between">
          <h2 className="text-lg font-semibold text-slate-900 dark:text-white">Recent uploads</h2>
          <Link to="/my-uploads" className="text-sm font-semibold text-brand-600 hover:underline dark:text-brand-400">
            View all →
          </Link>
        </div>

        {uploads.length === 0 ? (
          <EmptyState
            icon={FileText}
            title="You haven't uploaded anything yet"
            description="Share your semester notes with the class. Upload a PDF or PowerPoint file and an admin will review it."
            action={
              <Link to="/upload" className="btn-primary mt-2">
                <Upload className="h-4 w-4" /> Upload your first material
              </Link>
            }
          />
        ) : (
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
            {uploads.map((m) => (
              <MaterialCard key={m._id} material={m} showStatus footer={null} />
            ))}
          </div>
        )}
      </section>
      <Pagination page={page} totalPages={meta.totalPages} onPageChange={(p) => loadUploads(p)} />
    </div>
  );
}
