/*
  # Correction des politiques RLS pour les messages avec traducteur assigné

  ## Description
  Cette migration corrige les politiques RLS sur la table messages pour s'assurer
  que seul le traducteur assigné à un document peut envoyer et voir les messages.

  ## Modifications

  ### Politiques RLS pour messages
  - Suppression des anciennes politiques
  - Création de nouvelles politiques qui vérifient l'assignation du traducteur
  - Les clients peuvent voir/envoyer des messages pour leurs documents
  - Les traducteurs peuvent voir/envoyer des messages uniquement pour les documents qui leur sont assignés
*/

-- Drop existing policies
DROP POLICY IF EXISTS "Users can view messages for their documents" ON messages;
DROP POLICY IF EXISTS "Users can insert messages for their documents" ON messages;

-- Create new SELECT policy: users can view messages for documents they own or are assigned to
CREATE POLICY "Users can view messages for their documents"
  ON messages FOR SELECT
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM documents
      WHERE documents.id = messages.document_id
      AND (
        documents.user_id = auth.uid() OR
        documents.translator_id = auth.uid()
      )
    )
  );

-- Create new INSERT policy: users can insert messages for documents they own or are assigned to
CREATE POLICY "Users can insert messages for their documents"
  ON messages FOR INSERT
  TO authenticated
  WITH CHECK (
    sender_id = auth.uid() AND
    EXISTS (
      SELECT 1 FROM documents
      WHERE documents.id = messages.document_id
      AND (
        documents.user_id = auth.uid() OR
        documents.translator_id = auth.uid()
      )
    )
  );