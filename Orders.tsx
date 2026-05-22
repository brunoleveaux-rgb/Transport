export type Json = string | number | boolean | null | { [key: string]: Json } | Json[];

export interface Database {
  public: {
    Tables: {
      customers: {
        Row: Customer;
        Insert: Omit<Customer, 'id' | 'created_at' | 'updated_at'>;
        Update: Partial<Omit<Customer, 'id'>>;
      };
      transport_shipments: {
        Row: Shipment;
        Insert: Omit<Shipment, 'id' | 'created_at' | 'updated_at'>;
        Update: Partial<Omit<Shipment, 'id'>>;
      };
      transport_business_actions: {
        Row: BusinessAction;
        Insert: Omit<BusinessAction, 'id' | 'created_at'>;
        Update: Partial<Omit<BusinessAction, 'id'>>;
      };
      transport_emails: {
        Row: TransportEmail;
        Insert: Omit<TransportEmail, 'id'>;
        Update: Partial<Omit<TransportEmail, 'id'>>;
      };
      transport_documents: {
        Row: TransportDocument;
        Insert: Omit<TransportDocument, 'id'>;
        Update: Partial<Omit<TransportDocument, 'id'>>;
      };
      transport_tracking_events: {
        Row: TrackingEvent;
        Insert: Omit<TrackingEvent, 'id' | 'created_at'>;
        Update: Partial<Omit<TrackingEvent, 'id'>>;
      };
      import_logs: {
        Row: ImportLog;
        Insert: Omit<ImportLog, 'id'>;
        Update: Partial<Omit<ImportLog, 'id'>>;
      };
      users_profiles: {
        Row: UserProfile;
        Insert: Omit<UserProfile, 'created_at' | 'updated_at'>;
        Update: Partial<Omit<UserProfile, 'id'>>;
      };
    };
    Views: Record<string, never>;
    Functions: Record<string, never>;
    Enums: Record<string, never>;
  };
}

export interface Customer {
  id: string;
  code: string;
  name: string;
  email: string;
  region: string;
  commercial_type: string;
  promoter: string;
  created_at: string;
  updated_at: string;
}

export type ShipmentStatus =
  | 'En cours'
  | 'En transit'
  | 'Livré'
  | 'Non livré'
  | 'Anomalie'
  | 'Perdu'
  | 'Retour expéditeur';

export interface Shipment {
  id: string;
  no_contenant: string;
  tracking_url: string;
  ol: string;
  commande: string;
  reference_commande: string;
  code_client: string;
  client_livre: string;
  cp: string;
  ville: string;
  pays: string;
  statut_colis: ShipmentStatus;
  statut_force: string;
  date_statut_force: string | null;
  date_expedition: string;
  date_livraison_prevue: string | null;
  date_livraison_reelle: string | null;
  poids: number;
  alerte: boolean;
  alerte_type: string;
  alerte_detail: string;
  en_indemnisation: boolean;
  montant_indemnisation: number;
  created_at: string;
  updated_at: string;
  imported_at: string;
  import_source: string;
}

export type ActionType = 'comment' | 'status_force' | 'indemnisation' | 'relance' | 'mail_sent' | 'document_added';

export interface BusinessAction {
  id: string;
  shipment_id: string | null;
  no_contenant: string;
  ol: string;
  action_type: ActionType;
  description: string;
  old_status: string;
  new_status: string;
  montant_indemnisation: number;
  user_id: string | null;
  user_name: string;
  created_at: string;
}

export type EmailType = 'bl' | 'cmr' | 'souffrance' | 'perte' | 'livraison_incomplete' | 'retour_expediteur';

export interface TransportEmail {
  id: string;
  shipment_id: string | null;
  ol: string;
  no_contenant: string;
  email_type: EmailType;
  from_email: string;
  to_email: string;
  subject: string;
  body: string;
  attachments: Json;
  sent_at: string;
  sent_by: string | null;
  sent_by_name: string;
  status: 'sent' | 'failed' | 'pending';
}

export interface TransportDocument {
  id: string;
  shipment_id: string | null;
  ol: string;
  no_contenant: string;
  doc_type: 'bl' | 'cmr' | 'preuve_livraison' | 'photo' | 'litige' | 'other';
  filename: string;
  file_path: string;
  file_size: number;
  mime_type: string;
  uploaded_by: string | null;
  uploaded_by_name: string;
  uploaded_at: string;
}

export interface TrackingEvent {
  id: string;
  shipment_id: string | null;
  no_contenant: string;
  event_code: string;
  event_label: string;
  event_location: string;
  event_date: string;
  source: string;
  raw_data: Json;
  created_at: string;
}

export interface ImportLog {
  id: string;
  filename: string;
  import_date: string;
  nb_lines: number;
  nb_inserted: number;
  nb_updated: number;
  nb_errors: number;
  errors: Json;
  status: 'pending' | 'processing' | 'completed' | 'failed';
  imported_by: string | null;
  imported_by_name: string;
}

export type UserRole = 'transport' | 'supply' | 'adv' | 'direction' | 'admin';

export interface UserProfile {
  id: string;
  full_name: string;
  role: UserRole;
  is_active: boolean;
  created_at: string;
  updated_at: string;
}

// Derived types for the UI
export interface OLSummary {
  ol: string;
  code_client: string;
  client_livre: string;
  cp: string;
  ville: string;
  pays: string;
  date_expedition: string;
  total_colis: number;
  livres: number;
  non_livres: number;
  en_cours: number;
  anomalies: number;
  poids_total: number;
  alertes: number;
  en_indemnisation: number;
  statut_global: string;
  shipments: Shipment[];
}
