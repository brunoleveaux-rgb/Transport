import { useEffect, useState } from 'react';
import {
  ChevronDown,
  ChevronRight,
  RefreshCw,
  Search,
  Package,
  AlertTriangle,
  Weight,
} from 'lucide-react';
import { supabase } from '../lib/supabase';
import type { Shipment, OLSummary } from '../lib/types';
import StatusBadge, { getOLStatus } from '../components/StatusBadge';

function buildOLSummaries(shipments: Shipment[]): OLSummary[] {
  const map = new Map<string, Shipment[]>();
  for (const s of shipments) {
    const existing = map.get(s.ol) ?? [];
    existing.push(s);
    map.set(s.ol, existing);
  }

  return Array.from(map.entries()).map(([ol, list]) => {
    const first = list[0];
    return {
      ol,
      code_client: first.code_client,
      client_livre: first.client_livre,
      cp: first.cp,
      ville: first.ville,
      pays: first.pays,
      date_expedition: first.date_expedition,
      total_colis: list.length,
      livres: list.filter((s) => s.statut_colis === 'Livré').length,
      non_livres: list.filter((s) => s.statut_colis === 'Non livré' || s.statut_colis === 'Perdu').length,
      en_cours: list.filter((s) => s.statut_colis === 'En cours' || s.statut_colis === 'En transit').length,
      anomalies: list.filter((s) => s.statut_colis === 'Anomalie').length,
      poids_total: list.reduce((sum, s) => sum + (s.poids || 0), 0),
      alertes: list.filter((s) => s.alerte).length,
      en_indemnisation: list.filter((s) => s.en_indemnisation).length,
      statut_global: getOLStatus(list),
      shipments: list,
    };
  });
}

interface OLRowProps {
  ol: OLSummary;
}

function OLRow({ ol }: OLRowProps) {
  const [expanded, setExpanded] = useState(false);

  return (
    <>
      <tr
        className={`hover:bg-blue-50/30 cursor-pointer transition-colors border-b border-gray-100 ${
          ol.alertes > 0 ? 'bg-orange-50/20' : ''
        }`}
        onClick={() => setExpanded(!expanded)}
      >
        <td className="px-4 py-3">
          <div className="flex items-center gap-2">
            {expanded
              ? <ChevronDown size={16} className="text-blue-500 flex-shrink-0" />
              : <ChevronRight size={16} className="text-gray-400 flex-shrink-0" />
            }
            <span className="font-semibold text-gray-900 text-sm">{ol.ol}</span>
          </div>
        </td>
        <td className="px-4 py-3 text-gray-600 text-sm whitespace-nowrap">
          {new Date(ol.date_expedition).toLocaleDateString('fr-FR', { day: '2-digit', month: '2-digit', year: '2-digit' })}
        </td>
        <td className="px-4 py-3 text-xs text-gray-500 whitespace-nowrap">{ol.code_client}</td>
        <td className="px-4 py-3 text-gray-800 font-medium text-sm max-w-48 truncate">
          {ol.client_livre}
        </td>
        <td className="px-4 py-3 text-gray-500 text-sm whitespace-nowrap">{ol.cp} {ol.ville}</td>
        <td className="px-4 py-3 whitespace-nowrap">
          <StatusBadge status={ol.statut_global} size="sm" />
        </td>
        <td className="px-4 py-3 whitespace-nowrap">
          <div className="flex items-center gap-1.5">
            <Package size={13} className="text-gray-400" />
            <span className="text-sm font-medium text-gray-700">{ol.total_colis}</span>
          </div>
        </td>
        <td className="px-4 py-3 whitespace-nowrap">
          <div className="flex items-center gap-3 text-xs">
            <span className="text-emerald-600 font-medium">{ol.livres}✓</span>
            {ol.non_livres > 0 && <span className="text-red-600 font-medium">{ol.non_livres}✗</span>}
            {ol.en_cours > 0 && <span className="text-blue-600 font-medium">{ol.en_cours}⟳</span>}
            {ol.anomalies > 0 && <span className="text-orange-600 font-medium">{ol.anomalies}⚠</span>}
          </div>
        </td>
        <td className="px-4 py-3 whitespace-nowrap">
          <div className="flex items-center gap-1 text-xs text-gray-500">
            <Weight size={12} />
            {ol.poids_total.toFixed(1)} kg
          </div>
        </td>
        <td className="px-4 py-3 whitespace-nowrap">
          {ol.alertes > 0 && (
            <span className="flex items-center gap-1 text-xs text-orange-600 font-medium">
              <AlertTriangle size={12} />
              {ol.alertes}
            </span>
          )}
        </td>
      </tr>

      {/* Expanded sub-rows */}
      {expanded && (
        <tr>
          <td colSpan={10} className="bg-slate-50 px-6 py-3 border-b border-gray-200">
            <table className="w-full text-xs">
              <thead>
                <tr className="text-gray-500 uppercase tracking-wide">
                  <th className="text-left py-1.5 pr-4 font-semibold">N° Colis</th>
                  <th className="text-left py-1.5 pr-4 font-semibold">Commande</th>
                  <th className="text-left py-1.5 pr-4 font-semibold">Statut</th>
                  <th className="text-left py-1.5 pr-4 font-semibold">Poids</th>
                  <th className="text-left py-1.5 pr-4 font-semibold">Livraison prévue</th>
                  <th className="text-left py-1.5 pr-4 font-semibold">Livraison réelle</th>
                  <th className="text-left py-1.5 font-semibold">Alerte</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-200">
                {ol.shipments.map((s) => (
                  <tr key={s.id} className={s.alerte ? 'bg-orange-50/50' : ''}>
                    <td className="py-2 pr-4 font-mono text-gray-700">{s.no_contenant}</td>
                    <td className="py-2 pr-4 text-gray-600">{s.commande}</td>
                    <td className="py-2 pr-4">
                      <StatusBadge status={s.statut_colis} size="sm" />
                    </td>
                    <td className="py-2 pr-4 text-gray-600">{s.poids?.toFixed(1)} kg</td>
                    <td className="py-2 pr-4 text-gray-600">
                      {s.date_livraison_prevue
                        ? new Date(s.date_livraison_prevue).toLocaleDateString('fr-FR')
                        : '—'}
                    </td>
                    <td className="py-2 pr-4 text-gray-600">
                      {s.date_livraison_reelle
                        ? new Date(s.date_livraison_reelle).toLocaleDateString('fr-FR')
                        : '—'}
                    </td>
                    <td className="py-2">
                      {s.alerte && (
                        <span className="flex items-center gap-1 text-orange-600">
                          <AlertTriangle size={12} />
                          {s.alerte_type}
                        </span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </td>
        </tr>
      )}
    </>
  );
}

export default function Orders() {
  const [summaries, setSummaries] = useState<OLSummary[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [filterStatut, setFilterStatut] = useState('');

  async function loadOrders() {
    setLoading(true);
    const { data } = await supabase
      .from('transport_shipments')
      .select('*')
      .order('ol', { ascending: true });
    if (data) setSummaries(buildOLSummaries(data));
    setLoading(false);
  }

  useEffect(() => { loadOrders(); }, []);

  const filtered = summaries.filter((ol) => {
    if (filterStatut && ol.statut_global !== filterStatut) return false;
    if (search) {
      const q = search.toLowerCase();
      return (
        ol.ol.toLowerCase().includes(q) ||
        ol.client_livre.toLowerCase().includes(q) ||
        ol.code_client.toLowerCase().includes(q) ||
        ol.ville.toLowerCase().includes(q)
      );
    }
    return true;
  });

  const uniqueStatuts = [...new Set(summaries.map((o) => o.statut_global))];

  const stats = {
    total: summaries.length,
    livres: summaries.filter((o) => o.statut_global === 'Livré complet').length,
    partiels: summaries.filter((o) => o.statut_global === 'Livraison partielle').length,
    anomalies: summaries.filter((o) => o.statut_global === 'En anomalie').length,
  };

  return (
    <div className="flex flex-col h-full">
      {/* Stats bar */}
      <div className="bg-white border-b border-gray-200 px-6 py-4">
        <div className="flex items-center gap-6 mb-4 flex-wrap">
          <div className="text-center">
            <p className="text-2xl font-bold text-gray-900">{stats.total}</p>
            <p className="text-xs text-gray-500 uppercase tracking-wide">OL total</p>
          </div>
          <div className="text-center">
            <p className="text-2xl font-bold text-emerald-600">{stats.livres}</p>
            <p className="text-xs text-gray-500 uppercase tracking-wide">Livrés complets</p>
          </div>
          <div className="text-center">
            <p className="text-2xl font-bold text-yellow-600">{stats.partiels}</p>
            <p className="text-xs text-gray-500 uppercase tracking-wide">Partiels</p>
          </div>
          <div className="text-center">
            <p className="text-2xl font-bold text-orange-600">{stats.anomalies}</p>
            <p className="text-xs text-gray-500 uppercase tracking-wide">Anomalies</p>
          </div>

          <div className="ml-auto flex items-center gap-3">
            <div className="relative">
              <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Rechercher OL, client..."
                className="pl-9 pr-4 py-2 border border-gray-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 w-56"
              />
            </div>
            <select
              value={filterStatut}
              onChange={(e) => setFilterStatut(e.target.value)}
              className="border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
            >
              <option value="">Tous les statuts</option>
              {uniqueStatuts.map((s) => <option key={s} value={s}>{s}</option>)}
            </select>
            <button
              onClick={loadOrders}
              className="p-2 text-gray-500 hover:text-gray-700 hover:bg-gray-100 rounded-lg transition-colors"
            >
              <RefreshCw size={15} className={loading ? 'animate-spin' : ''} />
            </button>
          </div>
        </div>
      </div>

      {/* Table */}
      <div className="flex-1 overflow-auto">
        {loading ? (
          <div className="flex items-center justify-center h-48">
            <RefreshCw size={20} className="animate-spin text-gray-400" />
          </div>
        ) : (
          <table className="w-full text-sm">
            <thead className="bg-gray-50 sticky top-0 z-10">
              <tr>
                {[
                  'OL',
                  'Date exp.',
                  'Code client',
                  'Client livré',
                  'CP / Ville',
                  'Statut global',
                  'Nb colis',
                  'Détail livraison',
                  'Poids',
                  'Alertes',
                ].map((label) => (
                  <th
                    key={label}
                    className="text-left px-4 py-3 text-xs font-semibold text-gray-500 uppercase tracking-wide whitespace-nowrap border-b border-gray-200"
                  >
                    {label}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {filtered.length === 0 ? (
                <tr>
                  <td colSpan={10} className="text-center py-16 text-gray-400">
                    Aucun OL correspondant
                  </td>
                </tr>
              ) : (
                filtered.map((ol) => <OLRow key={ol.ol} ol={ol} />)
              )}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
}
