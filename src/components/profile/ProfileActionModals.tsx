import React from 'react';
import {
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { Image as ExpoImage } from 'expo-image';
import { Check, Flag, Info, Plus, Trash2, X } from 'lucide-react-native';
import {
  CARTOON_COLORS,
  CARTOON_FONTS,
  CartoonButton,
  CartoonCornerGloss,
} from '../cartoon/CartoonUI';
import { VideoPreviewPlayer } from '../VideoPreviewPlayer';
import { profileModalStyles } from './profileModalStyles';

export const REPORT_REASONS = [
  'Telif Hakkı / Çalıntı İçerik',
  'Uygunsuz veya Rahatsız Edici Görsel',
  'Yanlış / Alakasız Etiketler',
  'Spam veya Reklam İçeriği',
  'Diğer Nedenler',
];

export const DELETE_REQUEST_REASONS = [
  'Yanlış görsel veya hatalı etiket yükledim',
  'Daha yüksek kaliteli versiyonunu yükleyeceğim',
  'Tekrarlanan (kopya) yükleme yaptım',
  'Diğer Nedenler',
];

interface DeleteMemeRequestModalProps {
  visible: boolean;
  memeTitle: string;
  modalSafePadding: { paddingTop: number };
  selectedReason: string;
  onSelectReason: (reason: string) => void;
  note: string;
  onChangeNote: (val: string) => void;
  onSubmit: () => void;
  onClose: () => void;
}

export const DeleteMemeRequestModal: React.FC<DeleteMemeRequestModalProps> = ({
  visible,
  memeTitle,
  modalSafePadding,
  selectedReason,
  onSelectReason,
  note,
  onChangeNote,
  onSubmit,
  onClose,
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
        style={[profileModalStyles.reportOverlay, modalSafePadding]}
      >
        <Pressable style={StyleSheet.absoluteFill} onPress={onClose} />
        <View style={profileModalStyles.reportCardWrapper}>
          <View style={profileModalStyles.reportCardShadow} pointerEvents="none" />
          <View style={profileModalStyles.reportCardBody}>
            <View style={profileModalStyles.reportHeaderRow}>
              <View style={profileModalStyles.reportHeaderTitleGroup}>
                <View style={profileModalStyles.reportBadgeIcon}>
                  <Trash2 size={16} color="#FFFFFF" strokeWidth={2.8} />
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={profileModalStyles.reportModalTitle}>Meme Silme Talebi</Text>
                  <Text style={profileModalStyles.reportModalSubtitle}>{memeTitle}</Text>
                </View>
              </View>

              <Pressable onPress={onClose} style={profileModalStyles.reportCloseBtn}>
                <X size={18} color="#000000" strokeWidth={2.8} />
              </Pressable>
            </View>

            <ScrollView
              style={profileModalStyles.reportScrollArea}
              contentContainerStyle={profileModalStyles.reportScrollContent}
              showsVerticalScrollIndicator={false}
              keyboardShouldPersistTaps="handled"
            >
              <View style={styles.suggestInfoBanner}>
                <CartoonCornerGloss size="xs" top={2} left={3} />
                <Info size={18} color="#000000" strokeWidth={2.6} />
                <Text style={styles.suggestInfoText}>
                  Eklediğiniz memelerin silinmesi için sistem (yönetici) onayı
                  gerekmektedir. Talebiniz onaylandığında meme kaldırılacaktır.
                </Text>
              </View>

              <Text style={profileModalStyles.reportSectionLabel}>Silme Nedeni</Text>
              <View style={profileModalStyles.reasonsList}>
                {DELETE_REQUEST_REASONS.map((reason) => {
                  const isSelected = selectedReason === reason;
                  return (
                    <Pressable
                      key={reason}
                      onPress={() => onSelectReason(reason)}
                      style={[
                        profileModalStyles.reasonOptionRow,
                        isSelected && profileModalStyles.reasonOptionSelected,
                      ]}
                    >
                      <View
                        style={[
                          profileModalStyles.reasonRadioCircle,
                          isSelected && profileModalStyles.reasonRadioSelected,
                        ]}
                      >
                        {isSelected && (
                          <Check size={12} color="#000000" strokeWidth={3.5} />
                        )}
                      </View>
                      <Text style={profileModalStyles.reasonOptionText}>{reason}</Text>
                    </Pressable>
                  );
                })}
              </View>

              <Text style={profileModalStyles.reportSectionLabel}>Ek Not (İsteğe Bağlı)</Text>
              <View style={profileModalStyles.reportInputWrapper}>
                <TextInput
                  value={note}
                  onChangeText={onChangeNote}
                  placeholder="Sistem yöneticisine iletmek istediğiniz not..."
                  placeholderTextColor="#777777"
                  multiline
                  numberOfLines={2}
                  style={profileModalStyles.reportTextArea}
                />
              </View>

              <CartoonButton
                label="Silme Onayına Gönder"
                onPress={onSubmit}
                bgColor="#EF4444"
                textColor="#FFFFFF"
                icon={<Trash2 size={16} color="#FFFFFF" strokeWidth={2.6} />}
                borderRadius={18}
                shadowSize={3}
                style={profileModalStyles.reportSubmitBtn}
                faceStyle={profileModalStyles.reportSubmitFace}
              />
            </ScrollView>
          </View>
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
};

interface AdminHistoryPreviewModalProps {
  preview: { url: string; title: string; isVideo: boolean } | null;
  insetsTop: number;
  windowHeight: number;
  onClose: () => void;
}

export const AdminHistoryPreviewModal: React.FC<AdminHistoryPreviewModalProps> = ({
  preview,
  insetsTop,
  windowHeight,
  onClose,
}) => {
  return (
    <Modal
      visible={Boolean(preview)}
      transparent
      statusBarTranslucent
      animationType="fade"
      onRequestClose={onClose}
    >
      <View style={styles.fullscreenBackdrop}>
        <View
          style={[
            styles.fullscreenTopBar,
            { paddingTop: Math.max(insetsTop + 8, 24) },
          ]}
        >
          <View style={styles.fullscreenTitleBlock}>
            <Text style={styles.fullscreenTitleText} numberOfLines={1}>
              {preview?.title}
            </Text>
          </View>
          <Pressable onPress={onClose} style={styles.fullscreenCloseBtn}>
            <CartoonCornerGloss size="sm" top={2} left={3} />
            <X size={22} color="#000000" strokeWidth={3} />
          </Pressable>
        </View>

        {preview?.isVideo ? (
          <View style={styles.fullscreenMediaArea}>
            <View style={styles.fullscreenVideoFrame}>
              <VideoPreviewPlayer
                uri={preview.url}
                height={Math.min(windowHeight * 0.56, 360)}
              />
            </View>
          </View>
        ) : (
          <Pressable style={styles.fullscreenMediaArea} onPress={onClose}>
            {preview ? (
              <ExpoImage
                source={{ uri: preview.url }}
                style={[styles.fullscreenImage, { height: windowHeight * 0.68 }]}
                contentFit="contain"
                cachePolicy="memory-disk"
              />
            ) : null}
          </Pressable>
        )}
      </View>
    </Modal>
  );
};

interface ReportMemeModalProps {
  visible: boolean;
  memeTitle: string;
  modalSafePadding: { paddingTop: number };
  selectedReason: string;
  onSelectReason: (reason: string) => void;
  description: string;
  onChangeDescription: (val: string) => void;
  errorText: string | null;
  onSubmit: () => void;
  onClose: () => void;
}

export const ReportMemeModal: React.FC<ReportMemeModalProps> = ({
  visible,
  memeTitle,
  modalSafePadding,
  selectedReason,
  onSelectReason,
  description,
  onChangeDescription,
  errorText,
  onSubmit,
  onClose,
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
        style={[profileModalStyles.reportOverlay, modalSafePadding]}
      >
        <Pressable style={StyleSheet.absoluteFill} onPress={onClose} />
        <View style={profileModalStyles.reportCardWrapper}>
          <View style={profileModalStyles.reportCardShadow} pointerEvents="none" />
          <View style={profileModalStyles.reportCardBody}>
            <View style={profileModalStyles.reportHeaderRow}>
              <View style={profileModalStyles.reportHeaderTitleGroup}>
                <View style={profileModalStyles.reportBadgeIcon}>
                  <Flag size={16} color="#FFFFFF" strokeWidth={2.8} />
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={profileModalStyles.reportModalTitle}>Meme&apos;i Bildir</Text>
                  <Text style={profileModalStyles.reportModalSubtitle}>{memeTitle}</Text>
                </View>
              </View>

              <Pressable onPress={onClose} style={profileModalStyles.reportCloseBtn}>
                <X size={18} color="#000000" strokeWidth={2.8} />
              </Pressable>
            </View>

            <ScrollView
              style={profileModalStyles.reportScrollArea}
              contentContainerStyle={profileModalStyles.reportScrollContent}
              showsVerticalScrollIndicator={true}
              keyboardShouldPersistTaps="handled"
            >
              <Text style={profileModalStyles.reportSectionLabel}>Rapor Sebebi</Text>
              <View style={profileModalStyles.reasonsList}>
                {REPORT_REASONS.map((reason) => {
                  const isSelected = selectedReason === reason;
                  return (
                    <Pressable
                      key={reason}
                      onPress={() => onSelectReason(reason)}
                      style={[
                        profileModalStyles.reasonOptionRow,
                        isSelected && profileModalStyles.reasonOptionSelected,
                      ]}
                    >
                      <View
                        style={[
                          profileModalStyles.reasonRadioCircle,
                          isSelected && profileModalStyles.reasonRadioSelected,
                        ]}
                      >
                        {isSelected && (
                          <Check size={12} color="#000000" strokeWidth={3.5} />
                        )}
                      </View>
                      <Text style={profileModalStyles.reasonOptionText}>{reason}</Text>
                    </Pressable>
                  );
                })}
              </View>

              <Text style={profileModalStyles.reportSectionLabel}>Açıklama</Text>
              <View style={profileModalStyles.reportInputWrapper}>
                <TextInput
                  value={description}
                  onChangeText={onChangeDescription}
                  placeholder="Lütfen bildirim nedeninizi kısaca açıklayın..."
                  placeholderTextColor="#777777"
                  multiline
                  numberOfLines={3}
                  style={profileModalStyles.reportTextArea}
                />
              </View>

              {errorText ? (
                <Text style={profileModalStyles.reportErrorText}>{errorText}</Text>
              ) : null}

              <CartoonButton
                label="Raporu Gönder"
                onPress={onSubmit}
                bgColor="#EF4444"
                textColor="#FFFFFF"
                icon={<Flag size={16} color="#FFFFFF" strokeWidth={2.6} />}
                borderRadius={18}
                shadowSize={3}
                style={profileModalStyles.reportSubmitBtn}
                faceStyle={profileModalStyles.reportSubmitFace}
              />
            </ScrollView>
          </View>
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
};

interface SuggestTagModalProps {
  visible: boolean;
  modalSafePadding: { paddingTop: number };
  suggestedTags: string[];
  tagInput: string;
  onChangeTagInput: (val: string) => void;
  onAddTag: (raw: string) => void;
  onRemoveTag: (tag: string) => void;
  errorText: string | null;
  onSubmit: () => void;
  onClose: () => void;
}

export const SuggestTagModal: React.FC<SuggestTagModalProps> = ({
  visible,
  modalSafePadding,
  suggestedTags,
  tagInput,
  onChangeTagInput,
  onAddTag,
  onRemoveTag,
  errorText,
  onSubmit,
  onClose,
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
        style={[profileModalStyles.reportOverlay, modalSafePadding]}
      >
        <Pressable style={StyleSheet.absoluteFill} onPress={onClose} />
        <View style={profileModalStyles.reportCardWrapper}>
          <View style={profileModalStyles.reportCardShadow} pointerEvents="none" />
          <View style={profileModalStyles.reportCardBody}>
            <View style={profileModalStyles.reportHeaderRow}>
              <View style={profileModalStyles.reportHeaderTitleGroup}>
                <View
                  style={[
                    profileModalStyles.reportBadgeIcon,
                    { backgroundColor: CARTOON_COLORS.yellow },
                  ]}
                >
                  <Plus size={18} color="#000000" strokeWidth={3} />
                </View>
                <Text style={profileModalStyles.reportModalTitle}>Etiket Öner</Text>
              </View>

              <Pressable onPress={onClose} style={profileModalStyles.reportCloseBtn}>
                <X size={18} color="#000000" strokeWidth={2.8} />
              </Pressable>
            </View>

            <ScrollView
              style={profileModalStyles.reportScrollArea}
              contentContainerStyle={profileModalStyles.reportScrollContent}
              showsVerticalScrollIndicator={true}
              keyboardShouldPersistTaps="handled"
            >
              <View style={styles.suggestInfoBanner}>
                <CartoonCornerGloss size="xs" top={2} left={3} />
                <Info size={18} color="#000000" strokeWidth={2.6} />
                <Text style={styles.suggestInfoText}>
                  Önerdiğiniz etiketler sistem tarafından incelenip
                  onaylandığında bu meme&apos;e dahil edilecektir.
                </Text>
              </View>

              <Text style={styles.suggestSectionLabel}>
                Önerilen Etiketler ({suggestedTags.length})
              </Text>

              {suggestedTags.length > 0 ? (
                <ScrollView
                  horizontal
                  showsHorizontalScrollIndicator={false}
                  style={styles.suggestedTagsScroll}
                  contentContainerStyle={styles.suggestedTagsRow}
                >
                  {suggestedTags.map((tag, idx) => (
                    <View key={tag} style={styles.suggestedChipWrap}>
                      <View style={styles.suggestedChipShadow} />
                      <View
                        style={[
                          styles.suggestedChipFace,
                          {
                            backgroundColor:
                              idx % 2 === 0
                                ? CARTOON_COLORS.pastelYellow
                                : CARTOON_COLORS.pastelGreen,
                          },
                        ]}
                      >
                        <CartoonCornerGloss size="xs" top={2} left={3} />
                        <Text style={styles.suggestedChipText}>#{tag}</Text>
                        <Pressable
                          onPress={() => onRemoveTag(tag)}
                          style={styles.suggestedChipRemove}
                          hitSlop={6}
                        >
                          <X size={12} color="#000000" strokeWidth={3} />
                        </Pressable>
                      </View>
                    </View>
                  ))}
                </ScrollView>
              ) : (
                <Text style={styles.suggestEmptyHint}>
                  Henüz etiket eklemediniz. Aşağıdan yazıp Ekle butonuna basabilirsiniz.
                </Text>
              )}

              <View style={styles.suggestInputRow}>
                <View style={styles.suggestTextInputBox}>
                  <Text style={styles.suggestHashPrefix}>#</Text>
                  <TextInput
                    value={tagInput}
                    onChangeText={(txt) => {
                      if (txt.includes(',')) {
                        const parts = txt.split(',');
                        const lastPart = parts.pop() || '';
                        onAddTag(parts.join(','));
                        onChangeTagInput(lastPart);
                      } else {
                        onChangeTagInput(txt);
                      }
                    }}
                    onSubmitEditing={() => {
                      if (tagInput.trim()) {
                        onAddTag(tagInput);
                        onChangeTagInput('');
                      }
                    }}
                    placeholder="yeni_etiket yazın..."
                    placeholderTextColor="#777777"
                    style={styles.suggestTextInput}
                    returnKeyType="done"
                    multiline={false}
                    numberOfLines={1}
                  />
                </View>

                <CartoonButton
                  label="Ekle"
                  onPress={() => {
                    if (tagInput.trim()) {
                      onAddTag(tagInput);
                      onChangeTagInput('');
                    }
                  }}
                  bgColor={CARTOON_COLORS.yellow}
                  borderRadius={16}
                  shadowSize={2.5}
                  faceStyle={styles.suggestAddBtnFace}
                  textStyle={styles.suggestAddBtnText}
                />
              </View>

              {errorText ? (
                <Text style={profileModalStyles.reportErrorText}>{errorText}</Text>
              ) : null}

              <CartoonButton
                label="Öneriyi Gönder"
                onPress={onSubmit}
                bgColor={CARTOON_COLORS.green}
                icon={<Check size={17} color="#000000" strokeWidth={3.2} />}
                borderRadius={18}
                shadowSize={3}
                style={profileModalStyles.reportSubmitBtn}
                faceStyle={profileModalStyles.reportSubmitFace}
              />
            </ScrollView>
          </View>
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
};

const styles = StyleSheet.create({
  fullscreenBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(10, 15, 28, 0.96)',
    justifyContent: 'space-between',
  },
  fullscreenTopBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    paddingBottom: 12,
    gap: 12,
  },
  fullscreenTitleBlock: {
    flex: 1,
  },
  fullscreenTitleText: {
    ...CARTOON_FONTS.extraBold,
    fontSize: 20,
    color: '#FFFFFF',
  },
  fullscreenCloseBtn: {
    width: 42,
    height: 42,
    borderRadius: 21,
    backgroundColor: CARTOON_COLORS.pink,
    borderWidth: 2.5,
    borderColor: '#000000',
    alignItems: 'center',
    justifyContent: 'center',
  },
  fullscreenMediaArea: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 12,
  },
  fullscreenVideoFrame: {
    width: '92%',
    borderRadius: 18,
    overflow: 'hidden',
    borderWidth: 3,
    borderColor: '#000000',
    backgroundColor: '#000000',
  },
  fullscreenImage: {
    width: '100%',
  },
  suggestInfoBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: CARTOON_COLORS.pastelYellow,
    borderWidth: 2,
    borderColor: '#000000',
    borderRadius: 14,
    padding: 10,
    marginBottom: 12,
  },
  suggestInfoText: {
    ...CARTOON_FONTS.semiBold,
    fontSize: 12,
    color: '#000000',
    flex: 1,
  },
  suggestInputRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 12,
  },
  suggestTextInputBox: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    borderWidth: 2.5,
    borderColor: '#000000',
    borderRadius: 14,
    paddingHorizontal: 10,
    height: 40,
  },
  suggestHashPrefix: {
    ...CARTOON_FONTS.extraBold,
    fontSize: 16,
    color: '#000000',
    marginRight: 4,
  },
  suggestTextInput: {
    flex: 1,
    ...CARTOON_FONTS.bold,
    fontSize: 14,
    color: '#000000',
  },
  suggestAddBtnFace: {
    height: 40,
    paddingVertical: 0,
    paddingHorizontal: 14,
  },
  suggestAddBtnText: {
    fontSize: 13,
  },
  suggestSectionLabel: {
    ...CARTOON_FONTS.extraBold,
    fontSize: 13,
    color: '#000000',
    marginBottom: 6,
  },
  suggestedTagsScroll: {
    width: '100%',
    flexGrow: 0,
    marginBottom: 12,
  },
  suggestedTagsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: 2,
    paddingVertical: 4,
  },
  suggestedChipWrap: {
    position: 'relative',
    marginBottom: 2,
  },
  suggestedChipShadow: {
    position: 'absolute',
    top: 3,
    left: 3,
    width: '100%',
    height: '100%',
    borderRadius: 16,
    backgroundColor: '#000000',
    zIndex: 1,
  },
  suggestedChipFace: {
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
  suggestedChipText: {
    ...CARTOON_FONTS.extraBold,
    fontSize: 13,
    color: '#000000',
  },
  suggestedChipRemove: {
    width: 18,
    height: 18,
    borderRadius: 9,
    backgroundColor: 'rgba(255, 255, 255, 0.8)',
    borderWidth: 1.5,
    borderColor: '#000000',
    alignItems: 'center',
    justifyContent: 'center',
  },
  suggestEmptyHint: {
    ...CARTOON_FONTS.semiBold,
    fontSize: 12,
    color: '#64748B',
    marginBottom: 12,
  },
});
