export default function StatusBadge({ finished }) {
  return (
    <span className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-semibold ${finished ? 'bg-brand-50 text-brand-700 ring-1 ring-brand-200' : 'bg-slate-100 text-slate-600 ring-1 ring-slate-200'}`}>
      <span className={`h-1.5 w-1.5 rounded-full ${finished ? 'bg-brand-600' : 'bg-slate-400'}`} />
      {finished ? 'Tuntas' : 'Perlu Remedi'}
    </span>
  );
}
