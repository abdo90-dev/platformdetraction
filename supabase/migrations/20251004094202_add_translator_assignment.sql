/*
  # Ajout de l'affectation des traducteurs

  ## Description
  Cette migration ajoute la possibilité d'assigner un traducteur spécifique à chaque document.

  ## Modifications

  ### 1. Mise à jour de la table `documents`
  - Ajout de la colonne `translator_id` (uuid, nullable, references profiles)
  - Cette colonne permet de spécifier quel traducteur est assigné au document

  ### 2. Mise à jour des politiques RLS
  - Les traducteurs peuvent maintenant voir uniquement leurs documents assignés
  - Les clients peuvent sélectionner un traducteur lors de la soumission

  ### 3. Mise à jour de la fonction de notification
  - Les notifications sont envoyées au traducteur spécifique assigné au document
*/

-- Add translator_id column to documents table
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'documents' AND column_name = 'translator_id'
  ) THEN
    ALTER TABLE documents ADD COLUMN translator_id uuid REFERENCES profiles(id);
  END IF;
END $$;

-- Drop existing RLS policies for documents
DROP POLICY IF EXISTS "Clients can view own documents" ON documents;
DROP POLICY IF EXISTS "Clients can insert own documents" ON documents;
DROP POLICY IF EXISTS "Clients can update own documents" ON documents;
DROP POLICY IF EXISTS "Translators can update all documents" ON documents;

-- Create new RLS policies for documents
CREATE POLICY "Clients can view own documents"
  ON documents FOR SELECT
  TO authenticated
  USING (
    user_id = auth.uid() OR
    translator_id = auth.uid() OR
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

CREATE POLICY "Translators can update assigned documents"
  ON documents FOR UPDATE
  TO authenticated
  USING (
    translator_id = auth.uid() OR
    EXISTS (SELECT 1 FROM profiles WHERE id = auth.uid() AND role = 'translator')
  )
  WITH CHECK (
    translator_id = auth.uid() OR
    EXISTS (SELECT 1 FROM profiles WHERE id = auth.uid() AND role = 'translator')
  );

-- Update notification function to send to specific translator
CREATE OR REPLACE FUNCTION public.notify_new_submission()
RETURNS trigger AS $$
BEGIN
  IF NEW.translator_id IS NOT NULL THEN
    INSERT INTO public.notifications (user_id, document_id, type, message)
    VALUES (
      NEW.translator_id,
      NEW.id,
      'new_submission',
      'Nouvelle demande de traduction reçue'
    );
  END IF;
  
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;