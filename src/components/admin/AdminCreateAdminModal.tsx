import React, { useState } from 'react';
import {
  View,
  Text,
  TextInput,
  Pressable,
  Modal,
  StyleSheet,
  KeyboardAvoidingView,
  Platform,
  ActivityIndicator,
  ScrollView,
} from 'react-native';
import { Crown, UserPlus, X } from 'lucide-react-native';
import {
  CartoonCard,
  CartoonButton,
  CARTOON_COLORS,
  CARTOON_FONTS,
} from '../cartoon/CartoonUI';
import { adminApi } from '../../services/api';
import { adminCardStyles } from './adminCardStyles';

interface AdminCreateAdminModalProps {
  visible: boolean;
  onCreated: (created: { username: string; email: string; fullName: string }) => void;
  onClose: () => void;
}

export const AdminCreateAdminModal: React.FC<AdminCreateAdminModalProps> = ({
  visible,
  onCreated,
  onClose,
}) => {
  const [fullName, setFullName] = useState('');
  const [username, setUsername] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const resetForm = () => {
    setFullName('');
    setUsername('');
    setEmail('');
    setPassword('');
    setError(null);
  };

  const handleClose = () => {
    if (isSubmitting) return;
    resetForm();
    onClose();
  };

  const handleSubmit = async () => {
    const cleanFullName = fullName.trim();
    const cleanUsername = username.replace(/^@+/, '').trim().toLowerCase();
    const cleanEmail = email.trim().toLowerCase();

    if (!cleanFullName) {
      setError('Lütfen isim soyisim giriniz.');
      return;
    }
    if (cleanUsername.length < 3 || !/^[a-z0-9_]+$/.test(cleanUsername)) {
      setError('Kullanıcı adı en az 3 karakter ve sadece küçük harf, rakam, _ olmalıdır.');
      return;
    }
    if (!cleanEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
      setError('Lütfen geçerli bir e-posta adresi giriniz.');
      return;
    }
    if (password.length < 6) {
      setError('Şifre en az 6 karakter olmalıdır.');
      return;
    }

    setError(null);
    setIsSubmitting(true);
    try {
      const created = await adminApi.createAdminAccount({
        fullName: cleanFullName,
        username: cleanUsername,
        email: cleanEmail,
        password,
      });
      resetForm();
      onCreated(created);
    } catch (err: any) {
      setError(err?.message || 'Admin hesabı oluşturulamadı.');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <Modal
      visible={visible}
      transparent
      animationType="slide"
      onRequestClose={handleClose}
    >
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        style={styles.modalOverlay}
      >
        <View style={styles.modalBackdropPressable}>
          <Pressable style={StyleSheet.absoluteFill} onPress={handleClose} />
          <View style={styles.modalCardWrap}>
            <CartoonCard
              borderRadius={24}
              shadowOffset={5}
              bgColor="#FFFFFF"
              style={{ width: '100%' }}
              contentStyle={styles.modalCardInner}
            >
              <View style={styles.modalHeaderRow}>
                <View style={styles.modalHeaderTitleGroup}>
                  <View style={styles.modalHeaderBadge}>
                    <Crown size={16} color="#000000" strokeWidth={2.8} />
                  </View>
                  <View style={{ flex: 1 }}>
                    <Text style={styles.modalHeaderTitle}>Admin Hesabı Oluştur</Text>
                    <Text style={styles.modalHeaderSub}>Sadece CEO yetkisi</Text>
                  </View>
                </View>
                <Pressable onPress={handleClose} style={styles.modalCloseBtn}>
                  <X size={18} color="#000000" strokeWidth={3} />
                </Pressable>
              </View>

              <ScrollView
                style={{ maxHeight: 360 }}
                showsVerticalScrollIndicator={false}
                keyboardShouldPersistTaps="handled"
              >
                <Text style={styles.inputLabel}>İsim Soyisim *</Text>
                <View style={styles.textInputBox}>
                  <TextInput
                    value={fullName}
                    onChangeText={(v) => {
                      setFullName(v);
                      setError(null);
                    }}
                    placeholder="Örn: Mehmet Moderatör"
                    placeholderTextColor="#94A3B8"
                    style={styles.textInputField}
                  />
                </View>

                <Text style={styles.inputLabel}>Kullanıcı Adı *</Text>
                <View style={styles.textInputBox}>
                  <Text style={styles.hashSymbol}>@</Text>
                  <TextInput
                    value={username}
                    onChangeText={(v) => {
                      setUsername(v.replace(/^@+/, ''));
                      setError(null);
                    }}
                    placeholder="mod_mehmet"
                    placeholderTextColor="#94A3B8"
                    autoCapitalize="none"
                    autoCorrect={false}
                    style={styles.textInputField}
                  />
                </View>

                <Text style={styles.inputLabel}>E-posta *</Text>
                <View style={styles.textInputBox}>
                  <TextInput
                    value={email}
                    onChangeText={(v) => {
                      setEmail(v);
                      setError(null);
                    }}
                    placeholder="mod@memeinibul.com"
                    placeholderTextColor="#94A3B8"
                    keyboardType="email-address"
                    autoCapitalize="none"
                    autoCorrect={false}
                    style={styles.textInputField}
                  />
                </View>

                <Text style={styles.inputLabel}>Şifre * (En az 6 karakter)</Text>
                <View style={styles.textInputBox}>
                  <TextInput
                    value={password}
                    onChangeText={(v) => {
                      setPassword(v);
                      setError(null);
                    }}
                    placeholder="••••••"
                    placeholderTextColor="#94A3B8"
                    secureTextEntry
                    style={styles.textInputField}
                  />
                </View>

                {error ? <Text style={styles.errorText}>{error}</Text> : null}
              </ScrollView>

              <View style={[adminCardStyles.actionButtonsRow, { marginTop: 14 }]}>
                {isSubmitting ? (
                  <ActivityIndicator size="small" color="#000000" style={{ flex: 1 }} />
                ) : (
                  <CartoonButton
                    label="Admin Hesabı Oluştur"
                    onPress={handleSubmit}
                    bgColor={CARTOON_COLORS.yellow}
                    icon={<UserPlus size={16} color="#000000" strokeWidth={2.8} />}
                    borderRadius={16}
                    shadowSize={3}
                    style={{ flex: 1, alignSelf: 'stretch' }}
                    faceStyle={adminCardStyles.actionBtnFace}
                    textStyle={adminCardStyles.actionBtnText}
                  />
                )}
              </View>
            </CartoonCard>
          </View>
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
};

const styles = StyleSheet.create({
  modalOverlay: {
    flex: 1,
  },
  modalBackdropPressable: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.65)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 16,
  },
  modalCardWrap: {
    width: '100%',
    maxWidth: 370,
  },
  modalCardInner: {
    padding: 18,
  },
  modalHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 12,
  },
  modalHeaderTitleGroup: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    flex: 1,
  },
  modalHeaderBadge: {
    width: 34,
    height: 34,
    borderRadius: 17,
    backgroundColor: CARTOON_COLORS.yellow,
    borderWidth: 2,
    borderColor: '#000000',
    alignItems: 'center',
    justifyContent: 'center',
  },
  modalHeaderTitle: {
    fontSize: 16,
    ...CARTOON_FONTS.extraBold,
    color: '#000000',
  },
  modalHeaderSub: {
    fontSize: 11.5,
    ...CARTOON_FONTS.bold,
    color: '#64748B',
    marginTop: 1,
  },
  modalCloseBtn: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: '#F1F5F9',
    borderWidth: 1.5,
    borderColor: '#000000',
    alignItems: 'center',
    justifyContent: 'center',
  },
  inputLabel: {
    fontSize: 12,
    ...CARTOON_FONTS.bold,
    color: '#334155',
    marginTop: 10,
    marginBottom: 4,
  },
  textInputBox: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#F8FAFC',
    borderRadius: 14,
    borderWidth: 2,
    borderColor: '#000000',
    paddingHorizontal: 12,
    height: 44,
  },
  hashSymbol: {
    fontSize: 15,
    ...CARTOON_FONTS.extraBold,
    color: '#64748B',
    marginRight: 4,
  },
  textInputField: {
    flex: 1,
    fontSize: 14,
    ...CARTOON_FONTS.semiBold,
    color: '#000000',
  },
  errorText: {
    ...CARTOON_FONTS.bold,
    fontSize: 12,
    color: '#DC2626',
    marginTop: 10,
  },
});
