/*
  # Schéma de la Plateforme de Traduction

  ## Description
  Ce schéma crée les tables nécessaires pour une plateforme de traduction complète avec :
  - Gestion des utilisateurs (clients et traducteurs)
  - Soumission et suivi des documents
  - Système de messagerie en temps réel
  - Notifications

  ## Nouvelles Tables

  ### 1. `profiles`
  - `id` (uuid, primary key, references auth.users)
  - `email` (text, not null)
  - `full_name` (text)
  - `role` (text, not null) - 'client' ou 'translator'
  - `created_at` (timestamptz)
  - `updated_at` (timestamptz)

  ### 2. `documents`
  - `id` (uuid, primary key)
  - `user_id` (uuid, references profiles)
  - `title` (text, not null)
  - `description` (text)
  - `original_file_path` (text, not null)
  - `original_file_name` (text, not null)
  - `translated_file_path` (text)
  - `translated_file_name` (text)
  - `status` (text, not null) - 'en_attente', 'accepte', 'refuse', 'traduit'
  - `submitted_at` (timestamptz)
  - `completed_at` (timestamptz)
  - `created_at` (timestamptz)
  - `updated_at` (timestamptz)

  ### 3. `messages`
  - `id` (uuid, primary key)
  - `document_id` (uuid, references documents)
  - `sender_id` (uuid, references profiles)
  - `content` (text, not null)
  - `created_at` (timestamptz)

  ### 4. `notifications`
  - `id` (uuid, primary key)
  - `user_id` (uuid, references profiles)
  - `document_id` (uuid, references documents)
  - `type` (text, not null) - 'new_submission', 'status_update', 'new_message', 'translation_ready'
  - `message` (text, not null)
  - `read` (boolean, default false)
  - `created_at` (timestamptz)

  ## Sécurité (RLS)
  - Toutes les tables ont RLS activé
  - Les clients peuvent voir leurs propres données
  - Les traducteurs peuvent voir tous les documents et communications
  - Les utilisateurs ne peuvent envoyer/recevoir des messages que pour leurs documents
*/

-- Create profiles table
CREATE TABLE IF NOT EXISTS profiles (
  id uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  email text NOT NULL,
  full_name text,
  role text NOT NULL CHECK (role IN ('client', 'translator')),
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

ALTER TABLE profiles ENABLE ROW LEVEL SECURITY;

-- Create documents table
CREATE TABLE IF NOT EXISTS documents (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  title text NOT NULL,
  description text,
  original_file_path text NOT NULL,
  original_file_name text NOT NULL,
  translated_file_path text,
  translated_file_name text,
  status text NOT NULL DEFAULT 'en_attente' CHECK (status IN ('en_attente', 'accepte', 'refuse', 'traduit')),
  submitted_at timestamptz DEFAULT now(),
  completed_at timestamptz,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

ALTER TABLE documents ENABLE ROW LEVEL SECURITY;

-- Create messages table
CREATE TABLE IF NOT EXISTS messages (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  document_id uuid NOT NULL REFERENCES documents(id) ON DELETE CASCADE,
  sender_id uuid NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  content text NOT NULL,
  created_at timestamptz DEFAULT now()
);

ALTER TABLE messages ENABLE ROW LEVEL SECURITY;

-- Create notifications table
CREATE TABLE IF NOT EXISTS notifications (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  document_id uuid REFERENCES documents(id) ON DELETE CASCADE,
  type text NOT NULL CHECK (type IN ('new_submission', 'status_update', 'new_message', 'translation_ready')),
  message text NOT NULL,
  read boolean DEFAULT false,
  created_at timestamptz DEFAULT now()
);

ALTER TABLE notifications ENABLE ROW LEVEL SECURITY;

-- RLS Policies for profiles
CREATE POLICY "Users can view own profile"
  ON profiles FOR SELECT
  TO authenticated
  USING (auth.uid() = id);

CREATE POLICY "Users can update own profile"
  ON profiles FOR UPDATE
  TO authenticated
  USING (auth.uid() = id)
  WITH CHECK (auth.uid() = id);

CREATE POLICY "Users can insert own profile"
  ON profiles FOR INSERT
  TO authenticated
  WITH CHECK (auth.uid() = id);

-- RLS Policies for documents
CREATE POLICY "Clients can view own documents"
  ON documents FOR SELECT
  TO authenticated
  USING (
    user_id = auth.uid() OR
    EXISTS (SELECT 1 FROM profiles WHERE id = auth.uid() AND role = 'translator')
  );

CREATE POLICY "Clients can insert own documents"
  ON documents FOR INSERT
  TO authenticated
  WITH CHECK (user_id = auth.uid());

CREATE POLICY "Clients can update own documents"
  ON documents FOR UPDATE
  TO authenticated
  USING (user_id = auth.uid())
  WITH CHECK (user_id = auth.uid());

CREATE POLICY "Translators can update all documents"
  ON documents FOR UPDATE
  TO authenticated
  USING (EXISTS (SELECT 1 FROM profiles WHERE id = auth.uid() AND role = 'translator'))
  WITH CHECK (EXISTS (SELECT 1 FROM profiles WHERE id = auth.uid() AND role = 'translator'));

-- RLS Policies for messages
CREATE POLICY "Users can view messages for their documents"
  ON messages FOR SELECT
  TO authenticated
  USING (
    sender_id = auth.uid() OR
    EXISTS (
      SELECT 1 FROM documents 
      WHERE documents.id = messages.document_id 
      AND (documents.user_id = auth.uid() OR EXISTS (SELECT 1 FROM profiles WHERE id = auth.uid() AND role = 'translator'))
    )
  );

CREATE POLICY "Users can insert messages for their documents"
  ON messages FOR INSERT
  TO authenticated
  WITH CHECK (
    sender_id = auth.uid() AND
    EXISTS (
      SELECT 1 FROM documents 
      WHERE documents.id = document_id 
      AND (documents.user_id = auth.uid() OR EXISTS (SELECT 1 FROM profiles WHERE id = auth.uid() AND role = 'translator'))
    )
  );

-- RLS Policies for notifications
CREATE POLICY "Users can view own notifications"
  ON notifications FOR SELECT
  TO authenticated
  USING (user_id = auth.uid());

CREATE POLICY "Users can update own notifications"
  ON notifications FOR UPDATE
  TO authenticated
  USING (user_id = auth.uid())
  WITH CHECK (user_id = auth.uid());

CREATE POLICY "System can insert notifications"
  ON notifications FOR INSERT
  TO authenticated
  WITH CHECK (true);

-- Create storage bucket for documents
INSERT INTO storage.buckets (id, name, public)
VALUES ('documents', 'documents', false)
ON CONFLICT (id) DO NOTHING;

-- Storage policies
CREATE POLICY "Users can upload documents"
  ON storage.objects FOR INSERT
  TO authenticated
  WITH CHECK (bucket_id = 'documents');

CREATE POLICY "Users can view their documents"
  ON storage.objects FOR SELECT
  TO authenticated
  USING (
    bucket_id = 'documents' AND
    (
      (storage.foldername(name))[1] = auth.uid()::text OR
      EXISTS (SELECT 1 FROM profiles WHERE id = auth.uid() AND role = 'translator')
    )
  );

CREATE POLICY "Translators can update documents"
  ON storage.objects FOR UPDATE
  TO authenticated
  USING (
    bucket_id = 'documents' AND
    EXISTS (SELECT 1 FROM profiles WHERE id = auth.uid() AND role = 'translator')
  )
  WITH CHECK (
    bucket_id = 'documents' AND
    EXISTS (SELECT 1 FROM profiles WHERE id = auth.uid() AND role = 'translator')
  );

-- Function to automatically create profile on signup
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS trigger AS $$
BEGIN
  INSERT INTO public.profiles (id, email, role)
  VALUES (new.id, new.email, 'client');
  RETURN new;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Trigger to create profile on signup
DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

-- Function to create notification when document status changes
CREATE OR REPLACE FUNCTION public.notify_document_status_change()
RETURNS trigger AS $$
BEGIN
  IF OLD.status IS DISTINCT FROM NEW.status THEN
    INSERT INTO public.notifications (user_id, document_id, type, message)
    VALUES (
      NEW.user_id,
      NEW.id,
      'status_update',
      CASE NEW.status
        WHEN 'accepte' THEN 'Votre demande a été acceptée'
        WHEN 'refuse' THEN 'Votre demande a été refusée'
        WHEN 'traduit' THEN 'Votre traduction est prête'
        ELSE 'Statut de votre document mis à jour'
      END
    );
  END IF;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Trigger for document status changes
DROP TRIGGER IF EXISTS on_document_status_change ON documents;
CREATE TRIGGER on_document_status_change
  AFTER UPDATE ON documents
  FOR EACH ROW EXECUTE FUNCTION public.notify_document_status_change();

-- Function to notify translator of new submission
CREATE OR REPLACE FUNCTION public.notify_new_submission()
RETURNS trigger AS $$
DECLARE
  translator_id uuid;
BEGIN
  SELECT id INTO translator_id FROM profiles WHERE role = 'translator' LIMIT 1;
  
  IF translator_id IS NOT NULL THEN
    INSERT INTO public.notifications (user_id, document_id, type, message)
    VALUES (
      translator_id,
      NEW.id,
      'new_submission',
      'Nouvelle demande de traduction reçue'
    );
  END IF;
  
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Trigger for new document submissions
DROP TRIGGER IF EXISTS on_new_document ON documents;
CREATE TRIGGER on_new_document
  AFTER INSERT ON documents
  FOR EACH ROW EXECUTE FUNCTION public.notify_new_submission();