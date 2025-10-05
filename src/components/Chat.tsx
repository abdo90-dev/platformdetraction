import { useEffect, useState, useRef } from 'react';
import { useAuth } from '@/contexts/AuthContext';
import { supabase, Message } from '@/lib/supabase';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Send } from 'lucide-react';

interface ChatProps {
  documentId: string;
}

export default function Chat({ documentId }: ChatProps) {
  const [messages, setMessages] = useState<(Message & { sender_email?: string })[]>([]);
  const [newMessage, setNewMessage] = useState('');
  const [loading, setLoading] = useState(false);
  const { user } = useAuth();
  const scrollRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!documentId) return;

    const fetchMessages = async () => {
      const { data, error } = await supabase
        .from('messages')
        .select(`
          *,
          profiles:sender_id (email)
        `)
        .eq('document_id', documentId)
        .order('created_at', { ascending: true });

      if (!error && data) {
        const messagesWithEmail = data.map((msg: any) => ({
          ...msg,
          sender_email: msg.profiles?.email,
        }));
        setMessages(messagesWithEmail);
      }
    };

    fetchMessages();

    const channel = supabase
      .channel(`messages:${documentId}`)
      .on(
        'postgres_changes',
        {
          event: 'INSERT',
          schema: 'public',
          table: 'messages',
          filter: `document_id=eq.${documentId}`,
        },
        async (payload) => {
          const { data: profileData } = await supabase
            .from('profiles')
            .select('email')
            .eq('id', payload.new.sender_id)
            .maybeSingle();

          setMessages((prev) => [
            ...prev,
            {
              ...(payload.new as Message),
              sender_email: profileData?.email,
            },
          ]);
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [documentId]);

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [messages]);

  const sendMessage = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newMessage.trim() || !user) return;

    setLoading(true);

    const { error } = await supabase
      .from('messages')
      .insert({
        document_id: documentId,
        sender_id: user.id,
        content: newMessage.trim(),
      });

    if (!error) {
      setNewMessage('');
    }

    setLoading(false);
  };

  return (
    <div className="flex flex-col h-[500px] bg-white rounded-lg border border-slate-200">
      <div className="border-b border-slate-200 p-4 bg-slate-50">
        <h3 className="font-semibold text-slate-900">Discussion</h3>
      </div>

      <ScrollArea className="flex-1 p-4 bg-slate-50" ref={scrollRef}>
        <div className="space-y-4">
          {messages.length === 0 ? (
            <div className="text-center text-slate-500 py-8">
              Aucun message. Commencez la conversation !
            </div>
          ) : (
            messages.map((message) => {
              const isOwn = message.sender_id === user?.id;
              return (
                <div
                  key={message.id}
                  className={`flex ${isOwn ? 'justify-end' : 'justify-start'}`}
                >
                  <div
                    className={`max-w-[70%] rounded-lg p-3 shadow-sm ${
                      isOwn
                        ? 'bg-blue-600 text-white'
                        : 'bg-white text-slate-900 border border-slate-200'
                    }`}
                  >
                    <div className={`text-xs mb-1 ${isOwn ? 'text-blue-100' : 'text-slate-500'}`}>
                      {message.sender_email}
                    </div>
                    <div className="text-sm">{message.content}</div>
                    <div className={`text-xs mt-1 ${isOwn ? 'text-blue-200' : 'text-slate-400'}`}>
                      {new Date(message.created_at).toLocaleTimeString('fr-FR', {
                        hour: '2-digit',
                        minute: '2-digit',
                      })}
                    </div>
                  </div>
                </div>
              );
            })
          )}
        </div>
      </ScrollArea>

      <form onSubmit={sendMessage} className="border-t border-slate-200 p-4 bg-white flex space-x-2">
        <Input
          placeholder="Tapez votre message..."
          value={newMessage}
          onChange={(e) => setNewMessage(e.target.value)}
          disabled={loading}
          className="bg-white border-slate-300 text-slate-900 placeholder:text-slate-400"
        />
        <Button
          type="submit"
          size="icon"
          disabled={loading || !newMessage.trim()}
          className="bg-blue-600 hover:bg-blue-700 text-white"
        >
          <Send className="w-4 h-4" />
        </Button>
      </form>
    </div>
  );
}
