import React from 'react';
import {
  View,
  Text,
  Pressable,
  ScrollView,
  Modal,
  StyleSheet,
} from 'react-native';
import { Image as ExpoImage } from 'expo-image';
import { Bookmark, Flag, Maximize2, Plus, Share2, X } from 'lucide-react-native';
import {
  CartoonCard,
  CartoonButton,
  CartoonBadge,
  CartoonCornerGloss,
  CARTOON_COLORS,
  CARTOON_FONTS,
} from '../cartoon/CartoonUI';
import { StarRating } from '../StarRating';
import { VideoPreviewPlayer } from '../VideoPreviewPlayer';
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
}) => {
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
                  <Text style={styles.detailUploaderSub} numberOfLines={1}>
                    {uploaderHandle}
                  </Text>
                </View>

                <Pressable
                  onPress={() => onOpenReport(meme)}
                  style={[
                    styles.detailRandomMiniBtn,
                    { backgroundColor: '#EF4444' },
                  ]}
                >
                  <CartoonCornerGloss size="xs" top={2} left={2} />
                  <Flag size={15} color="#FFFFFF" strokeWidth={2.8} />
                </Pressable>

                <Pressable onPress={onClose} style={exploreModalStyles.reportCloseBtn}>
                  <X size={18} color="#000000" strokeWidth={2.8} />
                </Pressable>
              </View>

              {/* Meme Media Preview Card */}
              {isVideoMeme(meme) ? (
                <CartoonCard
                  borderRadius={18}
                  shadowOffset={4}
                  showGloss={false}
                  style={styles.detailMediaCardWrap}
                  contentStyle={[
                    styles.detailMediaCardInner,
                    { height: Math.min(mediaHeight, maxMediaHeight) },
                  ]}
                >
                  <VideoPreviewPlayer
                    uri={meme.imageUrl}
                    height={Math.min(mediaHeight, maxMediaHeight)}
                  />
                  <Pressable
                    onPress={onOpenFullscreen}
                    style={[styles.expandHintIcon, { zIndex: 15, elevation: 15 }]}
                  >
                    <Maximize2 size={14} color="#FFFFFF" strokeWidth={2.8} />
                  </Pressable>
                </CartoonCard>
              ) : (
                <CartoonCard
                  onPress={onOpenFullscreen}
                  borderRadius={18}
                  shadowOffset={4}
                  showGloss={false}
                  style={[
                    styles.detailMediaCardWrap,
                    { width: mediaWidth, alignSelf: 'center' },
                  ]}
                  contentStyle={[
                    styles.detailMediaCardInner,
                    { width: mediaWidth, height: mediaHeight },
                  ]}
                >
                  <ExpoImage
                    source={{ uri: meme.imageUrl }}
                    style={[
                      styles.detailMediaImage,
                      { width: mediaWidth, height: mediaHeight },
                    ]}
                    contentFit="cover"
                    cachePolicy="memory-disk"
                    transition={150}
                    onLoad={(e) => {
                      const w = e.source?.width;
                      const h = e.source?.height;
                      if (w && h) {
                        onMeasureRatio(meme.id, w / h);
                      }
                    }}
                  />
                  <View style={styles.expandHintIcon} pointerEvents="none">
                    <Maximize2 size={14} color="#FFFFFF" strokeWidth={2.8} />
                  </View>
                </CartoonCard>
              )}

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

                <CartoonButton
                  onPress={() => onOpenTagSuggest(meme)}
                  bgColor={CARTOON_COLORS.yellow}
                  icon={<Plus size={15} color="#000000" strokeWidth={3.2} />}
                  borderRadius={14}
                  shadowSize={2.5}
                  style={exploreModalStyles.suggestPlusCartoonBtn}
                  faceStyle={exploreModalStyles.suggestPlusCartoonFace}
                />
              </ScrollView>
            </View>
          )}
        </View>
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
  detailUploaderSub: {
    ...CARTOON_FONTS.bold,
    fontSize: 12.5,
    color: '#475569',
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
