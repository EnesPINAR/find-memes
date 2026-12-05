import React, { useEffect, useState } from 'react';
import {
  View,
  Text,
  TextInput,
  Pressable,
  Modal,
  StyleSheet,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  Alert,
} from 'react-native';
import { Eye, EyeOff, KeyRound, Lock, Mail, X } from 'lucide-react-native';
import {
  CartoonButton,
  CartoonCornerGloss,
  CARTOON_COLORS,
  CARTOON_FONTS,
} from '../cartoon/CartoonUI';
import { authApi } from '../../services/api';

interface ForgotPasswordModalProps {
  visible: boolean;
  initialEmail?: string;
  onClose: () => void;
  onSuccess: (email: string) => void;
}

export const ForgotPasswordModal: React.FC<ForgotPasswordModalProps> = ({
  visible,
  initialEmail = '',
  onClose,
  onSuccess,
}) => {
  const [step, setStep] = useState<'email' | 'reset'>('email');
  const [email, setEmail] = useState(initialEmail);
  const [code, setCode] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPass, setShowPass] = useState(false);
  const [errorText, setErrorText] = useState<string | null>(null);
  const [infoText, setInfoText] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    if (visible) {
      setStep('email');
      setEmail(initialEmail);
      setCode('');
      setNewPassword('');
      setConfirmPassword('');
      setErrorText(null);
      setInfoText(null);
      setIsSubmitting(false);
    }
  }, [visible, initialEmail]);

  const handleSendCode = async () => {
    if (isSubmitting) return;
    const cleanEmail = email.trim().toLowerCase();
    if (!cleanEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
      setErrorText('Lütfen geçerli bir e-posta adresi giriniz.');
      return;
    }

    setIsSubmitting(true);
    setErrorText(null);
    setInfoText(null);
    try {
      const res = await authApi.forgotPassword(cleanEmail);
      setInfoText(
        res?.message ||
          '6 haneli doğrulama kodu e-posta adresinize gönderildi.'
      );
      setStep('reset');
    } catch (err: any) {
      setErrorText(err?.message || 'Doğrulama kodu gönderilemedi.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleResetPassword = async () => {
    if (isSubmitting) return;
    const cleanEmail = email.trim().toLowerCase();
    const cleanCode = code.trim();

    if (!/^\d{6}$/.test(cleanCode)) {
      setErrorText('Lütfen e-postanıza gelen 6 haneli sayısal kodu girin.');
      return;
    }
    if (newPassword.length < 6) {
      setErrorText('Yeni şifre en az 6 karakter olmalıdır.');
      return;
    }
    if (newPassword !== confirmPassword) {
      setErrorText('Yeni şifreler birbiriyle eşleşmiyor.');
      return;
    }

    setIsSubmitting(true);
    setErrorText(null);
    try {
      const res = await authApi.resetPassword(cleanEmail, cleanCode, newPassword);
      Alert.alert(
        'Şifre Güncellendi 🎉',
        res?.message || 'Yeni şifrenizle giriş yapabilirsiniz.'
      );
      onSuccess(cleanEmail);
    } catch (err: any) {
      setErrorText(err?.message || 'Şifre sıfırlanamadı.');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <Modal
      visible={visible}
      transparent
      statusBarTranslucent
      animationType="fade"
      onRequestClose={onClose}
    >
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        style={styles.overlay}
      >
        <Pressable style={StyleSheet.absoluteFill} onPress={onClose} />
        <View style={styles.cardWrap}>
          <View style={styles.cardShadow} pointerEvents="none" />
          <View style={styles.cardBody}>
            <CartoonCornerGloss size="md" top={4} left={6} />

            <View style={styles.headerRow}>
              <View style={styles.headerLeft}>
                <View style={styles.headerIcon}>
                  <KeyRound size={16} color="#000000" strokeWidth={2.8} />
                </View>
                <Text style={styles.headerTitle} numberOfLines={1}>
                  Şifremi Unuttum
                </Text>
              </View>
              <Pressable onPress={onClose} style={styles.closeBtn}>
                <X size={18} color="#000000" strokeWidth={3} />
              </Pressable>
            </View>

            <ScrollView
              style={{ maxHeight: 390 }}
              showsVerticalScrollIndicator={false}
              keyboardShouldPersistTaps="handled"
            >
              {step === 'email' ? (
                <>
                  <Text style={styles.subText}>
                    Hesabınıza kayıtlı e-posta adresini yazın; 6 haneli şifre sıfırlama kodu gönderelim.
                  </Text>

                  <Text style={styles.fieldLabel}>E-Posta Adresi</Text>
                  <View style={styles.inputRow}>
                    <Mail size={17} color="#000000" strokeWidth={2.4} />
                    <TextInput
                      value={email}
                      onChangeText={(val) => {
                        setEmail(val);
                        setErrorText(null);
                      }}
                      placeholder="ornek@gmail.com"
                      placeholderTextColor="#94A3B8"
                      style={styles.textInput}
                      keyboardType="email-address"
                      autoCapitalize="none"
                      autoCorrect={false}
                    />
                  </View>
                </>
              ) : (
                <>
                  {infoText ? (
                    <View style={styles.infoBox}>
                      <Text style={styles.infoBoxText}>{infoText}</Text>
                    </View>
                  ) : null}

                  <Text style={styles.fieldLabel}>6 Haneli Doğrulama Kodu</Text>
                  <View style={styles.inputRow}>
                    <KeyRound size={17} color="#000000" strokeWidth={2.4} />
                    <TextInput
                      value={code}
                      onChangeText={(val) => {
                        setCode(val.replace(/[^0-9]/g, '').slice(0, 6));
                        setErrorText(null);
                      }}
                      placeholder="123456"
                      placeholderTextColor="#94A3B8"
                      style={[styles.textInput, styles.codeInput]}
                      keyboardType="number-pad"
                      maxLength={6}
                    />
                  </View>

                  <Text style={styles.fieldLabel}>Yeni Şifre</Text>
                  <View style={styles.inputRow}>
                    <Lock size={17} color="#000000" strokeWidth={2.4} />
                    <TextInput
                      value={newPassword}
                      onChangeText={(val) => {
                        setNewPassword(val);
                        setErrorText(null);
                      }}
                      placeholder="En az 6 karakter"
                      placeholderTextColor="#94A3B8"
                      style={styles.textInput}
                      secureTextEntry={!showPass}
                    />
                    <Pressable onPress={() => setShowPass(!showPass)} hitSlop={6}>
                      {showPass ? (
                        <EyeOff size={17} color="#000000" strokeWidth={2.4} />
                      ) : (
                        <Eye size={17} color="#000000" strokeWidth={2.4} />
                      )}
                    </Pressable>
                  </View>

                  <Text style={styles.fieldLabel}>Yeni Şifre (Tekrar)</Text>
                  <View style={styles.inputRow}>
                    <Lock size={17} color="#000000" strokeWidth={2.4} />
                    <TextInput
                      value={confirmPassword}
                      onChangeText={(val) => {
                        setConfirmPassword(val);
                        setErrorText(null);
                      }}
                      placeholder="Şifreyi tekrar yazın"
                      placeholderTextColor="#94A3B8"
                      style={styles.textInput}
                      secureTextEntry={!showPass}
                    />
                  </View>

                  <Pressable
                    onPress={handleSendCode}
                    disabled={isSubmitting}
                    style={styles.resendBtn}
                  >
                    <Text style={styles.resendBtnText}>Kodu Tekrar Gönder</Text>
                  </Pressable>
                </>
              )}

              {errorText ? <Text style={styles.errorText}>{errorText}</Text> : null}
            </ScrollView>

            <View style={styles.actionsRow}>
              <CartoonButton
                label={
                  step === 'email'
                    ? isSubmitting
                      ? 'Gönderiliyor...'
                      : 'Doğrulama Kodu Gönder 📩'
                    : isSubmitting
                    ? 'Güncelleniyor...'
                    : 'Şifreyi Güncelle 🔒'
                }
                bgColor={step === 'email' ? CARTOON_COLORS.yellow : CARTOON_COLORS.green}
                onPress={step === 'email' ? handleSendCode : handleResetPassword}
                style={{ width: '100%' }}
                faceStyle={{ width: '100%', paddingVertical: 11 }}
              />
            </View>
          </View>
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
};

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.65)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 16,
  },
  cardWrap: {
    width: '100%',
    maxWidth: 380,
    position: 'relative',
  },
  cardShadow: {
    position: 'absolute',
    top: 5,
    left: 4,
    right: -4,
    bottom: -5,
    backgroundColor: '#000000',
    borderRadius: 22,
  },
  cardBody: {
    backgroundColor: '#FFFDF7',
    borderWidth: 3,
    borderColor: '#000000',
    borderRadius: 22,
    padding: 16,
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 8,
  },
  headerLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    flex: 1,
    marginRight: 8,
  },
  headerIcon: {
    width: 30,
    height: 30,
    borderRadius: 15,
    backgroundColor: CARTOON_COLORS.yellow,
    borderWidth: 2,
    borderColor: '#000000',
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerTitle: {
    ...CARTOON_FONTS.extraBold,
    fontSize: 17,
    color: '#000000',
    flexShrink: 1,
  },
  closeBtn: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: '#F1F5F9',
    borderWidth: 2,
    borderColor: '#000000',
    alignItems: 'center',
    justifyContent: 'center',
  },
  subText: {
    ...CARTOON_FONTS.bold,
    fontSize: 12.5,
    color: '#475569',
    lineHeight: 18,
    marginBottom: 8,
  },
  infoBox: {
    backgroundColor: '#ECFDF5',
    borderWidth: 2,
    borderColor: '#10B981',
    borderRadius: 12,
    padding: 10,
    marginBottom: 6,
  },
  infoBoxText: {
    ...CARTOON_FONTS.bold,
    fontSize: 12,
    color: '#065F46',
    lineHeight: 16,
  },
  fieldLabel: {
    ...CARTOON_FONTS.extraBold,
    fontSize: 12,
    color: '#000000',
    marginTop: 10,
    marginBottom: 4,
  },
  inputRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: '#FFFFFF',
    borderWidth: 2,
    borderColor: '#000000',
    borderRadius: 12,
    paddingHorizontal: 11,
    height: 44,
  },
  textInput: {
    flex: 1,
    ...CARTOON_FONTS.bold,
    fontSize: 13.5,
    color: '#000000',
  },
  codeInput: {
    letterSpacing: 4,
    fontSize: 16,
  },
  resendBtn: {
    alignSelf: 'flex-end',
    marginTop: 8,
    paddingVertical: 4,
  },
  resendBtnText: {
    ...CARTOON_FONTS.extraBold,
    fontSize: 12,
    color: '#0284C7',
    textDecorationLine: 'underline',
  },
  errorText: {
    ...CARTOON_FONTS.bold,
    fontSize: 12,
    color: '#DC2626',
    marginTop: 8,
  },
  actionsRow: {
    marginTop: 14,
    width: '100%',
  },
});
