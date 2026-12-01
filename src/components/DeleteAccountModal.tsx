import React, { useState, useEffect } from 'react';
import {
  Modal,
  View,
  Text,
  TextInput,
  Pressable,
  StyleSheet,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  ActivityIndicator,
} from 'react-native';
import { AlertTriangle, Lock, Trash2, X } from 'lucide-react-native';
import {
  CARTOON_COLORS,
  CARTOON_FONTS,
  CartoonButton,
} from './cartoon/CartoonUI';
import { usersApi } from '../services/api';

interface DeleteAccountModalProps {
  visible: boolean;
  username: string;
  onClose: () => void;
  onDeleted: () => void;
}

export const DeleteAccountModal: React.FC<DeleteAccountModalProps> = ({
  visible,
  username,
  onClose,
  onDeleted,
}) => {
  const [password, setPassword] = useState('');
  const [errorText, setErrorText] = useState<string | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);

  useEffect(() => {
    if (visible) {
      setPassword('');
      setErrorText(null);
      setIsDeleting(false);
    }
  }, [visible]);

  const handleConfirmDelete = async () => {
    if (!password.trim()) {
      setErrorText('Onaylamak için mevcut şifrenizi girin.');
      return;
    }

    setErrorText(null);
    setIsDeleting(true);
    try {
      await usersApi.deleteAccount(password);
      onDeleted();
    } catch (err: any) {
      setErrorText(err?.message || 'Hesap silinemedi. Lütfen tekrar deneyin.');
    } finally {
      setIsDeleting(false);
    }
  };

  return (
    <Modal
      visible={visible}
      transparent
      statusBarTranslucent
      animationType="fade"
      onRequestClose={() => {
        if (!isDeleting) onClose();
      }}
    >
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        style={styles.overlay}
      >
        <Pressable
          style={StyleSheet.absoluteFill}
          onPress={() => {
            if (!isDeleting) onClose();
          }}
        />
        <View style={styles.cardWrapper}>
          <View style={styles.cardShadow} pointerEvents="none" />
          <View style={styles.cardBody}>
            <View style={styles.header}>
              <View style={styles.headerTitleGroup}>
                <View style={styles.badgeIcon}>
                  <AlertTriangle size={16} color="#FFFFFF" strokeWidth={2.8} />
                </View>
                <View style={styles.headerTextCol}>
                  <Text style={styles.title}>Hesabı Sil</Text>
                  <Text style={styles.subtitle} numberOfLines={1}>
                    @{username}
                  </Text>
                </View>
              </View>

              <Pressable
                onPress={() => {
                  if (!isDeleting) onClose();
                }}
                style={styles.closeBtn}
              >
                <X size={18} color="#000000" strokeWidth={2.8} />
              </Pressable>
            </View>

            <ScrollView
              style={styles.scrollArea}
              contentContainerStyle={styles.scrollContent}
              showsVerticalScrollIndicator={false}
              keyboardShouldPersistTaps="handled"
            >
              <View style={styles.warningBox}>
                <Text style={styles.warningTitle}>Bu işlem geri alınamaz!</Text>
                <Text style={styles.warningText}>
                  Hesabın pasife alınacak, yüklediğin tüm memeler yayından kaldırılacak,
                  verdiğin yıldız puanları ve bekleyen taleplerin geçersiz sayılacak.
                  E-posta adresin ve kullanıcı adın tekrar kayıt için serbest bırakılacaktır.
                </Text>
              </View>

              <View style={styles.labelRow}>
                <Lock size={15} color="#000000" strokeWidth={2.8} />
                <Text style={styles.fieldLabel}>Onay için Mevcut Şifren</Text>
              </View>

              <View style={styles.inputBox}>
                <TextInput
                  value={password}
                  onChangeText={(val) => {
                    setPassword(val);
                    if (errorText) setErrorText(null);
                  }}
                  placeholder="Şifrenizi girin"
                  placeholderTextColor="#777777"
                  secureTextEntry
                  editable={!isDeleting}
                  style={styles.input}
                />
              </View>

              {errorText ? <Text style={styles.errorText}>{errorText}</Text> : null}

              {isDeleting ? (
                <View style={styles.loadingRow}>
                  <ActivityIndicator size="small" color="#000000" />
                  <Text style={styles.loadingText}>Hesap siliniyor...</Text>
                </View>
              ) : (
                <View style={styles.actionsCol}>
                  <CartoonButton
                    label="Hesabımı Kalıcı Olarak Sil"
                    onPress={handleConfirmDelete}
                    bgColor="#EF4444"
                    textColor="#FFFFFF"
                    icon={<Trash2 size={16} color="#FFFFFF" strokeWidth={2.8} />}
                    borderRadius={16}
                    shadowSize={3}
                    style={styles.actionBtn}
                    faceStyle={styles.actionBtnFace}
                  />
                  <CartoonButton
                    label="Vazgeç"
                    onPress={onClose}
                    bgColor="#F1F5F9"
                    textColor="#000000"
                    borderRadius={16}
                    shadowSize={2.5}
                    style={styles.actionBtn}
                    faceStyle={styles.actionBtnFace}
                  />
                </View>
              )}
            </ScrollView>
          </View>
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
};

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(15, 23, 42, 0.65)',
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 14,
    paddingVertical: 20,
  },
  cardWrapper: {
    width: '100%',
    maxWidth: 420,
    position: 'relative',
  },
  cardShadow: {
    position: 'absolute',
    top: 6,
    left: 6,
    right: -6,
    bottom: -6,
    backgroundColor: '#000000',
    borderRadius: 24,
  },
  cardBody: {
    backgroundColor: '#FFFFFF',
    borderRadius: 24,
    borderWidth: 3,
    borderColor: '#000000',
    overflow: 'hidden',
    maxHeight: '88%',
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 14,
    backgroundColor: '#FEE2E2',
    borderBottomWidth: 2.5,
    borderBottomColor: '#000000',
  },
  headerTitleGroup: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    flex: 1,
    paddingRight: 8,
  },
  headerTextCol: {
    flex: 1,
  },
  badgeIcon: {
    width: 34,
    height: 34,
    borderRadius: 12,
    backgroundColor: '#EF4444',
    borderWidth: 2,
    borderColor: '#000000',
    alignItems: 'center',
    justifyContent: 'center',
  },
  title: {
    fontSize: 17,
    ...CARTOON_FONTS.bold,
    color: '#000000',
  },
  subtitle: {
    fontSize: 12,
    ...CARTOON_FONTS.semiBold,
    color: '#475569',
  },
  closeBtn: {
    width: 34,
    height: 34,
    borderRadius: 17,
    backgroundColor: CARTOON_COLORS.yellow,
    borderWidth: 2,
    borderColor: '#000000',
    alignItems: 'center',
    justifyContent: 'center',
  },
  scrollArea: {
    maxHeight: 460,
  },
  scrollContent: {
    padding: 16,
    gap: 12,
  },
  warningBox: {
    backgroundColor: '#FEF2F2',
    borderWidth: 2,
    borderColor: '#EF4444',
    borderRadius: 16,
    padding: 12,
    gap: 6,
  },
  warningTitle: {
    fontSize: 14,
    ...CARTOON_FONTS.bold,
    color: '#B91C1C',
  },
  warningText: {
    fontSize: 13,
    lineHeight: 19,
    ...CARTOON_FONTS.semiBold,
    color: '#334155',
  },
  labelRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginTop: 2,
  },
  fieldLabel: {
    fontSize: 13.5,
    ...CARTOON_FONTS.bold,
    color: '#000000',
  },
  inputBox: {
    backgroundColor: '#F8FAFC',
    borderWidth: 2.5,
    borderColor: '#000000',
    borderRadius: 14,
    paddingHorizontal: 12,
    paddingVertical: Platform.OS === 'ios' ? 11 : 6,
  },
  input: {
    fontSize: 14,
    ...CARTOON_FONTS.semiBold,
    color: '#000000',
  },
  errorText: {
    fontSize: 12.5,
    ...CARTOON_FONTS.bold,
    color: '#DC2626',
  },
  loadingRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 10,
    paddingVertical: 12,
  },
  loadingText: {
    fontSize: 14,
    ...CARTOON_FONTS.bold,
    color: '#000000',
  },
  actionsCol: {
    gap: 10,
    marginTop: 4,
  },
  actionBtn: {
    width: '100%',
  },
  actionBtnFace: {
    paddingVertical: 11,
    paddingHorizontal: 12,
  },
});
