import type { User, Product, Review, Conversation, Message, Transaction } from '@/types';
import samsungS24Image from '@/assets/samsung-s24-plus.jpg';
import portableHeaterImage from '@/assets/portable-heater.jpg';
import iphone14ProMaxImage from '@/assets/iphone-14-pro-max.png';
import jerseyImage1 from '@/assets/jersey-1.jpg';
import jerseyImage2 from '@/assets/jersey-2.jpg';
import jerseyImage3 from '@/assets/jersey-3.jpg';

export const mockUsers: (User & { businessName?: string })[] = [
  {
    id: '1', name: 'Thandi Boutique', email: 'thandi@ufs.ac.za', avatar: '',
    role: 'seller', university: 'University of the Free State', isVerified: true,
    isTrustedSeller: true, totalSales: 142, rating: 4.8, reviewCount: 98, joinedAt: '2024-06-01',
  },
  {
    id: '2', name: 'Sipho Hair Studio', email: 'sipho@ufs.ac.za', avatar: '',
    role: 'seller', university: 'University of the Free State', isVerified: true,
    isTrustedSeller: false, totalSales: 34, rating: 4.5, reviewCount: 28, joinedAt: '2025-01-15',
  },
  {
    id: '3', name: 'Lerato Khumalo', email: 'lerato@ufs.ac.za', avatar: '',
    role: 'buyer', university: 'University of the Free State', isVerified: false,
    isTrustedSeller: false, totalSales: 0, rating: 0, reviewCount: 0, joinedAt: '2025-09-20',
  },
  {
    id: '4', name: 'Ntando Tech Hub', email: 'ntando@ufs.ac.za', avatar: '',
    role: 'seller', university: 'University of the Free State', isVerified: true,
    isTrustedSeller: true, totalSales: 67, rating: 4.9, reviewCount: 52, joinedAt: '2024-09-10',
  },
  {
    id: '5', name: 'JVDM Trading', email: 'john@ufs.ac.za', avatar: '',
    role: 'seller', university: 'University of the Free State', isVerified: true,
    isTrustedSeller: false, totalSales: 23, rating: 4.6, reviewCount: 19, joinedAt: '2025-03-01',
  },
  {
    id: '6', name: 'Fatis & Monis', email: 'buhle@ufs.ac.za', avatar: '',
    role: 'seller', university: 'University of the Free State', isVerified: true,
    isTrustedSeller: true, totalSales: 89, rating: 4.7, reviewCount: 61, joinedAt: '2024-11-20',
  },
];

export const mockProducts: Product[] = [
  {
    id: '1', title: 'iPhone 14 Pro Max - 256GB', description: 'Mint condition iPhone 14 Pro Max. Battery health 94%. Comes with original box and charger. No scratches or dents.',
    price: 14500, currency: 'ZAR', category: 'phones', condition: 'like-new',
    images: [iphone14ProMaxImage, 'https://images.unsplash.com/photo-1592750475338-74b7b21085ab?w=600'],
    sellerId: '1', seller: mockUsers[0], createdAt: '2025-11-10', isSold: false,
  },
  {
    id: '2', title: 'Braided Wig - 28 inches', description: 'Beautiful knotless braids wig. Lightweight and comfortable. HD lace front.',
    price: 1200, currency: 'ZAR', category: 'hair', condition: 'new',
    images: ['https://images.unsplash.com/photo-1522337360788-8b13dee7a37e?w=600'],
    sellerId: '2', seller: mockUsers[1], createdAt: '2025-11-15', isSold: false,
  },
  {
    id: '3', title: 'Vintage Denim Jacket - Size M', description: 'Thrifted vintage Levi\'s denim jacket in excellent condition. Perfect for layering.',
    price: 450, currency: 'ZAR', category: 'clothes', condition: 'good',
    images: ['https://images.unsplash.com/photo-1551537482-f2075a1d41f2?w=600'],
    sellerId: '1', seller: mockUsers[0], createdAt: '2025-11-18', isSold: false,
  },
  {
    id: '4', title: 'Samsung Galaxy Buds2 Pro', description: 'Wireless earbuds with intelligent ANC & 360 Audio. Only used for 2 months. Includes original charging case and extra ear tips. Battery life still excellent.',
    price: 1800, currency: 'ZAR', category: 'gadgets', condition: 'like-new',
    images: ['https://images.unsplash.com/photo-1606220588913-b3aacb4d2f46?w=600', 'https://images.unsplash.com/photo-1590658268037-6bf12f032f55?w=600'],
    sellerId: '4', seller: mockUsers[3], createdAt: '2025-11-20', isSold: false,
  },
  {
    id: '5', title: 'Nike Air Force 1 - Size 9', description: 'Brand new, never worn. Triple white AF1s.',
    price: 1600, currency: 'ZAR', category: 'clothes', condition: 'new',
    images: ['https://images.unsplash.com/photo-1600269452121-4f2416e55c28?w=600'],
    sellerId: '5', seller: mockUsers[4], createdAt: '2025-11-22', isSold: false,
  },
  {
    id: '6', title: 'Logitech MX Master 3S Mouse', description: 'Best productivity mouse. Barely used. Works on any surface.',
    price: 1400, currency: 'ZAR', category: 'gadgets', condition: 'like-new',
    images: ['https://images.unsplash.com/photo-1527864550417-7fd91fc51a46?w=600'],
    sellerId: '6', seller: mockUsers[5], createdAt: '2025-11-25', isSold: false,
  },
  {
    id: '7', title: 'Soft Fluffy Bedroom Mat', description: 'Cozy fluffy mat perfect for dorm rooms. Non-slip backing. 60x90cm. Keeps your feet warm on cold mornings.',
    price: 180, currency: 'ZAR', category: 'home', condition: 'new',
    images: ['https://images.unsplash.com/photo-1600166898405-da9535204843?w=600'],
    sellerId: '4', seller: mockUsers[3], createdAt: '2025-12-01', isSold: false,
  },
  {
    id: '8', title: 'Portable Fan Heater 2000W', description: 'Compact electric fan heater. Two heat settings + cool fan mode. Perfect for res rooms in winter. Barely used one season.',
    price: 600, currency: 'ZAR', category: 'home', condition: 'good',
    images: [portableHeaterImage],
    sellerId: '5', seller: mockUsers[4], createdAt: '2025-12-03', isSold: false,
  },
  {
    id: '9', title: 'Samsung Galaxy S24+ 256GB', description: 'Onyx Black Samsung S24 Plus in immaculate condition. Galaxy AI features, Circle to Search, 50MP Nightography camera. Screen protector since day one. Includes box & charger.',
    price: 16500, currency: 'ZAR', category: 'phones', condition: 'like-new',
    images: [samsungS24Image],
    sellerId: '6', seller: mockUsers[5], createdAt: '2025-12-05', isSold: false,
  },
  {
    id: '10', title: 'PS5 Slim Console 1TB', description: 'PlayStation 5 Slim Digital Edition 1TB. Includes one DualSense controller. Perfect working condition, selling because upgrading to Pro.',
    price: 8500, currency: 'ZAR', category: 'gadgets', condition: 'like-new',
    images: ['https://images.unsplash.com/photo-1606813907291-d86efa9b94db?w=600'],
    sellerId: '4', seller: mockUsers[3], createdAt: '2025-12-06', isSold: false,
  },
  {
    id: '11', title: 'Portland Trail Blazers Ja Morant Nike Swingman Jersey - Icon Edition', description: 'Unisex Portland Trail Blazers Ja Morant Nike Black Swingman Jersey, Icon Edition. Brand new with tags. Lightweight, breathable fabric with stitched team and player detailing.',
    price: 1499, currency: 'ZAR', category: 'clothes', condition: 'new',
    images: [jerseyImage1, jerseyImage2, jerseyImage3],
    sellerId: '1', seller: mockUsers[0], createdAt: '2026-09-26', isSold: false,
  },
  {
    id: 'test-product-001', title: 'Test Item for COD', description: 'A test item for validating the Cash on Delivery flow. Do not purchase for real.',
    price: 100, currency: 'ZAR', category: 'gadgets', condition: 'good',
    images: ['https://images.unsplash.com/photo-1527864550417-7fd91fc51a46?w=600'],
    sellerId: '0e252190-9115-4a81-aede-d9575f086332', seller: {
      id: '0e252190-9115-4a81-aede-d9575f086332',
      name: 'Test Seller', email: 'seller.test@ufs4life.ac.za', avatar: '',
      role: 'seller', university: 'University of the Free State', isVerified: true,
      isTrustedSeller: false, totalSales: 0, rating: 5.0, reviewCount: 0, joinedAt: '2026-01-01',
    }, createdAt: '2026-10-09', isSold: false,
  },
];

export const mockReviews: Review[] = [
  { id: '1', buyerId: '3', buyerName: 'Lerato Khumalo', buyerAvatar: '', sellerId: '1', rating: 5, text: 'Amazing seller! Product was exactly as described. Fast delivery.', createdAt: '2025-10-05' },
  { id: '2', buyerId: '3', buyerName: 'Lerato Khumalo', buyerAvatar: '', sellerId: '1', rating: 4, text: 'Good communication and fair pricing. Would buy again.', createdAt: '2025-09-20' },
  { id: '3', buyerId: '3', buyerName: 'Lerato Khumalo', buyerAvatar: '', sellerId: '2', rating: 5, text: 'Wig quality is incredible! Thandi is the best.', createdAt: '2025-11-01' },
];

export const mockConversations: Conversation[] = [
  {
    id: '1', participants: [mockUsers[0], mockUsers[2]],
    lastMessage: { id: 'm1', senderId: '3', receiverId: '1', text: 'Is the iPhone still available?', createdAt: '2025-11-20T10:30:00', isRead: false },
    unreadCount: 1, productId: '1', productTitle: 'iPhone 14 Pro Max',
  },
  {
    id: '2', participants: [mockUsers[1], mockUsers[2]],
    lastMessage: { id: 'm2', senderId: '2', receiverId: '3', text: 'Yes, I can do a discount if you buy today!', createdAt: '2025-11-19T14:15:00', isRead: true },
    unreadCount: 0, productId: '2', productTitle: 'Braided Wig',
  },
];

export const mockTransactions: Transaction[] = [
  { id: 't1', productId: '1', productTitle: 'iPhone 14 Pro Max', buyerId: '3', buyerName: 'Lerato Khumalo', sellerId: '1', sellerName: 'Thandi Moyo', amount: 14500, status: 'held', createdAt: '2025-11-20' },
  { id: 't2', productId: '2', productTitle: 'Braided Wig', buyerId: '3', buyerName: 'Lerato Khumalo', sellerId: '2', sellerName: 'Sipho Dlamini', amount: 1200, status: 'released', createdAt: '2025-11-15' },
  { id: 't3', productId: '3', productTitle: 'Denim Jacket', buyerId: '3', buyerName: 'Lerato Khumalo', sellerId: '1', sellerName: 'Thandi Moyo', amount: 450, status: 'disputed', createdAt: '2025-11-10' },
];

export const categories = [
  { id: 'phones', label: 'Phones', count: 26 },
  { id: 'hair', label: 'Hair', count: 18 },
  { id: 'clothes', label: 'Clothes', count: 42 },
  { id: 'gadgets', label: 'Gadgets', count: 33 },
  { id: 'home', label: 'Home', count: 15 },
] as const;