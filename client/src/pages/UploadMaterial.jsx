import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Upload as UploadIcon, FileText, Clock, CheckCircle2, XCircle } from 'lucide-react';
import api from '../services/api';
import { getErrorMessage } from '../context/AuthContext';
import { useToast } from '../hooks/useToast';
import { formatBytes } from '../utils/format';

const SEMESTERS = [1, 2, 3, 4];
const ACCEPT = { pdf: 'application/pdf', ppt: 'application/vnd.ms-powerpoint', pptx: 'application/vnd.openxmlformats-officedocument.presentationml.presentation' };
const MAX_MB = 10;

export default function UploadMaterial() {
  const navigate = useNavigate();
  const toast = useToast();

  const [subjects, setSubjects] = useState([]);
  const [units, setUnits] = useState([]);
  const [form, setForm] = useState({ title: '', description: '', semester: '', subject: '', unit: '', tags: '' });
  const [file, setFile] = useState(null);
  const [dragging, setDragging] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [errors, setErrors] = useState({});

  useEffect(() => {
    api
      .get('/subjects')
      .then((res) => setSubjects(res.data.data))
      .catch(() => toast.error('Could not load subjects. Is the API running?'));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    const subject = subjects.find((s) => s._id === form.subject);
    setUnits(subject?.units || []);
  }, [form.subject, subjects]);

  const set = (key) => (e) => setForm((f) => ({ ...f, [key]: e.target.value }));
  const changeSemester = (e) => {
    const semester = e.target.value;
    setForm((current) => {
      const selectedSubject = subjects.find((subject) => subject._id === current.subject);
      const subjectMatchesSemester = selectedSubject?.semester === Number(semester);
      return {
        ...current,
        semester,
        subject: subjectMatchesSemester ? current.subject : '',
        unit: subjectMatchesSemester ? current.unit : '',
      };
    });
  };

  const setFileFromInput = (picked) => {
    setErrors({ ...errors, file: undefined });
    if (!picked) return;
    if (picked.size > MAX_MB * 1024 * 1024) {
      toast.error(`File is too large. Maximum size is ${MAX_MB} MB.`);
      return;
    }
    const type = picked.type;
    if (Object.values(ACCEPT).indexOf(type) === -1 && !/\.(pdf|ppt|pptx)$/i.test(picked.name)) {
      toast.error('Only PDF, PPT and PPTX files are allowed.');
      return;
    }
    setFile(picked);
  };

  const validate = () => {
    const e = {};
    if (form.title.trim().length < 3) e.title = 'Title must be at least 3 characters.';
    if (!form.semester) e.semester = 'Choose a semester.';
    if (!form.subject) e.subject = 'Choose a subject.';
    if (!file) e.file = 'Attach a PDF, PPT or PPTX file.';
    setErrors(e);
    return Object.keys(e).length === 0;
  };

  const handleSubmit = async (ev) => {
    ev.preventDefault();
    if (!validate()) return;
    setSubmitting(true);
    try {
      const data = new FormData();
      Object.entries(form).forEach(([k, v]) => data.append(k, v));
      data.append('file', file);
      await api.post('/materials', data, { headers: { 'Content-Type': 'multipart/form-data' } });
      toast.success('Upload received! Your material is pending administrator approval.');
      navigate('/my-uploads');
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setSubmitting(false);
    }
  };

  const subjectOptions = form.semester ? subjects.filter((s) => s.semester === Number(form.semester)) : subjects;

  return (
    <div className="mx-auto max-w-2xl space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900 dark:text-white">Upload study material</h1>
        <p className="mt-1 flex items-center gap-1.5 text-sm text-slate-500 dark:text-slate-400">
          <Clock className="h-4 w-4" /> Every upload is reviewed by an administrator before the class can see it.
        </p>
      </div>

      <form onSubmit={handleSubmit} className="card space-y-5 p-6" noValidate>
        <div>
          <label htmlFor="title" className="label">Title *</label>
          <input id="title" className="input" placeholder="e.g. Unit 3 — Concurrency Control full notes" value={form.title} onChange={set('title')} required />
          {errors.title && <p className="mt-1 text-xs text-red-600 dark:text-red-400">{errors.title}</p>}
        </div>

        <div>
          <label htmlFor="description" className="label">Description</label>
          <textarea id="description" rows={3} className="input resize-y" placeholder="What does this material cover?" value={form.description} onChange={set('description')} />
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label htmlFor="semester" className="label">Semester *</label>
            <select id="semester" className="input" value={form.semester} onChange={changeSemester} required>
              <option value="">Select semester</option>
              {SEMESTERS.map((s) => (
                <option key={s} value={s}>Semester {s}</option>
              ))}
            </select>
            {errors.semester && <p className="mt-1 text-xs text-red-600 dark:text-red-400">{errors.semester}</p>}
          </div>
          <div>
            <label htmlFor="subject" className="label">Subject *</label>
            <select id="subject" className="input" value={form.subject} onChange={set('subject')} required>
              <option value="">Select subject</option>
              {subjectOptions.map((s) => (
                <option key={s._id} value={s._id}>{s.name}{s.code ? ` (${s.code})` : ''}</option>
              ))}
            </select>
            {errors.subject && <p className="mt-1 text-xs text-red-600 dark:text-red-400">{errors.subject}</p>}
            {form.semester && subjectOptions.length === 0 && (
              <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                No subjects are set up for Semester {form.semester}. Ask an administrator to add them from Admin → Subjects.
              </p>
            )}
          </div>
        </div>

        {units.length > 0 && (
          <div>
            <label htmlFor="unit" className="label">Unit</label>
            <select id="unit" className="input" value={form.unit} onChange={set('unit')}>
              <option value="">Whole subject / not unit-specific</option>
              {units.map((u) => (
                <option key={u} value={u}>{u}</option>
              ))}
            </select>
          </div>
        )}

        <div>
          <label htmlFor="tags" className="label">Tags <span className="font-normal text-slate-400">(comma separated)</span></label>
          <input id="tags" className="input" placeholder="dsa, exam, pyq" value={form.tags} onChange={set('tags')} />
        </div>

        {/* File dropzone */}
        <div>
          <span className="label">File * <span className="font-normal text-slate-400">(PDF, PPT, PPTX — max {MAX_MB} MB)</span></span>
          <label
            htmlFor="file"
            onDragOver={(e) => {
              e.preventDefault();
              setDragging(true);
            }}
            onDragLeave={() => setDragging(false)}
            onDrop={(e) => {
              e.preventDefault();
              setDragging(false);
              setFileFromInput(e.dataTransfer.files?.[0]);
            }}
            className={`flex cursor-pointer flex-col items-center justify-center rounded-xl border-2 border-dashed px-6 py-10 text-center transition ${
              dragging
                ? 'border-brand-500 bg-brand-50 dark:bg-brand-900/20'
                : 'border-slate-300 bg-slate-50 hover:border-brand-400 dark:border-slate-700 dark:bg-slate-950/40'
            }`}
          >
            <UploadIcon className="mb-2 h-8 w-8 text-brand-500" aria-hidden="true" />
            <span className="text-sm font-medium text-slate-700 dark:text-slate-200">
              {file ? 'Choose a different file' : 'Click to choose a file or drag one here'}
            </span>
            <input
              id="file"
              type="file"
              className="sr-only"
              accept=".pdf,.ppt,.pptx,application/pdf"
              onChange={(e) => setFileFromInput(e.target.files?.[0])}
            />
            {file && (
              <span className="mt-2 flex items-center gap-1.5 rounded-lg border border-brand-200 bg-white px-3 py-1.5 text-xs font-medium text-brand-700 dark:border-brand-800 dark:bg-slate-900 dark:text-brand-200">
                <FileText className="h-3.5 w-3.5" /> {file.name} · {formatBytes(file.size)}
              </span>
            )}
          </label>
          {errors.file && <p className="mt-1 text-xs text-red-600 dark:text-red-400">{errors.file}</p>}
        </div>

        <div className="rounded-xl bg-slate-50 p-3 text-xs text-slate-500 dark:bg-slate-950/50 dark:text-slate-400">
          Only upload material you have the right to share with your class. Files are checked for type and size on the server.
        </div>

        <button type="submit" className="btn-primary w-full" disabled={submitting}>
          <CheckCircle2 className="h-4 w-4" />
          {submitting ? 'Uploading…' : 'Submit for review'}
        </button>	</form>
    </div>
  );
}

