import Navbar from '@/components/layout/Navbar';
import Footer from '@/components/layout/Footer';
import SEO from '@/components/seo/SEO';
import { FileText, ShoppingBag, Users, AlertTriangle, Scale, Ban, CreditCard, MessageSquare, Building2 } from 'lucide-react';
import { motion } from 'framer-motion';

const sections = [
  {
    icon: <Building2 className="h-5 w-5 text-primary" />,
    title: 'Legal Entity',
    content: [
      'Nexora Market is a trading name of Fallnex Industries (Pty) Ltd, a company registered in the Republic of South Africa.',
      'Nexora Market is a trading name of Fallnex Industries (Pty) Ltd, a company registered in the Republic of South Africa.',
      'CIPC Registration Number: 2026/549007/07',
      'These Terms of Service form a binding agreement between you and Fallnex Industries (Pty) Ltd, trading as Nexora Market.',
      'All references to "Nexora Market", "we", "us", or "our" refer to Fallnex Industries (Pty) Ltd.',
    ],
  },
  {
    icon: <FileText className="h-5 w-5 text-primary" />,
    title: 'Acceptance of Terms',
    content: [
      'By creating an account or using Nexora Market, you agree to be bound by these Terms of Service.',
      'If you do not agree to these terms, you may not access or use the platform.',
      'We reserve the right to update these terms at any time. Continued use after changes constitutes acceptance.',
      'You must be at least 18 years old or have parental consent to use Nexora Market.',
    ],
  },
  {
    icon: <Users className="h-5 w-5 text-primary" />,
    title: 'User Accounts',
    content: [
      'You are responsible for maintaining the confidentiality of your account credentials.',
      'Each person may only maintain one active account on Nexora Market.',
      'You must provide accurate and truthful information when creating your account.',
      'You are responsible for all activity that occurs under your account.',
      'Nexora Market reserves the right to suspend or terminate accounts that violate these terms.',
    ],
  },
  {
    icon: <ShoppingBag className="h-5 w-5 text-primary" />,
    title: 'Marketplace Conduct',
    content: [
      'Listings must accurately describe the item being sold, including condition, price, and any defects.',
      'Prohibited items include counterfeit goods, stolen property, weapons, drugs, and any items violating South African law.',
      'Sellers must honour confirmed orders and complete transactions in good faith.',
      'Buyers must make payment as agreed and collect items within the arranged timeframe.',
      'Price manipulation, fake reviews, and misleading listings are strictly prohibited.',
    ],
  },
  {
    icon: <CreditCard className="h-5 w-5 text-primary" />,
    title: 'Transactions, Payments & Escrow',
    content: [
      'All transactions on Nexora Market are between buyers and sellers. Fallnex Indutries (Pty) Ltd facilitates payments but is not a party to sales.',
      'Prices are set by sellers and displayed in South African Rand (ZAR) unless otherwise stated.',
      'A service fee of 5% applies to each transaction. This fee is clearly displayed at checkout before payment is made.',
      'All payments are processed by Paystack. Payment receipts are issued under Fallnex Industries (Pty) Ltd.',
      'All payments are processed by Paystack. Payment receipts are issued under Fallnex Industries (Pty) Ltd.',
      'Funds are held in escrow from the moment of payment until the buyer confirms physical delivery by scanning the seller\'s unique order QR code.',
      'The buyer alone decides when to release funds by scanning the QR code at handover. Fallnex Industries (Pty) Ltd does not release funds without buyer confirmation unless a dispute has been raised.',
      'The buyer alone decides when to release funds by scanning the QR code at handover. Fallnex Industries (Pty) Ltd does not release funds without buyer confirmation unless a dispute has been raised.',
      'Refunds and disputes are handled through our resolution centre. Both parties must cooperate in good faith.',
    ],
  },
  {
    icon: <MessageSquare className="h-5 w-5 text-primary" />,
    title: 'Communication Guidelines',
    content: [
      'All communication between users should be respectful and relevant to marketplace transactions.',
      'Harassment, hate speech, threats, and spam are strictly prohibited.',
      'Do not share personal contact information in public listings — use the in-app messaging system.',
      'Nexora Market may monitor communications to ensure platform safety and policy compliance.',
    ],
  },
  {
    icon: <AlertTriangle className="h-5 w-5 text-primary" />,
    title: 'Limitation of Liability',
    content: [
      'Nexora Market is provided "as is" without warranties of any kind, express or implied.',
      'Fallnex Industries (Pty) Ltd is not responsible for the quality, safety, or legality of items listed by users.',
      'Fallnex Industries (Pty) Ltd is not liable for any damages arising from transactions between users.',
      'Fallnex Industries (Pty) Ltd is not responsible for the quality, safety, or legality of items listed by users.',
      'Fallnex Industries (Pty) Ltd is not liable for any damages arising from transactions between users.',
      'We do not guarantee uninterrupted access to the platform and are not liable for downtime.',
      'Users are responsible for verifying items before completing in-person exchanges.',
      'Our total liability to you for any claim arising from the use of Nexora Market shall not exceed the value of the transaction giving rise to the claim.',
    ],
  },
  {
    icon: <Ban className="h-5 w-5 text-primary" />,
    title: 'Prohibited Activities',
    content: [
      'Creating fake accounts, impersonating others, or misrepresenting your identity.',
      'Using bots, scrapers, or automated tools to access or collect data from the platform.',
      'Circumventing platform fees by arranging off-platform payments after initial contact.',
      'Posting spam, unsolicited advertisements, or irrelevant content.',
      'Attempting to exploit vulnerabilities or compromise platform security.',
    ],
  },
  {
    icon: <Scale className="h-5 w-5 text-primary" />,
    title: 'Dispute Resolution & Governing Law',
    content: [
      'These terms are governed by the laws of the Republic of South Africa.',
      'Any disputes shall first be addressed through our internal resolution process within 7 days of the transaction.',
      'Disputes must be raised through the platform. Fallnex Industries (Pty) Ltd will mediate in good faith using chat logs, delivery evidence, and QR confirmation records.',
      'Disputes must be raised through the platform. Fallnex Industries (Pty) Ltd will mediate in good faith using chat logs, delivery evidence, and QR confirmation records.',
      'If a dispute cannot be resolved internally, it may be referred to mediation or arbitration in accordance with South African law.',
      'The Consumer Protection Act (CPA) and the Electronic Communications and Transactions Act (ECTA) apply where relevant.',
      'These terms were last updated on 9 September 2026.',
    ],
  },
];

const TermsOfService = () => (
  <div className="min-h-screen bg-background">
    <SEO title="Terms of Service — Nexora Market" description="Read the Terms of Service governing your use of Nexora Market, the student marketplace at the University of the Free State." path="/terms" />
    <Navbar />
    <main className="container mx-auto px-4 py-10 max-w-3xl">
      <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.4 }}>
        <div className="mb-8">
          <div className="flex items-center gap-3 mb-3">
            <Scale className="h-7 w-7 text-primary" />
            <h1 className="font-heading text-3xl font-extrabold text-foreground">Terms of Service</h1>
          </div>
          <p className="text-muted-foreground leading-relaxed">
            These terms govern your use of Nexora Market, operated by Fallnex Industries (Pty) Ltd. Please read them carefully before using the platform.
            These terms govern your use of Nexora Market, operated by Fallnex Industries (Pty) Ltd. Please read them carefully before using the platform.
          </p>
        </div>

        <div className="space-y-6">
          {sections.map((section, i) => (
            <motion.section
              key={section.title}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.3, delay: i * 0.05 }}
              className="rounded-2xl border border-border bg-card p-6"
            >
              <div className="flex items-center gap-3 mb-4">
                {section.icon}
                <h2 className="font-heading text-lg font-bold text-foreground">{section.title}</h2>
              </div>
              <ul className="space-y-2.5">
                {section.content.map((item, j) => (
                  <li key={j} className="flex items-start gap-2.5 text-sm text-muted-foreground leading-relaxed">
                    <span className="mt-1.5 h-1.5 w-1.5 rounded-full bg-primary/60 shrink-0" />
                    {item}
                  </li>
                ))}
              </ul>
            </motion.section>
          ))}
        </div>
      </motion.div>
    </main>
    <Footer />
  </div>
);

export default TermsOfService;
