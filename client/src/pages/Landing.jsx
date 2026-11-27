import { Link, Navigate } from 'react-router-dom';
import { GraduationCap, BookOpen, Search, ShieldCheck, Moon, Sun, LogIn, UserPlus, HardDriveUpload, CheckCircle2 } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useTheme } from '../context/ThemeContext';
import Spinner from '../components/Spinner';

const features = [
  { icon: HardDriveUpload, title: 'Share your notes', text: 'Upload PDF and PowerPoint study material for your semester, subject and unit — every upload is tracked from submission to approval.' },
  { icon: Search, title: 'Find material fast', text: 'Search and filter approved notes by semester, subject, unit, file type and tags. Sort by newest or alphabetical title.' },
  { icon: ShieldCheck, title: 'Faculty-reviewed', text: 'An administrator reviews every submission before it becomes visible. Download what the whole class has vetted.' },
  { icon: Moon, title: 'Works everywhere', text: 'Comfortable reading on phone or laptop, with a complete light and dark theme that remembers your choice.' },
];

export default function Landing() {
  const { user, initializing } = useAuth();
  const { theme, toggleTheme } = useTheme();

  if (initializing) return <Spinner className="min-h-screen" label="Loading ClassMate…" />;
  if (user) return <Navigate to={user.role === 'admin' ? '/admin' : '/dashboard'} replace />;

  return (
    <div className="min-h-screen">
      {/* Nav */}
      <header className="sticky top-0 z-50 border-b border-slate-200 bg-white/90 backdrop-blur dark:border-slate-800 dark:bg-slate-950/90">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-4 sm:px-6">
          <div className="flex items-center gap-2 font-bold text-slate-900 dark:text-white">
            <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-brand-600 text-white">
              <GraduationCap className="h-5 w-5" />
            </span>
            ClassMate
          </div>
          <div className="flex items-center gap-2">
            <button onClick={toggleTheme} className="btn-secondary h-10 w-10 p-0" aria-label={`Switch to ${theme === 'dark' ? 'light' : 'dark'} mode`}>
              {theme === 'dark' ? <Sun className="h-5 w-5" /> : <Moon className="h-5 w-5" />}
            </button>
            <Link to="/login" className="btn-secondary px-4 py-2.5">
              <LogIn className="h-4 w-4" /> Log in
            </Link>
            <Link to="/register" className="btn-primary px-4 py-2.5">
              <UserPlus className="h-4 w-4" /> Register
            </Link>
          </div>
        </div>
      </header>

      {/* Hero */}
      <section className="mx-auto max-w-6xl px-4 pb-16 pt-16 text-center sm:px-6 sm:pt-24">
        <span className="mx-auto mb-5 inline-flex items-center gap-2 rounded-full border border-brand-200 bg-brand-50 px-4 py-1.5 text-xs font-semibold text-brand-700 dark:border-brand-800 dark:bg-brand-900/40 dark:text-brand-200">
          <BookOpen className="h-4 w-4" /> For students of our MCA class
        </span>
        <h1 className="mx-auto max-w-3xl text-4xl font-extrabold tracking-tight text-slate-900 dark:text-white sm:text-5xl">
          One place for every note, deck and&nbsp;
          <span className="text-brand-600 dark:text-brand-400">exam-ready summary</span>
        </h1>
        <p className="mx-auto mt-4 max-w-2xl text-lg text-slate-600 dark:text-slate-300">
          ClassMate is a private study-material portal. Upload your notes, let an admin review them, and give
          the whole class instant access to vetted PDFs and presentations.
        </p>
        <div className="mt-8 flex flex-col items-center justify-center gap-3 sm:flex-row">
          <Link to="/register" className="btn-primary w-full px-6 py-3 text-base sm:w-auto">
            Get started — it's free
          </Link>
          <Link to="/login" className="btn-secondary w-full px-6 py-3 text-base sm:w-auto">
            Already have an account?
          </Link>
        </div>
      </section>

      {/* Features */}
      <section className="border-t border-slate-200 bg-white py-14 dark:border-slate-800 dark:bg-slate-900">
        <div className="mx-auto grid max-w-6xl gap-5 px-4 sm:px-6 md:grid-cols-2 lg:grid-cols-4">
          {features.map(({ icon: Icon, title, text }) => (
            <div key={title} className="card p-5">
              <div className="mb-3 flex h-11 w-11 items-center justify-center rounded-xl bg-brand-50 text-brand-600 dark:bg-brand-900/40 dark:text-brand-300">
                <Icon className="h-5.5 h-6 w-6" aria-hidden="true" />
              </div>
              <h3 className="font-semibold text-slate-900 dark:text-white">{title}</h3>
              <p className="mt-1.5 text-sm text-slate-500 dark:text-slate-400">{text}</p>
            </div>
          ))}
        </div>
      </section>

      {/* How it works */}
      <section className="mx-auto max-w-6xl px-4 py-14 sm:px-6">
        <h2 className="text-center text-2xl font-bold text-slate-900 dark:text-white sm:text-3xl">How it works</h2>
        <ol className="mx-auto mt-8 grid max-w-4xl gap-4 sm:grid-cols-3">
          {[
            'Register with your class email and log in securely.',
            'Upload notes as PDF, PPT or PPTX — they start as pending.',
            'Once an admin approves, the whole class can search and download.',
          ].map((step, i) => (
            <li key={i} className="card flex items-start gap-3 p-5">
              <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-brand-600 dark:text-brand-400" aria-hidden="true" />
              <span className="text-sm text-slate-700 dark:text-slate-300">{step}</span>
            </li>
          ))}
        </ol>
      </section>

      <footer className="border-t border-slate-200 py-6 text-center text-xs text-slate-500 dark:border-slate-800 dark:text-slate-400">
        ClassMate — MCA Study Portal. Access is limited to registered class members.
      </footer>
    </div>
  );
}
