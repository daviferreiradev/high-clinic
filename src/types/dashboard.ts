// Shared types for the dashboard components

export interface Tag {
  id: string;
  name: string;
  color: string;
  user_id: string;
  created_at: string;
}

export interface DealTag {
  id: string;
  deal_id: string;
  tag_id: string;
  tag: Tag;
}

export interface ContactTag {
  id: string;
  contact_id: string;
  tag_id: string;
  tag: Tag;
}

export interface Contact {
  id: string;
  name: string | null;
  whatsapp_number: string;
  profile_picture_url: string | null;
  email: string | null;
  notes: string | null;
  created_at: string;
  updated_at: string | null;
  user_id: string;
  contact_tags?: ContactTag[];
  totalDealsValue?: number; // Soma total dos deals deste contato
}

// Interface for KanbanBoard deals (with contact object)
export interface KanbanDeal {
  id: string;
  title: string;
  value: number;
  status: string;
  contact: Contact; // Singular - for KanbanBoard
  created_at: string;
  expected_close_date: string | null;
  notes: string | null;
  currency: string;
  pipeline_column_id: string | null;
  deal_tags?: DealTag[];
  isContact?: boolean; // Flag to distinguish contact cards from deal cards
}

// Interface for Agenda/Modal deals (with Supabase relations)
export interface Deal {
  id: string;
  title: string;
  value: number | null;
  status: string;
  created_at: string;
  appointment_datetime: string | null;
  notes: string | null;
  contact_id: string;
  professional_id: string | null;
  service_id: string | null;
  contacts?: {
    name: string | null;
    whatsapp_number: string;
  };
  professionals?: {
    name: string;
  };
  services?: {
    name: string;
  };
}

export interface PipelineColumn {
  id: string;
  name: string;
  color: string;
  position: number;
  deals: KanbanDeal[]; // Use KanbanDeal for pipeline columns
  totalValue?: number; // Soma total dos valores de todos os deals desta coluna
}
