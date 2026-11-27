import { Outlet } from 'react-router-dom';
import Navbar from './Navbar';

/** Logged-in app shell: sticky navbar + page content. */
const Layout = () => (
  <div className="flex min-h-screen flex-col">
    <Navbar />
    <main className="mx-auto w-full max-w-7xl flex-1 px-4 py-6 sm:px-6 sm:py-8">
      <Outlet />
    </main>
    <footer className="border-t border-slate-200 py-4 text-center text-xs text-slate-500 dark:border-slate-800 dark:text-slate-400">
      ClassMate — a private study portal for our MCA class
    </footer>
  </div>
);

export default Layout;
