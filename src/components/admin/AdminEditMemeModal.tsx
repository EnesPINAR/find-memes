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
  ActivityIndicator,
} from 'react-native';
import { Edit3, Flag, Plus, X } from 'lucide-react-native';
import {
  CartoonCard,
  CartoonButton,
  CARTOON_COLORS,
  CARTOON_FONTS,
} from '../cartoon/CartoonUI';
import { adminCardStyles } from './adminCardStyles';

interface AdminEditMemeModalProps {
  visible: boolean;
  headerTitle: string;
  badgeBgColor?: string;
  reportReason?: string;
  titleLabel: string;
  titlePlaceholder: string;
  title: string;
  onChangeTitle: (val: string) => void;
  tagsLabel: string;
  emptyTagsText: string;
  tags: string[];
  onRemoveTag: (tag: string) => void;
  newTagInput: string;
  onChangeNewTagInput: (val: string) => void;
  onAddTag: () => void;
  isSaving?: boolean;
  saveOnlyLabel: string;
  saveAndApproveLabel: string;
  onSaveOnly: () => void;
  onSaveAndApprove: () => void;
  onClose: () => void;
}

export const AdminEditMemeModal: React.FC<AdminEditMemeModalProps> = ({
  visible,
  headerTitle,
  badgeBgColor = CARTOON_COLORS.yellow,
  reportReason,
  titleLabel,
  titlePlaceholder,
  title,
  onChangeTitle,
  tagsLabel,
  emptyTagsText,
  tags,
  onRemoveTag,
  newTagInput,
  onChangeNewTagInput,
  onAddTag,
  isSaving = false,
  saveOnlyLabel,
  saveAndApproveLabel,
  onSaveOnly,
  onSaveAndApprove,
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
                  <View style={[styles.modalHeaderBadge, { backgroundColor: badgeBgColor }]}>
                    <Edit3 size={16} color="#000000" strokeWidth={2.8} />
                  </View>
                  <Text style={styles.modalHeaderTitle}>{headerTitle}</Text>
                </View>
                <Pressable onPress={onClose} style={styles.modalCloseBtn}>
                  <X size={18} color="#000000" strokeWidth={3} />
                </Pressable>
              </View>

              {/* Optional Report Reason Info Banner */}
              {reportReason ? (
                <View style={styles.modalReportInfoBanner}>
                  <Flag size={14} color="#B91C1C" />
                  <Text style={styles.modalReportInfoText}>
                    Şikayet: {reportReason}
                  </Text>
                </View>
              ) : null}

              {/* Title Input */}
              <Text style={styles.inputSectionLabel}>{titleLabel}</Text>
              <View style={styles.textInputBox}>
                <TextInput
                  value={title}
                  onChangeText={onChangeTitle}
                  placeholder={titlePlaceholder}
                  placeholderTextColor="#94A3B8"
                  style={styles.textInputField}
                />
              </View>

              {/* Tags Management */}
              <Text style={styles.inputSectionLabel}>{tagsLabel}</Text>
              {tags.length === 0 ? (
                <Text style={styles.noTagsNote}>{emptyTagsText}</Text>
              ) : (
                <ScrollView
                  horizontal
                  showsHorizontalScrollIndicator={false}
                  style={styles.tagChipsScroll}
                  contentContainerStyle={styles.tagChipsScrollContent}
                >
                  {tags.map((tag) => (
                    <View key={tag} style={styles.tagChipEditable}>
                      <Text style={styles.tagChipEditableText} numberOfLines={1}>
                        #{tag}
                      </Text>
                      <Pressable
                        onPress={() => onRemoveTag(tag)}
                        style={styles.tagChipRemoveBtn}
                      >
                        <X size={12} color="#B91C1C" strokeWidth={3} />
                      </Pressable>
                    </View>
                  ))}
                </ScrollView>
              )}

              {/* Add New Tag Row */}
              <View style={styles.addTagRow}>
                <View style={[styles.textInputBox, { flex: 1 }]}>
                  <Text style={styles.hashSymbol}>#</Text>
                  <TextInput
                    value={newTagInput}
                    onChangeText={onChangeNewTagInput}
                    placeholder="Yeni etiket..."
                    placeholderTextColor="#94A3B8"
                    style={styles.textInputField}
                    onSubmitEditing={onAddTag}
                    autoCapitalize="none"
                    multiline={false}
                    numberOfLines={1}
                  />
                </View>
                <CartoonButton
                  label="Ekle"
                  onPress={onAddTag}
                  bgColor={CARTOON_COLORS.cyan}
                  borderRadius={14}
                  shadowSize={2}
                  icon={<Plus size={14} color="#000000" strokeWidth={3} />}
                  style={{ alignSelf: 'stretch' }}
                  faceStyle={styles.addTagBtnFace}
                  textStyle={styles.addTagBtnText}
                />
              </View>

              {/* Modal Action Buttons */}
              <View style={[adminCardStyles.actionButtonsRow, { marginTop: 18 }]}>
                {isSaving ? (
                  <ActivityIndicator size="small" color="#000000" style={{ flex: 1 }} />
                ) : (
                  <>
                    <CartoonButton
                      label={saveOnlyLabel}
                      onPress={onSaveOnly}
                      bgColor={CARTOON_COLORS.yellow}
                      borderRadius={16}
                      shadowSize={3}
                      style={adminCardStyles.actionBtnHalf}
                      faceStyle={adminCardStyles.actionBtnFace}
                      textStyle={adminCardStyles.actionBtnText}
                    />
                    <CartoonButton
                      label={saveAndApproveLabel}
                      onPress={onSaveAndApprove}
                      bgColor={CARTOON_COLORS.green}
                      borderRadius={16}
                      shadowSize={3}
                      style={adminCardStyles.actionBtnHalf}
                      faceStyle={adminCardStyles.actionBtnFace}
                      textStyle={adminCardStyles.actionBtnText}
                    />
                  </>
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
    flex: 1,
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
  modalReportInfoBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: '#FEE2E2',
    borderWidth: 1.5,
    borderColor: '#FCA5A5',
    borderRadius: 10,
    paddingHorizontal: 10,
    paddingVertical: 6,
    marginBottom: 6,
  },
  modalReportInfoText: {
    fontSize: 11.5,
    ...CARTOON_FONTS.bold,
    color: '#B91C1C',
    flex: 1,
  },
  inputSectionLabel: {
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
  textInputField: {
    flex: 1,
    fontSize: 14,
    ...CARTOON_FONTS.semiBold,
    color: '#000000',
  },
  hashSymbol: {
    fontSize: 16,
    ...CARTOON_FONTS.extraBold,
    color: '#64748B',
    marginRight: 4,
  },
  tagChipsScroll: {
    width: '100%',
    maxHeight: 46,
    flexGrow: 0,
    marginVertical: 4,
  },
  tagChipsScrollContent: {
    flexDirection: 'row',
    gap: 6,
    alignItems: 'center',
    paddingRight: 8,
  },
  tagChipEditable: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: '#EFF6FF',
    borderWidth: 1.5,
    borderColor: '#000000',
    borderRadius: 10,
    paddingHorizontal: 8,
    paddingVertical: 3,
  },
  tagChipEditableText: {
    fontSize: 12,
    ...CARTOON_FONTS.bold,
    color: '#1D4ED8',
  },
  tagChipRemoveBtn: {
    padding: 2,
  },
  noTagsNote: {
    fontSize: 11,
    ...CARTOON_FONTS.semiBold,
    color: '#94A3B8',
  },
  addTagRow: {
    flexDirection: 'row',
    gap: 8,
    alignItems: 'center',
    marginTop: 6,
  },
  addTagBtnFace: {
    height: 44,
    paddingHorizontal: 14,
    paddingVertical: 0,
    borderWidth: 2,
    alignItems: 'center',
    justifyContent: 'center',
  },
  addTagBtnText: {
    ...CARTOON_FONTS.bold,
    fontSize: 12,
  },
});
