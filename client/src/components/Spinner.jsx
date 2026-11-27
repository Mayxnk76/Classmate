const Spinner = ({ label = 'Loading…', className = '' }) => (
  <div className={`flex flex-col items-center justify-center gap-2 py-10 text-slate-500 dark:text-slate-400 ${className}`}>
    <div className="h-8 w-8 animate-spin rounded-full border-2 border-brand-200 border-t-brand-600" role="status" aria-label={label} />
    <span className="text-sm">{label}</span>
  </div>
);

export default Spinner;
