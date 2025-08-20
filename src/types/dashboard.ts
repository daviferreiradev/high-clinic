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

export interface Deal {
  id: string;
  title: string;
  value: number;
  status: string;
  contact: Contact;
  created_at: string;
  expected_close_date: string | null;
  notes: string | null;
  currency: string;
  pipeline_column_id: string | null;
  deal_tags?: DealTag[];
  isContact?: boolean; // Flag to distinguish contact cards from deal cards
}

export interface PipelineColumn {
  id: string;
  name: string;
  color: string;
  position: number;
  deals: Deal[];
  totalValue?: number; // Soma total dos valores de todos os deals desta coluna
}
