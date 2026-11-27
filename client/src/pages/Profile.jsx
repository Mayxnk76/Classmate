import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { User2, LogOut, Save, Sun, Moon } from 'lucide-react';
import api from '../services/api';
import { useAuth, getErrorMessage } from '../context/AuthContext';
import { useToast } from '../hooks/useToast';
import { useTheme } from '../context/ThemeContext';

export default function Profile() {
  const { user, logout, refreshUser } = useAuth();
  const { theme, toggleTheme } = useTheme();
  const toast = useToast();
  const navigate = useNavigate();

  const [name, setName] = useState(user?.name || '');
  const [pw, setPw] = useState({ currentPassword: '', newPassword: '', confirmNewPassword: '' });
  const [savingName, setSavingName] = useState(false);
  const [savingPw, setSavingPw] = useState(false);

  const saveName = async (e) => {
    e.preventDefault();
    if (name.trim().length < 2) {
      toast.error('Name must be at least 2 characters.');
      return;
    }
    setSavingName(true);
    try {
      await api.patch('/users/me', { name: name.trim() });
      await refreshUser();
      toast.success('Profile updated.');
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setSavingName(false);
    }
  };

  const savePassword = async (e) => {
    e.preventDefault();
    if (pw.newPassword.length < 8) {
      toast.error('New password must be at least 8 characters.');
      return;
    }
    if (pw.newPassword !== pw.confirmNewPassword) {
      toast.error('New passwords do not match.');
      return;
    }
    setSavingPw(true);
    try {
      await api.patch('/users/me', pw);
      setPw({ currentPassword: '', newPassword: '', confirmNewPassword: '' });
      toast.success('Password changed. Use the new one next time you log in.');
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setSavingPw(false);
    }
  };

  const handleLogout = async () => {
    await logout();
    toast.info('You have been logged out.');
    navigate('/login');
  };

  return (
    <div className="mx-auto max-w-2xl space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900 dark:text-white">My profile</h1>
        <p className="text-sm text-slate-500 dark:text-slate-400">Manage your account details and preferences.</p>
      </div>

      <div className="card space-y-3 p-6">
        <div className="flex items-center gap-3">
          <div className="flex h-14 w-14 items-center justify-center rounded-full bg-brand-600 text-xl font-bold text-white">
            {user?.name?.trim()?.[0]?.toUpperCase() || '?'}
          </div>
          <div>
            <p className="font-semibold text-slate-900 dark:text-white">{user?.name}</p>
            <p className="text-sm text-slate-500 dark:text-slate-400">{user?.email}</p>
          </div>
        </div>
        <div className="flex flex-wrap gap-2 pt-1">
          <span className="inline-flex items-center gap-1.5 rounded-full border border-brand-200 bg-brand-50 px-3 py-1 text-xs font-semibold capitalize text-brand-700 dark:border-brand-800 dark:bg-brand-900/40 dark:text-brand-200">
            <User2 className="h-3.5 w-3.5" /> {user?.role}
          </span>
          <span className="inline-flex items-center rounded-full border border-slate-200 px-3 py-1 text-xs font-medium text-slate-600 dark:border-slate-700 dark:text-slate-300">
            Member since {new Date(user?.createdAt || Date.now()).toLocaleDateString()}
          </span>
        </div>

        {/* Theme preference */}
        <button onClick={toggleTheme} className="btn-secondary mt-2 w-full sm:w-auto" aria-label={`Switch to ${theme === 'dark' ? 'light' : 'dark'} theme`}>
          {theme === 'dark' ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
          Switch to {theme === 'dark' ? 'light' : 'dark'} theme
        </button>

        <button onClick={handleLogout} className="btn-secondary w-full sm:w-auto">
          <LogOut className="h-4 w-4" /> Log out
        </button>
      </div>

      <form onSubmit={saveName} className="card space-y-4 p-6">
        <h2 className="flex items-center gap-2 font-semibold text-slate-900 dark:text-white">
          <Save className="h-4 w-4" /> Display name
        </h2>
        <input className="input" value={name} onChange={(e) => setName(e.target.value)} aria-label="Display name" />
        <button type="submit" className="btn-primary" disabled={savingName}>
          {savingName ? 'Saving…' : 'Save name'}
        </button>
      </form>

      <form onSubmit={savePassword} className="card space-y-4 p-6">
        <h2 className="font-semibold text-slate-900 dark:text-white">Change password</h2>
        <div>
          <label htmlFor="curpw" className="label">Current password</label>
          <input id="curpw" type="password" autoComplete="current-password" className="input" value={pw.currentPassword} onChange={(e) => setPw({ ...pw, currentPassword: e.target.value })} required />
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label htmlFor="newpw" className="label">New password</label>
            <input id="newpw" type="password" autoComplete="new-password" className="input" value={pw.newPassword} onChange={(e) => setPw({ ...pw, newPassword: e.target.value })} required />
          </div>
          <div>
            <label htmlFor="confirmnpw" className="label">Confirm new password</label>
            <input id="confirmnpw" type="password" autoComplete="new-password" className="input" value={pw.confirmNewPassword} onChange={(e) => setPw({ ...pw, confirmNewPassword: e.target.value })} required />
          </div>
        </div>
        <button type="submit" className="btn-primary" disabled={savingPw}>
          {savingPw ? 'Changing…' : 'Change password'}
        </button>
      </form>

      <p className="text-center text-xs text-slate-400 dark:text-slate-500">
        Looking for study material? <Link to="/materials" className="font-semibold text-brand-600 hover:underline dark:text-brand-400">Browse materials</Link>
      </p>
    </div>
  );
}
