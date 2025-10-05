import { useAuth } from '@/contexts/AuthContext';
import { useNavigate } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { FileText, Upload, History, MessageSquare, CircleCheck as CheckCircle2 } from 'lucide-react';

export default function Home() {
  const { profile } = useAuth();
  const navigate = useNavigate();

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 to-slate-100">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
        <div className="text-center mb-12">
          <h1 className="text-4xl font-bold text-slate-900 mb-4">
            Bienvenue sur TraductionPro
          </h1>
          <p className="text-xl text-slate-600 max-w-2xl mx-auto">
            {profile?.role === 'client'
              ? 'Soumettez vos documents et recevez des traductions professionnelles rapidement'
              : 'Gérez les demandes de traduction et communiquez avec vos clients'}
          </p>
        </div>

        {profile?.role === 'client' ? (
          <div className="grid md:grid-cols-2 gap-6 mb-12">
            <Card className="hover:shadow-lg transition cursor-pointer" onClick={() => navigate('/soumission')}>
              <CardHeader>
                <Upload className="w-12 h-12 text-slate-900 mb-2" />
                <CardTitle>Soumettre un document</CardTitle>
                <CardDescription>
                  Envoyez vos documents pour traduction en quelques clics
                </CardDescription>
              </CardHeader>
              <CardContent>
                <Button className="w-full">Commencer</Button>
              </CardContent>
            </Card>

            <Card className="hover:shadow-lg transition cursor-pointer" onClick={() => navigate('/historique')}>
              <CardHeader>
                <History className="w-12 h-12 text-slate-900 mb-2" />
                <CardTitle>Historique</CardTitle>
                <CardDescription>
                  Consultez tous vos documents et leurs traductions
                </CardDescription>
              </CardHeader>
              <CardContent>
                <Button variant="outline" className="w-full">Voir l'historique</Button>
              </CardContent>
            </Card>
          </div>
        ) : (
          <div className="grid md:grid-cols-2 gap-6 mb-12">
            <Card className="hover:shadow-lg transition cursor-pointer" onClick={() => navigate('/tableau-de-bord')}>
              <CardHeader>
                <FileText className="w-12 h-12 text-slate-900 mb-2" />
                <CardTitle>Tableau de bord</CardTitle>
                <CardDescription>
                  Gérez toutes les demandes de traduction en attente
                </CardDescription>
              </CardHeader>
              <CardContent>
                <Button className="w-full">Accéder au tableau de bord</Button>
              </CardContent>
            </Card>

            <Card className="hover:shadow-lg transition cursor-pointer" onClick={() => navigate('/historique')}>
              <CardHeader>
                <History className="w-12 h-12 text-slate-900 mb-2" />
                <CardTitle>Historique</CardTitle>
                <CardDescription>
                  Consultez tous les documents traités
                </CardDescription>
              </CardHeader>
              <CardContent>
                <Button variant="outline" className="w-full">Voir l'historique</Button>
              </CardContent>
            </Card>
          </div>
        )}

        <div className="bg-white rounded-lg shadow-md p-8">
          <h2 className="text-2xl font-bold text-slate-900 mb-6 text-center">
            Comment ça marche ?
          </h2>
          <div className="grid md:grid-cols-4 gap-6">
            <div className="text-center">
              <div className="w-12 h-12 bg-slate-900 rounded-full flex items-center justify-center mx-auto mb-3">
                <Upload className="w-6 h-6 text-white" />
              </div>
              <h3 className="font-semibold mb-2">1. Soumission</h3>
              <p className="text-sm text-slate-600">
                Envoyez votre document à traduire
              </p>
            </div>
            <div className="text-center">
              <div className="w-12 h-12 bg-slate-900 rounded-full flex items-center justify-center mx-auto mb-3">
                <CheckCircle2 className="w-6 h-6 text-white" />
              </div>
              <h3 className="font-semibold mb-2">2. Acceptation</h3>
              <p className="text-sm text-slate-600">
                Le traducteur examine votre demande
              </p>
            </div>
            <div className="text-center">
              <div className="w-12 h-12 bg-slate-900 rounded-full flex items-center justify-center mx-auto mb-3">
                <MessageSquare className="w-6 h-6 text-white" />
              </div>
              <h3 className="font-semibold mb-2">3. Communication</h3>
              <p className="text-sm text-slate-600">
                Discutez via le chat en temps réel
              </p>
            </div>
            <div className="text-center">
              <div className="w-12 h-12 bg-slate-900 rounded-full flex items-center justify-center mx-auto mb-3">
                <FileText className="w-6 h-6 text-white" />
              </div>
              <h3 className="font-semibold mb-2">4. Réception</h3>
              <p className="text-sm text-slate-600">
                Téléchargez votre traduction
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
