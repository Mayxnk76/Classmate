import { Link } from 'react-router-dom';
import { ShieldAlert } from 'lucide-react';
import { useAuth } from '../context/AuthContext';

export default function Unauthorized() {
  const { user } = useAuth();
  return (
    <div className="flex min-h-screen flex-col items-center justify-center px-4 text-center">
      <span className="mb-4 flex h-16 w-16 items-center justify-center rounded-2xl bg-red-50 text-red-500 dark:bg-red-900/40 dark:text-red-300">
        <ShieldAlert className="h-8 w-8" />
      </span>
      <h1 className="text-4xl font-extrabold text-slate-900 dark:text-white">403</h1>
      <p className="mt-2 text-lg font-semibold text-slate-700 dark:text-slate-200">Access denied</p>
      <p className="mt-1 max-w-sm text-sm text-slate-500 dark:text-slate-400">
        {user
          ? "Your account doesn't have permission to open this page."
          : 'Please log in first to access this area.'}
      </p>
      <div className="mt-6 flex gap-3">
        <Link to="/" className="btn-secondary px-6 py-3">Home</Link>
        {!user && <Link to="/login" className="btn-primary px-6 py-3">Log in</Link>}
      </div>
    </div>
  );
}
