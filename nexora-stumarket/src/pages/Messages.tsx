import { useState, useEffect, useRef, useCallback } from 'react';
import { Send, ArrowLeft, MessageCircle, Loader2 } from 'lucide-react';
import { motion } from 'framer-motion';
import { useSearchParams, useNavigate } from 'react-router-dom';
import Navbar from '@/components/layout/Navbar';
import Footer from '@/components/layout/Footer';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';
import { useToast } from '@/hooks/use-toast';
import {
  type DbConversation,
  type DbMessage,
  type DbProfile,
  buildUser,
} from '@/lib/messagingAdapter';
import type { User } from '@/types';

interface ConversationView {
  id: string;
  otherUser: User;
  productId: string | null;
  productTitle: string | null;
  lastMessageText: string;
  lastMessageAt: string;
  unreadCount: number;
}

interface ChatMessage {
  id: string;
  senderId: string;
  text: string;
  time: string;
}

const Messages = () => {
  const [searchParams, setSearchParams] = useSearchParams();
  const navigate = useNavigate();
  const { user, profile, loading: authLoading } = useAuth();
  const { toast } = useToast();

  const [conversations, setConversations] = useState<ConversationView[]>([]);
  const [selectedConvo, setSelectedConvo] = useState<string | null>(null);
  const [newMessage, setNewMessage] = useState('');
  const [messages, setMessages] = useState<Record<string, ChatMessage[]>>({});
  const [loadingConvos, setLoadingConvos] = useState(true);
  const [loadingMessages, setLoadingMessages] = useState(false);
  const [sending, setSending] = useState(false);
  const [audioUnlocked, setAudioUnlocked] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const audioUnlockedRef = useRef(false);

  // Preload + unlock the notification sound on first user interaction
  useEffect(() => {
    const audio = new Audio('/sounds/new-order.mp3');
    audio.preload = 'auto';
    audioRef.current = audio;

    const unlock = () => {
      if (audioUnlockedRef.current || !audioRef.current) return;
      audioRef.current.volume = 0;
      audioRef.current
        .play()
        .then(() => {
          audioRef.current!.pause();
          audioRef.current!.currentTime = 0;
          audioRef.current!.volume = 1;
          audioUnlockedRef.current = true;
          setAudioUnlocked(true);
          console.log('[Audio] unlocked');
        })
        .catch((e) => {
          audioRef.current!.volume = 1;
          console.log('[Audio] unlock attempt failed:', e.message);
        });
    };

    document.addEventListener('touchstart', unlock, { once: true });
    document.addEventListener('click', unlock, { once: true });
    document.addEventListener('keydown', unlock, { once: true });

    return () => {
      document.removeEventListener('touchstart', unlock);
      document.removeEventListener('click', unlock);
      document.removeEventListener('keydown', unlock);
    };
  }, []);

  const playNotification = useCallback(() => {
    if (!audioRef.current) return;
    try {
      audioRef.current.currentTime = 0;
      audioRef.current.volume = 1;
      audioRef.current.play().catch((e) => {
        console.log('[Audio] play failed:', e.message);
      });
    } catch (err) {
      console.log('[Audio] error:', err);
    }
  }, []);

  const vibrate = useCallback(() => {
    if ('vibrate' in navigator) {
      try {
        navigator.vibrate(200);
      } catch { /* ignore */ }
    }
  }, []);

  // Auth guard
  useEffect(() => {
    if (!authLoading && !user) navigate('/login');
  }, [authLoading, user, navigate]);

  // -----------------------------------------------------------------
  // Load conversations for the current user
  // -----------------------------------------------------------------
  const loadConversations = useCallback(async () => {
    if (!user) return;
    setLoadingConvos(true);

    const { data: convos, error } = await supabase
      .from('conversations')
      .select('*')
      .or(`buyer_id.eq.${user.id},seller_id.eq.${user.id}`)
      .order('last_message_at', { ascending: false });

    if (error) {
      console.error('Failed to load conversations:', error);
      setLoadingConvos(false);
      return;
    }

    const rows = (convos ?? []) as DbConversation[];
    const otherIds = rows.map(c => (c.buyer_id === user.id ? c.seller_id : c.buyer_id));

    const uniqueIds = [...new Set(otherIds)];
    const profileMap = new Map<string, DbProfile>();
    if (uniqueIds.length > 0) {
      const { data: profiles } = await supabase
        .from('profiles')
        .select('id, full_name, email, university, role')
        .in('id', uniqueIds);
      (profiles ?? []).forEach((p: any) => profileMap.set(p.id, p));
    }

    const convosView: ConversationView[] = [];
    for (const c of rows) {
      const otherId = c.buyer_id === user.id ? c.seller_id : c.buyer_id;

      const { data: lastMsgArr } = await supabase
        .from('messages')
        .select('content, created_at')
        .eq('conversation_id', c.id)
        .order('created_at', { ascending: false })
        .limit(1);

      const { count: unread } = await supabase
        .from('messages')
        .select('id', { count: 'exact', head: true })
        .eq('conversation_id', c.id)
        .eq('receiver_id', user.id)
        .eq('is_read', false);

      convosView.push({
        id: c.id,
        otherUser: buildUser(profileMap.get(otherId), otherId),
        productId: c.product_id,
        productTitle: c.product_title,
        lastMessageText: lastMsgArr?.[0]?.content ?? '',
        lastMessageAt: lastMsgArr?.[0]?.created_at ?? c.last_message_at,
        unreadCount: unread ?? 0,
      });
    }

    setConversations(convosView);
    setLoadingConvos(false);
  }, [user]);

  useEffect(() => {
    loadConversations();
  }, [loadConversations]);

  // -----------------------------------------------------------------
  // Handle deep-link from product page: ?sellerId=X&productId=Y
  // -----------------------------------------------------------------
  useEffect(() => {
    const sellerId = searchParams.get('sellerId');
    const sellerName = searchParams.get('sellerName');
    const productId = searchParams.get('productId');
    const productTitle = searchParams.get('productTitle');

    if (!user || !sellerId) return;

    (async () => {
      let { data: existing } = await supabase
        .from('conversations')
        .select('*')
        .eq('buyer_id', user.id)
        .eq('seller_id', sellerId)
        .eq('product_id', productId ?? '')
        .maybeSingle();

      if (!existing) {
        const { data: created, error: createErr } = await supabase
          .from('conversations')
          .insert({
            buyer_id: user.id,
            seller_id: sellerId,
            product_id: productId ?? null,
            product_title: productTitle ?? sellerName ?? 'Chat',
          })
          .select('*')
          .single();

        if (createErr) {
          console.error('Failed to create conversation:', createErr);
          toast({ title: 'Could not start chat', description: createErr.message, variant: 'destructive' });
          setSearchParams({}, { replace: true });
          return;
        }
        existing = created;
      }

      if (existing) {
        setSelectedConvo(existing.id);
        await loadConversations();
      }
      setSearchParams({}, { replace: true });
    })();
  }, [user, searchParams, setSearchParams, toast, loadConversations]);

  // -----------------------------------------------------------------
  // Load messages for the selected conversation + realtime
  // -----------------------------------------------------------------
  useEffect(() => {
    if (!selectedConvo || !user) return;
    let cancelled = false;

    const loadMessages = async () => {
      setLoadingMessages(true);
      const { data, error } = await supabase
        .from('messages')
        .select('*')
        .eq('conversation_id', selectedConvo)
        .order('created_at', { ascending: true });

      if (cancelled) return;

      if (error) {
        console.error('Failed to load messages:', error);
        setLoadingMessages(false);
        return;
      }

      const rows = (data ?? []) as DbMessage[];
      setMessages(prev => ({
        ...prev,
        [selectedConvo]: rows.map(m => ({
          id: m.id,
          senderId: m.sender_id,
          text: m.content,
          time: new Date(m.created_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
        })),
      }));

      const unreadIds = rows.filter(m => m.receiver_id === user.id && !m.is_read).map(m => m.id);
      if (unreadIds.length > 0) {
        await supabase.from('messages').update({ is_read: true }).in('id', unreadIds);
        loadConversations();
      }
      setLoadingMessages(false);
    };

    loadMessages();

    const channel = supabase
      .channel(`messages-${selectedConvo}`)
      .on(
        'postgres_changes',
        { event: 'INSERT', schema: 'public', table: 'messages', filter: `conversation_id=eq.${selectedConvo}` },
        (payload) => {
          const m = payload.new as DbMessage;
          const isIncoming = m.receiver_id === user.id;

          setMessages(prev => {
            const existing = prev[selectedConvo] || [];
            if (existing.some(x => x.id === m.id)) return prev;
            return {
              ...prev,
              [selectedConvo]: [
                ...existing,
                {
                  id: m.id,
                  senderId: m.sender_id,
                  text: m.content,
                  time: new Date(m.created_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
                },
              ],
            };
          });

          if (isIncoming) {
            // Sound
            playNotification();

            // Vibration (Android, and iOS Safari 16.4+)
            vibrate();

            // Toast
            toast({
              title: 'New message',
              description: m.content.length > 60 ? m.content.slice(0, 60) + '…' : m.content,
            });

            // Flash the tab title so the user notices
            const original = document.title;
            document.title = 'New message — Nexora Market';
            window.setTimeout(() => { document.title = original; }, 5000);

            // Mark as read since the conversation is open
            supabase.from('messages').update({ is_read: true }).eq('id', m.id).then(() => {
              loadConversations();
            });
          } else {
            loadConversations();
          }
        }
      )
      .subscribe();

    return () => {
      cancelled = true;
      supabase.removeChannel(channel);
    };
  }, [selectedConvo, user, loadConversations, playNotification, vibrate, toast]);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [selectedConvo, messages]);

  const handleSend = async () => {
    if (!newMessage.trim() || !selectedConvo || !user || sending) return;
    const convo = conversations.find(c => c.id === selectedConvo);
    if (!convo) return;

    setSending(true);
    const content = newMessage.trim();
    setNewMessage('');

    const { error } = await supabase.from('messages').insert({
      conversation_id: selectedConvo,
      sender_id: user.id,
      receiver_id: convo.otherUser.id,
      content,
    });

    if (error) {
      console.error('Failed to send message:', error);
      toast({ title: 'Message failed', description: error.message, variant: 'destructive' });
      setNewMessage(content);
    } else {
      await supabase
        .from('conversations')
        .update({ last_message_at: new Date().toISOString() })
        .eq('id', selectedConvo);
    }
    setSending(false);
  };

  const selected = conversations.find(c => c.id === selectedConvo);
  const currentMessages = selectedConvo ? (messages[selectedConvo] || []) : [];

  return (
    <div className="min-h-screen bg-background">
      <Navbar />
      <div className="container mx-auto px-4 py-6">
        <div className="mb-6 flex items-center justify-between gap-4">
          <h1 className="font-heading text-2xl font-bold">Messages</h1>
          {!audioUnlocked && (
            <button
              onClick={() => {
                // Trigger the unlock manually
                if (audioRef.current) {
                  audioRef.current.volume = 0;
                  audioRef.current.play().then(() => {
                    audioRef.current!.pause();
                    audioRef.current!.currentTime = 0;
                    audioRef.current!.volume = 1;
                    audioUnlockedRef.current = true;
                    setAudioUnlocked(true);
                  }).catch(() => {});
                }
              }}
              className="rounded-full border border-border bg-card px-3 py-1.5 text-xs font-medium text-muted-foreground hover:text-foreground"
            >
              Enable sound
            </button>
          )}
        </div>
        <div className="rounded-2xl border border-border bg-card overflow-hidden" style={{ height: 'calc(100vh - 12rem)' }}>
          <div className="flex h-full">
            {/* Conversations list */}
            <div className={`w-full border-r border-border md:w-80 ${selectedConvo ? 'hidden md:block' : ''}`}>
              <div className="border-b border-border p-4">
                <input
                  type="text"
                  placeholder="Search messages..."
                  className="w-full rounded-lg border border-input bg-background px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-ring"
                />
              </div>
              <div className="overflow-y-auto" style={{ height: 'calc(100% - 57px)' }}>
                {loadingConvos ? (
                  <div className="flex items-center justify-center py-12">
                    <Loader2 className="h-6 w-6 animate-spin text-primary" />
                  </div>
                ) : conversations.length === 0 ? (
                  <div className="flex flex-col items-center justify-center py-12 text-muted-foreground">
                    <MessageCircle className="h-10 w-10 mb-3 opacity-40" />
                    <p className="text-sm">No conversations yet</p>
                    <p className="text-xs">Click "Chat" on any product to start one</p>
                  </div>
                ) : (
                  conversations.map(convo => (
                    <button
                      key={convo.id}
                      onClick={() => setSelectedConvo(convo.id)}
                      className={`w-full flex items-center gap-3 border-b border-border p-4 text-left transition-colors hover:bg-secondary/50 ${
                        selectedConvo === convo.id ? 'bg-secondary' : ''
                      }`}
                    >
                      <div className="h-10 w-10 rounded-full gradient-primary flex items-center justify-center text-sm text-primary-foreground font-bold shrink-0">
                        {convo.otherUser.name[0]}
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center justify-between">
                          <span className="text-sm font-semibold truncate">{convo.otherUser.name}</span>
                          {convo.unreadCount > 0 && (
                            <span className="h-5 w-5 rounded-full gradient-accent flex items-center justify-center text-[10px] text-accent-foreground font-bold">
                              {convo.unreadCount}
                            </span>
                          )}
                        </div>
                        <p className="text-xs text-muted-foreground truncate">
                          {convo.lastMessageText || 'Start a conversation...'}
                        </p>
                        {convo.productTitle && (
                          <p className="text-[10px] text-primary mt-0.5">Re: {convo.productTitle}</p>
                        )}
                      </div>
                    </button>
                  ))
                )}
              </div>
            </div>

            {/* Chat area */}
            <div className={`flex-1 flex flex-col ${!selectedConvo ? 'hidden md:flex' : 'flex'}`}>
              {selected ? (
                <>
                  <div className="flex items-center gap-3 border-b border-border p-4">
                    <button onClick={() => setSelectedConvo(null)} className="md:hidden">
                      <ArrowLeft className="h-5 w-5" />
                    </button>
                    <div className="h-8 w-8 rounded-full gradient-primary flex items-center justify-center text-xs text-primary-foreground font-bold">
                      {selected.otherUser.name[0]}
                    </div>
                    <div>
                      <p className="text-sm font-semibold">{selected.otherUser.name}</p>
                      {selected.productTitle && (
                        <p className="text-[10px] text-muted-foreground">Re: {selected.productTitle}</p>
                      )}
                    </div>
                  </div>
                  <div className="flex-1 overflow-y-auto p-4 space-y-3">
                    {loadingMessages ? (
                      <div className="flex items-center justify-center py-12">
                        <Loader2 className="h-6 w-6 animate-spin text-primary" />
                      </div>
                    ) : currentMessages.length === 0 ? (
                      <div className="flex flex-col items-center justify-center h-full text-muted-foreground">
                        <MessageCircle className="h-10 w-10 mb-3 opacity-40" />
                        <p className="text-sm font-medium">Start the conversation</p>
                        <p className="text-xs">Say hi to {selected.otherUser.name} about {selected.productTitle}</p>
                      </div>
                    ) : (
                      currentMessages.map(msg => (
                        <motion.div
                          key={msg.id}
                          initial={{ opacity: 0, y: 10 }}
                          animate={{ opacity: 1, y: 0 }}
                          className={`flex ${msg.senderId === user?.id ? 'justify-end' : 'justify-start'}`}
                        >
                          <div className={`max-w-[75%] rounded-2xl px-4 py-2.5 text-sm ${
                            msg.senderId === user?.id
                              ? 'gradient-primary text-primary-foreground rounded-br-md'
                              : 'bg-secondary text-secondary-foreground rounded-bl-md'
                          }`}>
                            <p>{msg.text}</p>
                            <p className={`text-[10px] mt-1 ${msg.senderId === user?.id ? 'text-primary-foreground/60' : 'text-muted-foreground'}`}>{msg.time}</p>
                          </div>
                        </motion.div>
                      ))
                    )}
                    <div ref={messagesEndRef} />
                  </div>
                  <div className="border-t border-border p-4">
                    <form
                      onSubmit={e => { e.preventDefault(); handleSend(); }}
                      className="flex gap-2"
                    >
                      <input
                        type="text"
                        placeholder="Type a message..."
                        value={newMessage}
                        onChange={e => setNewMessage(e.target.value)}
                        className="flex-1 rounded-xl border border-input bg-background px-4 py-2.5 text-sm outline-none focus:ring-2 focus:ring-ring"
                        disabled={sending}
                      />
                      <button
                        type="submit"
                        disabled={sending || !newMessage.trim()}
                        className="gradient-primary rounded-xl p-2.5 text-primary-foreground transition-all hover:opacity-90 disabled:opacity-50"
                      >
                        {sending ? <Loader2 className="h-4 w-4 animate-spin" /> : <Send className="h-4 w-4" />}
                      </button>
                    </form>
                  </div>
                </>
              ) : (
                <div className="flex flex-1 flex-col items-center justify-center text-muted-foreground">
                  <MessageCircle className="h-12 w-12 mb-3 opacity-30" />
                  <p className="text-sm font-medium">Select a conversation</p>
                  <p className="text-xs">Or click "Chat" on any product to start one</p>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
      <Footer />
    </div>
  );
};

export default Messages;