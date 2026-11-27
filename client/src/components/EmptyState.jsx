const EmptyState = ({ icon: Icon, title, description, action }) => (
  <div className="card flex flex-col items-center gap-3 px-6 py-12 text-center">
    {Icon && (
      <div className="flex h-14 w-14 items-center justify-center rounded-full bg-brand-50 text-brand-600 dark:bg-brand-900/40 dark:text-brand-300">
        <Icon className="h-7 w-7" aria-hidden="true" />
      </div>
    )}
    <h3 className="text-base font-semibold text-slate-900 dark:text-slate-100">{title}</h3>
    {description && <p className="max-w-md text-sm text-slate-500 dark:text-slate-400">{description}</p>}
    {action}
  </div>
);

export default EmptyState;
