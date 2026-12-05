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
              <View style={styles.newReqHeaderTitleWrap}>
                <Text style={{ fontSize: 22 }}>🕵️‍♂️</Text>
                <Text style={styles.newReqHeaderTitle} numberOfLines={2}>
                  Aklındaki Meme'i Tarif Et
                </Text>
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
              style={styles.formScroll}
              contentContainerStyle={styles.formScrollContent}
              bounces={false}
              showsVerticalScrollIndicator={false}
              keyboardShouldPersistTaps="handled"
            >
              {/* Title Input */}
              <Text style={[styles.inputLabel, styles.firstInputLabel]}>Başlık / Kısa Tanım *</Text>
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
            </ScrollView>

            {/* Submit Button */}
            <View style={styles.newReqActionsRow}>
              <CartoonButton
                label={isCreating ? 'Yayınlanıyor...' : 'Talebi Topluluğa Sor 🚀'}
                bgColor={CARTOON_COLORS.yellow}
                onPress={onSubmit}
                style={styles.submitBtn}
                faceStyle={styles.submitBtnFace}
                textStyle={styles.submitBtnText}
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
    maxHeight: '90%',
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
    paddingHorizontal: 16,
    paddingTop: 14,
    paddingBottom: 14,
  },
  newReqHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 4,
  },
  newReqHeaderTitleWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    flex: 1,
    flexShrink: 1,
    marginRight: 8,
  },
  newReqHeaderTitle: {
    ...CARTOON_FONTS.extraBold,
    fontSize: 17,
    color: '#000000',
    flexShrink: 1,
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
    flexShrink: 0,
  },
  newReqHeaderSubtitle: {
    ...CARTOON_FONTS.bold,
    fontSize: 12,
    color: '#64748B',
    lineHeight: 16,
    marginBottom: 8,
  },
  formScroll: {
    flexGrow: 0,
  },
  formScrollContent: {
    paddingBottom: 2,
  },
  inputLabel: {
    ...CARTOON_FONTS.extraBold,
    fontSize: 12,
    color: '#000000',
    marginBottom: 4,
    marginTop: 10,
  },
  firstInputLabel: {
    marginTop: 2,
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
    height: 88,
    textAlignVertical: 'top',
  },
  newReqActionsRow: {
    marginTop: 12,
    width: '100%',
    alignItems: 'center',
  },
  submitBtn: {
    width: '100%',
    maxWidth: 420,
    alignSelf: 'center',
  },
  submitBtnFace: {
    width: '100%',
    paddingVertical: 12,
  },
  submitBtnText: {
    fontSize: 15,
  },
});
