import { createClient } from '@supabase/supabase-js';

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL;
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY;

export const supabase = createClient(supabaseUrl, supabaseAnonKey);

export type Profile = {
  id: string;
  email: string;
  full_name: string | null;
  role: 'client' | 'translator';
  created_at: string;
  updated_at: string;
};

export type Document = {
  id: string;
  user_id: string;
  translator_id: string | null;
  title: string;
  description: string | null;
  original_file_path: string;
  original_file_name: string;
  translated_file_path: string | null;
  translated_file_name: string | null;
  status: 'en_attente' | 'accepte' | 'refuse' | 'en_cours' | 'termine' | 'livre';
  submitted_at: string;
  completed_at: string | null;
  created_at: string;
  updated_at: string;
};

export type Message = {
  id: string;
  document_id: string;
  sender_id: string;
  content: string;
  created_at: string;
};

export type Notification = {
  id: string;
  user_id: string;
  document_id: string | null;
  type: 'new_submission' | 'status_update' | 'new_message' | 'translation_ready';
  message: string;
  read: boolean;
  created_at: string;
};
