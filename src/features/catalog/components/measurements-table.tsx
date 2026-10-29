import { type Measurement, cmToInches } from "../schemas";

export function MeasurementsTable({ measurements }: { measurements: Measurement[] }) {
  if (measurements.length === 0) return null;
  return (
    <div className="overflow-hidden rounded-2xl border border-border">
      <table className="w-full text-sm">
        <caption className="sr-only">Garment measurements, taken flat</caption>
        <thead className="bg-sand/60 text-left">
          <tr>
            <th scope="col" className="px-4 py-2.5 font-medium">
              Measured flat
            </th>
            <th scope="col" className="px-4 py-2.5 text-right font-medium">
              cm
            </th>
            <th scope="col" className="px-4 py-2.5 text-right font-medium">
              in
            </th>
          </tr>
        </thead>
        <tbody>
          {measurements.map((m) => (
            <tr key={m.label} className="border-t border-border">
              <th scope="row" className="px-4 py-2.5 text-left font-normal">
                {m.label}
              </th>
              <td className="px-4 py-2.5 text-right tabular-nums">{m.cm}</td>
              <td className="px-4 py-2.5 text-right text-muted-foreground tabular-nums">
                {cmToInches(m.cm)}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
