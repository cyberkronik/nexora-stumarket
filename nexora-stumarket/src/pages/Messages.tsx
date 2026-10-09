import { useState, useEffect, useRef } from 'react';
import { Send, ArrowLeft, MessageCircle } from 'lucide-react';
import { motion } from 'framer-motion';
import { useSearchParams } from 'react-router-dom';
import Navbar from '@/components/layout/Navbar';
import { mockConversations, mockUsers } from '@/data/mockData';
import type { Conversation } from '@/types';

interface ChatMessage {
  id: string;
  senderId: string;
  text: string;
  time: string;
}

const defaultMessages: Record<string, ChatMessage[]> = {
  '1': [
    { id: '1', senderId: '3', text: 'Hi! Is the item still available?', time: '10:30' },
    { id: '2', senderId: '1', text: 'Yes it is! Are you interested?', time: '10:32' },
    { id: '3', senderId: '3', text: 'Definitely. Can I come see it on campus?', time: '10:35' },
  ],
  '2': [
    { id: '1', senderId: '3', text: 'Hey, I love the braided wig!', time: '14:10' },
    { id: '2', senderId: '2', text: 'Yes, I can do a discount if you buy today!', time: '14:15' },
  ],
};

const Messages = () => {
  const [searchParams, setSearchParams] = useSearchParams();
  const [conversations, setConversations] = useState<Conversation[]>([...mockConversations]);
  const [selectedConvo, setSelectedConvo] = useState<string | null>(null);
  const [newMessage, setNewMessage] = useState('');
  const [messages, setMessages] = useState<Record<string, ChatMessage[]>>(defaultMessages);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  // Handle deep-link from product chat button
  useEffect(() => {
    const sellerId = searchParams.get('sellerId');
    const sellerName = searchParams.get('sellerName');
    const productId = searchParams.get('productId');
    const productTitle = searchParams.get('productTitle');

    if (sellerId && productId) {
      // Find existing conversation for this product+seller
      const existing = conversations.find(
        c => c.productId === productId && c.participants.some(p => p.id === sellerId)
      );

      if (existing) {
        setSelectedConvo(existing.id);
      } else {
        // Create a new conversation
        const seller = mockUsers.find(u => u.id === sellerId) || {
          id: sellerId,
          name: sellerName || 'Seller',
          email: '',
          avatar: '',
          role: 'seller' as const,
          university: 'University of the Free State',
          isVerified: true,
          isTrustedSeller: false,
          totalSales: 0,
          rating: 0,
          reviewCount: 0,
          joinedAt: new Date().toISOString(),
        };
        const buyer = mockUsers[2]; // current user placeholder
        const newConvoId = `new-${Date.now()}`;
        const newConvo: Conversation = {
          id: newConvoId,
          participants: [seller, buyer],
          lastMessage: {
            id: 'placeholder',
            senderId: buyer.id,
            receiverId: seller.id,
            text: '',
            createdAt: new Date().toISOString(),
            isRead: false,
          },
          unreadCount: 0,
          productId,
          productTitle: productTitle || 'Product',
        };
        setConversations(prev => [newConvo, ...prev]);
        setMessages(prev => ({ ...prev, [newConvoId]: [] }));
        setSelectedConvo(newConvoId);
      }

      // Clear params so refresh doesn't re-create
      setSearchParams({}, { replace: true });
    }
  }, [searchParams]);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [selectedConvo, messages]);

  const selected = conversations.find(c => c.id === selectedConvo);
  const currentMessages = selectedConvo ? (messages[selectedConvo] || []) : [];

  const handleSend = () => {
    if (!newMessage.trim() || !selectedConvo) return;
    const now = new Date();
    const timeStr = `${now.getHours().toString().padStart(2, '0')}:${now.getMinutes().toString().padStart(2, '0')}`;
    const msg: ChatMessage = {
      id: `msg-${Date.now()}`,
      senderId: '3', // current user
      text: newMessage.trim(),
      time: timeStr,
    };
    setMessages(prev => ({
      ...prev,
      [selectedConvo]: [...(prev[selectedConvo] || []), msg],
    }));
    // Update last message in conversation
    setConversations(prev =>
      prev.map(c =>
        c.id === selectedConvo
          ? { ...c, lastMessage: { ...c.lastMessage, text: msg.text, createdAt: now.toISOString() } }
          : c
      )
    );
    setNewMessage('');
  };

  return (
    <div className="min-h-screen bg-background">
      <Navbar />
      <div className="container mx-auto px-4 py-6">
        <h1 className="font-heading text-2xl font-bold mb-6">Messages</h1>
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
                {conversations.map(convo => {
                  const other = convo.participants[0];
                  return (
                    <button
                      key={convo.id}
                      onClick={() => setSelectedConvo(convo.id)}
                      className={`w-full flex items-center gap-3 border-b border-border p-4 text-left transition-colors hover:bg-secondary/50 ${
                        selectedConvo === convo.id ? 'bg-secondary' : ''
                      }`}
                    >
                      <div className="h-10 w-10 rounded-full gradient-primary flex items-center justify-center text-sm text-primary-foreground font-bold shrink-0">
                        {other.name[0]}
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center justify-between">
                          <span className="text-sm font-semibold truncate">{other.name}</span>
                          {convo.unreadCount > 0 && (
                            <span className="h-5 w-5 rounded-full gradient-accent flex items-center justify-center text-[10px] text-accent-foreground font-bold">
                              {convo.unreadCount}
                            </span>
                          )}
                        </div>
                        <p className="text-xs text-muted-foreground truncate">
                          {convo.lastMessage.text || 'Start a conversation...'}
                        </p>
                        {convo.productTitle && (
                          <p className="text-[10px] text-primary mt-0.5">Re: {convo.productTitle}</p>
                        )}
                      </div>
                    </button>
                  );
                })}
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
                      {selected.participants[0].name[0]}
                    </div>
                    <div>
                      <p className="text-sm font-semibold">{selected.participants[0].name}</p>
                      {selected.productTitle && (
                        <p className="text-[10px] text-muted-foreground">Re: {selected.productTitle}</p>
                      )}
                    </div>
                  </div>
                  <div className="flex-1 overflow-y-auto p-4 space-y-3">
                    {currentMessages.length === 0 && (
                      <div className="flex flex-col items-center justify-center h-full text-muted-foreground">
                        <MessageCircle className="h-10 w-10 mb-3 opacity-40" />
                        <p className="text-sm font-medium">Start the conversation</p>
                        <p className="text-xs">Say hi to {selected.participants[0].name} about {selected.productTitle}</p>
                      </div>
                    )}
                    {currentMessages.map(msg => (
                      <motion.div
                        key={msg.id}
                        initial={{ opacity: 0, y: 10 }}
                        animate={{ opacity: 1, y: 0 }}
                        className={`flex ${msg.senderId === '3' ? 'justify-end' : 'justify-start'}`}
                      >
                        <div className={`max-w-[75%] rounded-2xl px-4 py-2.5 text-sm ${
                          msg.senderId === '3'
                            ? 'gradient-primary text-primary-foreground rounded-br-md'
                            : 'bg-secondary text-secondary-foreground rounded-bl-md'
                        }`}>
                          <p>{msg.text}</p>
                          <p className={`text-[10px] mt-1 ${msg.senderId === '3' ? 'text-primary-foreground/60' : 'text-muted-foreground'}`}>{msg.time}</p>
                        </div>
                      </motion.div>
                    ))}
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
                        autoFocus
                      />
                      <button
                        type="submit"
                        className="gradient-primary rounded-xl p-2.5 text-primary-foreground transition-all hover:opacity-90"
                      >
                        <Send className="h-4 w-4" />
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
    </div>
  );
};

export default Messages;
