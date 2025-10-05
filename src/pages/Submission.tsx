import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '@/contexts/AuthContext';
import { supabase, Profile } from '@/lib/supabase';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Alert, AlertDescription } from '@/components/ui/alert';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Upload, FileText, CircleCheck as CheckCircle2, User } from 'lucide-react';

export default function Submission() {
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [file, setFile] = useState<File | null>(null);
  const [translatorId, setTranslatorId] = useState<string>('');
  const [translators, setTranslators] = useState<Profile[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState(false);
  const { user } = useAuth();
  const navigate = useNavigate();

  useEffect(() => {
    const fetchTranslators = async () => {
      const { data, error } = await supabase
        .from('profiles')
        .select('*')
        .eq('role', 'translator');

      if (error) {
        console.error('Erreur lors du chargement des traducteurs:', error);
        setError('Impossible de charger la liste des traducteurs');
      } else if (data) {
        console.log('Traducteurs chargés:', data);
        setTranslators(data);
      }
    };

    fetchTranslators();
  }, []);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      setFile(e.target.files[0]);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!file || !user || !translatorId) return;

    setLoading(true);
    setError('');

    try {
      const fileExt = file.name.split('.').pop();
      const fileName = `${user.id}/${Date.now()}.${fileExt}`;

      const { error: uploadError } = await supabase.storage
        .from('documents')
        .upload(fileName, file);

      if (uploadError) throw uploadError;

      const { error: dbError } = await supabase
        .from('documents')
        .insert({
          user_id: user.id,
          translator_id: translatorId,
          title,
          description,
          original_file_path: fileName,
          original_file_name: file.name,
          status: 'en_attente',
        });

      if (dbError) throw dbError;

      setSuccess(true);
      setTimeout(() => {
        navigate('/historique');
      }, 2000);
    } catch (err) {
      console.error('Error submitting document:', err);
      setError('Erreur lors de la soumission du document. Veuillez réessayer.');
      setLoading(false);
    }
  };

  if (success) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-slate-50 to-slate-100 flex items-center justify-center px-4">
        <Card className="w-full max-w-md text-center">
          <CardContent className="pt-6">
            <CheckCircle2 className="w-16 h-16 text-green-600 mx-auto mb-4" />
            <h2 className="text-2xl font-bold mb-2">Document soumis avec succès !</h2>
            <p className="text-slate-600">
              Vous serez redirigé vers l'historique...
            </p>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 to-slate-100 py-12">
      <div className="max-w-2xl mx-auto px-4 sm:px-6 lg:px-8">
        <Card className="shadow-lg">
          <CardHeader>
            <div className="flex items-center space-x-3 mb-2">
              <div className="w-10 h-10 bg-slate-900 rounded-lg flex items-center justify-center">
                <Upload className="w-5 h-5 text-white" />
              </div>
              <CardTitle className="text-2xl">Soumettre un document</CardTitle>
            </div>
            <CardDescription>
              Remplissez les informations ci-dessous pour envoyer votre document à traduire
            </CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleSubmit} className="space-y-6">
              {error && (
                <Alert variant="destructive">
                  <AlertDescription>{error}</AlertDescription>
                </Alert>
              )}

              <div className="space-y-2">
                <Label htmlFor="title">Titre du document *</Label>
                <Input
                  id="title"
                  placeholder="Ex: Contrat commercial"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  required
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="translator">Choisir un traducteur *</Label>
                <Select value={translatorId} onValueChange={setTranslatorId} required>
                  <SelectTrigger>
                    <SelectValue placeholder="Sélectionnez un traducteur" />
                  </SelectTrigger>
                  <SelectContent>
                    {translators.length === 0 ? (
                      <div className="p-2 text-sm text-slate-500">Aucun traducteur disponible</div>
                    ) : (
                      translators.map((translator) => (
                        <SelectItem key={translator.id} value={translator.id}>
                          <div className="flex items-center space-x-2">
                            <User className="w-4 h-4" />
                            <span>{translator.full_name || translator.email}</span>
                          </div>
                        </SelectItem>
                      ))
                    )}
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-2">
                <Label htmlFor="description">Description (optionnelle)</Label>
                <Textarea
                  id="description"
                  placeholder="Ajoutez des détails sur la traduction souhaitée..."
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  rows={4}
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="file">Fichier à traduire *</Label>
                <div className="border-2 border-dashed border-slate-300 rounded-lg p-8 text-center hover:border-slate-400 transition">
                  <Input
                    id="file"
                    type="file"
                    onChange={handleFileChange}
                    className="hidden"
                    accept=".pdf,.doc,.docx,.txt,.odt"
                    required
                  />
                  <label
                    htmlFor="file"
                    className="cursor-pointer flex flex-col items-center space-y-2"
                  >
                    {file ? (
                      <>
                        <FileText className="w-12 h-12 text-slate-600" />
                        <div className="text-sm font-medium text-slate-900">
                          {file.name}
                        </div>
                        <div className="text-xs text-slate-500">
                          {(file.size / 1024 / 1024).toFixed(2)} MB
                        </div>
                        <Button type="button" variant="outline" size="sm">
                          Changer de fichier
                        </Button>
                      </>
                    ) : (
                      <>
                        <Upload className="w-12 h-12 text-slate-400" />
                        <div className="text-sm text-slate-600">
                          Cliquez pour sélectionner un fichier
                        </div>
                        <div className="text-xs text-slate-500">
                          PDF, DOC, DOCX, TXT, ODT (max 10 MB)
                        </div>
                      </>
                    )}
                  </label>
                </div>
              </div>

              <div className="flex space-x-4">
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => navigate('/')}
                  className="flex-1"
                >
                  Annuler
                </Button>
                <Button
                  type="submit"
                  disabled={loading || !file || !translatorId}
                  className="flex-1"
                >
                  {loading ? 'Envoi en cours...' : 'Soumettre'}
                </Button>
              </div>
            </form>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
