import { useEffect, useState } from 'react';
import {
  Mail,
  RefreshCw,
  Search,
  Send,
  CheckCircle2,
  XCircle,
  Clock,
  ChevronDown,
  ChevronRight,
} from 'lucide-react';
import { supabase } from '../lib/supabase';
import type { TransportEmail, EmailType } from '../lib/types';

const EMAIL_TYPE_LABELS: Record<EmailType, string> = {
  bl: 'Envoi BL',
  cmr: 'Envoi CMR',
  souffrance: 'Souffrance transport',
  perte: 'Perte colis',
  livraison_incomplete: 'Livraison incomplète',
  retour_expediteur: 'Retour expéditeur',
};

const EMAIL_TYPE_COLORS: Record<EmailType, string> = {
  bl: 'text-blue-600 bg-blue-50',
  cmr: 'text-sky-600 bg-sky-50',
  souffrance: 'text-orange-600 bg-orange-50',
  perte: 'text-red-600 bg-red-50',
  livraison_incomplete: 'text-yellow-600 bg-yellow-50',
  retour_expediteur: 'text-amber-600 bg-amber-50',
};

function EmailRow({ email }: { email: TransportEmail }) {
  const [expanded, setExpanded] = useState(false);
  const typeLabel = EMAIL_TYPE_LABELS[email.email_type] ?? email.email_type;
  const typeColor = EMAIL_TYPE_COLORS[email.email_type] ?? 'text-gray-600 bg-gray-100';

  const statusIcon = {
    sent: <CheckCircle2 size={13} className="text-emerald-500" />,
    failed: <XCircle size={13} className="text-red-500" />,
    pending: <Clock size={13} className="text-yellow-500" />,
  }[email.status];

  return (
    <div className="border border-gray-100 rounded-xl overflow-hidden bg-white">
      <div
        className="flex items-center gap-3 px-4 py-3.5 cursor-pointer hover:bg-gray-50 transition-colors"
        onClick={() => setExpanded(!expanded)}
      >
        <div className="w-8 h-8 bg-blue-50 rounded-lg flex items-center justify-center flex-shrink-0">
          <Mail size={14} className="text-blue-500" />
        </div>
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2 mb-0.5">
            <span className={`text-xs font-medium px-2 py-0.5 rounded-full ${typeColor}`}>
              {typeLabel}
            </span>
            <span className="flex items-center gap-1 text-xs text-gray-500">
              {statusIcon}
              {email.status === 'sent' ? 'Envoyé' : email.status === 'failed' ? 'Échec' : 'En attente'}
            </span>
          </div>
          <p className="text-sm font-medium text-gray-900 truncate">{email.subject}</p>
          <p className="text-xs text-gray-500 truncate">
            À : {email.to_email}
            {email.no_contenant && ` · ${email.no_contenant}`}
            {email.ol && ` · OL ${email.ol}`}
          </p>
        </div>
        <div className="text-right flex-shrink-0">
          <p className="text-xs text-gray-500">
            {new Date(email.sent_at).toLocaleDateString('fr-FR', { day: '2-digit', month: '2-digit', year: '2-digit' })}
          </p>
          <p className="text-xs text-gray-400">
            {new Date(email.sent_at).toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' })}
          </p>
        </div>
        {expanded
          ? <ChevronDown size={14} className="text-gray-400 flex-shrink-0" />
          : <ChevronRight size={14} className="text-gray-400 flex-shrink-0" />
        }
      </div>
      {expanded && (
        <div className="border-t border-gray-100 px-4 py-4 bg-gray-50">
          <div className="grid grid-cols-2 gap-3 mb-3 text-xs">
            <div>
              <span className="text-gray-500 font-medium">De :</span>
              <span className="ml-2 text-gray-700">{email.from_email || '—'}</span>
            </div>
            <div>
              <span className="text-gray-500 font-medium">À :</span>
              <span className="ml-2 text-gray-700">{email.to_email}</span>
            </div>
            <div>
              <span className="text-gray-500 font-medium">Envoyé par :</span>
              <span className="ml-2 text-gray-700">{email.sent_by_name || '—'}</span>
            </div>
            {Array.isArray(email.attachments) && email.attachments.length > 0 && (
              <div>
                <span className="text-gray-500 font-medium">Pièces jointes :</span>
                <span className="ml-2 text-gray-700">{(email.attachments as string[]).join(', ')}</span>
              </div>
            )}
          </div>
          {email.body && (
            <div className="bg-white border border-gray-200 rounded-lg p-3">
              <p className="text-xs text-gray-700 whitespace-pre-wrap leading-relaxed">{email.body}</p>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

export default function Emails() {
  const [emails, setEmails] = useState<TransportEmail[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [filterType, setFilterType] = useState<EmailType | ''>('');

  async function loadEmails() {
    setLoading(true);
    const { data } = await supabase
      .from('transport_emails')
      .select('*')
      .order('sent_at', { ascending: false });
    setEmails(data ?? []);
    setLoading(false);
  }

  useEffect(() => { loadEmails(); }, []);

  const filtered = emails.filter((e) => {
    if (filterType && e.email_type !== filterType) return false;
    if (search) {
      const q = search.toLowerCase();
      return (
        e.subject.toLowerCase().includes(q) ||
        e.to_email.toLowerCase().includes(q) ||
        e.no_contenant.toLowerCase().includes(q) ||
        e.ol.toLowerCase().includes(q)
      );
    }
    return true;
  });

  const counts = Object.fromEntries(
    (Object.keys(EMAIL_TYPE_LABELS) as EmailType[]).map((t) => [
      t,
      emails.filter((e) => e.email_type === t).length,
    ])
  );

  return (
    <div className="flex flex-col h-full">
      <div className="bg-white border-b border-gray-200 px-6 py-4 space-y-3">
        <div className="flex items-center gap-3 flex-wrap">
          <button
            onClick={() => setFilterType('')}
            className={`px-3 py-1.5 rounded-full text-xs font-medium border transition-colors ${
              filterType === ''
                ? 'bg-slate-900 text-white border-slate-900'
                : 'bg-white text-gray-600 border-gray-200 hover:border-gray-300'
            }`}
          >
            Tous ({emails.length})
          </button>
          {(Object.entries(EMAIL_TYPE_LABELS) as [EmailType, string][]).map(([type, label]) => (
            <button
              key={type}
              onClick={() => setFilterType(type)}
              className={`px-3 py-1.5 rounded-full text-xs font-medium border transition-colors ${
                filterType === type
                  ? `${EMAIL_TYPE_COLORS[type]} border-current`
                  : 'bg-white text-gray-600 border-gray-200 hover:border-gray-300'
              }`}
            >
              {label} ({counts[type] ?? 0})
            </button>
          ))}

          <div className="ml-auto flex items-center gap-2">
            <div className="relative">
              <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Rechercher..."
                className="pl-9 pr-4 py-2 border border-gray-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 w-48"
              />
            </div>
            <button
              onClick={loadEmails}
              className="p-2 text-gray-500 hover:text-gray-700 hover:bg-gray-100 rounded-lg transition-colors"
            >
              <RefreshCw size={15} className={loading ? 'animate-spin' : ''} />
            </button>
          </div>
        </div>
      </div>

      <div className="flex-1 overflow-auto p-6">
        {loading ? (
          <div className="flex items-center justify-center h-48">
            <RefreshCw size={20} className="animate-spin text-gray-400" />
          </div>
        ) : filtered.length === 0 ? (
          <div className="flex flex-col items-center justify-center h-48 text-gray-400">
            <Send size={32} className="mb-2" />
            <p>Aucun email dans l'historique</p>
            {emails.length === 0 && (
              <p className="text-sm mt-1">Les emails envoyés apparaîtront ici</p>
            )}
          </div>
        ) : (
          <div className="max-w-3xl space-y-2">
            {filtered.map((email) => (
              <EmailRow key={email.id} email={email} />
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
