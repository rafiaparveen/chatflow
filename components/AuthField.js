'use client';
export default function AuthField({ label, ...props }) {
  return (
    <label className="block">
      <span className="mb-1 block text-sm font-medium text-slate-600 dark:text-slate-300">{label}</span>
      <input
        {...props}
        className="w-full rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm outline-none transition focus:border-wa focus:ring-2 focus:ring-wa/30 dark:border-slate-600 dark:bg-navy"
      />
    </label>
  );
}

export function SubmitButton({ loading, children }) {
  return (
    <button
      type="submit"
      disabled={loading}
      className="w-full rounded-xl bg-wa py-3 font-semibold text-white shadow-lg shadow-wa/30 transition hover:bg-wa-dark hover:shadow-wa/50 active:scale-[.98] disabled:opacity-60"
    >
      {loading ? 'Please wait…' : children}
    </button>
  );
}
