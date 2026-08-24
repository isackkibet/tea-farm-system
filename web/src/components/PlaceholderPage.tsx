export function PlaceholderPage({ title, phase }: { title: string; phase: number }) {
  return (
    <div className="rounded-xl border border-dashed border-gray-300 bg-white p-12 text-center">
      <h2 className="text-lg font-semibold text-gray-800">{title}</h2>
      <p className="mt-2 text-sm text-gray-500">
        This section arrives in Phase {phase}. The API and database schema are already wired for it.
      </p>
    </div>
  );
}
