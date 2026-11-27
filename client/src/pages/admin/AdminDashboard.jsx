import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Users, FolderOpen, Clock, CheckCircle2, XCircle, ArrowRight } from 'lucide-react';
import api from '../../services/api';
import Spinner from '../../components/Spinner';

const cards = [
  { key: 'pending', label: 'Pending submissions', icon: Clock, accent: 'bg-amber-50 text-amber-600 dark:bg-amber-500/10 dark:text-amber-300', to: '/admin/pending', cta: 'Review queue' },
  { key: 'approved', label: 'Approved materials', icon: CheckCircle2, accent: 'bg-emerald-50 text-emerald-600 dark:bg-emerald-500/10 dark:text-emerald-300', to: '/admin/materials', cta: 'All materials' },
  { key: 'rejected', label: 'Rejected submissions', icon: XCircle, accent: 'bg-red-50 text-red-600 dark:bg-red-500/10 dark:text-red-300', to: '/admin/materials?status=rejected', cta: 'View rejected' },
  { key: 'totalUsers', label: 'Registered students', icon: Users, accent: 'bg-brand-50 text-brand-600 dark:bg-brand-900/40 dark:text-brand-300', to: '/admin/users', cta: 'Manage users' },
  { key: 'totalMaterials', label: 'All materials', icon: FolderOpen, accent: 'bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300', to: '/admin/materials', cta: 'Browse all' },
];

export default function AdminDashboard() {
  const [stats, setStats] = useState(null);

  useEffect(() => {
    api
      .get('/admin/stats')
      .then((res) => setStats(res.data.data))
      .catch(() => setStats({}));
  }, []);

  if (!stats) return <Spinner className="min-h-[40vh]" label="Loading dashboard…" />;

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-2xl font-bold text-slate-900 dark:text-white">Admin dashboard</h1>
        <p className="text-sm text-slate-500 dark:text-slate-400">Overview of the ClassMate portal.</p>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {cards.map(({ key, label, icon: Icon, accent, to, cta }) => (
          <Link key={key} to={to} className="card group p-5 transition hover:shadow-md">
            <div className="flex items-center gap-4">
              <div className={`flex h-12 w-12 items-center justify-center rounded-xl ${accent}`}>
                <Icon className="h-6 w-6" aria-hidden="true" />
              </div>
              <div>
                <p className="text-2xl font-bold text-slate-900 dark:text-white">{stats[key] ?? '—'}</p>
                <p className="text-sm text-slate-500 dark:text-slate-400">{label}</p>
              </div>
            </div>
            <p className="mt-3 inline-flex items-center gap-1 text-xs font-semibold text-brand-600 group-hover:underline dark:text-brand-300">
              {cta} <ArrowRight className="h-3 w-3" />
            </p>
          </Link>
        ))}
      </div>

      {stats.pending > 0 && (
        <div className="card flex flex-col items-start justify-between gap-3 border-amber-300 bg-amber-50 p-5 sm:flex-row sm:items-center dark:border-amber-700/60 dark:bg-amber-900/20">
          <div>
            <p className="font-semibold text-amber-800 dark:text-amber-200">{stats.pending} upload{stats.pending === 1 ? '' : 's'} waiting for review</p>
            <p className="text-sm text-amber-700/80 dark:text-amber-200/70">Students cannot see pending materials until you approve them.</p>
          </div>
          <Link to="/admin/pending" className="btn-primary">Open review queue</Link>
        </div>
      )}
    </div>
  );
}
