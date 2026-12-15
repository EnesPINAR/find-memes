import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  Animated,
  Easing,
  KeyboardAvoidingView,
  Modal,
  PanResponder,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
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
} from '../cartoon/CartoonUI';
import { profileModalStyles } from './profileModalStyles';
import {
  SettingsBlockedSubPage,
  SettingsEulaSubPage,
  SettingsSafetySubPage,
} from './SettingsPrivacySubPages';

interface ProfileSettingsModalProps {
  visible: boolean;
  modalSafePadding: { paddingTop: number };
  userNickname: string;
  userEmail?: string;
  emailAddress: string;
  onChangeEmail: (val: string) => void;
  currentPassword: string;
  onChangeCurrentPassword: (val: string) => void;
  newPassword: string;
  onChangeNewPassword: (val: string) => void;
  confirmNewPassword: string;
  onChangeConfirmNewPassword: (val: string) => void;
  passwordError: string | null;
  passwordMessage: string | null;
  onUpdatePassword: () => void;
  notificationsEnabled: boolean;
  onToggleNotifications: () => void;
  isAdmin: boolean;
  onLogout: () => void;
  onRequestDeleteAccount: () => void;
  onOpenBlockedUsers?: () => void;
  onOpenSafety?: () => void;
  onClose: () => void;
}

type SettingsSubPage =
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

export const ProfileSettingsModal: React.FC<ProfileSettingsModalProps> = ({
  visible,
  modalSafePadding,
  userNickname,
  userEmail,
  emailAddress,
  onChangeEmail,
  currentPassword,
  onChangeCurrentPassword,
  newPassword,
  onChangeNewPassword,
  confirmNewPassword,
  onChangeConfirmNewPassword,
  passwordError,
  passwordMessage,
  onUpdatePassword,
  notificationsEnabled,
  onToggleNotifications,
  isAdmin,
  onLogout,
  onRequestDeleteAccount,
  onClose,
}) => {
  const [subPage, setSubPage] = useState<SettingsSubPage>('root');
  const pageAnim = useRef(new Animated.Value(1)).current;
  const swipeX = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    if (!visible) {
      setSubPage('root');
      pageAnim.setValue(1);
      swipeX.setValue(0);
    }
  }, [visible, pageAnim, swipeX]);

  const navigateToPage = useCallback(
    (nextPage: SettingsSubPage) => {
      swipeX.setValue(0);
      setSubPage(nextPage);
      pageAnim.setValue(0);
      Animated.timing(pageAnim, {
        toValue: 1,
        duration: 180,
        easing: Easing.out(Easing.cubic),
        useNativeDriver: true,
      }).start();
    },
    [pageAnim, swipeX]
  );

  const handleBackPress = useCallback(() => {
    if (subPage === 'eula') {
      navigateToPage('safety');
    } else if (subPage !== 'root') {
      navigateToPage('root');
    } else {
      onClose();
    }
  }, [subPage, navigateToPage, onClose]);

  const handleBackPressRef = useRef(handleBackPress);
  useEffect(() => {
    handleBackPressRef.current = handleBackPress;
  }, [handleBackPress]);

  const edgeSwipeResponder = useRef(
    PanResponder.create({
      onMoveShouldSetPanResponderCapture: (_, g) =>
        g.x0 <= 56 && g.dx > 8 && Math.abs(g.dx) > Math.abs(g.dy) * 1.2,
      onPanResponderTerminationRequest: () => false,
      onPanResponderMove: (_, g) => {
        swipeX.setValue(Math.max(0, g.dx));
      },
      onPanResponderRelease: (_, g) => {
        if (g.dx > 55 || g.vx > 0.45) {
          Animated.timing(swipeX, {
            toValue: 260,
            duration: 130,
            useNativeDriver: true,
          }).start(() => {
            swipeX.setValue(0);
            handleBackPressRef.current();
          });
        } else {
          Animated.spring(swipeX, {
            toValue: 0,
            useNativeDriver: true,
            friction: 8,
          }).start();
        }
      },
      onPanResponderTerminate: () => {
        Animated.spring(swipeX, {
          toValue: 0,
          useNativeDriver: true,
          friction: 8,
        }).start();
      },
    })
  ).current;

  return (
    <Modal
      visible={visible}
      animationType="slide"
      statusBarTranslucent
      onRequestClose={handleBackPress}
    >
      <Animated.View
        {...edgeSwipeResponder.panHandlers}
        style={[
          styles.screenContainer,
          { transform: [{ translateX: swipeX }] },
        ]}
      >
        <KeyboardAvoidingView
          behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
          style={[styles.screenContainer, modalSafePadding]}
        >
        {/* Top Navigation Header */}
        <View style={styles.topBar}>
          <Pressable
            onPress={handleBackPress}
            style={styles.backBtn}
            accessibilityLabel="Geri"
          >
            <CartoonCornerGloss size="sm" top={2.5} left={3} />
            <ArrowLeft size={20} color="#000000" strokeWidth={3} />
          </Pressable>

          <View style={styles.topBarTitleWrap}>
            <Text style={styles.topBarTitle} numberOfLines={1}>
              {PAGE_TITLES[subPage]}
            </Text>
            <Text style={styles.topBarSubtitle} numberOfLines={1}>
              @{userNickname}
            </Text>
          </View>

          <View style={styles.topBarSpacer} />
        </View>

        <Animated.View
          style={[
            styles.pageBody,
            {
              opacity: pageAnim,
              transform: [
                {
                  translateX: pageAnim.interpolate({
                    inputRange: [0, 1],
                    outputRange: [18, 0],
                  }),
                },
              ],
            },
          ]}
        >
          <ScrollView
            contentContainerStyle={styles.scrollContent}
            showsVerticalScrollIndicator={false}
            keyboardShouldPersistTaps="handled"
          >
            {subPage === 'root' && (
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
                    onPress={() => navigateToPage('account')}
                  />
                  <SettingsMenuRow
                    icon={<Lock size={18} color="#000000" strokeWidth={2.6} />}
                    iconBg={CARTOON_COLORS.pastelPink}
                    title="Şifre ve Güvenlik"
                    subtitle="Hesap şifreni güncelle"
                    isLast
                    onPress={() => navigateToPage('password')}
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
                    onPress={() => navigateToPage('notifications')}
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
                    onPress={() => navigateToPage('blocked')}
                  />
                  <SettingsMenuRow
                    icon={
                      <ShieldAlert
                        size={18}
                        color="#000000"
                        strokeWidth={2.6}
                      />
                    }
                    iconBg={CARTOON_COLORS.cyan}
                    title="Güvenlik, EULA ve İletişim"
                    subtitle="Topluluk kuralları, destek ve geri bildirim"
                    isLast
                    onPress={() => navigateToPage('safety')}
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

            {subPage === 'account' && (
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
                      onChangeText={onChangeEmail}
                      placeholder={userEmail || 'ornek@eposta.com'}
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
                        onPress={onRequestDeleteAccount}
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

            {subPage === 'password' && (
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
                      onChangeText={onChangeCurrentPassword}
                      placeholder="Mevcut şifreniz"
                      secureTextEntry
                      placeholderTextColor="#777777"
                      style={profileModalStyles.editFieldInput}
                    />
                  </View>

                  <View style={profileModalStyles.editFieldBox}>
                    <TextInput
                      value={newPassword}
                      onChangeText={onChangeNewPassword}
                      placeholder="Yeni şifre (en az 6 karakter)"
                      secureTextEntry
                      placeholderTextColor="#777777"
                      style={profileModalStyles.editFieldInput}
                    />
                  </View>

                  <View style={profileModalStyles.editFieldBox}>
                    <TextInput
                      value={confirmNewPassword}
                      onChangeText={onChangeConfirmNewPassword}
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
                    label="Şifreyi Güncelle"
                    onPress={onUpdatePassword}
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

            {subPage === 'notifications' && (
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
                    onPress={onToggleNotifications}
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
                    Yüklediğin memelerin onay durumu, önerdiğin etiketler ve
                    Meme Dedektifi güncellemeleri hakkında bildirim alırsın.
                  </Text>
                </CartoonCard>
              </>
            )}

            {subPage === 'blocked' && <SettingsBlockedSubPage />}

            {subPage === 'safety' && (
              <SettingsSafetySubPage onOpenEula={() => navigateToPage('eula')} />
            )}

            {subPage === 'eula' && <SettingsEulaSubPage />}
          </ScrollView>
        </Animated.View>
        </KeyboardAvoidingView>
      </Animated.View>
    </Modal>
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
  pageBody: {
    flex: 1,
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
