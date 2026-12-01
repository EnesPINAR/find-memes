import React from 'react';
import {
  View,
  Text,
  TextInput,
  Pressable,
  Modal,
  StyleSheet,
  Platform,
  KeyboardAvoidingView,
} from 'react-native';
import { Link2, X } from 'lucide-react-native';
import {
  CartoonButton,
  CartoonCornerGloss,
  CARTOON_COLORS,
  CARTOON_FONTS,
} from '../cartoon/CartoonUI';

interface DetectiveLinkModalProps {
  visible: boolean;
  urlInput: string;
  onChangeUrlInput: (val: string) => void;
  titleInput: string;
  onChangeTitleInput: (val: string) => void;
  onClose: () => void;
  onApply: () => void;
}

export const DetectiveLinkModal: React.FC<DetectiveLinkModalProps> = ({
  visible,
  urlInput,
  onChangeUrlInput,
  titleInput,
  onChangeTitleInput,
  onClose,
  onApply,
}) => {
  return (
    <Modal
      visible={visible}
      animationType="fade"
      transparent={true}
      onRequestClose={onClose}
    >
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        style={styles.modalOverlay}
      >
        <View style={styles.linkModalCard}>
          <View style={styles.linkModalCardShadow} />
          <View style={styles.linkModalCardInner}>
            <CartoonCornerGloss size="md" top={3} left={5} />

            <View style={styles.linkModalHeader}>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                <Link2 size={20} color="#000000" strokeWidth={2.8} />
                <Text style={styles.linkModalTitle}>Meme Linki Yapıştır</Text>
              </View>
              <Pressable onPress={onClose} style={styles.closeBtn}>
                <X size={16} color="#000000" strokeWidth={2.8} />
              </Pressable>
            </View>

            <Text style={styles.linkModalSubtitle}>
              İnternetteki bir meme görselinin veya videosunun doğrudan bağlantısını girin.
            </Text>

            <Text style={styles.inputLabel}>Görsel / Video Linki (URL) *</Text>
            <TextInput
              value={urlInput}
              onChangeText={onChangeUrlInput}
              placeholder="https://example.com/meme.jpg"
              placeholderTextColor="#94A3B8"
              autoCapitalize="none"
              autoCorrect={false}
              keyboardType="url"
              style={styles.cartoonInput}
            />

            <Text style={styles.inputLabel}>Başlık / Not (İsteğe bağlı)</Text>
            <TextInput
              value={titleInput}
              onChangeText={onChangeTitleInput}
              placeholder="Örn: Gülümseyen köpek meme'i"
              placeholderTextColor="#94A3B8"
              style={styles.cartoonInput}
            />

            <View style={{ flexDirection: 'row', gap: 8, marginTop: 14 }}>
              <CartoonButton
                label="Vazgeç"
                bgColor="#E2E8F0"
                onPress={onClose}
                style={{ flex: 1 }}
              />
              <CartoonButton
                label="Meme'i Ekle 📎"
                bgColor={CARTOON_COLORS.green}
                onPress={onApply}
                style={{ flex: 1.4 }}
              />
            </View>
          </View>
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
};

const styles = StyleSheet.create({
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.65)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 16,
  },
  linkModalCard: {
    width: '100%',
    maxWidth: 400,
    position: 'relative',
  },
  linkModalCardShadow: {
    position: 'absolute',
    top: 6,
    left: 5,
    right: -5,
    bottom: -6,
    backgroundColor: '#000000',
    borderRadius: 24,
  },
  linkModalCardInner: {
    backgroundColor: '#FFFFFF',
    borderWidth: 3,
    borderColor: '#000000',
    borderRadius: 24,
    padding: 18,
  },
  linkModalHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 4,
  },
  linkModalTitle: {
    ...CARTOON_FONTS.extraBold,
    fontSize: 18,
    color: '#000000',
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
  linkModalSubtitle: {
    ...CARTOON_FONTS.bold,
    fontSize: 12,
    color: '#64748B',
    lineHeight: 16,
    marginBottom: 12,
  },
  inputLabel: {
    ...CARTOON_FONTS.extraBold,
    fontSize: 12,
    color: '#000000',
    marginBottom: 4,
    marginTop: 8,
  },
  cartoonInput: {
    backgroundColor: '#F8FAFC',
    borderWidth: 2,
    borderColor: '#000000',
    borderRadius: 12,
    paddingHorizontal: 12,
    paddingVertical: 8,
    ...CARTOON_FONTS.bold,
    fontSize: 13,
    color: '#000000',
  },
});
