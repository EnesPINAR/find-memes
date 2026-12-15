import React, { useState, useCallback } from 'react';
import {
  View,
  Text,
  TextInput,
  StyleSheet,
  ScrollView,
  Pressable,
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import {
  LogIn,
  UserPlus,
  Lock,
  Mail,
  User,
  AlertCircle,
  Sparkles,
  Eye,
  EyeOff,
  Check,
} from 'lucide-react-native';

import {
  CartoonCard,
  CartoonButton,
  CartoonCornerGloss,
  CARTOON_COLORS,
  CARTOON_FONTS,
} from '../components/cartoon/CartoonUI';
import {
  CartoonSegmentedTabs,
  CartoonSegmentedTabItem,
} from '../components/cartoon/CartoonSegmentedTabs';
import { ColorfulTitle } from '../components/ColorfulTitle';
import { ForgotPasswordModal } from '../components/auth/ForgotPasswordModal';
import { EulaAndSafetyModal } from '../components/safety/EulaAndSafetyModal';
import { acceptEula } from '../services/moderationStore';
import { authApi, UserProfile } from '../services/api';

const EMOJI_LIST = ['🐹', '🐱', '🦊', '🐸', '🤖', '😎', '🚀', '🍕', '🦄', '⭐'];
const BG_COLORS = [
  CARTOON_COLORS.yellow,
  CARTOON_COLORS.cyan,
  CARTOON_COLORS.pink,
  CARTOON_COLORS.green,
  CARTOON_COLORS.orange,
  CARTOON_COLORS.purple,
];

type AuthTab = 'login' | 'register';

interface AuthScreenProps {
  onAuthSuccess: (user: UserProfile) => void;
}

export const AuthScreen: React.FC<AuthScreenProps> = ({ onAuthSuccess }) => {
  const insets = useSafeAreaInsets();
  const [activeTab, setActiveTab] = useState<AuthTab>('login');
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [pageScrollEnabled, setPageScrollEnabled] = useState(true);
  const [acceptedEula, setAcceptedEula] = useState(false);
  const [eulaModalVisible, setEulaModalVisible] = useState(false);

  const switchTab = useCallback((nextTab: AuthTab) => {
    setActiveTab(nextTab);
    setErrorMessage(null);
  }, []);

  const authTabs: CartoonSegmentedTabItem<AuthTab>[] = [
    {
      key: 'login',
      label: 'Giriş Yap',
      activeColor: CARTOON_COLORS.yellow,
      icon: (isActive) => (
        <LogIn
          size={18}
          color={isActive ? '#000000' : '#475569'}
          strokeWidth={2.6}
        />
      ),
    },
    {
      key: 'register',
      label: 'Kayıt Ol',
      activeColor: CARTOON_COLORS.yellow,
      icon: (isActive) => (
        <UserPlus
          size={18}
          color={isActive ? '#000000' : '#475569'}
          strokeWidth={2.6}
        />
      ),
    },
  ];

  // Login form states
  const [forgotModalVisible, setForgotModalVisible] = useState(false);
  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);

  // Register form states
  const [regEmail, setRegEmail] = useState('');
  const [regUsername, setRegUsername] = useState('');
  const [regFullName, setRegFullName] = useState('');
  const [regPassword, setRegPassword] = useState('');
  const [selectedEmoji, setSelectedEmoji] = useState('🐹');
  const [selectedBg, setSelectedBg] = useState(CARTOON_COLORS.yellow);

  // Status states
  const [isLoading, setIsLoading] = useState(false);

  const handleLogin = async () => {
    if (!identifier.trim() || !password.trim()) {
      setErrorMessage('Lütfen kullanıcı adı / e-posta ve şifrenizi girin.');
      return;
    }

    setErrorMessage(null);
    setIsLoading(true);

    try {
      const res = await authApi.login(identifier, password);
      onAuthSuccess(res.user);
    } catch (err: any) {
      setErrorMessage(err.message || 'Giriş yapılamadı. Lütfen bilgilerinizi kontrol edin.');
    } finally {
      setIsLoading(false);
    }
  };

  const handleRegister = async () => {
    if (!regEmail.trim() || !regUsername.trim() || !regFullName.trim() || !regPassword.trim()) {
      setErrorMessage('Lütfen tüm zorunlu alanları doldurun.');
      return;
    }

    if (regPassword.length < 6) {
      setErrorMessage('Şifreniz en az 6 karakter olmalıdır.');
      return;
    }

    if (!acceptedEula) {
      setErrorMessage('Kayıt olmak için 18+ Kullanım Koşulları (EULA) onayını vermelisiniz.');
      return;
    }

    setErrorMessage(null);
    setIsLoading(true);

    try {
      const res = await authApi.register({
        email: regEmail,
        username: regUsername,
        fullName: regFullName,
        password: regPassword,
        avatarEmoji: selectedEmoji,
        avatarBg: selectedBg,
      });
      await acceptEula();
      onAuthSuccess(res.user);
    } catch (err: any) {
      setErrorMessage(err.message || 'Kayıt işlemi başarısız oldu.');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <KeyboardAvoidingView
      style={styles.keyboardContainer}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
    >
      <ScrollView
        scrollEnabled={pageScrollEnabled}
        contentContainerStyle={[
          styles.scrollContent,
          { paddingTop: Math.max(insets.top + 24, 44), paddingBottom: insets.bottom + 36 },
        ]}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        {/* Header - Avatar removed per user request */}
        <View style={styles.header}>
          <ColorfulTitle fontSize={36} />
          <Text style={styles.subtitle}>En komik memeleri keşfet, puanla ve koleksiyon yap!</Text>
        </View>

        <CartoonSegmentedTabs
          tabs={authTabs}
          activeKey={activeTab}
          onChange={switchTab}
          onDragStateChange={(dragging) => setPageScrollEnabled(!dragging)}
          horizontalContent
          containerStyle={{ marginBottom: 16 }}
        />

        {/* Error Notification */}
        {errorMessage && (
          <View style={styles.errorCard}>
            <AlertCircle size={20} color="#DC2626" strokeWidth={2.6} />
            <Text style={styles.errorText}>{errorMessage}</Text>
          </View>
        )}

        {/* Main Cartoon Card (Consistent with ProfileScreen & AddMemeScreen) */}
        <CartoonCard
          borderRadius={24}
          shadowOffset={5}
          bgColor="#FFFDF7"
          style={styles.formCardWrapper}
          contentStyle={styles.formCardInner}
        >
          {activeTab === 'login' ? (
            /* ================= LOGIN FORM ================= */
            <View style={styles.formFieldsBlock}>
              <Text style={styles.fieldLabel}>Kullanıcı Adı veya E-Posta</Text>
              <View style={styles.inputBoxWrapper}>
                <View style={styles.inputShadow} pointerEvents="none" />
                <View style={styles.inputSurface}>
                  <CartoonCornerGloss size="sm" top={2.5} left={4} />
                  <User size={18} color="#000000" strokeWidth={2.6} style={styles.inputIcon} />
                  <TextInput
                    style={styles.fieldInput}
                    placeholder="Kullanıcı adı veya e-posta"
                    placeholderTextColor="#777777"
                    value={identifier}
                    onChangeText={setIdentifier}
                    autoCapitalize="none"
                    autoCorrect={false}
                    autoComplete="username"
                    textContentType="username"
                    importantForAutofill="yes"
                  />
                </View>
              </View>

              <Text style={[styles.fieldLabel, { marginTop: 14 }]}>Şifre</Text>
              <View style={styles.inputBoxWrapper}>
                <View style={styles.inputShadow} pointerEvents="none" />
                <View style={styles.inputSurface}>
                  <CartoonCornerGloss size="sm" top={2.5} left={4} />
                  <Lock size={18} color="#000000" strokeWidth={2.6} style={styles.inputIcon} />
                  <TextInput
                    style={styles.fieldInput}
                    placeholder="••••••••"
                    placeholderTextColor="#777777"
                    value={password}
                    onChangeText={setPassword}
                    secureTextEntry={!showPassword}
                    autoComplete="current-password"
                    textContentType="password"
                    importantForAutofill="yes"
                  />
                  <Pressable onPress={() => setShowPassword(!showPassword)} style={styles.eyeBtn}>
                    {showPassword ? (
                      <EyeOff size={18} color="#000000" strokeWidth={2.4} />
                    ) : (
                      <Eye size={18} color="#000000" strokeWidth={2.4} />
                    )}
                  </Pressable>
                </View>
              </View>

              <Pressable
                onPress={() => setForgotModalVisible(true)}
                style={styles.forgotLinkBtn}
                hitSlop={6}
              >
                <Text style={styles.forgotLinkText}>Şifremi Unuttum?</Text>
              </Pressable>

              <View style={styles.submitRow}>
                {isLoading ? (
                  <View style={styles.loadingWrapper}>
                    <ActivityIndicator size="small" color="#000000" />
                    <Text style={styles.loadingText}>Giriş yapılıyor...</Text>
                  </View>
                ) : (
                  <CartoonButton
                    label="Giriş Yap 🚀"
                    onPress={handleLogin}
                    bgColor={CARTOON_COLORS.yellow}
                    borderRadius={18}
                    shadowSize={4}
                    style={styles.fullWidthButton}
                    faceStyle={styles.fullWidthButtonFace}
                  />
                )}
              </View>
            </View>
          ) : (
            /* ================= REGISTER FORM ================= */
            <View style={styles.formFieldsBlock}>
              <Text style={styles.fieldLabel}>E-Posta Adresi</Text>
              <View style={styles.inputBoxWrapper}>
                <View style={styles.inputShadow} pointerEvents="none" />
                <View style={styles.inputSurface}>
                  <CartoonCornerGloss size="sm" top={2.5} left={4} />
                  <Mail size={18} color="#000000" strokeWidth={2.6} style={styles.inputIcon} />
                  <TextInput
                    style={styles.fieldInput}
                    placeholder="ornek@email.com"
                    placeholderTextColor="#777777"
                    value={regEmail}
                    onChangeText={setRegEmail}
                    keyboardType="email-address"
                    autoCapitalize="none"
                    autoComplete="email"
                    textContentType="emailAddress"
                    importantForAutofill="yes"
                  />
                </View>
              </View>

              <Text style={[styles.fieldLabel, { marginTop: 12 }]}>İsim Soyisim</Text>
              <View style={styles.inputBoxWrapper}>
                <View style={styles.inputShadow} pointerEvents="none" />
                <View style={styles.inputSurface}>
                  <CartoonCornerGloss size="sm" top={2.5} left={4} />
                  <Sparkles size={18} color="#000000" strokeWidth={2.6} style={styles.inputIcon} />
                  <TextInput
                    style={styles.fieldInput}
                    placeholder="Adınız Soyadınız"
                    placeholderTextColor="#777777"
                    value={regFullName}
                    onChangeText={setRegFullName}
                    autoCapitalize="words"
                    autoComplete="name"
                    textContentType="name"
                    importantForAutofill="yes"
                  />
                </View>
              </View>

              <Text style={[styles.fieldLabel, { marginTop: 12 }]}>Kullanıcı Adı</Text>
              <View style={styles.inputBoxWrapper}>
                <View style={styles.inputShadow} pointerEvents="none" />
                <View style={styles.inputSurface}>
                  <CartoonCornerGloss size="sm" top={2.5} left={4} />
                  <User size={18} color="#000000" strokeWidth={2.6} style={styles.inputIcon} />
                  <TextInput
                    style={styles.fieldInput}
                    placeholder="kullanici_adi"
                    placeholderTextColor="#777777"
                    value={regUsername}
                    onChangeText={(val) => setRegUsername(val.toLowerCase().replace(/[^a-z0-9_]/g, ''))}
                    autoCapitalize="none"
                    autoComplete="username"
                    textContentType="username"
                    importantForAutofill="yes"
                  />
                </View>
              </View>

              <Text style={[styles.fieldLabel, { marginTop: 12 }]}>Şifre (En az 6 karakter)</Text>
              <View style={styles.inputBoxWrapper}>
                <View style={styles.inputShadow} pointerEvents="none" />
                <View style={styles.inputSurface}>
                  <CartoonCornerGloss size="sm" top={2.5} left={4} />
                  <Lock size={18} color="#000000" strokeWidth={2.6} style={styles.inputIcon} />
                  <TextInput
                    style={styles.fieldInput}
                    placeholder="••••••••"
                    placeholderTextColor="#777777"
                    value={regPassword}
                    onChangeText={setRegPassword}
                    secureTextEntry={!showPassword}
                    autoComplete="new-password"
                    textContentType="newPassword"
                    importantForAutofill="yes"
                  />
                  <Pressable onPress={() => setShowPassword(!showPassword)} style={styles.eyeBtn}>
                    {showPassword ? (
                      <EyeOff size={18} color="#000000" strokeWidth={2.4} />
                    ) : (
                      <Eye size={18} color="#000000" strokeWidth={2.4} />
                    )}
                  </Pressable>
                </View>
              </View>

              <Pressable
                onPress={() => setForgotModalVisible(true)}
                style={styles.forgotLinkBtn}
                hitSlop={6}
              >
                <Text style={styles.forgotLinkText}>Şifremi Unuttum?</Text>
              </Pressable>

              {/* Avatar Seçici - Exact ProfileScreen styling with no clipping */}
              <Text style={[styles.fieldLabel, { marginTop: 14 }]}>Avatarını Seç</Text>
              <ScrollView
                horizontal
                showsHorizontalScrollIndicator={false}
                style={styles.avatarRow}
                contentContainerStyle={styles.avatarRowContent}
              >
                {EMOJI_LIST.map((emoji) => {
                  const isSelected = selectedEmoji === emoji;
                  return (
                    <Pressable
                      key={emoji}
                      onPress={() => setSelectedEmoji(emoji)}
                      style={[
                        styles.avatarOptionBtn,
                        isSelected && [
                          styles.avatarOptionBtnSelected,
                          { backgroundColor: selectedBg },
                        ],
                      ]}
                    >
                      <Text style={styles.avatarEmojiText}>{emoji}</Text>
                    </Pressable>
                  );
                })}
              </ScrollView>

              <Text style={[styles.fieldLabel, { marginTop: 10 }]}>Avatar Rengi</Text>
              <View style={styles.colorRow}>
                {BG_COLORS.map((color) => {
                  const isSelected = selectedBg === color;
                  return (
                    <Pressable
                      key={color}
                      onPress={() => setSelectedBg(color)}
                      style={[
                        styles.colorCircleBtn,
                        { backgroundColor: color },
                        isSelected && styles.colorCircleSelected,
                      ]}
                    >
                      {isSelected && (
                        <Check size={14} color="#000000" strokeWidth={3.2} />
                      )}
                    </Pressable>
                  );
                })}
              </View>

              <View style={styles.eulaRow}>
                <Pressable
                  onPress={() => setAcceptedEula((prev) => !prev)}
                  style={[
                    styles.eulaCheckbox,
                    acceptedEula && { backgroundColor: CARTOON_COLORS.green },
                  ]}
                  accessibilityRole="checkbox"
                  accessibilityState={{ checked: acceptedEula }}
                >
                  {acceptedEula ? (
                    <Check size={14} color="#000000" strokeWidth={3.2} />
                  ) : null}
                </Pressable>
                <Text style={styles.eulaText}>
                  18+ yaşındayım;{' '}
                  <Text
                    style={styles.eulaLinkText}
                    onPress={() => setEulaModalVisible(true)}
                  >
                    Kullanım Koşulları (EULA) ve Sıfır Tolerans Politikası
                  </Text>
                  nı kabul ediyorum.
                </Text>
              </View>

              <View style={styles.submitRow}>
                {isLoading ? (
                  <View style={styles.loadingWrapper}>
                    <ActivityIndicator size="small" color="#000000" />
                    <Text style={styles.loadingText}>Hesap oluşturuluyor...</Text>
                  </View>
                ) : (
                  <CartoonButton
                    label="Hesap Oluştur ✨"
                    onPress={handleRegister}
                    bgColor={CARTOON_COLORS.green}
                    borderRadius={18}
                    shadowSize={4}
                    style={styles.fullWidthButton}
                    faceStyle={styles.fullWidthButtonFace}
                  />
                )}
              </View>
            </View>
          )}
        </CartoonCard>
      </ScrollView>

      <ForgotPasswordModal
        visible={forgotModalVisible}
        initialEmail={identifier.includes('@') ? identifier.trim() : ''}
        onClose={() => setForgotModalVisible(false)}
        onSuccess={(resetEmail) => {
          setIdentifier(resetEmail);
          setPassword('');
          setForgotModalVisible(false);
        }}
      />

      <EulaAndSafetyModal
        visible={eulaModalVisible}
        mode="info"
        onClose={() => setEulaModalVisible(false)}
      />
    </KeyboardAvoidingView>
  );
};

const styles = StyleSheet.create({
  keyboardContainer: {
    flex: 1,
    backgroundColor: '#FFFBEA',
  },
  scrollContent: {
    paddingHorizontal: 20,
    alignItems: 'center',
    maxWidth: 420,
    width: '100%',
    alignSelf: 'center',
  },
  header: {
    alignItems: 'center',
    marginBottom: 20,
  },
  subtitle: {
    ...CARTOON_FONTS.semiBold,
    fontSize: 14,
    color: '#555555',
    textAlign: 'center',
    marginTop: 6,
    paddingHorizontal: 16,
  },
  errorCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: '#FEE2E2',
    borderWidth: 2.5,
    borderColor: '#DC2626',
    borderRadius: 16,
    padding: 12,
    marginBottom: 14,
    width: '100%',
  },
  errorText: {
    flex: 1,
    ...CARTOON_FONTS.semiBold,
    fontSize: 13,
    color: '#991B1B',
  },
  // Form Card Wrapper & Inner
  formCardWrapper: {
    width: '100%',
    marginBottom: 20,
  },
  forgotLinkBtn: {
    alignSelf: 'flex-end',
    marginTop: 8,
    paddingVertical: 2,
  },
  forgotLinkText: {
    ...CARTOON_FONTS.extraBold,
    fontSize: 12.5,
    color: '#0284C7',
    textDecorationLine: 'underline',
  },
  formCardInner: {
    padding: 18,
  },
  formFieldsBlock: {
    width: '100%',
  },
  fieldLabel: {
    ...CARTOON_FONTS.extraBold,
    fontSize: 13.5,
    color: '#000000',
    marginBottom: 6,
  },
  // 3D Cartoon Input Structure (Exact AddMemeScreen.tsx pattern)
  inputBoxWrapper: {
    position: 'relative',
    width: '100%',
    marginBottom: 4,
  },
  inputShadow: {
    position: 'absolute',
    top: 3.5,
    left: 3.5,
    right: -3.5,
    bottom: -3.5,
    borderRadius: 16,
    backgroundColor: '#000000',
    zIndex: 1,
  },
  inputSurface: {
    position: 'relative',
    zIndex: 2,
    backgroundColor: '#FFFFFF',
    borderWidth: 2.5,
    borderColor: '#000000',
    borderRadius: 16,
    paddingHorizontal: 12,
    height: 48,
    flexDirection: 'row',
    alignItems: 'center',
  },
  inputIcon: {
    marginRight: 8,
  },
  fieldInput: {
    flex: 1,
    ...CARTOON_FONTS.bold,
    fontSize: 14,
    color: '#000000',
    height: '100%',
  },
  eyeBtn: {
    padding: 4,
  },
  submitRow: {
    marginTop: 20,
    width: '100%',
  },
  eulaRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 10,
    marginTop: 14,
    paddingHorizontal: 2,
  },
  eulaCheckbox: {
    width: 24,
    height: 24,
    borderRadius: 7,
    borderWidth: 2.5,
    borderColor: '#000000',
    backgroundColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 1,
  },
  eulaText: {
    flex: 1,
    ...CARTOON_FONTS.semiBold,
    fontSize: 12.5,
    lineHeight: 18,
    color: '#1E293B',
  },
  eulaLinkText: {
    ...CARTOON_FONTS.extraBold,
    color: '#0369A1',
    textDecorationLine: 'underline',
  },
  fullWidthButton: {
    width: '100%',
    alignSelf: 'stretch',
  },
  fullWidthButtonFace: {
    width: '100%',
    paddingVertical: 12,
  },
  loadingWrapper: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 12,
    gap: 8,
  },
  loadingText: {
    ...CARTOON_FONTS.bold,
    fontSize: 14,
    color: '#000000',
  },
  // Avatar & Color selectors matching ProfileScreen.tsx exactly
  avatarRow: {
    marginHorizontal: -4,
    marginBottom: 6,
  },
  avatarRowContent: {
    paddingHorizontal: 8,
    paddingVertical: 4,
    alignItems: 'center',
    gap: 8,
  },
  avatarOptionBtn: {
    width: 44,
    height: 44,
    borderRadius: 22,
    borderWidth: 2.5,
    borderColor: '#000000',
    backgroundColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarOptionBtnSelected: {
    borderWidth: 3.5,
  },
  avatarEmojiText: {
    fontSize: 22,
  },
  colorRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingHorizontal: 4,
    paddingVertical: 4,
    marginBottom: 10,
  },
  colorCircleBtn: {
    width: 32,
    height: 32,
    borderRadius: 16,
    borderWidth: 2.5,
    borderColor: '#000000',
    alignItems: 'center',
    justifyContent: 'center',
  },
  colorCircleSelected: {
    borderWidth: 3.5,
  },
});
