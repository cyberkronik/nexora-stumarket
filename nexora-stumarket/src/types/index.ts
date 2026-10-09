export type UserRole = 'buyer' | 'seller' | 'admin';

export interface User {
  id: string;
  name: string;
  email: string;
  avatar: string;
  role: UserRole;
  university: string;
  isVerified: boolean;
  isTrustedSeller: boolean;
  totalSales: number;
  rating: number;
  reviewCount: number;
  joinedAt: string;
}

export type ProductCategory = 'phones' | 'hair' | 'clothes' | 'gadgets' | 'home';
export type ProductCondition = 'new' | 'like-new' | 'good' | 'fair';

export interface Product {
  id: string;
  title: string;
  description: string;
  price: number;
  currency: string;
  category: ProductCategory;
  condition: ProductCondition;
  images: string[];
  sellerId: string;
  seller: User;
  createdAt: string;
  isSold: boolean;
}

export interface Review {
  id: string;
  buyerId: string;
  buyerName: string;
  buyerAvatar: string;
  sellerId: string;
  rating: number;
  text: string;
  createdAt: string;
}

export interface Message {
  id: string;
  senderId: string;
  receiverId: string;
  text: string;
  createdAt: string;
  isRead: boolean;
}

export interface Conversation {
  id: string;
  participants: User[];
  lastMessage: Message;
  unreadCount: number;
  productId?: string;
  productTitle?: string;
}

export interface Transaction {
  id: string;
  productId: string;
  productTitle: string;
  buyerId: string;
  buyerName: string;
  sellerId: string;
  sellerName: string;
  amount: number;
  status: 'pending' | 'held' | 'released' | 'disputed' | 'refunded';
  createdAt: string;
}
