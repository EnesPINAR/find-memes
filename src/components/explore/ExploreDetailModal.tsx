import React, { useEffect, useState } from 'react';
import {
  View,
  Text,
  Pressable,
  ScrollView,
  Modal,
  StyleSheet,
} from 'react-native';
import {
  Bookmark,
  Maximize2,
  MoreVertical,
  Pencil,
  Plus,
  Share2,
  Trash2,
  X,
} from 'lucide-react-native';
import { MemeSafetyMenu } from '../safety/MemeSafetyMenu';
import { blockUsername, hideMemeId } from '../../services/moderationStore';
import {
  CartoonCard,
  CartoonButton,
  CartoonBadge,
  CartoonCornerGloss,
  CARTOON_COLORS,
  CARTOON_FONTS,
} from '../cartoon/CartoonUI';
import { StarRating } from '../StarRating';
import { MemeMediaCarousel } from '../cartoon/MemeMediaCarousel';
import { MemeItem } from '../../types/meme';
import { exploreModalStyles, isVideoMeme } from './exploreModalStyles';

interface ExploreDetailModalProps {
  visible: boolean;
  meme: MemeItem | null;
  uploaderHandle: string;
  userRating: number;
  isSaved: boolean;
  insetTop: number;
  insetBottom: number;
  mediaWidth: number;
  mediaHeight: number;
  maxMediaHeight: number;
  onClose: () => void;
  onOpenFullscreen: () => void;
  onOpenReport: (meme: MemeItem) => void;
  onRate: (memeId: string, rating: number) => void;
  onToggleSave: (memeId: string) => void;
  onShare: (meme: MemeItem) => void;
  onSelectTag: (tag: string) => void;
  onOpenTagSuggest: (meme: MemeItem) => void;
  onMeasureRatio: (memeId: string, ratio: number) => void;
  onPressUploader?: (username: string) => void;
  initialSlideIndex?: number;
  onSlideChange?: (index: number) => void;
  isAdmin?: boolean;
  onAdminEdit?: (meme: MemeItem) => void;
  onAdminDelete?: (meme: MemeItem) => void;
}

export const ExploreDetailModal: React.FC<ExploreDetailModalProps> = ({
  visible,
  meme,
  uploaderHandle,
  userRating,
  isSaved,
  insetTop,
  insetBottom,
  mediaWidth,
  mediaHeight,
  maxMediaHeight,
  onClose,
  onOpenFullscreen,
  onOpenReport,
  onRate,
  onToggleSave,
  onShare,
  onSelectTag,
  onOpenTagSuggest,
  onMeasureRatio,
  onPressUploader,
  initialSlideIndex = 0,
  onSlideChange,
  isAdmin = false,
  onAdminEdit,
  onAdminDelete,
}) => {
  const [safetyMenuVisible, setSafetyMenuVisible] = useState(false);

  useEffect(() => {
    if (!visible) {
      setSafetyMenuVisible(false);
    }
  }, [visible, meme?.id]);

  return (
    <Modal
      visible={visible}
      transparent
      statusBarTranslucent
      animationType="fade"
      onRequestClose={onClose}
    >
      <View
        style={[
          exploreModalStyles.reportOverlay,
          {
            paddingTop: Math.max(insetTop + 12, 20),
            paddingBottom: Math.max(insetBottom + 12, 20),
          },
        ]}
      >
        <Pressable style={StyleSheet.absoluteFill} onPress={onClose} />
        <View style={styles.detailPopupWrapper}>
          <View style={exploreModalStyles.reportCardShadow} pointerEvents="none" />
          {meme && (
            <View style={styles.detailPopupBody}>
              {/* Header: Title, Report & Close */}
              <View style={styles.detailHeaderRow}>
                <View style={{ flex: 1 }}>
                  <Text style={styles.detailModalTitle}>{meme.title}</Text>
                  {onPressUploader && meme.uploaderNickname ? (
                    <Pressable
                      onPress={() => {
                        onClose();
                        onPressUploader(meme.uploaderNickname);
                      }}
                      hitSlop={6}
                      style={styles.detailUploaderPress}
                    >
                      <Text
                        style={[styles.detailUploaderSub, styles.detailUploaderClickable]}
                        numberOfLines={1}
                      >
                        {uploaderHandle}
                      </Text>
                    </Pressable>
                  ) : (
                    <Text style={styles.detailUploaderSub} numberOfLines={1}>
                      {uploaderHandle}
                    </Text>
                  )}
                </View>

                {isAdmin && onAdminEdit ? (
                  <Pressable
                    onPress={() => {
                      onClose();
                      onAdminEdit(meme);
                    }}
                    style={[
                      styles.detailRandomMiniBtn,
                      { backgroundColor: CARTOON_COLORS.yellow },
                    ]}
                    accessibilityLabel="Meme Düzenle"
                  >
                    <CartoonCornerGloss size="xs" top={2} left={2} />
                    <Pencil size={14} color="#000000" strokeWidth={2.8} />
                  </Pressable>
                ) : null}

                {isAdmin && onAdminDelete ? (
                  <Pressable
                    onPress={() => {
                      onClose();
                      onAdminDelete(meme);
                    }}
                    style={[
                      styles.detailRandomMiniBtn,
                      { backgroundColor: '#EF4444' },
                    ]}
                    accessibilityLabel="Meme Sil"
                  >
                    <CartoonCornerGloss size="xs" top={2} left={2} />
                    <Trash2 size={14} color="#FFFFFF" strokeWidth={2.8} />
                  </Pressable>
                ) : (
                  <Pressable
                    onPress={() => setSafetyMenuVisible(true)}
                    style={[
                      styles.detailRandomMiniBtn,
                      { backgroundColor: '#F1F5F9' },
                    ]}
                    accessibilityLabel="Seçenekler"
                  >
                    <CartoonCornerGloss size="xs" top={2} left={2} />
                    <MoreVertical size={16} color="#000000" strokeWidth={2.8} />
                  </Pressable>
                )}

                <Pressable onPress={onClose} style={exploreModalStyles.reportCloseBtn}>
                  <X size={18} color="#000000" strokeWidth={2.8} />
                </Pressable>
              </View>

              {/* Meme Media Preview Card (Single or Carousel) */}
              <CartoonCard
                borderRadius={18}
                shadowOffset={4}
                showGloss={false}
                style={[
                  styles.detailMediaCardWrap,
                  !isVideoMeme(meme) ? { width: mediaWidth, alignSelf: 'center' } : null,
                ]}
                contentStyle={[
                  styles.detailMediaCardInner,
                  {
                    width: mediaWidth,
                    height: isVideoMeme(meme)
                      ? Math.min(mediaHeight, maxMediaHeight)
                      : mediaHeight,
                  },
                ]}
              >
                <MemeMediaCarousel
                  meme={meme}
                  width={mediaWidth}
                  height={
                    isVideoMeme(meme)
                      ? Math.min(mediaHeight, maxMediaHeight)
                      : mediaHeight
                  }
                  paused={!visible}
                  contentFit="cover"
                  initialIndex={initialSlideIndex}
                  onIndexChange={onSlideChange}
                  onPressImage={onOpenFullscreen}
                  onMeasureRatio={onMeasureRatio}
                />
                <Pressable
                  onPress={onOpenFullscreen}
                  style={[styles.expandHintIcon, { zIndex: 15, elevation: 15 }]}
                >
                  <Maximize2 size={14} color="#FFFFFF" strokeWidth={2.8} />
                </Pressable>
              </CartoonCard>

              {/* 5-Star Rating + Save & Share Actions */}
              <View style={styles.detailActionsRow}>
                <StarRating
                  initialRating={userRating}
                  onRate={(r) => onRate(meme.id, r)}
                  size={22}
                />

                <View style={styles.footerActionsGroup}>
                  <CartoonButton
                    onPress={() => onToggleSave(meme.id)}
                    bgColor={isSaved ? CARTOON_COLORS.green : CARTOON_COLORS.yellow}
                    icon={
                      <Bookmark
                        size={15}
                        color="#000000"
                        fill={isSaved ? '#000000' : 'none'}
                        strokeWidth={2.8}
                      />
                    }
                    borderRadius={14}
                    shadowSize={2.5}
                    style={styles.reportIconBtn}
                    faceStyle={styles.reportIconFace}
                  />

                  <CartoonButton
                    label="Paylaş"
                    onPress={() => onShare(meme)}
                    bgColor={CARTOON_COLORS.cyan}
                    icon={<Share2 size={15} color="#000000" strokeWidth={2.8} />}
                    borderRadius={16}
                    shadowSize={2.5}
                    style={styles.shareCartoonBtn}
                    faceStyle={styles.shareCartoonFace}
                    textStyle={styles.shareCartoonBtnText}
                  />
                </View>
              </View>

              {/* Meme Tags + "+" Suggest Tag */}
              <ScrollView
                horizontal
                showsHorizontalScrollIndicator={false}
                style={styles.detailTagsScroll}
                contentContainerStyle={exploreModalStyles.memeTagsContainer}
              >
                {(meme.tags || []).map((tag, idx) => (
                  <CartoonBadge
                    key={`detail-${tag}`}
                    tag={tag}
                    index={idx}
                    onPress={() => onSelectTag(tag)}
                  />
                ))}

                {!isAdmin && (
                  <CartoonButton
                    onPress={() => onOpenTagSuggest(meme)}
                    bgColor={CARTOON_COLORS.yellow}
                    icon={<Plus size={15} color="#000000" strokeWidth={3.2} />}
                    borderRadius={14}
                    shadowSize={2.5}
                    style={exploreModalStyles.suggestPlusCartoonBtn}
                    faceStyle={exploreModalStyles.suggestPlusCartoonFace}
                  />
                )}
              </ScrollView>
            </View>
          )}
        </View>
        {meme && !isAdmin ? (
          <MemeSafetyMenu
            visible={safetyMenuVisible}
            title={meme.title}
            uploaderUsername={meme.uploaderNickname}
            useNativeModal={false}
            onClose={() => setSafetyMenuVisible(false)}
            onReport={() => onOpenReport(meme)}
            onHide={() => {
              hideMemeId(
                meme.id,
                meme.title,
                meme.thumbnailUrl || meme.imageUrl,
                meme.mediaType === 'video' ? 'video' : 'image'
              );
              onClose();
            }}
            onBlockUser={() => {
              blockUsername(meme.uploaderNickname, true);
              onClose();
            }}
          />
        ) : null}
      </View>
    </Modal>
  );
};

const styles = StyleSheet.create({
  detailPopupWrapper: {
    width: '100%',
    maxWidth: 350,
    position: 'relative',
    zIndex: 2,
  },
  detailPopupBody: {
    position: 'relative',
    zIndex: 2,
    backgroundColor: '#FFFDF7',
    borderRadius: 24,
    borderWidth: 3,
    borderColor: '#000000',
    padding: 16,
  },
  detailHeaderRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 8,
    marginBottom: 10,
  },
  detailModalTitle: {
    ...CARTOON_FONTS.extraBold,
    fontSize: 17,
    lineHeight: 22,
    color: '#000000',
  },
  detailUploaderPress: {
    alignSelf: 'flex-start',
    marginTop: 1,
  },
  detailUploaderSub: {
    ...CARTOON_FONTS.bold,
    fontSize: 12.5,
    color: '#475569',
  },
  detailUploaderClickable: {
    color: '#0284C7',
    textDecorationLine: 'underline',
  },
  detailRandomMiniBtn: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: CARTOON_COLORS.yellow,
    borderWidth: 2,
    borderColor: '#000000',
    alignItems: 'center',
    justifyContent: 'center',
  },
  detailMediaCardWrap: {
    width: '100%',
    marginBottom: 10,
  },
  detailMediaCardInner: {
    width: '100%',
    height: 215,
    backgroundColor: '#0F172A',
  },
  detailMediaImage: {
    width: '100%',
    height: 215,
  },
  detailActionsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 8,
    paddingHorizontal: 2,
  },
  detailTagsScroll: {
    width: '100%',
    flexGrow: 0,
  },
  expandHintIcon: {
    position: 'absolute',
    bottom: 10,
    right: 10,
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: 'rgba(0, 0, 0, 0.45)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  footerActionsGroup: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  shareCartoonBtn: {
    alignSelf: 'center',
  },
  shareCartoonFace: {
    height: 36,
    paddingVertical: 0,
    paddingHorizontal: 13,
    borderWidth: 2.5,
  },
  shareCartoonBtnText: {
    fontSize: 12.5,
  },
  reportIconBtn: {
    alignSelf: 'center',
  },
  reportIconFace: {
    width: 36,
    height: 36,
    paddingHorizontal: 0,
    paddingVertical: 0,
    borderWidth: 2.5,
  },
});
