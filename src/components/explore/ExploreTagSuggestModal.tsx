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
import { Check, Info, Plus, X } from 'lucide-react-native';
import {
  CartoonButton,
  CartoonCornerGloss,
  CARTOON_COLORS,
  CARTOON_FONTS,
} from '../cartoon/CartoonUI';
import { exploreModalStyles } from './exploreModalStyles';

interface ExploreTagSuggestModalProps {
  visible: boolean;
  insetTop: number;
  insetBottom: number;
  suggestedTags: string[];
  tagInput: string;
  error: string | null;
  onChangeTagInput: (val: string) => void;
  onAddTag: () => void;
  onRemoveTag: (tag: string) => void;
  onClose: () => void;
  onSubmit: () => void;
}

export const ExploreTagSuggestModal: React.FC<ExploreTagSuggestModalProps> = ({
  visible,
  insetTop,
  insetBottom,
  suggestedTags,
  tagInput,
  error,
  onChangeTagInput,
  onAddTag,
  onRemoveTag,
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
                <View
                  style={[
                    exploreModalStyles.reportBadgeIcon,
                    { backgroundColor: CARTOON_COLORS.yellow },
                  ]}
                >
                  <Plus size={18} color="#000000" strokeWidth={3} />
                </View>
                <Text style={exploreModalStyles.reportModalTitle}>Etiket Öner</Text>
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
              <View style={styles.suggestInfoBanner}>
                <CartoonCornerGloss size="xs" top={2} left={3} />
                <Info size={18} color="#000000" strokeWidth={2.6} />
                <Text style={styles.suggestInfoText}>
                  Önerdiğiniz etiketler sistem tarafından incelenip onaylandığında
                  bu meme'e dahil edilecektir.
                </Text>
              </View>

              <Text style={exploreModalStyles.reportSectionLabel}>
                Önerilen Etiketler ({suggestedTags.length})
              </Text>

              {suggestedTags.length > 0 ? (
                <ScrollView
                  horizontal
                  showsHorizontalScrollIndicator={false}
                  style={styles.suggestedModalTagsScroll}
                  contentContainerStyle={styles.suggestedModalTagsRow}
                >
                  {suggestedTags.map((tag, idx) => (
                    <View key={tag} style={styles.suggestedModalChipWrap}>
                      <View style={styles.suggestedModalChipShadow} />
                      <View
                        style={[
                          styles.suggestedModalChipFace,
                          {
                            backgroundColor:
                              idx % 2 === 0
                                ? CARTOON_COLORS.pastelYellow
                                : CARTOON_COLORS.pastelGreen,
                          },
                        ]}
                      >
                        <CartoonCornerGloss size="xs" top={2} left={3} />
                        <Text style={styles.suggestedModalChipText}>#{tag}</Text>
                        <Pressable
                          onPress={() => onRemoveTag(tag)}
                          style={styles.suggestedModalChipRemove}
                        >
                          <X size={12} color="#000000" strokeWidth={3} />
                        </Pressable>
                      </View>
                    </View>
                  ))}
                </ScrollView>
              ) : (
                <Text style={styles.suggestEmptyHint}>
                  Henüz etiket eklemediniz. Aşağıdan yazıp "+" butonuna
                  basabilirsiniz.
                </Text>
              )}

              <Text style={exploreModalStyles.reportSectionLabel}>Yeni Etiket Ekle</Text>
              <View style={styles.suggestInputRow}>
                <View style={styles.suggestInputBox}>
                  <CartoonCornerGloss size="xs" top={2} left={4} />
                  <Text style={styles.suggestHashPrefix}>#</Text>
                  <TextInput
                    value={tagInput}
                    onChangeText={onChangeTagInput}
                    placeholder="komik, tepki, kedi..."
                    placeholderTextColor="#777777"
                    style={styles.suggestTextInput}
                    returnKeyType="done"
                    onSubmitEditing={onAddTag}
                    autoCapitalize="none"
                    autoCorrect={false}
                  />
                </View>

                <CartoonButton
                  label="Ekle"
                  onPress={onAddTag}
                  bgColor={CARTOON_COLORS.yellow}
                  icon={<Plus size={16} color="#000000" strokeWidth={3} />}
                  borderRadius={16}
                  shadowSize={2.5}
                  style={styles.suggestAddBtn}
                  faceStyle={styles.suggestAddBtnFace}
                />
              </View>

              {error ? (
                <Text style={exploreModalStyles.reportErrorText}>{error}</Text>
              ) : null}

              <CartoonButton
                label="Önerileri Gönder"
                onPress={onSubmit}
                bgColor={CARTOON_COLORS.green}
                textColor="#000000"
                icon={<Check size={18} color="#000000" strokeWidth={3} />}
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
  suggestInfoBanner: {
    position: 'relative',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: CARTOON_COLORS.pastelBlue,
    borderWidth: 2.5,
    borderColor: '#000000',
    borderRadius: 16,
    paddingHorizontal: 12,
    paddingVertical: 10,
    marginBottom: 14,
  },
  suggestInfoText: {
    flex: 1,
    ...CARTOON_FONTS.bold,
    fontSize: 12.5,
    color: '#000000',
    lineHeight: 17,
  },
  suggestedModalTagsScroll: {
    width: '100%',
    flexGrow: 0,
    marginBottom: 12,
  },
  suggestedModalTagsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: 2,
    paddingVertical: 4,
  },
  suggestedModalChipWrap: {
    position: 'relative',
    marginBottom: 2,
  },
  suggestedModalChipShadow: {
    position: 'absolute',
    top: 3,
    left: 3,
    width: '100%',
    height: '100%',
    borderRadius: 16,
    backgroundColor: '#000000',
    zIndex: 1,
  },
  suggestedModalChipFace: {
    position: 'relative',
    zIndex: 2,
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 2,
    borderColor: '#000000',
    borderRadius: 16,
    paddingLeft: 10,
    paddingRight: 7,
    paddingVertical: 4,
    gap: 5,
  },
  suggestedModalChipText: {
    ...CARTOON_FONTS.extraBold,
    fontSize: 13,
    color: '#000000',
  },
  suggestedModalChipRemove: {
    width: 18,
    height: 18,
    borderRadius: 9,
    backgroundColor: 'rgba(255, 255, 255, 0.75)',
    borderWidth: 1.5,
    borderColor: '#000000',
    alignItems: 'center',
    justifyContent: 'center',
  },
  suggestEmptyHint: {
    ...CARTOON_FONTS.semiBold,
    fontSize: 12.5,
    color: '#64748B',
    marginBottom: 10,
  },
  suggestInputRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    width: '100%',
    marginBottom: 12,
  },
  suggestInputBox: {
    position: 'relative',
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    borderWidth: 2.5,
    borderColor: '#000000',
    borderRadius: 16,
    paddingHorizontal: 10,
    height: 44,
  },
  suggestHashPrefix: {
    ...CARTOON_FONTS.extraBold,
    fontSize: 16,
    color: '#8B5CF6',
    marginRight: 4,
    includeFontPadding: false,
    textAlignVertical: 'center',
  },
  suggestTextInput: {
    flex: 1,
    ...CARTOON_FONTS.semiBold,
    fontSize: 14,
    color: '#000000',
    paddingVertical: 0,
    height: '100%',
    includeFontPadding: false,
    textAlignVertical: 'center',
  },
  suggestAddBtn: {
    alignSelf: 'center',
    flexShrink: 0,
  },
  suggestAddBtnFace: {
    height: 44,
    paddingVertical: 0,
    paddingHorizontal: 12,
    borderWidth: 2.5,
  },
});
