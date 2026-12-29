import { useEffect, useState, useRef, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import {
  User, Bell, Shield, Lock, CreditCard, ShoppingBag, Heart, Palette, HelpCircle, UserX,
  ChevronDown, Save, Loader2, Camera, Phone, FileText, Eye, EyeOff, MessageCircle,
  MapPin, Ruler, Tag, Sun, Moon, Monitor, LogOut, Trash2, AlertTriangle,
  Star, Clock, Gift, Users, Ban, Flag, Mail, ExternalLink
} from 'lucide-react';
import Navbar from '@/components/layout/Navbar';
import Footer from '@/components/layout/Footer';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';
import { toast } from '@/hooks/use-toast';
import { useSettings } from '@/hooks/useSettings';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { Separator } from '@/components/ui/separator';
import { Badge } from '@/components/ui/badge';
import { useTheme } from 'next-themes';
import type { LucideIcon } from 'lucide-react';

// ─── Collapsible Section ───
const Section = ({ icon: Icon, title, children, defaultOpen = false }: {
  icon: LucideIcon; title: string; children: React.ReactNode; defaultOpen?: boolean;
}) => {
  const [open, setOpen] = useState(defaultOpen);
  return (
    <div className="rounded-2xl border border-border bg-card overflow-hidden">
      <button
        onClick={() => setOpen(!open)}
        className="flex w-full items-center justify-between px-5 py-4 text-left hover:bg-accent/50 transition-colors"
      >
        <div className="flex items-center gap-3">
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-primary/10">
            <Icon className="h-4.5 w-4.5 text-primary" />
          </div>
          <span className="font-heading text-base font-semibold text-foreground">{title}</span>
        </div>
        <motion.div animate={{ rotate: open ? 180 : 0 }} transition={{ duration: 0.2 }}>
          <ChevronDown className="h-4 w-4 text-muted-foreground" />
        </motion.div>
      </button>
      <AnimatePresence initial={false}>
        {open && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: 'auto', opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.25 }}
            className="overflow-hidden"
          >
            <div className="px-5 pb-5 pt-1 space-y-4">{children}</div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};

// ─── Toggle Row ───
const ToggleRow = ({ icon: Icon, label, description, checked, onCheckedChange }: {
  icon?: LucideIcon; label: string; description?: string; checked: boolean; onCheckedChange: (v: boolean) => void;
}) => (
  <div className="flex items-center justify-between gap-3 py-2">
    <div className="flex items-center gap-3 flex-1 min-w-0">
      {Icon && <Icon className="h-4 w-4 text-muted-foreground shrink-0" />}
      <div className="min-w-0">
        <p className="text-sm font-medium text-foreground">{label}</p>
        {description && <p className="text-xs text-muted-foreground truncate">{description}</p>}
      </div>
    </div>
    <Switch checked={checked} onCheckedChange={onCheckedChange} />
  </div>
);

const CATEGORIES = [
  { id: 'phones', label: 'Phones' },
  { id: 'clothing', label: 'Clothing' },
  { id: 'electronics', label: 'Electronics' },
  { id: 'textbooks', label: 'Textbooks' },
  { id: 'services', label: 'Services' },
  { id: 'hair', label: 'Hair & Beauty' },
  { id: 'home', label: 'Home & Living' },
  { id: 'gadgets', label: 'Gadgets' },
];

const DISTANCES = [
  { value: 'campus_only', label: 'Campus Only' },
  { value: '1km', label: '1 km' },
  { value: '5km', label: '5 km' },
  { value: '10km', label: '10 km' },
];

const Settings = () => {
  const { user, loading: authLoading, profile, signOut } = useAuth();
  const navigate = useNavigate();
  const { settings, loading: settingsLoading, updateSetting, updateMultiple } = useSettings();
  const { theme, setTheme } = useTheme();
  const fileInputRef = useRef<HTMLInputElement>(null);
  const userId = user?.id;

  // Profile state from profiles table
  const [fullName, setFullName] = useState('');
  const [businessName, setBusinessName] = useState('');
  const [email, setEmail] = useState('');
  const [university, setUniversity] = useState('');
  const [savingProfile, setSavingProfile] = useState(false);

  // Password change
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [changingPassword, setChangingPassword] = useState(false);

  // Delete account
  const [deleteConfirm, setDeleteConfirm] = useState('');

  // Avatar upload
  const [uploadingAvatar, setUploadingAvatar] = useState(false);
  const [avatarDisplayUrl, setAvatarDisplayUrl] = useState<string | null>(null);
  const [totpEnabled, setTotpEnabled] = useState(false);
  const [totpFactorId, setTotpFactorId] = useState<string | null>(null);
  const [totpEnrollment, setTotpEnrollment] = useState<{ factorId: string; qrCode: string; secret: string } | null>(null);
  const [totpAction, setTotpAction] = useState<'enable' | 'disable' | null>(null);
  const [totpCode, setTotpCode] = useState('');
  const [totpBusy, setTotpBusy] = useState(false);
  const [totpError, setTotpError] = useState('');

  const refreshTotpStatus = useCallback(async () => {
    if (!userId) return false;
    const [{ data: factors, error: factorsError }, { data: security, error: securityError }] = await Promise.all([
      supabase.auth.mfa.listFactors(),
      supabase.from('account_security').select('require_mfa').eq('user_id', userId).maybeSingle(),
    ]);
    if (factorsError) throw factorsError;
    if (securityError) throw securityError;
    const factor = factors.totp.find(item => item.status === 'verified');
    const required = Boolean(factor);
    if ((security?.require_mfa ?? false) !== required) {
      const { error: enforcementError } = await supabase.rpc('set_mfa_enforced', { _required: required });
      if (enforcementError) throw enforcementError;
    }
    setTotpEnabled(Boolean(factor));
    setTotpFactorId(factor?.id ?? null);
    return required;
  }, [userId]);

  // Generate a short-lived signed URL for avatar display
  useEffect(() => {
    if (!settings.avatar_url || settings.avatar_url.startsWith('http')) {
      // Legacy signed URL or empty — use as-is
      setAvatarDisplayUrl(settings.avatar_url || null);
      return;
    }
    const getSignedUrl = async () => {
      const { data } = await supabase.storage.from('avatars').createSignedUrl(settings.avatar_url, 60 * 60); // 1 hour
      if (data?.signedUrl) setAvatarDisplayUrl(data.signedUrl);
    };
    getSignedUrl();
  }, [settings.avatar_url]);

  useEffect(() => {
    if (!authLoading && !user) navigate('/login');
  }, [user, authLoading, navigate]);

  useEffect(() => {
    if (!userId) return;
    refreshTotpStatus().catch(error => {
      console.error('Could not load authenticator status:', error);
      toast({ title: 'Security settings unavailable', description: 'Could not check authenticator status.', variant: 'destructive' });
    });
  }, [userId, refreshTotpStatus]);

  useEffect(() => {
    if (profile) {
      setFullName(profile.full_name);
      setBusinessName(profile.business_name || '');
      setUniversity(profile.university);
    }
    if (user) setEmail(user.email || '');
  }, [profile, user]);

  // Sync theme with settings
  useEffect(() => {
    if (!settingsLoading && settings.theme_preference) {
      setTheme(settings.theme_preference);
    }
  }, [settingsLoading, settings.theme_preference, setTheme]);

  const handleSaveProfile = async () => {
    if (!user) return;
    setSavingProfile(true);
    const { error } = await supabase
      .from('profiles')
      .update({ full_name: fullName, business_name: businessName, university })
      .eq('id', user.id);

    // Keep public seller_name on listings in sync with the seller's display name
    if (!error && profile?.role === 'seller') {
      const publicName = businessName.trim() || fullName;
      await supabase.from('products').update({ seller_name: publicName }).eq('seller_id', user.id);
    }

    setSavingProfile(false);
    if (error) {
      toast({ title: 'Error', description: 'Failed to update profile.', variant: 'destructive' });
    } else {
      toast({ title: '✅ Profile updated', description: 'Your changes have been saved.' });
    }
  };

  const handleAvatarUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !user) return;
    if (file.size > 2 * 1024 * 1024) {
      toast({ title: 'File too large', description: 'Max 2MB allowed.', variant: 'destructive' });
      return;
    }
    setUploadingAvatar(true);
    const ext = file.name.split('.').pop();
    const path = `${user.id}/avatar.${ext}`;
    const { error: uploadError } = await supabase.storage.from('avatars').upload(path, file, { upsert: true });
    if (uploadError) {
      console.error('Upload error:', uploadError);
      toast({ title: 'Upload failed', description: 'Could not upload your avatar. Please try again.', variant: 'destructive' });
      setUploadingAvatar(false);
      return;
    }
    // Store the file path, not a signed URL — signed URLs are generated on demand
    await updateSetting('avatar_url', path);
    setUploadingAvatar(false);
    toast({ title: '📸 Avatar updated!' });
  };

  const handleChangePassword = async () => {
    if (newPassword.length < 6) {
      toast({ title: 'Error', description: 'Password must be at least 6 characters.', variant: 'destructive' });
      return;
    }
    if (newPassword !== confirmPassword) {
      toast({ title: 'Error', description: 'Passwords do not match.', variant: 'destructive' });
      return;
    }
    setChangingPassword(true);
    const { error } = await supabase.auth.updateUser({ password: newPassword });
    setChangingPassword(false);
    if (error) {
      console.error('Password change error:', error);
      toast({ title: 'Error', description: 'Could not update your password. Please try again.', variant: 'destructive' });
    } else {
      toast({ title: '🔒 Password changed!' });
      setNewPassword('');
      setConfirmPassword('');
    }
  };

  const handleStartTotpSetup = async () => {
    setTotpBusy(true);
    setTotpError('');
    try {
      const { data, error } = await supabase.auth.mfa.enroll({
        factorType: 'totp',
        friendlyName: 'Nexora Market',
      });
      if (error) throw error;
      setTotpEnrollment({
        factorId: data.id,
        qrCode: data.totp.qr_code,
        secret: data.totp.secret,
      });
      setTotpCode('');
      setTotpAction('enable');
    } catch (error) {
      console.error('Could not enroll authenticator:', error);
      setTotpError('Could not start authenticator setup. Please try again.');
    } finally {
      setTotpBusy(false);
    }
  };

  const handleVerifyTotpSetup = async () => {
    if (!totpEnrollment) return;
    setTotpBusy(true);
    setTotpError('');
    try {
      const { data: challenge, error: challengeError } = await supabase.auth.mfa.challenge({
        factorId: totpEnrollment.factorId,
      });
      if (challengeError) throw challengeError;

      const { error: verifyError } = await supabase.auth.mfa.verify({
        factorId: totpEnrollment.factorId,
        challengeId: challenge.id,
        code: totpCode.trim(),
      });
      if (verifyError) throw verifyError;

      setTotpEnrollment(null);
      setTotpAction(null);
      setTotpCode('');
      await refreshTotpStatus();
      toast({ title: 'Two-factor authentication enabled' });
    } catch (error) {
      console.error('Could not verify authenticator:', error);
      setTotpError('That code was not accepted. Check your authenticator and try again.');
    } finally {
      setTotpBusy(false);
    }
  };

  const handleDisableTotp = async () => {
    if (!totpFactorId) return;
    setTotpBusy(true);
    setTotpError('');
    try {
      const { data: challenge, error: challengeError } = await supabase.auth.mfa.challenge({
        factorId: totpFactorId,
      });
      if (challengeError) throw challengeError;

      const { error: verifyError } = await supabase.auth.mfa.verify({
        factorId: totpFactorId,
        challengeId: challenge.id,
        code: totpCode.trim(),
      });
      if (verifyError) throw verifyError;

      const { error: unenrollError } = await supabase.auth.mfa.unenroll({ factorId: totpFactorId });
      if (unenrollError) throw unenrollError;

      setTotpAction(null);
      setTotpCode('');
      const stillEnabled = await refreshTotpStatus();
      toast({
        title: stillEnabled ? 'Authenticator removed' : 'Two-factor authentication disabled',
        description: stillEnabled ? 'Another verified authenticator remains enabled.' : undefined,
      });
    } catch (error) {
      console.error('Could not disable authenticator:', error);
      setTotpError('That code was not accepted or the authenticator could not be removed.');
    } finally {
      setTotpBusy(false);
    }
  };

  const handleThemeChange = (value: string) => {
    setTheme(value);
    updateSetting('theme_preference', value);
  };

  const toggleCategory = (catId: string) => {
    const current = settings.preferred_categories || [];
    const updated = current.includes(catId) ? current.filter(c => c !== catId) : [...current, catId];
    updateSetting('preferred_categories', updated);
  };

  const handleSignOut = async () => {
    await signOut();
    navigate('/');
  };

  const handleDeactivate = () => {
    toast({ title: 'Account deactivated', description: 'Your account has been hidden from the marketplace.' });
  };

  const handleDeleteAccount = async () => {
    if (deleteConfirm !== 'DELETE') {
      toast({ title: 'Confirmation required', description: 'Type DELETE to confirm.', variant: 'destructive' });
      return;
    }
    toast({ title: '⚠️ Account deletion requested', description: 'Please contact support to complete this process.' });
  };

  if (authLoading || settingsLoading) {
    return (
      <div className="min-h-screen bg-background">
        <Navbar />
        <div className="flex items-center justify-center py-32">
          <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background">
      <Navbar />
      <div className="container mx-auto max-w-2xl px-4 py-6 pb-20">
        <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }}>
          <h1 className="font-heading text-2xl font-bold mb-1">Settings</h1>
          <p className="text-sm text-muted-foreground mb-6">Manage your Nexora account</p>

          <div className="space-y-3">
            {/* ══════ 1. PROFILE ══════ */}
            <Section icon={User} title="Profile" defaultOpen>
              <div className="flex items-center gap-4 mb-4">
                <div className="relative group">
                  <div className="h-16 w-16 rounded-full bg-secondary flex items-center justify-center overflow-hidden border-2 border-border">
                    {avatarDisplayUrl ? (
                      <img src={avatarDisplayUrl} alt="Avatar" className="h-full w-full object-cover" />
                    ) : (
                      <User className="h-7 w-7 text-muted-foreground" />
                    )}
                  </div>
                  <button
                    onClick={() => fileInputRef.current?.click()}
                    className="absolute -bottom-1 -right-1 h-7 w-7 rounded-full gradient-primary flex items-center justify-center shadow-lg"
                    disabled={uploadingAvatar}
                  >
                    {uploadingAvatar ? <Loader2 className="h-3 w-3 animate-spin text-primary-foreground" /> : <Camera className="h-3 w-3 text-primary-foreground" />}
                  </button>
                  <input ref={fileInputRef} type="file" accept="image/*" className="hidden" onChange={handleAvatarUpload} />
                </div>
              <div>
                <p className="font-heading font-semibold text-foreground">
                  {profile?.role === 'seller' && businessName ? businessName : (fullName || 'Your Name')}
                </p>
                <p className="text-xs text-muted-foreground">{email}</p>
              </div>
            </div>

            <div className="space-y-3">
              {profile?.role === 'seller' && (
                <div className="space-y-1.5">
                  <Label htmlFor="business" className="text-xs flex items-center gap-2">
                    Business Name
                    <Badge variant="secondary" className="text-[10px] px-1.5 py-0">Public</Badge>
                  </Label>
                  <Input id="business" value={businessName} onChange={e => setBusinessName(e.target.value)} placeholder="e.g. Fatis and Monis" />
                  <p className="text-[11px] text-muted-foreground">Buyers see this name on your listings instead of your real name.</p>
                </div>
              )}
              <div className="space-y-1.5">
                <Label htmlFor="name" className="text-xs flex items-center gap-2">
                  Full Name
                  <Badge variant="outline" className="text-[10px] px-1.5 py-0">Private</Badge>
                </Label>
                <Input id="name" value={fullName} onChange={e => setFullName(e.target.value)} placeholder="Your full name" />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="email" className="text-xs">Email</Label>
                <Input id="email" value={email} disabled className="opacity-60" />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="bio" className="text-xs">Bio <span className="text-muted-foreground">({settings.bio.length}/160)</span></Label>
                <Textarea
                  id="bio"
                  value={settings.bio}
                  onChange={e => { if (e.target.value.length <= 160) updateSetting('bio', e.target.value); }}
                  placeholder="Tell buyers about yourself..."
                  className="resize-none h-20"
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="phone" className="text-xs">Phone Number</Label>
                <Input id="phone" value={settings.phone_number} onChange={e => updateSetting('phone_number', e.target.value)} placeholder="+27 ..." />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="uni" className="text-xs">University</Label>
                <Input id="uni" value={university} onChange={e => setUniversity(e.target.value)} placeholder="e.g. University of the Free State" />
              </div>
              <Button onClick={handleSaveProfile} disabled={savingProfile} className="w-full gradient-primary text-primary-foreground font-bold">
                {savingProfile ? <Loader2 className="h-4 w-4 animate-spin mr-2" /> : <Save className="h-4 w-4 mr-2" />}
                Save Profile
              </Button>
            </div>
          </Section>

            {/* ══════ 2. NOTIFICATIONS ══════ */}
            <Section icon={Bell} title="Notifications">
              <ToggleRow icon={MessageCircle} label="New Messages" description="When someone sends you a message" checked={settings.notification_messages} onCheckedChange={v => updateSetting('notification_messages', v)} />
              <Separator />
              <ToggleRow icon={ShoppingBag} label="Order Status Updates" description="Confirmed, cancelled, completed, disputed" checked={settings.notification_orders} onCheckedChange={v => updateSetting('notification_orders', v)} />
              <Separator />
              <ToggleRow icon={CreditCard} label="Item Sold" description="When a buyer purchases your product" checked={settings.notification_item_sold} onCheckedChange={v => updateSetting('notification_item_sold', v)} />
              <Separator />
              <ToggleRow icon={Tag} label="Price Drop Alerts" description="Items you viewed or saved drop in price" checked={settings.notification_price_drops} onCheckedChange={v => updateSetting('notification_price_drops', v)} />
              <Separator />
              <ToggleRow icon={ShoppingBag} label="New Listings" description="New items in your preferred categories" checked={settings.notification_new_listings} onCheckedChange={v => updateSetting('notification_new_listings', v)} />
              <Separator />
              <ToggleRow icon={Star} label="Reviews & Ratings" description="When you receive a new review" checked={settings.notification_reviews} onCheckedChange={v => updateSetting('notification_reviews', v)} />
              <Separator />
              <ToggleRow icon={Clock} label="Meetup Reminders" description="Before in-person item exchange" checked={settings.notification_meetup_reminders} onCheckedChange={v => updateSetting('notification_meetup_reminders', v)} />
              <Separator />
              <ToggleRow icon={Gift} label="Promotions & Deals" description="Special offers and marketplace deals" checked={settings.notification_promotions} onCheckedChange={v => updateSetting('notification_promotions', v)} />
            </Section>

            {/* ══════ 3. PRIVACY ══════ */}
            <Section icon={Eye} title="Privacy">
              <ToggleRow icon={Users} label="Show Profile Publicly" description="Others can see your profile" checked={settings.show_profile_public} onCheckedChange={v => updateSetting('show_profile_public', v)} />
              <Separator />
              <ToggleRow icon={MessageCircle} label="Allow Messages" description="Let other users message you" checked={settings.allow_messages} onCheckedChange={v => updateSetting('allow_messages', v)} />
              <Separator />
              <ToggleRow icon={Eye} label="Show Online Status" description="Others see when you're active" checked={settings.show_online_status} onCheckedChange={v => updateSetting('show_online_status', v)} />
              <Separator />
              <ToggleRow icon={ShoppingBag} label="Show Sold Items" description="Display sold items on your profile" checked={settings.show_sold_items} onCheckedChange={v => updateSetting('show_sold_items', v)} />
              <Separator className="my-3" />
              <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-2">Safety</p>
              <div className="space-y-2">
                <Button variant="outline" className="w-full justify-start gap-2 text-sm">
                  <Ban className="h-4 w-4" /> Block a User
                </Button>
                <Button variant="outline" className="w-full justify-start gap-2 text-sm">
                  <Users className="h-4 w-4" /> View Blocked Users
                </Button>
                <Button variant="outline" className="w-full justify-start gap-2 text-sm">
                  <Flag className="h-4 w-4" /> Report a User
                </Button>
              </div>
            </Section>

            {/* ══════ 4. SECURITY ══════ */}
            <Section icon={Lock} title="Security">
              <div className="space-y-3">
                <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">Change Password</p>
                <Input type="password" placeholder="New password" value={newPassword} onChange={e => setNewPassword(e.target.value)} />
                <Input type="password" placeholder="Confirm password" value={confirmPassword} onChange={e => setConfirmPassword(e.target.value)} />
                <Button onClick={handleChangePassword} disabled={changingPassword} className="w-full" variant="outline">
                  {changingPassword ? <Loader2 className="h-4 w-4 animate-spin mr-2" /> : <Lock className="h-4 w-4 mr-2" />}
                  Update Password
                </Button>
              </div>
              <Separator className="my-3" />
              <div className="space-y-3 rounded-xl border border-border p-4">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <p className="text-sm font-medium">Authenticator app</p>
                    <p className="text-xs text-muted-foreground">
                      {totpEnabled ? 'Two-factor sign-in is enabled.' : 'Require a time-based code when signing in.'}
                    </p>
                  </div>
                  <Badge variant={totpEnabled ? 'default' : 'secondary'}>{totpEnabled ? 'Enabled' : 'Off'}</Badge>
                </div>
                {!totpAction && (
                  <Button
                    variant="outline"
                    className="w-full"
                    disabled={totpBusy}
                    onClick={totpEnabled
                      ? () => { setTotpAction('disable'); setTotpCode(''); setTotpError(''); }
                      : handleStartTotpSetup}
                  >
                    {totpBusy ? <Loader2 className="h-4 w-4 animate-spin mr-2" /> : <Shield className="h-4 w-4 mr-2" />}
                    {totpEnabled ? 'Turn off 2FA' : 'Set up authenticator app'}
                  </Button>
                )}
                {totpEnrollment && (
                  <div className="space-y-3">
                    <p className="text-xs text-muted-foreground">Scan this QR code with your authenticator app, then enter its current 6-digit code.</p>
                    <img src={totpEnrollment.qrCode} alt="Authenticator setup QR code" className="mx-auto h-40 w-40 rounded-lg bg-white p-2" />
                    <p className="text-xs text-muted-foreground">Can’t scan it? Enter this setup key manually:</p>
                    <code className="block break-all rounded bg-muted p-2 text-xs">{totpEnrollment.secret}</code>
                  </div>
                )}
                {totpAction && (
                  <div className="space-y-3">
                    {totpAction === 'disable' && (
                      <p className="text-xs text-muted-foreground">Verify your authenticator code before turning off 2FA.</p>
                    )}
                    <Input
                      type="text"
                      inputMode="numeric"
                      autoComplete="one-time-code"
                      pattern="[0-9]{6}"
                      maxLength={6}
                      aria-label="Authenticator code"
                      placeholder="6-digit code"
                      value={totpCode}
                      onChange={e => setTotpCode(e.target.value.replace(/\D/g, '').slice(0, 6))}
                    />
                    {totpError && <p role="alert" className="text-xs text-destructive">{totpError}</p>}
                    <div className="flex gap-2">
                      <Button
                        className="flex-1"
                        disabled={totpBusy || totpCode.length !== 6}
                        onClick={totpAction === 'enable' ? handleVerifyTotpSetup : handleDisableTotp}
                      >
                        {totpBusy && <Loader2 className="h-4 w-4 animate-spin mr-2" />}
                        {totpAction === 'enable' ? 'Verify and enable' : 'Verify and turn off'}
                      </Button>
                      <Button
                        variant="outline"
                        disabled={totpBusy}
                        onClick={() => {
                          setTotpAction(null);
                          setTotpEnrollment(null);
                          setTotpCode('');
                          setTotpError('');
                        }}
                      >
                        Cancel
                      </Button>
                    </div>
                  </div>
                )}
                {!totpAction && totpError && <p role="alert" className="text-xs text-destructive">{totpError}</p>}
              </div>
              <Separator className="my-3" />
              <Button variant="outline" className="w-full justify-start gap-2 text-sm">
                <Clock className="h-4 w-4" /> View Login Activity
              </Button>
              <Button variant="outline" className="w-full justify-start gap-2 text-sm mt-2">
                <LogOut className="h-4 w-4" /> Log Out Other Devices
              </Button>
            </Section>

            {/* ══════ 5. PAYMENTS ══════ */}
            <Section icon={CreditCard} title="Payments">
              <div className="space-y-2">
                <Button variant="outline" className="w-full justify-start gap-2 text-sm">
                  <CreditCard className="h-4 w-4" /> Add Payment Method
                </Button>
                <Button variant="outline" className="w-full justify-start gap-2 text-sm" onClick={() => navigate('/orders')}>
                  <FileText className="h-4 w-4" /> View Transaction History
                </Button>
                <Button variant="outline" className="w-full justify-start gap-2 text-sm">
                  <CreditCard className="h-4 w-4" /> Set Withdrawal Method
                </Button>
              </div>
              <Separator className="my-3" />
              <div className="rounded-xl bg-accent/50 p-4">
                <div className="flex items-center gap-2 mb-1">
                  <Shield className="h-4 w-4 text-primary" />
                  <span className="text-sm font-semibold text-foreground">Escrow Protection</span>
                </div>
                <p className="text-xs text-muted-foreground">All payments are held securely until the buyer confirms receipt of the item.</p>
              </div>
            </Section>

            {/* ══════ 6. MARKETPLACE PREFERENCES ══════ */}
            <Section icon={ShoppingBag} title="Marketplace Preferences">
              <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-2">Preferred Categories</p>
              <div className="flex flex-wrap gap-2 mb-4">
                {CATEGORIES.map(cat => (
                  <button
                    key={cat.id}
                    onClick={() => toggleCategory(cat.id)}
                    className={`rounded-xl px-3.5 py-2 text-sm font-medium transition-all flex items-center gap-1.5 ${
                      (settings.preferred_categories || []).includes(cat.id)
                        ? 'gradient-primary text-primary-foreground shadow-glow-primary'
                        : 'bg-secondary text-secondary-foreground hover:bg-secondary/80'
                    }`}
                  >
                    {cat.label}
                  </button>
                ))}
              </div>

              <Separator className="my-3" />
              <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-2">Price Alert Range</p>
              <div className="flex gap-3">
                <div className="flex-1 space-y-1">
                  <Label className="text-xs">Min (ZAR)</Label>
                  <Input type="number" value={settings.price_alert_min} onChange={e => updateSetting('price_alert_min', Number(e.target.value))} />
                </div>
                <div className="flex-1 space-y-1">
                  <Label className="text-xs">Max (ZAR)</Label>
                  <Input type="number" value={settings.price_alert_max} onChange={e => updateSetting('price_alert_max', Number(e.target.value))} />
                </div>
              </div>

              <Separator className="my-3" />
              <div className="space-y-1.5">
                <Label className="text-xs">Campus Location</Label>
                <Input value={settings.campus_location} onChange={e => updateSetting('campus_location', e.target.value)} placeholder="e.g. University of the Free State" />
              </div>

              <Separator className="my-3" />
              <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-2">Distance Filter</p>
              <div className="flex flex-wrap gap-2">
                {DISTANCES.map(d => (
                  <button
                    key={d.value}
                    onClick={() => updateSetting('distance_filter', d.value)}
                    className={`rounded-xl px-4 py-2 text-sm font-medium transition-all ${
                      settings.distance_filter === d.value
                        ? 'gradient-primary text-primary-foreground shadow-glow-primary'
                        : 'bg-secondary text-secondary-foreground hover:bg-secondary/80'
                    }`}
                  >
                    {d.label}
                  </button>
                ))}
              </div>
            </Section>

            {/* ══════ 7. SAVED ITEMS ══════ */}
            <Section icon={Heart} title="Saved Items">
              <div className="space-y-2">
                <Button variant="outline" className="w-full justify-start gap-2 text-sm" onClick={() => navigate('/wishlist')}>
                  <Heart className="h-4 w-4" /> View Wishlist
                </Button>
                <ToggleRow icon={Tag} label="Price Drop Alerts" description="Get notified when saved items drop in price" checked={settings.notification_price_drops} onCheckedChange={v => updateSetting('notification_price_drops', v)} />
              </div>
            </Section>

            {/* ══════ 8. APPEARANCE ══════ */}
            <Section icon={Palette} title="Appearance">
              <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-2">Theme</p>
              <div className="flex gap-2">
                {[
                  { value: 'light', label: 'Light', icon: Sun },
                  { value: 'dark', label: 'Dark', icon: Moon },
                  { value: 'system', label: 'System', icon: Monitor },
                ].map(t => (
                  <button
                    key={t.value}
                    onClick={() => handleThemeChange(t.value)}
                    className={`flex-1 flex flex-col items-center gap-2 rounded-xl py-3 text-sm font-medium transition-all ${
                      (theme || settings.theme_preference) === t.value
                        ? 'gradient-primary text-primary-foreground shadow-glow-primary'
                        : 'bg-secondary text-secondary-foreground hover:bg-secondary/80'
                    }`}
                  >
                    <t.icon className="h-5 w-5" />
                    {t.label}
                  </button>
                ))}
              </div>

              <Separator className="my-3" />
              <div className="space-y-1.5">
                <Label className="text-xs">Language</Label>
                <div className="flex gap-2">
                  {[
                    { value: 'en', label: '🇬🇧 English' },
                    { value: 'af', label: '🇿🇦 Afrikaans' },
                    { value: 'zu', label: '🇿🇦 isiZulu' },
                  ].map(l => (
                    <button
                      key={l.value}
                      onClick={() => updateSetting('language', l.value)}
                      className={`flex-1 rounded-xl py-2.5 text-sm font-medium transition-all ${
                        settings.language === l.value
                          ? 'gradient-primary text-primary-foreground shadow-glow-primary'
                          : 'bg-secondary text-secondary-foreground hover:bg-secondary/80'
                      }`}
                    >
                      {l.label}
                    </button>
                  ))}
                </div>
              </div>
            </Section>

            {/* ══════ 9. HELP & SUPPORT ══════ */}
            <Section icon={HelpCircle} title="Help & Support">
              <div className="space-y-2">
                <Button variant="outline" className="w-full justify-start gap-2 text-sm">
                  <HelpCircle className="h-4 w-4" /> Frequently Asked Questions
                </Button>
                <Button variant="outline" className="w-full justify-start gap-2 text-sm">
                  <Flag className="h-4 w-4" /> Report a Problem
                </Button>
                <Button variant="outline" className="w-full justify-start gap-2 text-sm">
                  <Mail className="h-4 w-4" /> Contact Support
                </Button>
                <Button variant="outline" className="w-full justify-start gap-2 text-sm">
                  <Shield className="h-4 w-4" /> Safety Tips
                </Button>
                <Button variant="outline" className="w-full justify-start gap-2 text-sm">
                  <FileText className="h-4 w-4" /> Community Guidelines
                </Button>
              </div>
            </Section>

            {/* ══════ 10. ACCOUNT ══════ */}
            <Section icon={UserX} title="Account">
              <Button onClick={handleSignOut} variant="outline" className="w-full justify-start gap-2 text-sm">
                <LogOut className="h-4 w-4" /> Log Out
              </Button>
              <Separator className="my-3" />
              <Button onClick={handleDeactivate} variant="outline" className="w-full justify-start gap-2 text-sm text-warm">
                <EyeOff className="h-4 w-4" /> Deactivate Account
              </Button>
              <Separator className="my-3" />
              <div className="rounded-xl border border-destructive/30 bg-destructive/5 p-4 space-y-3">
                <div className="flex items-center gap-2">
                  <AlertTriangle className="h-4 w-4 text-destructive" />
                  <span className="text-sm font-semibold text-destructive">Delete Account</span>
                </div>
                <p className="text-xs text-muted-foreground">This action is permanent and cannot be undone. All your data will be removed.</p>
                <Input
                  placeholder='Type "DELETE" to confirm'
                  value={deleteConfirm}
                  onChange={e => setDeleteConfirm(e.target.value)}
                />
                <Button onClick={handleDeleteAccount} variant="destructive" className="w-full" disabled={deleteConfirm !== 'DELETE'}>
                  <Trash2 className="h-4 w-4 mr-2" /> Permanently Delete Account
                </Button>
              </div>
            </Section>
          </div>
        </motion.div>
      </div>
      <Footer />
    </div>
  );
};

export default Settings;
