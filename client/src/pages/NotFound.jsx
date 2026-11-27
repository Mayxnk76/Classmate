import { Link } from 'react-router-dom';
import { Compass } from 'lucide-react';

export default function NotFound() {
  return (
    <div className="flex min-h-screen flex-col items-center justify-center px-4 text-center">
      <span className="mb-4 flex h-16 w-16 items-center justify-center rounded-2xl bg-brand-50 text-brand-600 dark:bg-brand-900/40 dark:text-brand-300">
        <Compass className="h-8 w-8" />
      </span>
      <h1 className="text-5xl font-extrabold text-slate-900 dark:text-white">404</h1>
      <p className="mt-2 text-lg font-semibold text-slate-700 dark:text-slate-200">Page not found</p>
      <p className="mt-1 max-w-sm text-sm text-slate-500 dark:text-slate-400">
        The page you are looking for doesn't exist, moved, or was never here.
      </p>
      <Link to="/" className="btn-primary mt-6 px-6 py-3">Back to home</Link>
    </div>
  );
}
