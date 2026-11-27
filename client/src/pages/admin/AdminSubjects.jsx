import { useEffect, useState, useCallback } from 'react';
import { BookPlus, Pencil, Trash2, GraduationCap } from 'lucide-react';
import api, { getErrorMessage } from '../../services/api';
import { useToast } from '../../hooks/useToast';
import Spinner from '../../components/Spinner';
import EmptyState from '../../components/EmptyState';

const SEMESTERS = [1, 2, 3, 4];
const EMPTY = { name: '', code: '', semester: '', units: '' };

/** Admin page to manage subjects, semesters and their units. */
export default function AdminSubjects() {
  const toast = useToast();
  const [subjects, setSubjects] = useState(null);
  const [form, setForm] = useState(EMPTY);
  const [editingId, setEditingId] = useState(null);
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    try {
      const res = await api.get('/subjects');
      setSubjects(res.data.data);
    } catch (err) {
      toast.error(getErrorMessage(err));
      setSubjects([]);
    }
  }, [toast]);

  useEffect(() => {
    load();
  }, [load]);

  const resetForm = () => {
    setForm(EMPTY);
    setEditingId(null);
  };

  const startEdit = (s) => {
    setEditingId(s._id);
    setForm({ name: s.name, code: s.code || '', semester: String(s.semester), units: (s.units || []).join(', ') });
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (form.name.trim().length < 2 || !form.semester) {
      toast.error('Subject name and semester are required.');
      return;
    }
    setBusy(true);
    try {
      const payload = {
        name: form.name.trim(),
        code: form.code.trim(),
        semester: Number(form.semester),
        units: form.units.split(',').map((u) => u.trim()).filter(Boolean),
      };
      if (editingId) {
        await api.put(`/subjects/${editingId}`, payload);
        toast.success('Subject updated.');
      } else {
        await api.post('/subjects', payload);
        toast.success('Subject created.');
      }
      resetForm();
      load();
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setBusy(false);
    }
  };

  const handleDelete = async (s) => {
    if (!window.confirm(`Delete subject "${s.name}" (Semester ${s.semester})? Existing materials referencing it may lose their subject label.`)) return;
    try {
      await api.delete(`/subjects/${s._id}`);
      toast.success('Subject deleted.');
      load();
    } catch (err) {
      toast.error(getErrorMessage(err));
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900 dark:text-white">Subjects & units</h1>
        <p className="text-sm text-slate-500 dark:text-slate-400">Subjects and units students pick when uploading or filtering material.</p>
      </div>

      <form onSubmit={handleSubmit} className="card space-y-4 p-5">
        <h2 className="flex items-center gap-2 font-semibold text-slate-900 dark:text-white">
          {editingId ? <Pencil className="h-4 w-4" /> : <BookPlus className="h-4 w-4" />}
          {editingId ? 'Edit subject' : 'Add subject'}
        </h2>
        <div className="grid gap-4 sm:grid-cols-3">
          <div>
            <label htmlFor="sub-name" className="label">Name *</label>
            <input id="sub-name" className="input" placeholder="e.g. Machine Learning" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} required />
          </div>
          <div>
            <label htmlFor="sub-code" className="label">Code</label>
            <input id="sub-code" className="input" placeholder="e.g. MCA302" value={form.code} onChange={(e) => setForm({ ...form, code: e.target.value })} />
          </div>
          <div>
            <label htmlFor="sub-sem" className="label">Semester *</label>
            <select id="sub-sem" className="input" value={form.semester} onChange={(e) => setForm({ ...form, semester: e.target.value })} required>
              <option value="">Select semester</option>
              {SEMESTERS.map((s) => (
                <option key={s} value={s}>Semester {s}</option>
              ))}
            </select>
          </div>
        </div>
        <div>
          <label htmlFor="sub-units" className="label">Units <span className="font-normal text-slate-400">(comma separated)</span></label>
          <input id="sub-units" className="input" placeholder="Unit 1: Intro, Unit 2: Foundations, Unit 3: Advanced" value={form.units} onChange={(e) => setForm({ ...form, units: e.target.value })} />
        </div>
        <div className="flex gap-2">
          <button type="submit" className="btn-primary" disabled={busy}>
            {editingId ? 'Save changes' : 'Add subject'}
          </button>
          {editingId && (
            <button type="button" onClick={resetForm} className="btn-secondary">Cancel</button>
          )}
        </div>
      </form>

      {subjects === null ? (
        <Spinner className="min-h-[20vh]" />
      ) : subjects.length === 0 ? (
        <EmptyState icon={GraduationCap} title="No subjects yet" description="Add the subjects of your MCA semesters above so students can tag uploads properly." />
      ) : (
        <div className="grid gap-3 md:grid-cols-2">
          {subjects.map((s) => (
            <div key={s._id} className="card flex items-start justify-between gap-3 p-4">
              <div className="min-w-0">
                <p className="font-semibold text-slate-900 dark:text-slate-100">{s.name}</p>
                <p className="text-xs text-slate-500 dark:text-slate-400">Semester {s.semester}{s.code ? ` · ${s.code}` : ''} · {(s.units || []).length} unit(s)</p>
                {(s.units || []).length > 0 && (
                  <p className="mt-1.5 line-clamp-2 text-xs text-slate-400 dark:text-slate-500">{s.units.join(' · ')}</p>
                )}
              </div>
              <div className="flex shrink-0 gap-1.5">
                <button onClick={() => startEdit(s)} className="btn-secondary px-2.5 py-1.5 text-xs" aria-label={`Edit ${s.name}`}>
                  <Pencil className="h-3.5 w-3.5" />
                </button>
                <button onClick={() => handleDelete(s)} className="btn-danger px-2.5 py-1.5 text-xs" aria-label={`Delete ${s.name}`}>
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
