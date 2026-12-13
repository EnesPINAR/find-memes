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
import { Check, Edit3, Palette, Sparkles, X } from 'lucide-react-native';
import { CARTOON_COLORS, CARTOON_FONTS, CartoonButton } from '../cartoon/CartoonUI';
import {
  PROFILE_BG_THEMES,
  PROFILE_PATTERNS,
  ProfileBgPattern,
  ProfileCustomBackground,
} from './ProfileCustomBackground';
import { profileModalStyles } from './profileModalStyles';

const AVATAR_EMOJIS = ['🐹', '🐱', '🦊', '🐸', '🤖', '😎', '🚀', '🍕'];
const AVATAR_BG_COLORS = [
  CARTOON_COLORS.yellow,
  CARTOON_COLORS.cyan,
  CARTOON_COLORS.pink,
  CARTOON_COLORS.green,
  CARTOON_COLORS.orange,
  CARTOON_COLORS.purple,
];

interface EditProfileModalProps {
  visible: boolean;
  modalSafePadding: { paddingTop: number };
  draftBgPattern: ProfileBgPattern;
  onSelectBgPattern: (pattern: ProfileBgPattern) => void;
  draftBgThemeId: string;
  onSelectBgThemeId: (themeId: string) => void;
  draftAvatarEmoji: string;
  onSelectAvatarEmoji: (emoji: string) => void;
  draftAvatarBg: string;
  onSelectAvatarBg: (color: string) => void;
  draftFullName: string;
  onChangeFullName: (val: string) => void;
  draftHandle: string;
  onChangeHandle: (val: string) => void;
  draftBio: string;
  onChangeBio: (val: string) => void;
  onSave: () => void;
  onClose: () => void;
}

export const EditProfileModal: React.FC<EditProfileModalProps> = ({
  visible,
  modalSafePadding,
  draftBgPattern,
  onSelectBgPattern,
  draftBgThemeId,
  onSelectBgThemeId,
  draftAvatarEmoji,
  onSelectAvatarEmoji,
  draftAvatarBg,
  onSelectAvatarBg,
  draftFullName,
  onChangeFullName,
  draftHandle,
  onChangeHandle,
  draftBio,
  onChangeBio,
  onSave,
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
          <View
            style={[
              profileModalStyles.reportCardBody,
              { paddingBottom: 0, overflow: 'hidden' },
            ]}
          >
            <View style={profileModalStyles.reportHeaderRow}>
              <View style={profileModalStyles.reportHeaderTitleGroup}>
                <View
                  style={[
                    profileModalStyles.reportBadgeIcon,
                    { backgroundColor: CARTOON_COLORS.cyan },
                  ]}
                >
                  <Edit3 size={16} color="#000000" strokeWidth={2.8} />
                </View>
                <Text style={profileModalStyles.reportModalTitle}>Profili Düzenle</Text>
              </View>

              <Pressable onPress={onClose} style={profileModalStyles.reportCloseBtn}>
                <X size={18} color="#000000" strokeWidth={2.8} />
              </Pressable>
            </View>

            <ScrollView
              style={profileModalStyles.reportScrollArea}
              contentContainerStyle={[
                profileModalStyles.reportScrollContent,
                { paddingBottom: 24 },
              ]}
              showsVerticalScrollIndicator={false}
              keyboardShouldPersistTaps="handled"
            >
              {/* Canlı Önizleme Kartı */}
              <View style={styles.bgPreviewContainer}>
                <View style={styles.bgPreviewBox}>
                  <ProfileCustomBackground
                    pattern={draftBgPattern}
                    themeId={draftBgThemeId}
                    previewMode
                  />
                  <View style={styles.bgPreviewOverlay}>
                    <View
                      style={[
                        styles.previewAvatarCircle,
                        { backgroundColor: draftAvatarBg },
                      ]}
                    >
                      <Text style={{ fontSize: 22 }}>{draftAvatarEmoji}</Text>
                    </View>
                    <View style={{ flex: 1, marginLeft: 10 }}>
                      <Text style={styles.bgPreviewName} numberOfLines={1}>
                        {draftFullName || 'Meme Sever'}
                      </Text>
                      <Text style={styles.bgPreviewHandle}>@{draftHandle || 'kullanici'}</Text>
                    </View>
                    <View style={styles.bgPreviewBadge}>
                      <Sparkles size={11} color="#000000" strokeWidth={3} />
                      <Text style={styles.bgPreviewBadgeText}>
                        {PROFILE_PATTERNS.find((p) => p.id === draftBgPattern)?.name}
                      </Text>
                    </View>
                  </View>
                </View>
              </View>

              {/* Arka Plan Deseni */}
              <View style={styles.sectionHeaderWithIcon}>
                <Sparkles size={15} color="#000000" strokeWidth={2.8} />
                <Text style={profileModalStyles.reportSectionLabel}>Arka Plan Deseni</Text>
              </View>
              <View style={styles.patternGrid}>
                {PROFILE_PATTERNS.map((item) => {
                  const isSelected = draftBgPattern === item.id;
                  return (
                    <Pressable
                      key={item.id}
                      onPress={() => onSelectBgPattern(item.id)}
                      style={[
                        styles.patternOptionCard,
                        isSelected && styles.patternOptionCardSelected,
                      ]}
                    >
                      <Text style={styles.patternEmoji}>{item.emoji}</Text>
                      <View style={{ flex: 1 }}>
                        <Text
                          style={[
                            styles.patternName,
                            isSelected && styles.patternNameSelected,
                          ]}
                          numberOfLines={1}
                        >
                          {item.name}
                        </Text>
                        <Text style={styles.patternDesc} numberOfLines={1}>
                          {item.description}
                        </Text>
                      </View>
                      {isSelected && (
                        <View style={styles.patternCheckCircle}>
                          <Check size={11} color="#000000" strokeWidth={3.5} />
                        </View>
                      )}
                    </Pressable>
                  );
                })}
              </View>

              {/* Arka Plan Rengi */}
              <View style={styles.sectionHeaderWithIcon}>
                <Palette size={15} color="#000000" strokeWidth={2.8} />
                <Text style={profileModalStyles.reportSectionLabel}>Arka Plan Rengi</Text>
              </View>
              <ScrollView
                horizontal
                showsHorizontalScrollIndicator={false}
                contentContainerStyle={styles.bgThemeScrollContent}
              >
                {PROFILE_BG_THEMES.map((theme) => {
                  const isSelected = draftBgThemeId === theme.id;
                  return (
                    <Pressable
                      key={theme.id}
                      onPress={() => onSelectBgThemeId(theme.id)}
                      style={styles.bgThemeBtnWrapper}
                    >
                      <View
                        style={[
                          styles.bgThemeCircle,
                          { backgroundColor: theme.primary },
                          isSelected && styles.bgThemeCircleSelected,
                        ]}
                      >
                        <View
                          style={[
                            styles.bgThemeInnerHalf,
                            { backgroundColor: theme.middle },
                          ]}
                        />
                        {isSelected && (
                          <Check size={14} color="#FFFFFF" strokeWidth={3.5} />
                        )}
                      </View>
                      <Text
                        style={[
                          styles.bgThemeName,
                          isSelected && styles.bgThemeNameSelected,
                        ]}
                        numberOfLines={1}
                      >
                        {theme.name}
                      </Text>
                    </Pressable>
                  );
                })}
              </ScrollView>

              <Text style={profileModalStyles.reportSectionLabel}>Avatar Seç</Text>
              <View style={styles.avatarPickerRow}>
                {AVATAR_EMOJIS.map((emoji) => {
                  const isSelected = draftAvatarEmoji === emoji;
                  return (
                    <Pressable
                      key={emoji}
                      onPress={() => onSelectAvatarEmoji(emoji)}
                      style={[
                        styles.avatarOptionBtn,
                        isSelected && [
                          styles.avatarOptionBtnSelected,
                          { backgroundColor: draftAvatarBg || CARTOON_COLORS.yellow },
                        ],
                      ]}
                    >
                      <Text style={styles.avatarOptionEmoji}>{emoji}</Text>
                    </Pressable>
                  );
                })}
              </View>

              <Text style={profileModalStyles.reportSectionLabel}>Avatar Rengi</Text>
              <View style={styles.colorPickerRow}>
                {AVATAR_BG_COLORS.map((color) => {
                  const isSelected = draftAvatarBg === color;
                  return (
                    <Pressable
                      key={color}
                      onPress={() => onSelectAvatarBg(color)}
                      style={[
                        styles.colorCircleBtn,
                        { backgroundColor: color },
                        isSelected && styles.colorCircleSelected,
                      ]}
                    >
                      {isSelected && (
                        <Check size={14} color="#000000" strokeWidth={3.2} />
                      )}
                    </Pressable>
                  );
                })}
              </View>

              <Text style={profileModalStyles.reportSectionLabel}>İsim Soyisim</Text>
              <View style={profileModalStyles.editFieldBox}>
                <TextInput
                  value={draftFullName}
                  onChangeText={onChangeFullName}
                  placeholder="Adınız Soyadınız"
                  placeholderTextColor="#777777"
                  autoCapitalize="words"
                  style={profileModalStyles.editFieldInput}
                />
              </View>

              <Text style={profileModalStyles.reportSectionLabel}>Kullanıcı Adı (@)</Text>
              <View style={profileModalStyles.editFieldBox}>
                <TextInput
                  value={draftHandle}
                  onChangeText={onChangeHandle}
                  placeholder="kullanici_adi"
                  autoCapitalize="none"
                  placeholderTextColor="#777777"
                  style={profileModalStyles.editFieldInput}
                />
              </View>

              <Text style={profileModalStyles.reportSectionLabel}>Kısa Biyografi</Text>
              <View style={profileModalStyles.reportInputWrapper}>
                <TextInput
                  value={draftBio}
                  onChangeText={onChangeBio}
                  placeholder="Hangi durumlarda hangi memeleri kullanırsın?"
                  placeholderTextColor="#777777"
                  multiline
                  numberOfLines={3}
                  style={profileModalStyles.reportTextArea}
                />
              </View>

              <CartoonButton
                label="Değişiklikleri Kaydet"
                onPress={onSave}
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
  previewAvatarCircle: {
    width: 44,
    height: 44,
    borderRadius: 22,
    borderWidth: 2,
    borderColor: '#000000',
    alignItems: 'center',
    justifyContent: 'center',
  },
  bgPreviewContainer: {
    width: '100%',
    marginBottom: 12,
  },
  bgPreviewBox: {
    width: '100%',
    height: 76,
    borderRadius: 18,
    borderWidth: 2.5,
    borderColor: '#000000',
    overflow: 'hidden',
    position: 'relative',
    justifyContent: 'center',
    shadowColor: '#000000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.15,
    shadowRadius: 3,
    elevation: 3,
  },
  bgPreviewOverlay: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 12,
    zIndex: 2,
  },
  bgPreviewName: {
    ...CARTOON_FONTS.extraBold,
    fontSize: 14,
    color: '#FFFFFF',
    textShadowColor: 'rgba(0, 0, 0, 0.75)',
    textShadowOffset: { width: 1, height: 1 },
    textShadowRadius: 3,
  },
  bgPreviewHandle: {
    ...CARTOON_FONTS.bold,
    fontSize: 11,
    color: CARTOON_COLORS.yellow,
    textShadowColor: 'rgba(0, 0, 0, 0.75)',
    textShadowOffset: { width: 1, height: 1 },
    textShadowRadius: 2,
  },
  bgPreviewBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: '#FFFFFF',
    borderWidth: 2,
    borderColor: '#000000',
    borderRadius: 12,
    paddingHorizontal: 8,
    paddingVertical: 3,
  },
  bgPreviewBadgeText: {
    ...CARTOON_FONTS.extraBold,
    fontSize: 10.5,
    color: '#000000',
  },
  sectionHeaderWithIcon: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginBottom: 6,
  },
  patternGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    marginBottom: 14,
  },
  patternOptionCard: {
    width: '48.5%',
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    borderWidth: 2,
    borderColor: '#000000',
    borderRadius: 14,
    paddingHorizontal: 8,
    paddingVertical: 7,
    gap: 8,
  },
  patternOptionCardSelected: {
    backgroundColor: CARTOON_COLORS.pastelYellow,
    borderWidth: 2.5,
    borderColor: '#000000',
  },
  patternEmoji: {
    fontSize: 18,
  },
  patternName: {
    ...CARTOON_FONTS.bold,
    fontSize: 11.5,
    color: '#000000',
  },
  patternNameSelected: {
    ...CARTOON_FONTS.extraBold,
    color: '#000000',
  },
  patternDesc: {
    ...CARTOON_FONTS.semiBold,
    fontSize: 9.5,
    color: '#64748B',
  },
  patternCheckCircle: {
    width: 18,
    height: 18,
    borderRadius: 9,
    backgroundColor: CARTOON_COLORS.yellow,
    borderWidth: 1.5,
    borderColor: '#000000',
    alignItems: 'center',
    justifyContent: 'center',
  },
  bgThemeScrollContent: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingHorizontal: 2,
    paddingVertical: 4,
    marginBottom: 14,
  },
  bgThemeBtnWrapper: {
    alignItems: 'center',
    gap: 4,
    width: 62,
  },
  bgThemeCircle: {
    width: 38,
    height: 38,
    borderRadius: 19,
    borderWidth: 2.5,
    borderColor: '#000000',
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
    position: 'relative',
  },
  bgThemeCircleSelected: {
    borderWidth: 3.5,
    transform: [{ scale: 1.1 }],
    shadowColor: '#000000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.3,
    shadowRadius: 3,
    elevation: 3,
  },
  bgThemeInnerHalf: {
    position: 'absolute',
    right: 0,
    top: 0,
    bottom: 0,
    width: '50%',
    opacity: 0.85,
  },
  bgThemeName: {
    ...CARTOON_FONTS.bold,
    fontSize: 10,
    color: '#64748B',
    textAlign: 'center',
  },
  bgThemeNameSelected: {
    ...CARTOON_FONTS.extraBold,
    color: '#000000',
  },
  avatarPickerRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    paddingHorizontal: 4,
    paddingVertical: 4,
    marginBottom: 12,
  },
  avatarOptionBtn: {
    width: 44,
    height: 44,
    borderRadius: 22,
    borderWidth: 2,
    borderColor: '#000000',
    backgroundColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarOptionBtnSelected: {
    backgroundColor: CARTOON_COLORS.yellow,
    borderWidth: 3,
  },
  avatarOptionEmoji: {
    fontSize: 22,
  },
  colorPickerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingHorizontal: 4,
    paddingVertical: 4,
    marginBottom: 12,
  },
  colorCircleBtn: {
    width: 34,
    height: 34,
    borderRadius: 17,
    borderWidth: 2.5,
    borderColor: '#000000',
    alignItems: 'center',
    justifyContent: 'center',
  },
  colorCircleSelected: {
    borderWidth: 3,
    transform: [{ scale: 1.08 }],
  },
});
