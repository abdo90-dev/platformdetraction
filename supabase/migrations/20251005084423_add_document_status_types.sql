/*
  # Ajouter les types de statut pour les documents

  ## Description
  Cette migration ajoute des types de statut supplémentaires pour gérer le workflow
  d'acceptation/refus des traducteurs et la soumission des documents traduits.

  ## Modifications

  ### Contraintes sur documents.status
  - Ajout d'une contrainte CHECK pour valider les statuts possibles:
    - 'en_attente': Document soumis, en attente d'acceptation du traducteur
    - 'accepte': Traducteur a accepté la demande
    - 'refuse': Traducteur a refusé la demande
    - 'en_cours': Traduction en cours
    - 'termine': Traduction terminée et soumise
    - 'livre': Document livré au client
*/

-- Drop existing check constraint if it exists
DO $$
BEGIN
  IF EXISTS (
    SELECT 1 FROM information_schema.table_constraints
    WHERE constraint_name = 'documents_status_check'
    AND table_name = 'documents'
  ) THEN
    ALTER TABLE documents DROP CONSTRAINT documents_status_check;
  END IF;
END $$;

-- Add check constraint for document status
ALTER TABLE documents ADD CONSTRAINT documents_status_check
  CHECK (status IN ('en_attente', 'accepte', 'refuse', 'en_cours', 'termine', 'livre'));