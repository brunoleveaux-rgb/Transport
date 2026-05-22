import { useEffect, useRef, useState } from 'react';
import {
  Upload,
  FileText,
  CheckCircle2,
  XCircle,
  Clock,
  RefreshCw,
  AlertTriangle,
  ChevronDown,
  ChevronRight,
} from 'lucide-react';
import { supabase } from '../lib/supabase';
import type { ImportLog } from '../lib/types';

const EXPECTED_COLUMNS = [
  'no_contenant',
  'ol',
  'commande',
  'code_client',
  'client_livre',
  'cp',
  'ville',
  'pays',
  'statut_colis',
  'date_expedition',
  'poids',
];

interface ParsedRow {
  no_contenant: string;
  ol: string;
  commande: string;
  reference_commande: string;
  code_client: string;
  client_livre: string;
  cp: string;
  ville: string;
  pays: string;
  statut_colis: string;
  date_expedition: string;
  date_livraison_prevue: string;
  date_livraison_reelle: string;
  poids: number;
  tracking_url: string;
  alerte: boolean;
  alerte_type: string;
  alerte_detail: string;
}

function parseCSV(text: string): { rows: ParsedRow[]; errors: string[] } {
  const lines = text.split(/\r?\n/).filter((l) => l.trim());
  if (lines.length < 2) return { rows: [], errors: ['Fichier vide ou sans données'] };

  const delimiter = lines[0].includes(';') ? ';' : ',';
  const headers = lines[0].split(delimiter).map((h) => h.trim().toLowerCase().replace(/[^a-z0-9_]/g, '_'));

  const rows: ParsedRow[] = [];
  const errors: string[] = [];

  for (let i = 1; i < lines.length; i++) {
    const cells = lines[i].split(delimiter).map((c) => c.trim().replace(/^"|"$/g, ''));
    const obj: Record<string, string> = {};
    headers.forEach((h, idx) => { obj[h] = cells[idx] ?? ''; });

    if (!obj.no_contenant && !obj['n__contenant'] && !obj['numero_contenant']) {
      errors.push(`Ligne ${i + 1}: N° contenant manquant`);
      continue;
    }

    const noContenant = obj.no_contenant || obj['n__contenant'] || obj['numero_contenant'] || '';
    if (!noContenant) {
      errors.push(`Ligne ${i + 1}: N° contenant vide`);
      continue;
    }

    const poids = parseFloat(obj.poids?.replace(',', '.') || '0') || 0;

    rows.push({
      no_contenant: noContenant,
      ol: obj.ol || obj['ordre_logistique'] || '',
      commande: obj.commande || '',
      reference_commande: obj.reference_commande || obj.reference || '',
      code_client: obj.code_client || '',
      client_livre: obj.client_livre || obj.client || '',
      cp: obj.cp || obj['code_postal'] || '',
      ville: obj.ville || '',
      pays: obj.pays || 'FR',
      statut_colis: obj.statut_colis || obj.statut || 'En cours',
      date_expedition: obj.date_expedition || obj.date_exp || new Date().toISOString(),
      date_livraison_prevue: obj.date_livraison_prevue || obj.date_prevue || '',
      date_livraison_reelle: obj.date_livraison_reelle || obj.date_livraison || '',
      poids,
      tracking_url: obj.tracking_url || obj.url_tracking || '',
      alerte: obj.alerte === '1' || obj.alerte?.toLowerCase() === 'oui' || obj.alerte?.toLowerCase() === 'true',
      alerte_type: obj.alerte_type || '',
      alerte_detail: obj.alerte_detail || '',
    });
  }

  return { rows, errors };
}

async function importRows(rows: ParsedRow[], filename: string): Promise<ImportLog> {
  const { data: { user } } = await supabase.auth.getUser();

  const { data: logData } = await supabase
    .from('import_logs')
    .insert({
      filename,
      nb_lines: rows.length,
      status: 'processing',
      imported_by: user?.id ?? null,
      imported_by_name: user?.email ?? 'Utilisateur',
    })
    .select()
    .single();

  const logId = logData?.id;
  let inserted = 0;
  let updated = 0;
  const importErrors: string[] = [];

  const BATCH = 50;
  for (let i = 0; i < rows.length; i += BATCH) {
    const batch = rows.slice(i, i + BATCH);

    for (const row of batch) {
      const { data: existing } = await supabase
        .from('transport_shipments')
        .select('id')
        .eq('no_contenant', row.no_contenant)
        .maybeSingle();

      const payload = {
        ...row,
        date_expedition: row.date_expedition || new Date().toISOString(),
        date_livraison_prevue: row.date_livraison_prevue || null,
        date_livraison_reelle: row.date_livraison_reelle || null,
        import_source: 'csv',
        imported_at: new Date().toISOString(),
      };

      if (existing) {
        await supabase.from('transport_shipments').update(payload).eq('id', existing.id);
        updated++;
      } else {
        const { error } = await supabase.from('transport_shipments').insert(payload);
        if (error) {
          importErrors.push(`${row.no_contenant}: ${error.message}`);
        } else {
          inserted++;
        }
      }
    }
  }

  const finalLog: Partial<ImportLog> = {
    nb_inserted: inserted,
    nb_updated: updated,
    nb_errors: importErrors.length,
    errors: importErrors as unknown as ImportLog['errors'],
    status: importErrors.length === rows.length ? 'failed' : 'completed',
  };

  if (logId) {
    await supabase.from('import_logs').update(finalLog).eq('id', logId);
  }

  return { ...logData, ...finalLog } as ImportLog;
}

function LogRow({ log }: { log: ImportLog }) {
  const [expanded, setExpanded] = useState(false);
  const errors = Array.isArray(log.errors) ? log.errors : [];

  const statusIcon = {
    completed: <CheckCircle2 size={15} className="text-emerald-500" />,
    failed: <XCircle size={15} className="text-red-500" />,
    processing: <RefreshCw size={15} className="animate-spin text-blue-500" />,
    pending: <Clock size={15} className="text-gray-400" />,
  }[log.status];

  return (
    <div className="border border-gray-200 rounded-lg overflow-hidden">
      <div
        className="flex items-center gap-3 px-4 py-3 bg-white hover:bg-gray-50 cursor-pointer"
        onClick={() => errors.length > 0 && setExpanded(!expanded)}
      >
        {statusIcon}
        <div className="flex-1 min-w-0">
          <p className="text-sm font-medium text-gray-900 truncate">{log.filename}</p>
          <p className="text-xs text-gray-500">
            {new Date(log.import_date).toLocaleString('fr-FR')} · {log.imported_by_name}
          </p>
        </div>
        <div className="flex items-center gap-4 text-xs">
          <span className="text-gray-500">{log.nb_lines} lignes</span>
          <span className="text-emerald-600 font-medium">{log.nb_inserted} insérés</span>
          <span className="text-blue-600 font-medium">{log.nb_updated} màj</span>
          {log.nb_errors > 0 && (
            <span className="text-red-600 font-medium">{log.nb_errors} erreurs</span>
          )}
        </div>
        {errors.length > 0 && (
          expanded ? <ChevronDown size={14} className="text-gray-400 flex-shrink-0" /> : <ChevronRight size={14} className="text-gray-400 flex-shrink-0" />
        )}
      </div>
      {expanded && errors.length > 0 && (
        <div className="border-t border-gray-100 bg-red-50 px-4 py-3">
          <p className="text-xs font-semibold text-red-700 mb-2">Erreurs d'import :</p>
          <ul className="space-y-1">
            {errors.slice(0, 10).map((err, i) => (
              <li key={i} className="text-xs text-red-600 flex items-start gap-1.5">
                <AlertTriangle size={11} className="flex-shrink-0 mt-0.5" />
                {String(err)}
              </li>
            ))}
            {errors.length > 10 && (
              <li className="text-xs text-red-500">... et {errors.length - 10} autres erreurs</li>
            )}
          </ul>
        </div>
      )}
    </div>
  );
}

export default function Import() {
  const [logs, setLogs] = useState<ImportLog[]>([]);
  const [loadingLogs, setLoadingLogs] = useState(true);
  const [importing, setImporting] = useState(false);
  const [importResult, setImportResult] = useState<{ rows: number; inserted: number; updated: number; errors: number } | null>(null);
  const [parseErrors, setParseErrors] = useState<string[]>([]);
  const [dragOver, setDragOver] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);

  async function loadLogs() {
    setLoadingLogs(true);
    const { data } = await supabase
      .from('import_logs')
      .select('*')
      .order('import_date', { ascending: false })
      .limit(20);
    setLogs(data ?? []);
    setLoadingLogs(false);
  }

  useEffect(() => { loadLogs(); }, []);

  async function handleFile(file: File) {
    if (!file.name.endsWith('.csv')) {
      setParseErrors(['Seuls les fichiers .csv sont acceptés']);
      return;
    }

    setImporting(true);
    setImportResult(null);
    setParseErrors([]);

    const text = await file.text();
    const { rows, errors } = parseCSV(text);

    if (errors.length > 0) {
      setParseErrors(errors);
    }

    if (rows.length === 0) {
      setParseErrors((prev) => [...prev, 'Aucune ligne valide trouvée dans le fichier']);
      setImporting(false);
      return;
    }

    const log = await importRows(rows, file.name);
    setImportResult({
      rows: rows.length,
      inserted: log.nb_inserted,
      updated: log.nb_updated,
      errors: log.nb_errors,
    });

    await loadLogs();
    setImporting(false);
  }

  function onFileChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (file) handleFile(file);
    e.target.value = '';
  }

  function onDrop(e: React.DragEvent) {
    e.preventDefault();
    setDragOver(false);
    const file = e.dataTransfer.files[0];
    if (file) handleFile(file);
  }

  const totalStats = logs.reduce(
    (acc, l) => ({
      files: acc.files + 1,
      inserted: acc.inserted + (l.nb_inserted || 0),
      updated: acc.updated + (l.nb_updated || 0),
      errors: acc.errors + (l.nb_errors || 0),
    }),
    { files: 0, inserted: 0, updated: 0, errors: 0 }
  );

  return (
    <div className="p-6 max-w-4xl space-y-6">
      {/* Stats */}
      <div className="grid grid-cols-4 gap-4">
        {[
          { label: 'Fichiers importés', value: totalStats.files, color: 'text-slate-700' },
          { label: 'Colis insérés', value: totalStats.inserted, color: 'text-emerald-600' },
          { label: 'Colis mis à jour', value: totalStats.updated, color: 'text-blue-600' },
          { label: 'Erreurs totales', value: totalStats.errors, color: 'text-red-600' },
        ].map((s) => (
          <div key={s.label} className="bg-white border border-gray-100 rounded-xl p-4">
            <p className={`text-2xl font-bold ${s.color}`}>{s.value.toLocaleString('fr-FR')}</p>
            <p className="text-xs text-gray-500 mt-0.5">{s.label}</p>
          </div>
        ))}
      </div>

      {/* Drop zone */}
      <div
        onDragOver={(e) => { e.preventDefault(); setDragOver(true); }}
        onDragLeave={() => setDragOver(false)}
        onDrop={onDrop}
        onClick={() => !importing && fileRef.current?.click()}
        className={`border-2 border-dashed rounded-2xl p-12 text-center cursor-pointer transition-all ${
          dragOver
            ? 'border-blue-400 bg-blue-50'
            : importing
            ? 'border-gray-200 bg-gray-50 cursor-not-allowed'
            : 'border-gray-200 hover:border-blue-300 hover:bg-blue-50/30'
        }`}
      >
        <input ref={fileRef} type="file" accept=".csv" onChange={onFileChange} className="hidden" />
        {importing ? (
          <div className="flex flex-col items-center gap-3 text-blue-600">
            <RefreshCw size={36} className="animate-spin" />
            <p className="font-medium">Import en cours...</p>
            <p className="text-sm text-gray-500">Traitement des lignes, veuillez patienter</p>
          </div>
        ) : (
          <div className="flex flex-col items-center gap-3 text-gray-500">
            <div className="w-14 h-14 bg-blue-50 rounded-2xl flex items-center justify-center">
              <Upload size={28} className="text-blue-500" />
            </div>
            <div>
              <p className="font-medium text-gray-700">Déposez votre fichier CSV ici</p>
              <p className="text-sm mt-0.5">ou cliquez pour sélectionner un fichier</p>
            </div>
            <p className="text-xs text-gray-400">
              Format attendu : colonnes séparées par ; ou , · Encodage UTF-8 recommandé
            </p>
          </div>
        )}
      </div>

      {/* Import result */}
      {importResult && (
        <div className={`rounded-xl p-4 border ${importResult.errors === 0 ? 'bg-emerald-50 border-emerald-200' : 'bg-yellow-50 border-yellow-200'}`}>
          <div className="flex items-center gap-2 mb-2">
            {importResult.errors === 0
              ? <CheckCircle2 size={18} className="text-emerald-600" />
              : <AlertTriangle size={18} className="text-yellow-600" />
            }
            <p className={`font-semibold text-sm ${importResult.errors === 0 ? 'text-emerald-800' : 'text-yellow-800'}`}>
              Import terminé
            </p>
          </div>
          <div className="flex items-center gap-6 text-sm">
            <span className="text-gray-600">{importResult.rows} lignes traitées</span>
            <span className="text-emerald-600 font-medium">{importResult.inserted} insérés</span>
            <span className="text-blue-600 font-medium">{importResult.updated} mis à jour</span>
            {importResult.errors > 0 && (
              <span className="text-red-600 font-medium">{importResult.errors} erreurs</span>
            )}
          </div>
        </div>
      )}

      {/* Parse errors */}
      {parseErrors.length > 0 && (
        <div className="bg-red-50 border border-red-200 rounded-xl p-4">
          <div className="flex items-center gap-2 mb-2">
            <XCircle size={16} className="text-red-500" />
            <p className="text-sm font-semibold text-red-700">Erreurs de parsing</p>
          </div>
          <ul className="space-y-1">
            {parseErrors.map((e, i) => (
              <li key={i} className="text-xs text-red-600">{e}</li>
            ))}
          </ul>
        </div>
      )}

      {/* Format guide */}
      <div className="bg-white border border-gray-100 rounded-xl p-5">
        <h3 className="font-semibold text-gray-900 mb-3 flex items-center gap-2">
          <FileText size={16} className="text-gray-500" />
          Format CSV attendu
        </h3>
        <p className="text-xs text-gray-500 mb-3">Colonnes recommandées (séparateur ; ou ,) :</p>
        <div className="flex flex-wrap gap-2">
          {EXPECTED_COLUMNS.map((col) => (
            <span key={col} className="font-mono text-xs bg-gray-100 text-gray-700 px-2 py-1 rounded">
              {col}
            </span>
          ))}
        </div>
        <p className="text-xs text-gray-400 mt-3">
          Colonnes optionnelles : reference_commande, tracking_url, date_livraison_prevue, date_livraison_reelle, alerte, alerte_type, alerte_detail
        </p>
      </div>

      {/* Import history */}
      <div>
        <div className="flex items-center justify-between mb-3">
          <h3 className="font-semibold text-gray-900">Historique des imports</h3>
          <button onClick={loadLogs} className="text-sm text-gray-500 hover:text-gray-700 flex items-center gap-1.5">
            <RefreshCw size={13} className={loadingLogs ? 'animate-spin' : ''} />
            Actualiser
          </button>
        </div>
        {loadingLogs ? (
          <div className="flex items-center justify-center py-8">
            <RefreshCw size={18} className="animate-spin text-gray-400" />
          </div>
        ) : logs.length === 0 ? (
          <p className="text-gray-400 text-sm text-center py-8">Aucun import enregistré</p>
        ) : (
          <div className="space-y-2">
            {logs.map((log) => <LogRow key={log.id} log={log} />)}
          </div>
        )}
      </div>
    </div>
  );
}
