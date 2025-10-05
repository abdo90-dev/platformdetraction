import { useEffect, useState } from 'react';
import { useAuth } from '@/contexts/AuthContext';
import { supabase, Document } from '@/lib/supabase';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { FileText, Download, MessageSquare, Calendar, Upload, CircleCheck as CheckCircle2, X } from 'lucide-react';
import Chat from '@/components/Chat';

export default function Dashboard() {
  const [documents, setDocuments] = useState<Document[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedDocument, setSelectedDocument] = useState<Document | null>(null);
  const [chatOpen, setChatOpen] = useState(false);
  const [uploadDialogOpen, setUploadDialogOpen] = useState(false);
  const [translatedFile, setTranslatedFile] = useState<File | null>(null);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState('');
  const { user, profile } = useAuth();

  useEffect(() => {
    if (!user || profile?.role !== 'translator') return;

    const fetchDocuments = async () => {
      const { data, error } = await supabase
        .from('documents')
        .select('*')
        .eq('translator_id', user.id)
        .order('created_at', { ascending: false });

      if (!error && data) {
        setDocuments(data);
      }
      setLoading(false);
    };

    fetchDocuments();

    const channel = supabase
      .channel('documents-dashboard')
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'documents',
        },
        () => {
          fetchDocuments();
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [user, profile]);

  const updateDocumentStatus = async (documentId: string, status: 'accepte' | 'refuse') => {
    await supabase
      .from('documents')
      .update({ status })
      .eq('id', documentId);
  };

  const downloadFile = async (filePath: string, fileName: string) => {
    const { data, error } = await supabase.storage
      .from('documents')
      .download(filePath);

    if (error) {
      console.error('Error downloading file:', error);
      return;
    }

    const url = URL.createObjectURL(data);
    const a = document.createElement('a');
    a.href = url;
    a.download = fileName;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  const handleUploadTranslation = async () => {
    if (!translatedFile || !selectedDocument || !user) return;

    setUploading(true);
    setError('');

    try {
      const fileExt = translatedFile.name.split('.').pop();
      const fileName = `${user.id}/translated_${Date.now()}.${fileExt}`;

      const { error: uploadError } = await supabase.storage
        .from('documents')
        .upload(fileName, translatedFile);

      if (uploadError) throw uploadError;

      const { error: updateError } = await supabase
        .from('documents')
        .update({
          translated_file_path: fileName,
          translated_file_name: translatedFile.name,
          status: 'termine',
          completed_at: new Date().toISOString(),
        })
        .eq('id', selectedDocument.id);

      if (updateError) throw updateError;

      setUploadDialogOpen(false);
      setTranslatedFile(null);
      setSelectedDocument(null);
    } catch (err) {
      console.error('Error uploading translation:', err);
      setError('Erreur lors du téléversement. Veuillez réessayer.');
    } finally {
      setUploading(false);
    }
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'en_attente':
        return 'bg-yellow-100 text-yellow-800 border-yellow-300';
      case 'accepte':
        return 'bg-blue-100 text-blue-800 border-blue-300';
      case 'refuse':
        return 'bg-red-100 text-red-800 border-red-300';
      case 'en_cours':
        return 'bg-orange-100 text-orange-800 border-orange-300';
      case 'termine':
        return 'bg-green-100 text-green-800 border-green-300';
      case 'livre':
        return 'bg-emerald-100 text-emerald-800 border-emerald-300';
      default:
        return 'bg-slate-100 text-slate-800 border-slate-300';
    }
  };

  const getStatusLabel = (status: string) => {
    switch (status) {
      case 'en_attente':
        return 'En attente';
      case 'accepte':
        return 'Accepté';
      case 'refuse':
        return 'Refusé';
      case 'en_cours':
        return 'En cours';
      case 'termine':
        return 'Terminé';
      case 'livre':
        return 'Livré';
      default:
        return status;
    }
  };

  const pendingCount = documents.filter((d) => d.status === 'en_attente').length;
  const acceptedCount = documents.filter((d) => d.status === 'accepte' || d.status === 'en_cours').length;
  const completedCount = documents.filter((d) => d.status === 'termine' || d.status === 'livre').length;

  if (loading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-slate-50 to-slate-100 flex items-center justify-center">
        <div className="text-slate-600">Chargement...</div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 via-slate-50 to-slate-100 py-12">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="mb-8 bg-white rounded-lg shadow-md p-6 border-l-4 border-blue-600">
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-3xl font-bold text-slate-900 mb-2">Tableau de bord Traducteur</h1>
              <p className="text-slate-600">Gérez vos demandes de traduction assignées</p>
            </div>
            <div className="w-16 h-16 bg-blue-600 rounded-full flex items-center justify-center">
              <FileText className="w-8 h-8 text-white" />
            </div>
          </div>
        </div>

        <div className="grid md:grid-cols-3 gap-6 mb-8">
          <Card className="border-l-4 border-yellow-500 shadow-md hover:shadow-lg transition">
            <CardHeader className="pb-3">
              <CardTitle className="text-sm font-medium text-slate-600 flex items-center justify-between">
                En attente
                <div className="w-10 h-10 bg-yellow-100 rounded-full flex items-center justify-center">
                  <FileText className="w-5 h-5 text-yellow-600" />
                </div>
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-4xl font-bold text-yellow-600">{pendingCount}</div>
              <p className="text-xs text-slate-500 mt-2">Nécessitent votre attention</p>
            </CardContent>
          </Card>
          <Card className="border-l-4 border-blue-500 shadow-md hover:shadow-lg transition">
            <CardHeader className="pb-3">
              <CardTitle className="text-sm font-medium text-slate-600 flex items-center justify-between">
                En cours
                <div className="w-10 h-10 bg-blue-100 rounded-full flex items-center justify-center">
                  <Upload className="w-5 h-5 text-blue-600" />
                </div>
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-4xl font-bold text-blue-600">{acceptedCount}</div>
              <p className="text-xs text-slate-500 mt-2">En cours de traduction</p>
            </CardContent>
          </Card>
          <Card className="border-l-4 border-green-500 shadow-md hover:shadow-lg transition">
            <CardHeader className="pb-3">
              <CardTitle className="text-sm font-medium text-slate-600 flex items-center justify-between">
                Terminés
                <div className="w-10 h-10 bg-green-100 rounded-full flex items-center justify-center">
                  <CheckCircle2 className="w-5 h-5 text-green-600" />
                </div>
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-4xl font-bold text-green-600">{completedCount}</div>
              <p className="text-xs text-slate-500 mt-2">Traductions livrées</p>
            </CardContent>
          </Card>
        </div>

        {documents.length === 0 ? (
          <Card>
            <CardContent className="py-12 text-center">
              <FileText className="w-12 h-12 text-slate-400 mx-auto mb-4" />
              <p className="text-slate-600">Aucune demande de traduction</p>
            </CardContent>
          </Card>
        ) : (
          <div className="grid gap-6">
            {documents.map((doc) => (
              <Card
                key={doc.id}
                className="hover:shadow-lg transition cursor-pointer"
                onClick={() => {
                  if (doc.status === 'en_attente') {
                    return;
                  }
                  setSelectedDocument(doc);
                  setChatOpen(true);
                }}
              >
                <CardHeader>
                  <div className="flex items-start justify-between">
                    <div className="flex-1">
                      <div className="flex items-center space-x-3 mb-2">
                        <FileText className="w-5 h-5 text-slate-600" />
                        <CardTitle className="text-xl">{doc.title}</CardTitle>
                        <Badge className={getStatusColor(doc.status)}>
                          {getStatusLabel(doc.status)}
                        </Badge>
                      </div>
                      {doc.description && (
                        <CardDescription>{doc.description}</CardDescription>
                      )}
                    </div>
                  </div>
                </CardHeader>
                <CardContent>
                  <div className="grid md:grid-cols-2 gap-4 mb-4 text-sm">
                    <div className="flex items-center space-x-2 text-slate-600">
                      <Calendar className="w-4 h-4" />
                      <span>
                        Soumis le {new Date(doc.submitted_at).toLocaleDateString('fr-FR', {
                          day: 'numeric',
                          month: 'long',
                          year: 'numeric',
                        })}
                      </span>
                    </div>
                    {doc.completed_at && (
                      <div className="flex items-center space-x-2 text-slate-600">
                        <Calendar className="w-4 h-4" />
                        <span>
                          Terminé le {new Date(doc.completed_at).toLocaleDateString('fr-FR', {
                            day: 'numeric',
                            month: 'long',
                            year: 'numeric',
                          })}
                        </span>
                      </div>
                    )}
                  </div>

                  <div className="flex flex-wrap gap-3">
                    <Button
                      variant="outline"
                      onClick={(e) => {
                        e.stopPropagation();
                        downloadFile(doc.original_file_path, doc.original_file_name);
                      }}
                    >
                      <Download className="w-4 h-4 mr-2" />
                      Télécharger
                    </Button>

                    {doc.status === 'en_attente' && (
                      <>
                        <Button
                          variant="outline"
                          className="bg-green-50 hover:bg-green-100 text-green-700 border-green-300"
                          onClick={(e) => {
                            e.stopPropagation();
                            updateDocumentStatus(doc.id, 'accepte');
                          }}
                        >
                          <CheckCircle2 className="w-4 h-4 mr-2" />
                          Accepter
                        </Button>
                        <Button
                          variant="outline"
                          className="bg-red-50 hover:bg-red-100 text-red-700 border-red-300"
                          onClick={(e) => {
                            e.stopPropagation();
                            updateDocumentStatus(doc.id, 'refuse');
                          }}
                        >
                          <X className="w-4 h-4 mr-2" />
                          Refuser
                        </Button>
                      </>
                    )}

                    {(doc.status === 'accepte' || doc.status === 'en_cours') && !doc.translated_file_path && (
                      <Button
                        variant="outline"
                        className="bg-blue-50 hover:bg-blue-100 text-blue-700 border-blue-300"
                        onClick={(e) => {
                          e.stopPropagation();
                          setSelectedDocument(doc);
                          setUploadDialogOpen(true);
                        }}
                      >
                        <Upload className="w-4 h-4 mr-2" />
                        Téléverser traduction
                      </Button>
                    )}

                    {doc.status !== 'en_attente' && (
                      <Button
                        variant="outline"
                        onClick={(e) => {
                          e.stopPropagation();
                          setSelectedDocument(doc);
                          setChatOpen(true);
                        }}
                      >
                        <MessageSquare className="w-4 h-4 mr-2" />
                        Chat
                      </Button>
                    )}
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        )}

        <Dialog open={chatOpen} onOpenChange={setChatOpen}>
          <DialogContent className="max-w-2xl max-h-[80vh]">
            <DialogHeader>
              <DialogTitle>Discussion - {selectedDocument?.title}</DialogTitle>
              <DialogDescription>Communiquez avec le client</DialogDescription>
            </DialogHeader>
            {selectedDocument && <Chat documentId={selectedDocument.id} />}
          </DialogContent>
        </Dialog>

        <Dialog open={uploadDialogOpen} onOpenChange={setUploadDialogOpen}>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Téléverser la traduction</DialogTitle>
              <DialogDescription>
                Envoyez le document traduit pour {selectedDocument?.title}
              </DialogDescription>
            </DialogHeader>
            <div className="space-y-4">
              {error && (
                <Alert variant="destructive">
                  <AlertDescription>{error}</AlertDescription>
                </Alert>
              )}
              <div className="space-y-2">
                <Label htmlFor="translated-file">Fichier traduit</Label>
                <div className="border-2 border-dashed border-slate-300 rounded-lg p-6 text-center hover:border-slate-400 transition">
                  <Input
                    id="translated-file"
                    type="file"
                    onChange={(e) => {
                      if (e.target.files && e.target.files[0]) {
                        setTranslatedFile(e.target.files[0]);
                      }
                    }}
                    className="hidden"
                    accept=".pdf,.doc,.docx,.txt,.odt"
                  />
                  <label htmlFor="translated-file" className="cursor-pointer">
                    {translatedFile ? (
                      <div>
                        <FileText className="w-10 h-10 text-slate-600 mx-auto mb-2" />
                        <div className="text-sm font-medium">{translatedFile.name}</div>
                        <div className="text-xs text-slate-500 mt-1">
                          {(translatedFile.size / 1024 / 1024).toFixed(2)} MB
                        </div>
                      </div>
                    ) : (
                      <div>
                        <Upload className="w-10 h-10 text-slate-400 mx-auto mb-2" />
                        <div className="text-sm text-slate-600">Cliquez pour sélectionner</div>
                      </div>
                    )}
                  </label>
                </div>
              </div>
              <div className="flex space-x-3">
                <Button
                  variant="outline"
                  onClick={() => {
                    setUploadDialogOpen(false);
                    setTranslatedFile(null);
                  }}
                  className="flex-1"
                >
                  Annuler
                </Button>
                <Button
                  onClick={handleUploadTranslation}
                  disabled={!translatedFile || uploading}
                  className="flex-1"
                >
                  {uploading ? 'Envoi...' : 'Envoyer'}
                </Button>
              </div>
            </div>
          </DialogContent>
        </Dialog>
      </div>
    </div>
  );
}
