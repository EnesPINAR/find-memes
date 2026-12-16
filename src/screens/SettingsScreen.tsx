import React, { useEffect, useState } from 'react';
import {
  Alert,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
  useWindowDimensions,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import {
  ArrowLeft,
  Ban,
  Bell,
  Check,
  ChevronRight,
  Lock,
  LogOut,
  Mail,
  ShieldAlert,
  Trash2,
  User,
} from 'lucide-react-native';
import {
  CARTOON_COLORS,
  CARTOON_FONTS,
  CartoonButton,
  CartoonCard,
  CartoonCornerGloss,
} from '../components/cartoon/CartoonUI';
import { profileModalStyles } from '../components/profile/profileModalStyles';
import {
  SettingsBlockedSubPage,
  SettingsEulaSubPage,
  SettingsSafetySubPage,
} from '../components/profile/SettingsPrivacySubPages';
import { DeleteAccountModal } from '../components/DeleteAccountModal';
import {
  UserProfile,
  isAdminOrCeo,
  usersApi,
} from '../services/api';
import { syncPushTokenWithBackend } from '../services/pushNotifications';

export type SettingsSubPage =
  | 'root'
  | 'account'
  | 'password'
  | 'notifications'
  | 'blocked'
  | 'safety'
  | 'eula';

const PAGE_TITLES: Record<SettingsSubPage, string> = {
  root: 'Ayarlar',
  account: 'Hesap Bilgileri',
  password: 'Şifre ve Güvenlik',
  notifications: 'Bildirimler',
  blocked: 'Engellenenler & Gizlenenler',
  safety: 'Güvenlik, EULA & İletişim',
  eula: 'Kullanım Koşulları (EULA)',
};

interface SettingsScreenProps {
  page?: SettingsSubPage;
  currentUser: UserProfile | null;
  onBack: () => void;
  onOpenSubPage: (nextPage: SettingsSubPage) => void;
  onUpdateUserProfile: (updated: UserProfile) => void;
  onLogout: () => void;
}

interface SettingsMenuRowProps {
  icon: React.ReactNode;
  iconBg: string;
  title: string;
  subtitle?: string;
  rightText?: string;
  rightBadgeColor?: string;
  danger?: boolean;
  isLast?: boolean;
  onPress: () => void;
}

const SettingsMenuRow: React.FC<SettingsMenuRowProps> = ({
  icon,
  iconBg,
  title,
  subtitle,
  rightText,
  rightBadgeColor,
  danger = false,
  isLast = false,
  onPress,
}) => (
  <Pressable
    onPress={onPress}
    style={({ pressed }) => [
      styles.menuRow,
      !isLast && styles.menuRowDivider,
      pressed && styles.menuRowPressed,
    ]}
  >
    <View style={[styles.menuIconCircle, { backgroundColor: iconBg }]}>
      {icon}
    </View>

    <View style={styles.menuTextCol}>
      <Text
        style={[styles.menuTitle, danger && styles.menuTitleDanger]}
        numberOfLines={1}
      >
        {title}
      </Text>
      {subtitle ? (
        <Text style={styles.menuSubtitle} numberOfLines={2}>
          {subtitle}
        </Text>
      ) : null}
    </View>

    <View style={styles.menuRightGroup}>
      {rightText ? (
        <View
          style={[
            styles.rightStatusBadge,
            { backgroundColor: rightBadgeColor || '#E2E8F0' },
          ]}
        >
          <Text style={styles.rightStatusBadgeText}>{rightText}</Text>
        </View>
      ) : null}
      <ChevronRight size={18} color="#475569" strokeWidth={2.6} />
    </View>
  </Pressable>
);

export const SettingsScreen: React.FC<SettingsScreenProps> = ({
  page = 'root',
  currentUser,
  onBack,
  onOpenSubPage,
  onUpdateUserProfile,
  onLogout,
}) => {
  const insets = useSafeAreaInsets();
  const { width: windowWidth } = useWindowDimensions();
  const topInset =
    Platform.OS === 'web' && windowWidth > 500 ? 48 : Math.max(insets.top, 20);

  const userNickname = currentUser?.username || 'kullanici';
  const isAdmin = isAdminOrCeo(currentUser?.role);

  const [emailAddress, setEmailAddress] = useState(currentUser?.email || '');
  const [notificationsEnabled, setNotificationsEnabled] = useState(
    currentUser?.notificationsEnabled ?? true
  );

  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmNewPassword, setConfirmNewPassword] = useState('');
  const [passwordError, setPasswordError] = useState<string | null>(null);
  const [passwordMessage, setPasswordMessage] = useState<string | null>(null);
  const [isUpdatingPassword, setIsUpdatingPassword] = useState(false);

  const [deleteAccountModalVisible, setDeleteAccountModalVisible] =
    useState(false);

  useEffect(() => {
    if (currentUser?.email !== undefined) {
      setEmailAddress(currentUser.email);
    }
    if (typeof currentUser?.notificationsEnabled === 'boolean') {
      setNotificationsEnabled(currentUser.notificationsEnabled);
    }
  }, [currentUser?.email, currentUser?.notificationsEnabled]);

  const handleToggleNotifications = () => {
    const nextVal = !notificationsEnabled;
    setNotificationsEnabled(nextVal);
    if (currentUser) {
      usersApi
        .updateProfile({ notificationsEnabled: nextVal })
        .then(async (updated) => {
          if (updated) {
            onUpdateUserProfile(updated);
          }
          const pushStatus = await syncPushTokenWithBackend(nextVal, true);
          if (nextVal && pushStatus === 'denied') {
            Alert.alert(
              'Bildirim İzni Gerekli',
              'Anlık bildirim alabilmek için lütfen cihaz ayarlarından NeydiO? uygulaması için bildirim iznini açın.'
            );
          }
        })
        .catch(() => {
          setNotificationsEnabled(!nextVal);
        });
    }
  };

  const handleUpdatePassword = async () => {
    if (isUpdatingPassword) return;
    setPasswordError(null);
    setPasswordMessage(null);

    if (!currentPassword.trim()) {
      setPasswordError('Lütfen mevcut şifrenizi girin.');
      return;
    }
    if (newPassword.trim().length < 6) {
      setPasswordError('Yeni şifreniz en az 6 karakter olmalıdır.');
      return;
    }
    if (newPassword !== confirmNewPassword) {
      setPasswordError('Yeni şifreler birbiriyle eşleşmiyor.');
      return;
    }

    setIsUpdatingPassword(true);
    try {
      await usersApi.changePassword(currentPassword, newPassword);
      setCurrentPassword('');
      setNewPassword('');
      setConfirmNewPassword('');
      setPasswordMessage('Şifreniz başarıyla güncellendi!');
    } catch (err: any) {
      setPasswordError(
        err?.message || 'Şifre güncellenemedi. Mevcut şifrenizi kontrol edin.'
      );
    } finally {
      setIsUpdatingPassword(false);
    }
  };

  return (
    <KeyboardAvoidingView
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      style={[styles.screenContainer, { paddingTop: topInset }]}
    >
      {/* Top Navigation Header */}
      <View style={styles.topBar}>
        <Pressable
          onPress={onBack}
          style={styles.backBtn}
          accessibilityLabel="Geri"
        >
          <CartoonCornerGloss size="sm" top={2.5} left={3} />
          <ArrowLeft size={20} color="#000000" strokeWidth={3} />
        </Pressable>

        <View style={styles.topBarTitleWrap}>
          <Text style={styles.topBarTitle} numberOfLines={1}>
            {PAGE_TITLES[page]}
          </Text>
          <Text style={styles.topBarSubtitle} numberOfLines={1}>
            @{userNickname}
          </Text>
        </View>

        <View style={styles.topBarSpacer} />
      </View>

      <ScrollView
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
      >
        {page === 'root' && (
          <>
            <Text style={styles.categoryHeader}>HESABIN</Text>
            <CartoonCard
              borderRadius={20}
              shadowOffset={4}
              bgColor="#FFFDF7"
              showGloss={false}
              style={styles.categoryCard}
              contentStyle={styles.categoryCardInner}
            >
              <SettingsMenuRow
                icon={<User size={18} color="#000000" strokeWidth={2.6} />}
                iconBg={CARTOON_COLORS.yellow}
                title="Hesap Bilgileri"
                subtitle="Kullanıcı adı, e-posta ve hesap yönetimi"
                onPress={() => onOpenSubPage('account')}
              />
              <SettingsMenuRow
                icon={<Lock size={18} color="#000000" strokeWidth={2.6} />}
                iconBg={CARTOON_COLORS.pastelPink}
                title="Şifre ve Güvenlik"
                subtitle="Hesap şifreni güncelle"
                isLast
                onPress={() => onOpenSubPage('password')}
              />
            </CartoonCard>

            <Text style={styles.categoryHeader}>TERCİHLER</Text>
            <CartoonCard
              borderRadius={20}
              shadowOffset={4}
              bgColor="#FFFDF7"
              showGloss={false}
              style={styles.categoryCard}
              contentStyle={styles.categoryCardInner}
            >
              <SettingsMenuRow
                icon={<Bell size={18} color="#000000" strokeWidth={2.6} />}
                iconBg={CARTOON_COLORS.green}
                title="Bildirimler"
                subtitle="Etiket ve onay bildirimleri"
                rightText={notificationsEnabled ? 'AÇIK' : 'KAPALI'}
                rightBadgeColor={
                  notificationsEnabled ? CARTOON_COLORS.green : '#E2E8F0'
                }
                isLast
                onPress={() => onOpenSubPage('notifications')}
              />
            </CartoonCard>

            <Text style={styles.categoryHeader}>GİZLİLİK VE DESTEK</Text>
            <CartoonCard
              borderRadius={20}
              shadowOffset={4}
              bgColor="#FFFDF7"
              showGloss={false}
              style={styles.categoryCard}
              contentStyle={styles.categoryCardInner}
            >
              <SettingsMenuRow
                icon={<Ban size={18} color="#991B1B" strokeWidth={2.6} />}
                iconBg="#FEE2E2"
                title="Engellenenler ve Gizlenenler"
                subtitle="Engellenen hesaplar ve gizlenen memeler"
                onPress={() => onOpenSubPage('blocked')}
              />
              <SettingsMenuRow
                icon={
                  <ShieldAlert size={18} color="#000000" strokeWidth={2.6} />
                }
                iconBg={CARTOON_COLORS.cyan}
                title="Güvenlik, EULA ve İletişim"
                subtitle="Topluluk kuralları, destek ve geri bildirim"
                isLast
                onPress={() => onOpenSubPage('safety')}
              />
            </CartoonCard>

            <Text style={styles.categoryHeader}>OTURUM</Text>
            <CartoonCard
              borderRadius={20}
              shadowOffset={4}
              bgColor="#FFFDF7"
              showGloss={false}
              style={styles.categoryCard}
              contentStyle={styles.categoryCardInner}
            >
              <SettingsMenuRow
                icon={<LogOut size={18} color="#991B1B" strokeWidth={2.6} />}
                iconBg="#FEE2E2"
                title="Hesaptan Çıkış Yap"
                subtitle={`@${userNickname} oturumunu kapat`}
                danger
                isLast
                onPress={onLogout}
              />
            </CartoonCard>
          </>
        )}

        {page === 'account' && (
          <>
            <Text style={styles.categoryHeader}>HESAP DETAYLARI</Text>
            <CartoonCard
              borderRadius={20}
              shadowOffset={4}
              bgColor="#FFFDF7"
              showGloss={false}
              style={styles.categoryCard}
              contentStyle={styles.subPageCardInner}
            >
              <View style={styles.inlineHeaderRow}>
                <Mail size={15} color="#000000" strokeWidth={2.8} />
                <Text style={profileModalStyles.reportSectionLabel}>
                  E-posta Adresi
                </Text>
              </View>
              <View style={profileModalStyles.editFieldBox}>
                <TextInput
                  value={emailAddress}
                  onChangeText={setEmailAddress}
                  placeholder={currentUser?.email || 'ornek@eposta.com'}
                  keyboardType="email-address"
                  autoCapitalize="none"
                  placeholderTextColor="#777777"
                  style={profileModalStyles.editFieldInput}
                />
              </View>

              <Text style={styles.helperText}>
                Kullanıcı adın: @{userNickname}
              </Text>
            </CartoonCard>

            {!isAdmin && (
              <>
                <Text style={styles.categoryHeader}>HESAP KONTROLÜ</Text>
                <CartoonCard
                  borderRadius={20}
                  shadowOffset={4}
                  bgColor="#FEF2F2"
                  showGloss={false}
                  style={styles.categoryCard}
                  contentStyle={styles.subPageCardInner}
                >
                  <Text style={styles.dangerDesc}>
                    Hesabını sildiğinde tüm yüklemelerin, puanların ve profil
                    bilgilerin kalıcı olarak kaldırılır.
                  </Text>
                  <CartoonButton
                    label="Hesabı Kalıcı Olarak Sil"
                    onPress={() => setDeleteAccountModalVisible(true)}
                    bgColor="#EF4444"
                    textColor="#FFFFFF"
                    icon={
                      <Trash2 size={16} color="#FFFFFF" strokeWidth={2.8} />
                    }
                    borderRadius={16}
                    shadowSize={2.5}
                    style={profileModalStyles.reportSubmitBtn}
                    faceStyle={profileModalStyles.reportSubmitFace}
                  />
                </CartoonCard>
              </>
            )}
          </>
        )}

        {page === 'password' && (
          <>
            <Text style={styles.categoryHeader}>ŞİFRE GÜNCELLEME</Text>
            <CartoonCard
              borderRadius={20}
              shadowOffset={4}
              bgColor="#FFFDF7"
              showGloss={false}
              style={styles.categoryCard}
              contentStyle={styles.subPageCardInner}
            >
              <View style={profileModalStyles.editFieldBox}>
                <TextInput
                  value={currentPassword}
                  onChangeText={setCurrentPassword}
                  placeholder="Mevcut şifreniz"
                  secureTextEntry
                  placeholderTextColor="#777777"
                  style={profileModalStyles.editFieldInput}
                />
              </View>

              <View style={profileModalStyles.editFieldBox}>
                <TextInput
                  value={newPassword}
                  onChangeText={setNewPassword}
                  placeholder="Yeni şifre (en az 6 karakter)"
                  secureTextEntry
                  placeholderTextColor="#777777"
                  style={profileModalStyles.editFieldInput}
                />
              </View>

              <View style={profileModalStyles.editFieldBox}>
                <TextInput
                  value={confirmNewPassword}
                  onChangeText={setConfirmNewPassword}
                  placeholder="Yeni şifre tekrar"
                  secureTextEntry
                  placeholderTextColor="#777777"
                  style={profileModalStyles.editFieldInput}
                />
              </View>

              {passwordError ? (
                <Text style={profileModalStyles.reportErrorText}>
                  {passwordError}
                </Text>
              ) : null}

              {passwordMessage ? (
                <Text style={styles.passwordSuccessText}>
                  {passwordMessage}
                </Text>
              ) : null}

              <CartoonButton
                label={isUpdatingPassword ? 'Güncelleniyor...' : 'Şifreyi Güncelle'}
                onPress={handleUpdatePassword}
                bgColor={CARTOON_COLORS.green}
                icon={<Check size={16} color="#000000" strokeWidth={3.2} />}
                borderRadius={16}
                shadowSize={3}
                style={profileModalStyles.reportSubmitBtn}
                faceStyle={profileModalStyles.reportSubmitFace}
              />
            </CartoonCard>
          </>
        )}

        {page === 'notifications' && (
          <>
            <Text style={styles.categoryHeader}>BİLDİRİM TERCİHLERİ</Text>
            <CartoonCard
              borderRadius={20}
              shadowOffset={4}
              bgColor="#FFFDF7"
              showGloss={false}
              style={styles.categoryCard}
              contentStyle={styles.subPageCardInner}
            >
              <Pressable
                onPress={handleToggleNotifications}
                style={[
                  profileModalStyles.notificationToggleRow,
                  { marginBottom: 10 },
                ]}
              >
                <View style={profileModalStyles.notificationLabelGroup}>
                  <Bell size={16} color="#000000" strokeWidth={2.8} />
                  <Text style={profileModalStyles.notificationToggleText}>
                    Etiket & Onay Bildirimleri
                  </Text>
                </View>
                <View
                  style={[
                    profileModalStyles.togglePill,
                    notificationsEnabled
                      ? { backgroundColor: CARTOON_COLORS.green }
                      : { backgroundColor: '#CBD5E1' },
                  ]}
                >
                  <Text style={profileModalStyles.togglePillText}>
                    {notificationsEnabled ? 'AÇIK' : 'KAPALI'}
                  </Text>
                </View>
              </Pressable>

              <Text style={styles.helperText}>
                Yüklediğin memelerin onay durumu, önerdiğin etiketler ve Meme
                Dedektifi güncellemeleri hakkında bildirim alırsın.
              </Text>
            </CartoonCard>
          </>
        )}

        {page === 'blocked' && <SettingsBlockedSubPage />}

        {page === 'safety' && (
          <SettingsSafetySubPage onOpenEula={() => onOpenSubPage('eula')} />
        )}

        {page === 'eula' && <SettingsEulaSubPage />}
      </ScrollView>

      <DeleteAccountModal
        visible={deleteAccountModalVisible}
        username={userNickname}
        onClose={() => setDeleteAccountModalVisible(false)}
        onDeleted={() => {
          setDeleteAccountModalVisible(false);
          onLogout();
        }}
      />
    </KeyboardAvoidingView>
  );
};

const styles = StyleSheet.create({
  screenContainer: {
    flex: 1,
    backgroundColor: '#FFFFFF',
  },
  topBar: {
    width: '100%',
    maxWidth: 440,
    alignSelf: 'center',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 14,
    paddingTop: 6,
    paddingBottom: 12,
    borderBottomWidth: 2,
    borderBottomColor: '#E2E8F0',
  },
  backBtn: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: CARTOON_COLORS.yellow,
    borderWidth: 2.5,
    borderColor: '#000000',
    alignItems: 'center',
    justifyContent: 'center',
    position: 'relative',
    flexShrink: 0,
  },
  topBarTitleWrap: {
    flex: 1,
    alignItems: 'center',
    paddingHorizontal: 10,
  },
  topBarTitle: {
    ...CARTOON_FONTS.extraBold,
    fontSize: 18,
    color: '#000000',
  },
  topBarSubtitle: {
    ...CARTOON_FONTS.bold,
    fontSize: 12,
    color: '#64748B',
  },
  topBarSpacer: {
    width: 38,
    flexShrink: 0,
  },
  scrollContent: {
    paddingHorizontal: 14,
    paddingTop: 14,
    paddingBottom: 40,
    alignItems: 'center',
  },
  categoryHeader: {
    width: '100%',
    maxWidth: 420,
    ...CARTOON_FONTS.extraBold,
    fontSize: 11.5,
    color: '#64748B',
    letterSpacing: 0.6,
    marginBottom: 6,
    paddingHorizontal: 4,
  },
  categoryCard: {
    width: '100%',
    maxWidth: 420,
    marginBottom: 16,
  },
  categoryCardInner: {
    paddingVertical: 2,
    paddingHorizontal: 0,
  },
  subPageCardInner: {
    padding: 14,
  },
  menuRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 12,
    paddingVertical: 12,
    gap: 11,
  },
  menuRowDivider: {
    borderBottomWidth: 1.5,
    borderBottomColor: '#E2E8F0',
  },
  menuRowPressed: {
    backgroundColor: '#F8FAFC',
  },
  menuIconCircle: {
    width: 36,
    height: 36,
    borderRadius: 18,
    borderWidth: 2,
    borderColor: '#000000',
    alignItems: 'center',
    justifyContent: 'center',
    flexShrink: 0,
  },
  menuTextCol: {
    flex: 1,
    minWidth: 0,
  },
  menuTitle: {
    ...CARTOON_FONTS.extraBold,
    fontSize: 14,
    color: '#000000',
  },
  menuTitleDanger: {
    color: '#991B1B',
  },
  menuSubtitle: {
    ...CARTOON_FONTS.semiBold,
    fontSize: 11.5,
    color: '#64748B',
    marginTop: 1,
  },
  menuRightGroup: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    flexShrink: 0,
  },
  rightStatusBadge: {
    borderWidth: 1.5,
    borderColor: '#000000',
    borderRadius: 10,
    paddingHorizontal: 7,
    paddingVertical: 2,
  },
  rightStatusBadgeText: {
    ...CARTOON_FONTS.extraBold,
    fontSize: 10,
    color: '#000000',
  },
  inlineHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginBottom: 6,
  },
  helperText: {
    ...CARTOON_FONTS.semiBold,
    fontSize: 12,
    color: '#475569',
    lineHeight: 17,
  },
  dangerDesc: {
    ...CARTOON_FONTS.semiBold,
    fontSize: 12.5,
    color: '#7F1D1D',
    lineHeight: 18,
    marginBottom: 10,
  },
  passwordSuccessText: {
    ...CARTOON_FONTS.extraBold,
    fontSize: 12.5,
    color: '#16A34A',
    marginBottom: 8,
  },
});
