import { Users, BadgeCheck, AlertCircle, School } from 'lucide-react';

const icons = { students: Users, done: BadgeCheck, remedial: AlertCircle, classes: School };
const tiles = {
  students: 'bg-brand-100 text-brand-700',
  done: 'bg-brand-600 text-white',
  remedial: 'bg-slate-200 text-slate-700',
  classes: 'bg-brand-50 text-brand-800',
};

export default function MetricCard({ kind, title, value, note }) {
  const Icon = icons[kind] || Users;
  return (
    <div className="group rounded-2xl border border-slate-200/80 bg-white p-5 shadow-sm transition duration-200 hover:-translate-y-0.5 hover:border-brand-200 hover:shadow-md">
      <div className="flex items-start justify-between gap-4">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">{title}</p>
          <p className="mt-3 text-3xl font-bold tracking-tight text-slate-900">{value}</p>
          <p className="mt-2 text-xs text-slate-500">{note}</p>
        </div>
        <span className={`grid h-11 w-11 shrink-0 place-items-center rounded-xl ${tiles[kind] || tiles.students}`}><Icon size={22} /></span>
      </div>
    </div>
  );
}
