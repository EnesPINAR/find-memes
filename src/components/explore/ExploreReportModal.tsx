import React from 'react';
import {
  View,
  Text,
  TextInput,
  Pressable,
  ScrollView,
  Modal,
  StyleSheet,
  KeyboardAvoidingView,
  Platform,
} from 'react-native';
import { Check, Flag, X } from 'lucide-react-native';
import {
  CartoonButton,
  CARTOON_COLORS,
  CARTOON_FONTS,
} from '../cartoon/CartoonUI';
import { exploreModalStyles } from './exploreModalStyles';

const REPORT_REASONS = [
  'Uygunsuz / Müstehcen İçerik',
  'Spam veya Alakasız Meme',
  'Nefret Söylemi / Hakaret',
  'Telif Hakkı / Çalıntı İçerik',
  'Diğer',
];

interface ExploreReportModalProps {
  visible: boolean;
  memeTitle: string;
  insetTop: number;
  insetBottom: number;
  selectedReason: string;
  description: string;
  error: string | null;
  onSelectReason: (reason: string) => void;
  onChangeDescription: (val: string) => void;
  onClose: () => void;
  onSubmit: () => void;
}

export const ExploreReportModal: React.FC<ExploreReportModalProps> = ({
  visible,
  memeTitle,
  insetTop,
  insetBottom,
  selectedReason,
  description,
  error,
  onSelectReason,
  onChangeDescription,
  onClose,
  onSubmit,
}) => {
  return (
    <Modal
      visible={visible}
      transparent
      statusBarTranslucent
      animationType="fade"
      onRequestClose={onClose}
    >
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        style={[
          exploreModalStyles.reportOverlay,
          {
            paddingTop: Math.max(insetTop + 12, 20),
            paddingBottom: Math.max(insetBottom + 12, 20),
          },
        ]}
      >
        <Pressable style={StyleSheet.absoluteFill} onPress={onClose} />
        <View style={exploreModalStyles.reportCardWrapper}>
          <View style={exploreModalStyles.reportCardShadow} pointerEvents="none" />
          <View style={exploreModalStyles.reportCardBody}>
            <View style={exploreModalStyles.reportHeaderRow}>
              <View style={exploreModalStyles.reportHeaderTitleGroup}>
                <View style={exploreModalStyles.reportBadgeIcon}>
                  <Flag size={16} color="#FFFFFF" strokeWidth={2.8} />
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={exploreModalStyles.reportModalTitle}>Meme'i Bildir</Text>
                  <Text style={exploreModalStyles.reportModalSubtitle} numberOfLines={1}>
                    {memeTitle}
                  </Text>
                </View>
              </View>

              <Pressable onPress={onClose} style={exploreModalStyles.reportCloseBtn}>
                <X size={18} color="#000000" strokeWidth={2.8} />
              </Pressable>
            </View>

            <ScrollView
              style={exploreModalStyles.reportScrollArea}
              contentContainerStyle={exploreModalStyles.reportScrollContent}
              showsVerticalScrollIndicator={true}
              keyboardShouldPersistTaps="handled"
            >
              <Text style={exploreModalStyles.reportSectionLabel}>Rapor Sebebi</Text>
              <View style={styles.reasonsList}>
                {REPORT_REASONS.map((reason) => {
                  const isSelected = selectedReason === reason;
                  return (
                    <Pressable
                      key={reason}
                      onPress={() => onSelectReason(reason)}
                      style={[
                        styles.reasonOptionRow,
                        isSelected && styles.reasonOptionSelected,
                      ]}
                    >
                      <View
                        style={[
                          styles.reasonRadioCircle,
                          isSelected && styles.reasonRadioSelected,
                        ]}
                      >
                        {isSelected && (
                          <Check size={12} color="#000000" strokeWidth={3.5} />
                        )}
                      </View>
                      <Text style={styles.reasonOptionText}>{reason}</Text>
                    </Pressable>
                  );
                })}
              </View>

              <Text style={exploreModalStyles.reportSectionLabel}>Açıklama</Text>
              <View style={styles.reportInputWrapper}>
                <TextInput
                  value={description}
                  onChangeText={onChangeDescription}
                  placeholder="Lütfen bildirim nedeninizi kısaca açıklayın..."
                  placeholderTextColor="#777777"
                  multiline
                  numberOfLines={3}
                  style={styles.reportTextArea}
                />
              </View>

              {error ? (
                <Text style={exploreModalStyles.reportErrorText}>{error}</Text>
              ) : null}

              <CartoonButton
                label="Raporu Gönder"
                onPress={onSubmit}
                bgColor="#EF4444"
                textColor="#FFFFFF"
                icon={<Flag size={16} color="#FFFFFF" strokeWidth={2.6} />}
                borderRadius={18}
                shadowSize={3}
                style={exploreModalStyles.reportSubmitBtn}
                faceStyle={exploreModalStyles.reportSubmitFace}
              />
            </ScrollView>
          </View>
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
};

const styles = StyleSheet.create({
  reasonsList: {
    gap: 6,
    marginBottom: 12,
  },
  reasonOptionRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    backgroundColor: '#FFFFFF',
    borderWidth: 2,
    borderColor: '#000000',
    borderRadius: 14,
    paddingHorizontal: 12,
    paddingVertical: 8,
  },
  reasonOptionSelected: {
    backgroundColor: CARTOON_COLORS.pastelYellow,
  },
  reasonRadioCircle: {
    width: 20,
    height: 20,
    borderRadius: 10,
    borderWidth: 2,
    borderColor: '#000000',
    backgroundColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
  },
  reasonRadioSelected: {
    backgroundColor: CARTOON_COLORS.yellow,
  },
  reasonOptionText: {
    ...CARTOON_FONTS.bold,
    fontSize: 13,
    color: '#000000',
    flex: 1,
  },
  reportInputWrapper: {
    backgroundColor: '#FFFFFF',
    borderWidth: 2.5,
    borderColor: '#000000',
    borderRadius: 16,
    paddingHorizontal: 12,
    paddingVertical: 8,
    marginBottom: 10,
  },
  reportTextArea: {
    ...CARTOON_FONTS.semiBold,
    fontSize: 14,
    color: '#000000',
    minHeight: 68,
    textAlignVertical: 'top',
  },
});
