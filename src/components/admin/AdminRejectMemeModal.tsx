import React from 'react';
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
} from 'react-native';
import { ShieldAlert, X } from 'lucide-react-native';
import {
  CartoonCard,
  CartoonButton,
  CARTOON_FONTS,
} from '../cartoon/CartoonUI';
import { adminCardStyles } from './adminCardStyles';

export const REJECT_MEME_REASON_OPTIONS = [
  'Uygunsuz / Müstehcen İçerik',
  'Spam veya Alakasız İçerik',
  'Düşük Görsel / Video Kalitesi',
  'Tekrarlayan / Sistemde Zaten Mevcut Meme',
  'Telif Hakkı / Çalıntı İçerik',
  'Nefret Söylemi / Hakaret',
  'Diğer (Özel Açıklama)',
];

interface AdminRejectMemeModalProps {
  visible: boolean;
  memeTitle?: string;
  selectedReason: string;
  onSelectReason: (reason: string) => void;
  customNote: string;
  onChangeCustomNote: (note: string) => void;
  isRejecting: boolean;
  onConfirm: () => void;
  onClose: () => void;
}

export const AdminRejectMemeModal: React.FC<AdminRejectMemeModalProps> = ({
  visible,
  memeTitle,
  selectedReason,
  onSelectReason,
  customNote,
  onChangeCustomNote,
  isRejecting,
  onConfirm,
  onClose,
}) => {
  return (
    <Modal
      visible={visible}
      transparent
      animationType="slide"
      onRequestClose={onClose}
    >
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        style={styles.modalOverlay}
      >
        <View style={styles.modalBackdropPressable}>
          <Pressable style={StyleSheet.absoluteFill} onPress={onClose} />
          <View style={styles.modalCardWrap}>
            <CartoonCard
              borderRadius={24}
              shadowOffset={5}
              bgColor="#FFFFFF"
              style={{ width: '100%' }}
              contentStyle={styles.modalCardInner}
            >
              {/* Modal Header */}
              <View style={styles.modalHeaderRow}>
                <View style={styles.modalHeaderTitleGroup}>
                  <View style={[styles.modalHeaderBadge, { backgroundColor: '#FEE2E2' }]}>
                    <ShieldAlert size={16} color="#B91C1C" strokeWidth={2.8} />
                  </View>
                  <View style={{ flex: 1 }}>
                    <Text style={styles.modalHeaderTitle}>Meme'i Reddet</Text>
                    {memeTitle ? (
                      <Text style={styles.modalHeaderSub} numberOfLines={1}>
                        {memeTitle}
                      </Text>
                    ) : null}
                  </View>
                </View>
                <Pressable onPress={onClose} style={styles.modalCloseBtn}>
                  <X size={18} color="#000000" strokeWidth={3} />
                </Pressable>
              </View>

              <Text style={styles.promptText}>
                Lütfen bu meme'in reddedilme sebebini seçiniz (kullanıcıya bildirim olarak iletilecektir):
              </Text>

              {/* Reason Radio Options */}
              <View style={styles.reasonRadioList}>
                {REJECT_MEME_REASON_OPTIONS.map((opt) => {
                  const isSelected = selectedReason === opt;
                  return (
                    <Pressable
                      key={opt}
                      onPress={() => onSelectReason(opt)}
                      style={[
                        styles.reasonRadioItem,
                        isSelected && styles.reasonRadioItemSelected,
                      ]}
                    >
                      <View
                        style={[
                          styles.radioCircle,
                          isSelected && styles.radioCircleSelected,
                        ]}
                      >
                        {isSelected && <View style={styles.radioInnerDot} />}
                      </View>
                      <Text
                        style={[
                          styles.reasonRadioLabel,
                          isSelected && styles.reasonRadioLabelSelected,
                        ]}
                      >
                        {opt}
                      </Text>
                    </Pressable>
                  );
                })}
              </View>

              {/* Custom Note input if 'Diğer' is selected */}
              {selectedReason === 'Diğer (Özel Açıklama)' && (
                <View style={[styles.textInputBox, { marginTop: 6 }]}>
                  <TextInput
                    value={customNote}
                    onChangeText={onChangeCustomNote}
                    placeholder="Reddedilme sebebini yazın..."
                    placeholderTextColor="#94A3B8"
                    style={styles.textInputField}
                  />
                </View>
              )}

              {/* Confirm Reject Button */}
              <View style={[adminCardStyles.actionButtonsRow, { marginTop: 18 }]}>
                {isRejecting ? (
                  <ActivityIndicator size="small" color="#000000" style={{ flex: 1 }} />
                ) : (
                  <CartoonButton
                    label="Reddet ve Bildir ✕"
                    onPress={onConfirm}
                    bgColor="#EF4444"
                    textColor="#FFFFFF"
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
    width: 32,
    height: 32,
    borderRadius: 16,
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
  promptText: {
    fontSize: 12.5,
    ...CARTOON_FONTS.semiBold,
    color: '#475569',
    marginBottom: 10,
    lineHeight: 16,
  },
  reasonRadioList: {
    gap: 8,
    marginVertical: 4,
  },
  reasonRadioItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingVertical: 8,
    paddingHorizontal: 10,
    borderRadius: 12,
    borderWidth: 1.5,
    borderColor: '#CBD5E1',
    backgroundColor: '#F8FAFC',
  },
  reasonRadioItemSelected: {
    borderColor: '#000000',
    backgroundColor: '#FEF2F2',
  },
  radioCircle: {
    width: 18,
    height: 18,
    borderRadius: 9,
    borderWidth: 2,
    borderColor: '#94A3B8',
    alignItems: 'center',
    justifyContent: 'center',
  },
  radioCircleSelected: {
    borderColor: '#DC2626',
  },
  radioInnerDot: {
    width: 9,
    height: 9,
    borderRadius: 4.5,
    backgroundColor: '#DC2626',
  },
  reasonRadioLabel: {
    fontSize: 12,
    ...CARTOON_FONTS.semiBold,
    color: '#334155',
    flex: 1,
  },
  reasonRadioLabelSelected: {
    ...CARTOON_FONTS.bold,
    color: '#991B1B',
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
  textInputField: {
    flex: 1,
    fontSize: 14,
    ...CARTOON_FONTS.semiBold,
    color: '#000000',
  },
});
