const INK = '#1c1a22';
const GOLD = '#ffd23f';

export function Trophy({ size = 72 }: { size?: number }): JSX.Element {
  // A pixel trophy, drawn on a 12x12 grid.
  return (
    <svg width={size} height={size} viewBox="0 0 12 12" shapeRendering="crispEdges" aria-hidden="true">
      <rect x={2} y={1} width={8} height={1} fill={INK} />
      <rect x={2} y={2} width={8} height={4} fill={GOLD} />
      <rect x={0} y={2} width={2} height={1} fill={GOLD} />
      <rect x={10} y={2} width={2} height={1} fill={GOLD} />
      <rect x={0} y={3} width={1} height={2} fill={GOLD} />
      <rect x={11} y={3} width={1} height={2} fill={GOLD} />
      <rect x={3} y={6} width={6} height={1} fill={GOLD} />
      <rect x={5} y={7} width={2} height={2} fill={GOLD} />
      <rect x={3} y={9} width={6} height={1} fill={INK} />
      <rect x={3} y={10} width={6} height={1} fill="#7a5a2a" />
      <rect x={4} y={3} width={1} height={2} fill="#fff8d6" />
    </svg>
  );
}
