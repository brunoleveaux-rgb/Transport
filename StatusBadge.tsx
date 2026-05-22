import { useEffect, useState } from 'react';
import {
  MessageSquare,
  AlertTriangle,
  DollarSign,
  RefreshCw,
  Send,
  FileText,
  Search,
  Filter,
} from 'lucide-react';
import { supabase } from '../lib/supabase';
import type { BusinessAction, ActionType } from '../lib/types';

const ACTION_CONFIG: Record<ActionType, { label: string; icon: React.ComponentType<{ size?: number; className?: string }>; color: string; bg: string }> = {
  comment: { label: 'Commentaire', icon: MessageSquare, color: 'text-blue-600', bg: 'bg-blue-50' },
  status_force: { label: 'Statut forcé', icon: AlertTriangle, color: 'text-orange-600', bg: 'bg-orange-50' },
  indemnisation: { label: 'Indemnisation', icon: DollarSign, color: 'text-rose-600', bg: 'bg-rose-50' },
  relance: { label: 'Relance', icon: Send, color: 'text-sky-600', bg: 'bg-sky-50' },
  mail_sent: { label: 'Mail envoyé', icon: Send, color: 'text-emerald-600', bg: 'bg-emerald-50' },
  document_added: { label: 'Document', icon: FileText, color: 'text-gray-600', bg: 'bg-gray-100' },
};

export default function Actions() {
  const [actions, setActions] = useState<BusinessAction[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [filterType, setFilterType] = useState<ActionType | ''>('');

  async function loadActions() {
    setLoading(true);
    const { data } = await supabase
      .from('transport_business_actions')
      .select('*')
      .order('created_at', { ascending: false });
    setActions(data ?? []);
    setLoading(false);
  }

  useEffect(() => { loadActions(); }, []);

  const filtered = actions.filter((a) => {
    if (filterType && a.action_type !== filterType) return false;
    if (search) {
      const q = search.toLowerCase();
      return (
        a.no_contenant.toLowerCase().includes(q) ||
        a.ol.toLowerCase().includes(q) ||
        a.description.toLowerCase().includes(q) ||
        a.user_name.toLowerCase().includes(q)
      );
    }
    return true;
  });

  const typeCounts = Object.fromEntries(
    (Object.keys(ACTION_CONFIG) as ActionType[]).map((type) => [
      type,
      actions.filter((a) => a.action_type === type).length,
    ])
  );

  return (
    <div className="flex flex-col h-full">
      <div className="bg-white border-b border-gray-200 px-6 py-4 space-y-4">
        {/* Action type pills */}
        <div className="flex items-center gap-2 flex-wrap">
          <button
            onClick={() => setFilterType('')}
            className={`px-3 py-1.5 rounded-full text-xs font-medium border transition-colors ${
              filterType === ''
                ? 'bg-slate-900 text-white border-slate-900'
                : 'bg-white text-gray-600 border-gray-200 hover:border-gray-300'
            }`}
          >
            Tout ({actions.length})
          </button>
          {(Object.entries(ACTION_CONFIG) as [ActionType, typeof ACTION_CONFIG[ActionType]][]).map(([type, cfg]) => {
            const Icon = cfg.icon;
            return (
              <button
                key={type}
                onClick={() => setFilterType(type)}
                className={`flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-medium border transition-colors ${
                  filterType === type
                    ? `${cfg.bg} ${cfg.color} border-current`
                    : 'bg-white text-gray-600 border-gray-200 hover:border-gray-300'
                }`}
              >
                <Icon size={12} />
                {cfg.label} ({typeCounts[type] ?? 0})
              </button>
            );
          })}

          <div className="ml-auto flex items-center gap-2">
            <div className="relative">
              <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Rechercher..."
                className="pl-9 pr-4 py-2 border border-gray-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 w-56"
              />
            </div>
            <button
              onClick={loadActions}
              className="p-2 text-gray-500 hover:text-gray-700 hover:bg-gray-100 rounded-lg transition-colors"
            >
              <RefreshCw size={15} className={loading ? 'animate-spin' : ''} />
            </button>
          </div>
        </div>
      </div>

      {/* Timeline */}
      <div className="flex-1 overflow-auto p-6">
        {loading ? (
          <div className="flex items-center justify-center h-48">
            <RefreshCw size={20} className="animate-spin text-gray-400" />
          </div>
        ) : filtered.length === 0 ? (
          <div className="flex flex-col items-center justify-center h-48 text-gray-400">
            <Filter size={32} className="mb-2" />
            <p>Aucune action trouvée</p>
          </div>
        ) : (
          <div className="max-w-3xl space-y-1">
            {filtered.map((action, idx) => {
              const cfg = ACTION_CONFIG[action.action_type] ?? ACTION_CONFIG.comment;
              const Icon = cfg.icon;
              const showDate =
                idx === 0 ||
                new Date(filtered[idx - 1].created_at).toDateString() !== new Date(action.created_at).toDateString();

              return (
                <div key={action.id}>
                  {showDate && (
                    <div className="flex items-center gap-3 py-3">
                      <div className="h-px flex-1 bg-gray-100" />
                      <span className="text-xs text-gray-400 font-medium">
                        {new Date(action.created_at).toLocaleDateString('fr-FR', {
                          weekday: 'long',
                          day: 'numeric',
                          month: 'long',
                        })}
                      </span>
                      <div className="h-px flex-1 bg-gray-100" />
                    </div>
                  )}

                  <div className="flex items-start gap-4 py-3">
                    {/* Icon */}
                    <div className={`w-8 h-8 rounded-full flex items-center justify-center flex-shrink-0 mt-0.5 ${cfg.bg}`}>
                      <Icon size={14} className={cfg.color} />
                    </div>

                    {/* Content */}
                    <div className="flex-1 min-w-0">
                      <div className="flex items-start justify-between gap-2">
                        <div className="flex items-center gap-2 flex-wrap">
                          <span className={`text-xs font-semibold uppercase tracking-wide ${cfg.color}`}>
                            {cfg.label}
                          </span>
                          <span className="text-xs text-gray-400">·</span>
                          <span className="text-xs font-medium text-gray-700">{action.no_contenant}</span>
                          {action.ol && (
                            <>
                              <span className="text-xs text-gray-400">·</span>
                              <span className="text-xs text-gray-500">{action.ol}</span>
                            </>
                          )}
                          {action.action_type === 'status_force' && action.old_status && (
                            <span className="text-xs text-gray-500">
                              {action.old_status} → <strong>{action.new_status}</strong>
                            </span>
                          )}
                          {action.action_type === 'indemnisation' && action.montant_indemnisation > 0 && (
                            <span className="text-xs font-semibold text-rose-600">
                              {action.montant_indemnisation.toLocaleString('fr-FR', { style: 'currency', currency: 'EUR' })}
                            </span>
                          )}
                        </div>
                        <span className="text-xs text-gray-400 whitespace-nowrap flex-shrink-0">
                          {new Date(action.created_at).toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' })}
                        </span>
                      </div>
                      <p className="text-sm text-gray-700 mt-1 leading-relaxed">{action.description}</p>
                      {action.user_name && (
                        <p className="text-xs text-gray-400 mt-1">par {action.user_name}</p>
                      )}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
