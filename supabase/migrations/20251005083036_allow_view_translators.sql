/*
  # Permettre aux utilisateurs de voir les traducteurs

  ## Description
  Cette migration ajoute une politique RLS pour permettre à tous les utilisateurs authentifiés
  de voir la liste des traducteurs disponibles.

  ## Modifications
  
  ### Politiques RLS pour profiles
  - Ajout d'une politique SELECT permettant aux utilisateurs de voir tous les profils de type 'translator'
  - Les clients peuvent maintenant sélectionner un traducteur lors de la soumission d'un document
*/

-- Add policy to allow all authenticated users to view translator profiles
CREATE POLICY "Users can view all translators"
  ON profiles FOR SELECT
  TO authenticated
  USING (role = 'translator');