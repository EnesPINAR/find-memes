import React from 'react';
import {
  View,
  Text,
  TextInput,
  Pressable,
  ScrollView,
  Modal,
  StyleSheet,
  ActivityIndicator,
} from 'react-native';
import { Image as ExpoImage } from 'expo-image';
import { ArrowLeft, Search, X, Check, Play } from 'lucide-react-native';
import {
  CartoonCornerGloss,
  CARTOON_COLORS,
  CARTOON_FONTS,
} from '../cartoon/CartoonUI';
import { extractYouTubeVideoId } from '../VideoPreviewPlayer';
import { isVideoMedia } from '../admin/AdminMediaThumbnail';

const SYSTEM_MEME_TAGS = [
  'Tümü',
  'hamster',
  'yazılımcı',
  'kedi',
  'doge',
  'sınav',
  'pazartesi',
  'cuma',
  'ofis',
  'komik',
];

interface DetectiveSystemMemePickerModalProps {
  visible: boolean;
  insetTop: number;
  systemMemesCount: number;
  filteredMemes: any[];
  isLoading: boolean;
  searchQuery: string;
  onChangeSearchQuery: (val: string) => void;
  selectedTag: string;
  onSelectTag: (tag: string) => void;
  showCustomUrlSection: boolean;
  onToggleCustomUrlSection: () => void;
  customUrlInput: string;
  onChangeCustomUrlInput: (val: string) => void;
  onSelectMeme: (meme: { title: string; imageUrl: string }) => void;
  onClose: () => void;
}

export const DetectiveSystemMemePickerModal: React.FC<DetectiveSystemMemePickerModalProps> = ({
  visible,
  insetTop,
  systemMemesCount,
  filteredMemes,
  isLoading,
  searchQuery,
  onChangeSearchQuery,
  selectedTag,
  onSelectTag,
  showCustomUrlSection,
  onToggleCustomUrlSection,
  customUrlInput,
  onChangeCustomUrlInput,
  onSelectMeme,
  onClose,
}) => {
  return (
    <Modal
      visible={visible}
      animationType="slide"
      transparent={true}
      onRequestClose={onClose}
    >
      <View style={styles.pickerModalContainer}>
        <View style={styles.pickerModalInner}>
          {/* Header */}
          <View style={[styles.pickerModalHeader, { paddingTop: Math.max(insetTop + 8, 20) }]}>
            <Pressable onPress={onClose} style={styles.backBtn}>
              <CartoonCornerGloss size="sm" top={2.5} left={3} />
              <ArrowLeft size={22} color="#000000" strokeWidth={3} />
            </Pressable>
            <View style={{ flex: 1, alignItems: 'center' }}>
              <Text style={styles.pickerModalHeaderTitle}>Sistemden Meme Seç</Text>
              <Text style={styles.pickerModalHeaderSubtitle}>
                {systemMemesCount} kayıtlı meme arasından ara & seç
              </Text>
            </View>
            <View style={{ width: 40 }} />
          </View>

          {/* Search Box & Quick Tags */}
          <View style={styles.pickerSearchBoxWrapper}>
            <View style={styles.pickerSearchBox}>
              <Search size={18} color="#000000" strokeWidth={2.6} style={{ marginRight: 8 }} />
              <TextInput
                value={searchQuery}
                onChangeText={onChangeSearchQuery}
                placeholder="Başlık, etiket veya kullanıcı ara (örn: kedi, doge)..."
                placeholderTextColor="#64748B"
                style={styles.pickerSearchInput}
                autoCorrect={false}
              />
              {searchQuery.length > 0 && (
                <Pressable onPress={() => onChangeSearchQuery('')} style={{ padding: 4 }}>
                  <X size={16} color="#000000" strokeWidth={2.8} />
                </Pressable>
              )}
            </View>

            {/* Quick Tag Pills */}
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={styles.pickerTagsScroll}
            >
              {SYSTEM_MEME_TAGS.map((tag) => {
                const isSelected = selectedTag === tag;
                return (
                  <Pressable
                    key={tag}
                    onPress={() => onSelectTag(tag)}
                    style={[
                      styles.pickerTagChip,
                      isSelected && styles.pickerTagChipActive,
                    ]}
                  >
                    <Text
                      style={[
                        styles.pickerTagChipText,
                        isSelected && styles.pickerTagChipTextActive,
                      ]}
                    >
                      {tag === 'Tümü' ? 'Tümü' : `#${tag}`}
                    </Text>
                  </Pressable>
                );
              })}
            </ScrollView>
          </View>

          {/* Results Grid / List */}
          <ScrollView
            contentContainerStyle={styles.pickerResultsContent}
            showsVerticalScrollIndicator={false}
            keyboardShouldPersistTaps="handled"
          >
            <View style={styles.pickerCountRow}>
              <Text style={styles.pickerCountText}>
                Bulunan Memeler ({filteredMemes.length})
              </Text>
              {isLoading && <ActivityIndicator size="small" color="#000000" />}
            </View>

            {filteredMemes.length === 0 ? (
              <View style={styles.pickerEmptyBox}>
                <Text style={{ fontSize: 36, marginBottom: 8 }}>🔍</Text>
                <Text style={styles.pickerEmptyTitle}>Meme Bulunamadı</Text>
                <Text style={styles.pickerEmptyDesc}>
                  "{searchQuery}" için eşleşen meme bulunamadı. Aşağıdan doğrudan harici görsel linki girebilirsiniz.
                </Text>
              </View>
            ) : (
              <View style={styles.pickerGrid}>
                {filteredMemes.map((item) => {
                  const isVideo = isVideoMedia(item.imageUrl, item.mediaType);
                  const ytId = isVideo ? extractYouTubeVideoId(item.imageUrl) : null;
                  const posterUri = ytId
                    ? `https://img.youtube.com/vi/${ytId}/hqdefault.jpg`
                    : item.thumbnailUrl || null;

                  return (
                  <Pressable
                    key={item.id}
                    onPress={() => onSelectMeme(item)}
                    style={styles.pickerGridItem}
                  >
                    <View style={styles.pickerGridItemShadow} />
                    <View style={styles.pickerGridItemInner}>
                      {isVideo ? (
                        <View
                          style={[
                            styles.pickerGridThumb,
                            {
                              backgroundColor: '#0F172A',
                              alignItems: 'center',
                              justifyContent: 'center',
                            },
                          ]}
                        >
                          {posterUri ? (
                            <ExpoImage
                              source={{ uri: posterUri }}
                              style={styles.pickerGridThumb}
                              contentFit="cover"
                              cachePolicy="memory-disk"
                              transition={150}
                            />
                          ) : null}
                          <View
                            pointerEvents="none"
                            style={{
                              position: 'absolute',
                              width: 34,
                              height: 34,
                              borderRadius: 17,
                              backgroundColor: CARTOON_COLORS.yellow,
                              borderWidth: 2.5,
                              borderColor: '#000000',
                              alignItems: 'center',
                              justifyContent: 'center',
                              paddingLeft: 2,
                            }}
                          >
                            <Play
                              size={16}
                              color="#000000"
                              fill={CARTOON_COLORS.yellow}
                              strokeWidth={2.5}
                            />
                          </View>
                        </View>
                      ) : (
                        <ExpoImage
                          source={{ uri: item.thumbnailUrl || item.imageUrl }}
                          style={styles.pickerGridThumb}
                          contentFit="cover"
                          cachePolicy="memory-disk"
                          transition={150}
                        />
                      )}
                      <CartoonCornerGloss size="xs" top={3} left={4} />

                      <View style={styles.pickerGridInfo}>
                        <Text style={styles.pickerGridTitle} numberOfLines={2}>
                          {item.title}
                        </Text>
                        <Text style={styles.pickerGridUploader} numberOfLines={1}>
                          @{item.uploaderNickname || 'anonim'}
                        </Text>
                      </View>

                      <View style={styles.pickerSelectActionBtn}>
                        <Check size={12} color="#000000" strokeWidth={3.5} />
                        <Text style={styles.pickerSelectActionBtnText}>Bu Meme'i Seç</Text>
                      </View>
                    </View>
                  </Pressable>
                  );
                })}
              </View>
            )}

            {/* Custom URL Fallback Accordion */}
            <View style={styles.customUrlSection}>
              <Pressable
                onPress={onToggleCustomUrlSection}
                style={styles.customUrlToggleBtn}
              >
                <Text style={styles.customUrlToggleText}>
                  {showCustomUrlSection
                    ? '▲ Harici Görsel Bağlantısı Girişini Gizle'
                    : '🔗 Sistemde yok mu? Harici Görsel Linki Yapıştır'}
                </Text>
              </Pressable>

              {showCustomUrlSection && (
                <View style={styles.customUrlInputRow}>
                  <TextInput
                    value={customUrlInput}
                    onChangeText={onChangeCustomUrlInput}
                    placeholder="https://... görsel bağlantısı girin"
                    placeholderTextColor="#94A3B8"
                    style={styles.customUrlInput}
                    autoCapitalize="none"
                  />
                  <Pressable
                    onPress={() => {
                      if (customUrlInput.trim().length > 0) {
                        onSelectMeme({
                          title: 'Özel Görsel Bağlantısı',
                          imageUrl: customUrlInput.trim(),
                        });
                      }
                    }}
                    style={styles.customUrlConfirmBtn}
                  >
                    <Text style={styles.customUrlConfirmBtnText}>Seç 🎯</Text>
                  </Pressable>
                </View>
              )}
            </View>

            <View style={{ height: 40 }} />
          </ScrollView>
        </View>
      </View>
    </Modal>
  );
};

const styles = StyleSheet.create({
  backBtn: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: CARTOON_COLORS.yellow,
    borderWidth: 2.5,
    borderColor: '#000000',
    alignItems: 'center',
    justifyContent: 'center',
  },
  pickerModalContainer: {
    flex: 1,
    backgroundColor: 'transparent',
  },
  pickerModalInner: {
    flex: 1,
    backgroundColor: '#F8FAFC',
  },
  pickerModalHeader: {
    backgroundColor: '#FFFFFF',
    borderBottomWidth: 3,
    borderBottomColor: '#000000',
    paddingHorizontal: 16,
    paddingBottom: 12,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  pickerModalHeaderTitle: {
    ...CARTOON_FONTS.extraBold,
    fontSize: 18,
    color: '#000000',
  },
  pickerModalHeaderSubtitle: {
    ...CARTOON_FONTS.bold,
    fontSize: 11,
    color: '#64748B',
  },
  pickerSearchBoxWrapper: {
    backgroundColor: '#FFFFFF',
    borderBottomWidth: 2,
    borderBottomColor: '#E2E8F0',
    paddingHorizontal: 14,
    paddingTop: 10,
    paddingBottom: 8,
  },
  pickerSearchBox: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#F1F5F9',
    borderWidth: 2,
    borderColor: '#000000',
    borderRadius: 16,
    paddingHorizontal: 12,
    height: 44,
    marginBottom: 8,
  },
  pickerSearchInput: {
    flex: 1,
    ...CARTOON_FONTS.bold,
    fontSize: 13,
    color: '#000000',
  },
  pickerTagsScroll: {
    flexDirection: 'row',
    gap: 6,
    paddingVertical: 4,
  },
  pickerTagChip: {
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 12,
    backgroundColor: '#F1F5F9',
    borderWidth: 1.5,
    borderColor: '#CBD5E1',
  },
  pickerTagChipActive: {
    backgroundColor: CARTOON_COLORS.yellow,
    borderColor: '#000000',
  },
  pickerTagChipText: {
    ...CARTOON_FONTS.bold,
    fontSize: 11,
    color: '#475569',
  },
  pickerTagChipTextActive: {
    color: '#000000',
    ...CARTOON_FONTS.extraBold,
  },
  pickerResultsContent: {
    padding: 14,
    paddingBottom: 60,
  },
  pickerCountRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 10,
  },
  pickerCountText: {
    ...CARTOON_FONTS.extraBold,
    fontSize: 14,
    color: '#000000',
  },
  pickerEmptyBox: {
    backgroundColor: '#FFFFFF',
    borderWidth: 2,
    borderColor: '#000000',
    borderRadius: 18,
    padding: 24,
    alignItems: 'center',
    marginTop: 20,
    marginBottom: 20,
  },
  pickerEmptyTitle: {
    ...CARTOON_FONTS.extraBold,
    fontSize: 16,
    color: '#000000',
    marginBottom: 6,
  },
  pickerEmptyDesc: {
    ...CARTOON_FONTS.semiBold,
    fontSize: 12,
    color: '#64748B',
    textAlign: 'center',
    lineHeight: 18,
  },
  pickerGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 12,
  },
  pickerGridItem: {
    width: '48%',
    position: 'relative',
    marginBottom: 8,
  },
  pickerGridItemShadow: {
    position: 'absolute',
    top: 4,
    left: 4,
    right: -4,
    bottom: -4,
    backgroundColor: '#000000',
    borderRadius: 18,
  },
  pickerGridItemInner: {
    backgroundColor: '#FFFFFF',
    borderWidth: 2.5,
    borderColor: '#000000',
    borderRadius: 18,
    padding: 8,
    position: 'relative',
  },
  pickerGridThumb: {
    width: '100%',
    height: 120,
    borderRadius: 12,
    borderWidth: 1.5,
    borderColor: '#000000',
    marginBottom: 6,
  },
  pickerGridInfo: {
    marginBottom: 6,
  },
  pickerGridTitle: {
    ...CARTOON_FONTS.extraBold,
    fontSize: 12,
    color: '#000000',
    lineHeight: 16,
    marginBottom: 2,
  },
  pickerGridUploader: {
    ...CARTOON_FONTS.semiBold,
    fontSize: 10,
    color: '#64748B',
  },
  pickerSelectActionBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 4,
    backgroundColor: CARTOON_COLORS.green,
    borderWidth: 1.8,
    borderColor: '#000000',
    borderRadius: 10,
    paddingVertical: 5,
  },
  pickerSelectActionBtnText: {
    ...CARTOON_FONTS.extraBold,
    fontSize: 11,
    color: '#000000',
  },
  customUrlSection: {
    marginTop: 20,
    backgroundColor: '#FFFFFF',
    borderWidth: 2,
    borderColor: '#CBD5E1',
    borderRadius: 16,
    padding: 12,
  },
  customUrlToggleBtn: {
    alignItems: 'center',
    paddingVertical: 4,
  },
  customUrlToggleText: {
    ...CARTOON_FONTS.bold,
    fontSize: 12,
    color: '#3B82F6',
  },
  customUrlInputRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginTop: 10,
  },
  customUrlInput: {
    flex: 1,
    backgroundColor: '#F8FAFC',
    borderWidth: 1.8,
    borderColor: '#000000',
    borderRadius: 12,
    paddingHorizontal: 10,
    paddingVertical: 7,
    ...CARTOON_FONTS.semiBold,
    fontSize: 12,
    color: '#000000',
  },
  customUrlConfirmBtn: {
    backgroundColor: CARTOON_COLORS.yellow,
    borderWidth: 1.8,
    borderColor: '#000000',
    borderRadius: 12,
    paddingHorizontal: 12,
    paddingVertical: 8,
  },
  customUrlConfirmBtnText: {
    ...CARTOON_FONTS.extraBold,
    fontSize: 12,
    color: '#000000',
  },
});
