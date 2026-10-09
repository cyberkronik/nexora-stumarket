import type { User, Message, Conversation } from '@/types';

export interface DbConversation {
  id: string;
  buyer_id: string;
  seller_id: string;
  product_id: string | null;
  product_title: string | null;
  last_message_at: string;
  created_at: string;
}

export interface DbMessage {
  id: string;
  conversation_id: string;
  sender_id: string;
  receiver_id: string;
  content: string;
  is_read: boolean;
  created_at: string;
}

export interface DbProfile {
  id: string;
  full_name: string | null;
  email: string | null;
  university: string | null;
  role: string | null;
}

export function buildUser(profile: DbProfile | undefined, fallbackId: string): User {
  return {
    id: profile?.id ?? fallbackId,
    name: profile?.full_name || 'Anonymous',
    email: profile?.email || '',
    avatar: '',
    role: (profile?.role as User['role']) ?? 'buyer',
    university: profile?.university || 'University of the Free State',
    isVerified: true,
    isTrustedSeller: false,
    totalSales: 0,
    rating: 5.0,
    reviewCount: 0,
    joinedAt: '',
  };
}

export function toChatMessage(db: DbMessage): Message {
  return {
    id: db.id,
    senderId: db.sender_id,
    receiverId: db.receiver_id,
    text: db.content,
    createdAt: db.created_at,
    isRead: db.is_read,
  };
}