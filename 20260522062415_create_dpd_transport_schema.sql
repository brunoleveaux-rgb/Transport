import { useEffect, useState } from 'react';
import {
  Package,
  CheckCircle2,
  XCircle,
  AlertTriangle,
  TrendingUp,
  Layers,
  Weight,
  DollarSign,
  Clock,
  RefreshCw,
  ArrowUpRight,
} from 'lucide-react';
import { supabase } from '../lib/supabase';
import type { Shipment } from '../lib/types';
import StatusBadge from '../components/StatusBadge';

interface KPI {
  label: string;
  value: string | number;
  sub?: string;
  icon: React.ComponentType<{ size?: number; className?: string }>;
  color: string;
  bg: string;
  trend?: number;
}

interface DashboardStats {
  total: number;
  livres: number;
  nonLivres: number;
  enCours: number;
  alertes: number;
  indemnisations: number;
  poidsTotal: number;
  totalOL: number;
  olEnCours: number;
  tauxLivraison: number;
  recentAlerts: Shipment[];
  statusBreakdown: { status: string; count: number }[];
}

function KPICard({ kpi }: { kpi: KPI }) {
  const Icon = kpi.icon;
  return (
    <div className="bg-white rounded-xl border border-gray-100 p-5 hover:shadow-md transition-shadow">
      <div className="flex items-start justify-between">
        <div>
          <p className="text-xs font-medium text-gray-500 uppercase tracking-wide">{kpi.label}</p>
          <p className={`text-2xl font-bold mt-1 ${kpi.color}`}>{kpi.value}</p>
          {kpi.sub && <p className="text-xs text-gray-500 mt-0.5">{kpi.sub}</p>}
        </div>
        <div className={`w-10 h-10 rounded-lg flex items-center justify-center flex-shrink-0 ${kpi.bg}`}>
          <Icon size={20} className={kpi.color} />
        </div>
      </div>
      {kpi.trend !== undefined && (
        <div className="mt-3 flex items-center gap-1">
          <ArrowUpRight size={12} className="text-emerald-500" />
          <span className="text-xs text-emerald-600 font-medium">{kpi.trend}% vs hier</span>
        </div>
      )}
    </div>
  );
}

export default function Dashboard() {
  const [stats, setStats] = useState<DashboardStats | null>(null);
  const [loading, setLoading] = useState(true);
  const [lastRefresh, setLastRefresh] = useState(new Date());

  async function loadStats() {
    setLoading(true);
    const { data: shipments } = await supabase
      .from('transport_shipments')
      .select('*')
      .order('date_expedition', { ascending: false });

    if (!shipments) {
      setLoading(false);
      return;
    }

    const total = shipments.length;
    const livres = shipments.filter((s) => s.statut_colis === 'Livré').length;
    const nonLivres = shipments.filter((s) => s.statut_colis === 'Non livré' || s.statut_colis === 'Perdu').length;
    const enCours = shipments.filter((s) => s.statut_colis === 'En cours' || s.statut_colis === 'En transit').length;
    const alertes = shipments.filter((s) => s.alerte).length;
    const indemnisations = shipments.filter((s) => s.en_indemnisation).length;
    const poidsTotal = shipments.reduce((sum, s) => sum + (s.poids || 0), 0);
    const olSet = new Set(shipments.map((s) => s.ol));
    const olEnCours = new Set(
      shipments.filter((s) => s.statut_colis !== 'Livré').map((s) => s.ol)
    ).size;
    const tauxLivraison = total > 0 ? Math.round((livres / total) * 100) : 0;

    const statusMap: Record<string, number> = {};
    for (const s of shipments) {
      statusMap[s.statut_colis] = (statusMap[s.statut_colis] || 0) + 1;
    }
    const statusBreakdown = Object.entries(statusMap)
      .map(([status, count]) => ({ status, count }))
      .sort((a, b) => b.count - a.count);

    const recentAlerts = shipments.filter((s) => s.alerte).slice(0, 5);

    setStats({
      total,
      livres,
      nonLivres,
      enCours,
      alertes,
      indemnisations,
      poidsTotal,
      totalOL: olSet.size,
      olEnCours,
      tauxLivraison,
      recentAlerts,
      statusBreakdown,
    });
    setLastRefresh(new Date());
    setLoading(false);
  }

  useEffect(() => {
    loadStats();
  }, []);

  const kpis: KPI[] = stats
    ? [
        {
          label: 'Total colis',
          value: stats.total.toLocaleString('fr-FR'),
          sub: `${stats.totalOL} OL actifs`,
          icon: Package,
          color: 'text-slate-700',
          bg: 'bg-slate-100',
        },
        {
          label: 'Colis livrés',
          value: stats.livres.toLocaleString('fr-FR'),
          sub: `Taux : ${stats.tauxLivraison}%`,
          icon: CheckCircle2,
          color: 'text-emerald-600',
          bg: 'bg-emerald-50',
          trend: 3,
        },
        {
          label: 'Non livrés',
          value: stats.nonLivres.toLocaleString('fr-FR'),
          sub: 'Perdu inclus',
          icon: XCircle,
          color: 'text-red-600',
          bg: 'bg-red-50',
        },
        {
          label: 'En cours / Transit',
          value: stats.enCours.toLocaleString('fr-FR'),
          sub: `${stats.olEnCours} OL en cours`,
          icon: Clock,
          color: 'text-blue-600',
          bg: 'bg-blue-50',
        },
        {
          label: 'Alertes transport',
          value: stats.alertes.toLocaleString('fr-FR'),
          sub: 'Nécessitent action',
          icon: AlertTriangle,
          color: 'text-orange-600',
          bg: 'bg-orange-50',
        },
        {
          label: 'En indemnisation',
          value: stats.indemnisations.toLocaleString('fr-FR'),
          sub: 'Dossiers ouverts',
          icon: DollarSign,
          color: 'text-rose-600',
          bg: 'bg-rose-50',
        },
        {
          label: 'Taux de livraison',
          value: `${stats.tauxLivraison}%`,
          sub: 'Sur la période',
          icon: TrendingUp,
          color: stats.tauxLivraison >= 90 ? 'text-emerald-600' : stats.tauxLivraison >= 75 ? 'text-yellow-600' : 'text-red-600',
          bg: stats.tauxLivraison >= 90 ? 'bg-emerald-50' : stats.tauxLivraison >= 75 ? 'bg-yellow-50' : 'bg-red-50',
        },
        {
          label: 'Poids total expédié',
          value: `${stats.poidsTotal.toLocaleString('fr-FR', { maximumFractionDigits: 1 })} kg`,
          sub: `Moy. ${(stats.poidsTotal / Math.max(stats.total, 1)).toFixed(1)} kg/colis`,
          icon: Weight,
          color: 'text-gray-600',
          bg: 'bg-gray-100',
        },
        {
          label: 'Ordres logistiques',
          value: stats.totalOL.toLocaleString('fr-FR'),
          sub: `${stats.olEnCours} OL en cours`,
          icon: Layers,
          color: 'text-sky-600',
          bg: 'bg-sky-50',
        },
      ]
    : [];

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="flex items-center gap-3 text-gray-500">
          <RefreshCw size={20} className="animate-spin" />
          <span>Chargement des données...</span>
        </div>
      </div>
    );
  }

  return (
    <div className="p-6 space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <p className="text-sm text-gray-500">
            Dernière mise à jour : {lastRefresh.toLocaleTimeString('fr-FR')}
          </p>
        </div>
        <button
          onClick={loadStats}
          className="flex items-center gap-2 text-sm text-blue-600 hover:text-blue-800 font-medium transition-colors"
        >
          <RefreshCw size={14} />
          Actualiser
        </button>
      </div>

      {/* KPI Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-3 gap-4">
        {kpis.map((kpi) => (
          <KPICard key={kpi.label} kpi={kpi} />
        ))}
      </div>

      {/* Bottom section */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Status breakdown */}
        <div className="bg-white rounded-xl border border-gray-100 p-5">
          <h3 className="font-semibold text-gray-900 mb-4">Répartition par statut</h3>
          {stats && stats.total > 0 ? (
            <div className="space-y-3">
              {stats.statusBreakdown.map(({ status, count }) => {
                const pct = Math.round((count / stats.total) * 100);
                return (
                  <div key={status} className="flex items-center gap-3">
                    <StatusBadge status={status} />
                    <div className="flex-1 h-2 bg-gray-100 rounded-full overflow-hidden">
                      <div
                        className={`h-full rounded-full transition-all ${
                          status === 'Livré' ? 'bg-emerald-500' :
                          status === 'Non livré' || status === 'Perdu' ? 'bg-red-500' :
                          status === 'Anomalie' ? 'bg-orange-500' :
                          status === 'Retour expéditeur' ? 'bg-amber-500' :
                          'bg-blue-500'
                        }`}
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                    <span className="text-sm font-medium text-gray-700 w-16 text-right">
                      {count} ({pct}%)
                    </span>
                  </div>
                );
              })}
            </div>
          ) : (
            <p className="text-gray-500 text-sm">Aucune donnée</p>
          )}
        </div>

        {/* Recent alerts */}
        <div className="bg-white rounded-xl border border-gray-100 p-5">
          <div className="flex items-center justify-between mb-4">
            <h3 className="font-semibold text-gray-900">Alertes récentes</h3>
            {stats && stats.alertes > 5 && (
              <span className="text-xs text-gray-500">+{stats.alertes - 5} autres</span>
            )}
          </div>
          {stats && stats.recentAlerts.length > 0 ? (
            <div className="space-y-3">
              {stats.recentAlerts.map((s) => (
                <div key={s.id} className="flex items-start gap-3 p-3 rounded-lg bg-orange-50 border border-orange-100">
                  <AlertTriangle size={16} className="text-orange-500 flex-shrink-0 mt-0.5" />
                  <div className="min-w-0">
                    <p className="text-sm font-medium text-gray-900 truncate">{s.client_livre}</p>
                    <p className="text-xs text-gray-500 truncate">
                      {s.no_contenant} · OL {s.ol}
                    </p>
                    {s.alerte_detail && (
                      <p className="text-xs text-orange-700 mt-0.5 truncate">{s.alerte_detail}</p>
                    )}
                  </div>
                  <StatusBadge status={s.statut_colis} />
                </div>
              ))}
            </div>
          ) : (
            <div className="flex flex-col items-center justify-center py-8 text-gray-400">
              <CheckCircle2 size={32} className="text-emerald-400 mb-2" />
              <p className="text-sm">Aucune alerte active</p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
