type PointListProperties = { readonly points: readonly string[] };

export const PointList = ({ points }: PointListProperties) => (
  <ul className="list-disc pl-5 space-y-2 marker:text-muted-foreground/60">
    {points.map((point) => (
      <li key={point}>{point}</li>
    ))}
  </ul>
);
