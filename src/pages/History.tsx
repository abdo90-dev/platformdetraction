import { useEffect, useState } from 'react';
import { useAuth } from '@/contexts/AuthContext';
import { supabase, Document } from '@/lib/supabase';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { FileText, Download, MessageSquare, Calendar } from 'lucide-react';
import Chat from '@/components/Chat';

export default function History() {
  const [documents, setDocuments] = useState<Document[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedDocument, setSelectedDocument] = useState<Document | null>(null);
  const [chatOpen, setChatOpen] = useState(false);
  const [filter, setFilter] = useState<string>('tous');
  const { user, profile } = useAuth();

  useEffect(() => {
    if (!user) return;

    const fetchDocuments = async () => {
      let query = supabase
        .from('documents')
        .select('*')
        .order('created_at', { ascending: false });

      if (profile?.role === 'client') {
        query = query.eq('user_id', user.id);
      }

      const { data, error } = await query;

      if (!error && data) {
        setDocuments(data);
      }
      setLoading(false);
    };

    fetchDocuments();

    const channel = supabase
      .channel('documents')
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

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'en_attente':
        return 'bg-yellow-100 text-yellow-800 border-yellow-300';
      case 'accepte':
        return 'bg-blue-100 text-blue-800 border-blue-300';
      case 'refuse':
        return 'bg-red-100 text-red-800 border-red-300';
      case 'traduit':
        return 'bg-green-100 text-green-800 border-green-300';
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
      case 'traduit':
        return 'Traduit';
      default:
        return status;
    }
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

  const filteredDocuments = documents.filter((doc) => {
    if (filter === 'tous') return true;
    return doc.status === filter;
  });

  if (loading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-slate-50 to-slate-100 flex items-center justify-center">
        <div className="text-slate-600">Chargement...</div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 to-slate-100 py-12">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="mb-8">
          <h1 className="text-3xl font-bold text-slate-900 mb-2">Historique des documents</h1>
          <p className="text-slate-600">
            {profile?.role === 'client'
              ? 'Consultez tous vos documents soumis et leurs traductions'
              : 'Gérez tous les documents reçus'}
          </p>
        </div>

        <Tabs value={filter} onValueChange={setFilter} className="mb-6">
          <TabsList>
            <TabsTrigger value="tous">Tous</TabsTrigger>
            <TabsTrigger value="en_attente">En attente</TabsTrigger>
            <TabsTrigger value="accepte">Acceptés</TabsTrigger>
            <TabsTrigger value="refuse">Refusés</TabsTrigger>
            <TabsTrigger value="traduit">Traduits</TabsTrigger>
          </TabsList>
        </Tabs>

        {filteredDocuments.length === 0 ? (
          <Card>
            <CardContent className="py-12 text-center">
              <FileText className="w-12 h-12 text-slate-400 mx-auto mb-4" />
              <p className="text-slate-600">Aucun document trouvé</p>
            </CardContent>
          </Card>
        ) : (
          <div className="grid gap-6">
            {filteredDocuments.map((doc) => (
              <Card key={doc.id} className="hover:shadow-lg transition">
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
                      onClick={() => downloadFile(doc.original_file_path, doc.original_file_name)}
                    >
                      <Download className="w-4 h-4 mr-2" />
                      Document original
                    </Button>

                    {doc.translated_file_path && (
                      <Button
                        variant="outline"
                        className="bg-green-50 hover:bg-green-100"
                        onClick={() =>
                          downloadFile(doc.translated_file_path!, doc.translated_file_name!)
                        }
                      >
                        <Download className="w-4 h-4 mr-2" />
                        Document traduit
                      </Button>
                    )}

                    <Button
                      variant="outline"
                      onClick={() => {
                        setSelectedDocument(doc);
                        setChatOpen(true);
                      }}
                    >
                      <MessageSquare className="w-4 h-4 mr-2" />
                      Chat
                    </Button>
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
              <DialogDescription>
                Communiquez avec {profile?.role === 'client' ? 'le traducteur' : 'le client'}
              </DialogDescription>
            </DialogHeader>
            {selectedDocument && <Chat documentId={selectedDocument.id} />}
          </DialogContent>
        </Dialog>
      </div>
    </div>
  );
}
