import { Settings as SettingsIcon, Database, Info, Server, Shield } from 'lucide-react';

export default function Settings() {
  return (
    <div className="p-6 max-w-2xl space-y-6">
      <div className="bg-white border border-gray-100 rounded-xl p-6">
        <div className="flex items-center gap-3 mb-4">
          <div className="w-9 h-9 bg-blue-50 rounded-lg flex items-center justify-center">
            <Database size={18} className="text-blue-600" />
          </div>
          <div>
            <h3 className="font-semibold text-gray-900">Base de données</h3>
            <p className="text-xs text-gray-500">Supabase PostgreSQL</p>
          </div>
          <span className="ml-auto flex items-center gap-1.5 text-xs font-medium text-emerald-600 bg-emerald-50 px-2.5 py-1 rounded-full">
            <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
            Connecté
          </span>
        </div>
        <div className="grid grid-cols-2 gap-3 text-sm">
          {[
            { label: 'Tables créées', value: '8' },
            { label: 'RLS activé', value: 'Oui' },
            { label: 'Données demo', value: 'Chargées' },
            { label: 'Environnement', value: 'Production' },
          ].map(({ label, value }) => (
            <div key={label} className="flex justify-between py-2 border-b border-gray-50">
              <span className="text-gray-500">{label}</span>
              <span className="font-medium text-gray-800">{value}</span>
            </div>
          ))}
        </div>
      </div>

      <div className="bg-white border border-gray-100 rounded-xl p-6">
        <div className="flex items-center gap-3 mb-4">
          <div className="w-9 h-9 bg-slate-100 rounded-lg flex items-center justify-center">
            <Server size={18} className="text-slate-600" />
          </div>
          <h3 className="font-semibold text-gray-900">Import CSV</h3>
        </div>
        <div className="space-y-3 text-sm text-gray-600">
          <p>Les fichiers CSV peuvent être importés manuellement depuis l'onglet <strong>Import CSV</strong>.</p>
          <p>Format supporté : colonnes séparées par <code className="bg-gray-100 px-1 rounded">;</code> ou <code className="bg-gray-100 px-1 rounded">,</code>, encodage UTF-8.</p>
          <p className="text-gray-500 text-xs">Pour l'automatisation des imports (SFTP, dossier surveillé), une intégration backend dédiée sera nécessaire en Phase 2.</p>
        </div>
      </div>

      <div className="bg-white border border-gray-100 rounded-xl p-6">
        <div className="flex items-center gap-3 mb-4">
          <div className="w-9 h-9 bg-emerald-50 rounded-lg flex items-center justify-center">
            <Shield size={18} className="text-emerald-600" />
          </div>
          <h3 className="font-semibold text-gray-900">Sécurité & Accès</h3>
        </div>
        <div className="space-y-2 text-sm">
          {[
            { role: 'Transport', desc: 'Lecture, commentaires, actions métier' },
            { role: 'Supply', desc: 'Lecture, suivi OL' },
            { role: 'ADV', desc: 'Lecture, gestion clients' },
            { role: 'Direction', desc: 'Lecture complète, exports' },
            { role: 'Admin', desc: 'Accès complet, gestion utilisateurs' },
          ].map(({ role, desc }) => (
            <div key={role} className="flex items-center justify-between py-2 border-b border-gray-50">
              <span className="font-medium text-gray-800">{role}</span>
              <span className="text-gray-500 text-xs">{desc}</span>
            </div>
          ))}
        </div>
        <p className="text-xs text-gray-400 mt-3">
          Authentification SSO Microsoft Azure AD prévue en Phase 2.
        </p>
      </div>

      <div className="bg-white border border-gray-100 rounded-xl p-6">
        <div className="flex items-center gap-3 mb-4">
          <div className="w-9 h-9 bg-gray-100 rounded-lg flex items-center justify-center">
            <Info size={18} className="text-gray-600" />
          </div>
          <h3 className="font-semibold text-gray-900">À propos</h3>
        </div>
        <div className="space-y-2 text-sm text-gray-600">
          <div className="flex justify-between py-1.5 border-b border-gray-50">
            <span className="text-gray-500">Application</span>
            <span className="font-medium text-gray-800">DPD Transport Suivi</span>
          </div>
          <div className="flex justify-between py-1.5 border-b border-gray-50">
            <span className="text-gray-500">Version</span>
            <span className="font-medium text-gray-800">1.0.0 – Phase 1 MVP</span>
          </div>
          <div className="flex justify-between py-1.5 border-b border-gray-50">
            <span className="text-gray-500">Stack</span>
            <span className="font-medium text-gray-800">React · TypeScript · Supabase · Tailwind</span>
          </div>
          <div className="flex justify-between py-1.5">
            <span className="text-gray-500">Roadmap</span>
            <span className="font-medium text-gray-800">Phase 2 : mails auto, documents, alertes</span>
          </div>
        </div>
      </div>
    </div>
  );
}
