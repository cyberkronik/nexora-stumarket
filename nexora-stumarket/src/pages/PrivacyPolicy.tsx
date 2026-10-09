import Navbar from '@/components/layout/Navbar';
import Footer from '@/components/layout/Footer';
import SEO from '@/components/seo/SEO';
import { Shield, Eye, Lock, Database, UserCheck, Mail, Globe, FileText } from 'lucide-react';
import { motion } from 'framer-motion';

const sections = [
  {
    icon: <Database className="h-5 w-5 text-primary" />,
    title: 'Information We Collect',
    content: [
      'Account information: name, email address, phone number, university affiliation, and profile picture.',
      'Transaction data: purchase history, payment details, and order communications.',
      'Usage data: browsing activity, search queries, wishlist items, and interaction patterns.',
      'Device information: IP address, browser type, operating system, and device identifiers.',
      'Location data: campus location preferences and approximate location for marketplace filtering.',
    ],
  },
  {
    icon: <Eye className="h-5 w-5 text-primary" />,
    title: 'How We Use Your Information',
    content: [
      'To facilitate marketplace transactions between buyers and sellers.',
      'To personalize your experience with relevant listings, categories, and price alerts.',
      'To send notifications about orders, messages, and account activity based on your preferences.',
      'To improve platform safety through fraud detection and dispute resolution.',
      'To analyse usage trends and improve Nexora Market features and performance.',
    ],
  },
  {
    icon: <UserCheck className="h-5 w-5 text-primary" />,
    title: 'Information Sharing',
    content: [
      'With other users: your public profile, seller ratings, and listing details are visible to the Nexora community.',
      'With service providers: we use third-party services for payment processing, hosting, and analytics.',
      'For legal compliance: we may disclose information when required by law or to protect user safety.',
      'We never sell your personal information to third parties for marketing purposes.',
    ],
  },
  {
    icon: <Lock className="h-5 w-5 text-primary" />,
    title: 'Data Security',
    content: [
      'All data is encrypted in transit using TLS/SSL and at rest using industry-standard encryption.',
      'We implement access controls, regular security audits, and vulnerability testing.',
      'Two-factor authentication is available to add an extra layer of account protection.',
      'Payment information is processed through PCI-DSS compliant payment providers.',
    ],
  },
  {
    icon: <Shield className="h-5 w-5 text-primary" />,
    title: 'Your Rights & Controls',
    content: [
      'Access and download your personal data at any time from your account settings.',
      'Update or correct your information through your profile and settings pages.',
      'Control notification preferences, privacy visibility, and who can contact you.',
      'Request account deletion — this permanently removes your data from our systems.',
      'Block and report users who violate community guidelines.',
    ],
  },
  {
    icon: <Globe className="h-5 w-5 text-primary" />,
    title: 'Cookies & Tracking',
    content: [
      'We use essential cookies to keep you signed in and maintain your preferences.',
      'Analytics cookies help us understand how users interact with the platform.',
      'You can manage cookie preferences through your browser settings.',
      'We do not use third-party advertising trackers.',
    ],
  },
  {
    icon: <Mail className="h-5 w-5 text-primary" />,
    title: 'Contact Us',
    content: [
      'For privacy-related questions or requests, contact us at privacy@nexoramarket.co.za.',
      'You can also reach us through the Help & Support section in your Settings.',
      'We aim to respond to all privacy inquiries within 48 hours.',
    ],
  },
  {
    icon: <FileText className="h-5 w-5 text-primary" />,
    title: 'Policy Updates',
    content: [
      'We may update this policy from time to time to reflect changes in our practices or legal requirements.',
      'Significant changes will be communicated via in-app notification and email.',
      'Continued use of Nexora Market after changes constitutes acceptance of the updated policy.',
      'This policy was last updated on 8 March 2026.',
    ],
  },
];

const PrivacyPolicy = () => (
  <div className="min-h-screen bg-background">
    <SEO title="Privacy Policy — Nexora Market" description="Learn what data Nexora Market collects, how we use it, and the controls UFS students have over their personal information on our marketplace." path="/privacy" />
    <Navbar />
    <main className="container mx-auto px-4 py-10 max-w-3xl">
      <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.4 }}>
        <div className="mb-8">
          <div className="flex items-center gap-3 mb-3">
            <Shield className="h-7 w-7 text-primary" />
            <h1 className="font-heading text-3xl font-extrabold text-foreground">Privacy Policy</h1>
          </div>
          <p className="text-muted-foreground leading-relaxed">
            At Nexora Market, your privacy matters. This policy explains what data we collect, how we use it, and the controls you have over your information.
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

export default PrivacyPolicy;
