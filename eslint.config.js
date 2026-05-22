import type { ShipmentStatus } from '../lib/types';

interface StatusBadgeProps {
  status: string;
  size?: 'sm' | 'md';
}

const STATUS_CONFIG: Record<string, { bg: string; text: string; dot: string }> = {
  'Livré':              { bg: 'bg-emerald-50',  text: 'text-emerald-700', dot: 'bg-emerald-500' },
  'En cours':           { bg: 'bg-blue-50',     text: 'text-blue-700',    dot: 'bg-blue-500' },
  'En transit':         { bg: 'bg-sky-50',      text: 'text-sky-700',     dot: 'bg-sky-500' },
  'Non livré':          { bg: 'bg-red-50',      text: 'text-red-700',     dot: 'bg-red-500' },
  'Anomalie':           { bg: 'bg-orange-50',   text: 'text-orange-700',  dot: 'bg-orange-500' },
  'Perdu':              { bg: 'bg-red-50',      text: 'text-red-800',     dot: 'bg-red-600' },
  'Retour expéditeur':  { bg: 'bg-amber-50',    text: 'text-amber-700',   dot: 'bg-amber-500' },
  'En indemnisation':   { bg: 'bg-rose-50',     text: 'text-rose-700',    dot: 'bg-rose-500' },
  'Livré complet':      { bg: 'bg-emerald-50',  text: 'text-emerald-700', dot: 'bg-emerald-500' },
  'Livraison partielle':{ bg: 'bg-yellow-50',   text: 'text-yellow-700',  dot: 'bg-yellow-500' },
  'Mix statuts':        { bg: 'bg-gray-50',     text: 'text-gray-700',    dot: 'bg-gray-400' },
  'En anomalie':        { bg: 'bg-orange-50',   text: 'text-orange-700',  dot: 'bg-orange-500' },
};

export default function StatusBadge({ status, size = 'sm' }: StatusBadgeProps) {
  const cfg = STATUS_CONFIG[status] ?? { bg: 'bg-gray-100', text: 'text-gray-600', dot: 'bg-gray-400' };
  const sizeClasses = size === 'sm' ? 'text-xs px-2 py-0.5' : 'text-sm px-2.5 py-1';

  return (
    <span className={`inline-flex items-center gap-1.5 rounded-full font-medium ${cfg.bg} ${cfg.text} ${sizeClasses}`}>
      <span className={`w-1.5 h-1.5 rounded-full flex-shrink-0 ${cfg.dot}`} />
      {status}
    </span>
  );
}

export function getOLStatus(shipments: { statut_colis: ShipmentStatus }[]): string {
  if (shipments.length === 0) return 'Inconnu';
  const statuses = shipments.map((s) => s.statut_colis);
  const allDelivered = statuses.every((s) => s === 'Livré');
  const noneDelivered = statuses.every((s) => s !== 'Livré');
  const hasAnomaly = statuses.some((s) => s === 'Anomalie' || s === 'Perdu');

  if (allDelivered) return 'Livré complet';
  if (hasAnomaly) return 'En anomalie';
  if (noneDelivered) return 'Non livré';
  return 'Livraison partielle';
}
