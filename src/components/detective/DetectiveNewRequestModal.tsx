import React from 'react';
import {
  View,
  Text,
  TextInput,
  Pressable,
  ScrollView,
  Modal,
  StyleSheet,
  Platform,
  KeyboardAvoidingView,
} from 'react-native';
import { X } from 'lucide-react-native';
import {
  CartoonButton,
  CartoonCornerGloss,
  CARTOON_COLORS,
  CARTOON_FONTS,
} from '../cartoon/CartoonUI';

interface DetectiveNewRequestModalProps {
  visible: boolean;
  title: string;
  onChangeTitle: (val: string) => void;
  description: string;
  onChangeDescription: (val: string) => void;
  tags: string;
  onChangeTags: (val: string) => void;
  isCreating: boolean;
  onClose: () => void;
  onSubmit: () => void;
}

export const DetectiveNewRequestModal: React.FC<DetectiveNewRequestModalProps> = ({
  visible,
  title,
  onChangeTitle,
  description,
  onChangeDescription,
  tags,
  onChangeTags,
  isCreating,
  onClose,
  onSubmit,
}) => {
  return (
    <Modal
      visible={visible}
      animationType="slide"
      transparent={true}
      onRequestClose={onClose}
    >
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        style={styles.newReqModalOverlay}
      >
        <View style={styles.newReqModalCard}>
          {/* 3D Black Shadow */}
          <View style={styles.newReqModalCardShadow} />

          <View style={styles.newReqModalCardInner}>
            <CartoonCornerGloss size="lg" top={4} left={6} />

            {/* Modal Header */}
            <View style={styles.newReqHeader}>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                <Text style={{ fontSize: 24 }}>🕵️‍♂️</Text>
                <Text style={styles.newReqHeaderTitle}>Aklındaki Meme'i Tarif Et</Text>
              </View>
              <Pressable onPress={onClose} style={styles.newReqCloseBtn}>
                <X size={18} color="#000000" strokeWidth={3} />
              </Pressable>
            </View>

            <Text style={styles.newReqHeaderSubtitle}>
              Görselini hatırlayamadığın sahneyi, replikleri ve kişileri anlat; topluluk sana bulsun!
            </Text>

            {/* Form Inputs */}
            <ScrollView
              style={{ maxHeight: 260 }}
              showsVerticalScrollIndicator={false}
              keyboardShouldPersistTaps="handled"
            >
              {/* Title Input */}
              <Text style={styles.inputLabel}>Başlık / Kısa Tanım *</Text>
              <TextInput
                value={title}
                onChangeText={onChangeTitle}
                placeholder="Örn: Masada sebze tabağı önünde oturan kediye bağıran kadın"
                placeholderTextColor="#94A3B8"
                style={styles.cartoonInput}
                maxLength={100}
              />

              {/* Detailed Description Input */}
              <Text style={styles.inputLabel}>Detaylı Tasvir / Sahne *</Text>
              <TextInput
                value={description}
                onChangeText={onChangeDescription}
                placeholder="Sahneyi ayrıntılı anlat: Kimler var? Ne yapıyorlar? Ne konuşuluyor? Çizim mi gerçek mi?"
                placeholderTextColor="#94A3B8"
                style={[styles.cartoonInput, styles.cartoonInputArea]}
                multiline
                numberOfLines={4}
                textAlignVertical="top"
              />

              {/* Tags Input */}
              <Text style={styles.inputLabel}>Etiketler (Virgülle ayırın)</Text>
              <TextInput
                value={tags}
                onChangeText={onChangeTags}
                placeholder="kedi, bağıran kadın, tartışma, sarışın"
                placeholderTextColor="#94A3B8"
                style={styles.cartoonInput}
              />
            </ScrollView>

            {/* Submit Button */}
            <View style={styles.newReqActionsRow}>
              <CartoonButton
                label={isCreating ? 'Yayınlanıyor...' : 'Talebi Topluluğa Sor 🚀'}
                bgColor={CARTOON_COLORS.yellow}
                onPress={onSubmit}
              />
            </View>
          </View>
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
};

const styles = StyleSheet.create({
  newReqModalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.65)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 16,
  },
  newReqModalCard: {
    width: '100%',
    maxWidth: 420,
    position: 'relative',
  },
  newReqModalCardShadow: {
    position: 'absolute',
    top: 6,
    left: 5,
    right: -5,
    bottom: -6,
    backgroundColor: '#000000',
    borderRadius: 24,
  },
  newReqModalCardInner: {
    backgroundColor: '#FFFFFF',
    borderWidth: 3,
    borderColor: '#000000',
    borderRadius: 24,
    padding: 18,
    maxHeight: '92%',
  },
  newReqHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 4,
  },
  newReqHeaderTitle: {
    ...CARTOON_FONTS.extraBold,
    fontSize: 18,
    color: '#000000',
  },
  newReqCloseBtn: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: '#F1F5F9',
    borderWidth: 2,
    borderColor: '#000000',
    alignItems: 'center',
    justifyContent: 'center',
  },
  newReqHeaderSubtitle: {
    ...CARTOON_FONTS.bold,
    fontSize: 12,
    color: '#64748B',
    lineHeight: 16,
    marginBottom: 14,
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
  cartoonInputArea: {
    height: 85,
    textAlignVertical: 'top',
  },
  newReqActionsRow: {
    marginTop: 14,
    width: '100%',
    paddingBottom: 2,
  },
});
