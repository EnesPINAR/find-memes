import React, { useEffect, useState } from 'react';
import {
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  useWindowDimensions,
  View,
} from 'react-native';
import {
  Bookmark,
  Clock,
  Flag,
  Maximize2,
  Plus,
  Share2,
  Trash2,
  X,
} from 'lucide-react-native';
import { StarRating } from '../StarRating';
import {
  CARTOON_COLORS,
  CARTOON_FONTS,
  CartoonBadge,
  CartoonButton,
  CartoonCard,
  CartoonCornerGloss,
} from '../cartoon/CartoonUI';
import { MemeMediaCarousel } from '../cartoon/MemeMediaCarousel';
import { MemeItem } from '../../types/meme';
import { profileModalStyles } from './profileModalStyles';

interface ProfileMemeDetailModalProps {
  activeMeme: MemeItem;
  detailVisible: boolean;
  fullscreenVisible: boolean;
  modalSafePadding: { paddingTop: number };
  windowHeight: number;
  insetsTop: number;
  insetsBottom: number;
  isVideo: boolean;
  isSaved: boolean;
  isOwnMeme: boolean;
  isUploadedTab: boolean;
  isPendingUpload: boolean;
  isPendingDelete: boolean;
  activeMemeRating: number;
  onCloseDetail: () => void;
  onOpenFullscreen: () => void;
  onCloseFullscreen: () => void;
  onRateMeme: (memeId: string, rating: number) => void;
  onToggleSaveMeme: (memeId: string) => void;
  onShareMeme: (meme: MemeItem) => void;
  onTagPress: (tag: string) => void;
  onOpenSuggestTag: (meme: MemeItem) => void;
  onOpenReport: (meme: MemeItem) => void;
  onRequestDelete: (meme: MemeItem) => void;
  onPressUploader?: (username: string) => void;
  isAdmin?: boolean;
}

export const ProfileMemeDetailModal: React.FC<ProfileMemeDetailModalProps> = ({
  activeMeme,
  detailVisible,
  fullscreenVisible,
  modalSafePadding,
  windowHeight,
  insetsTop,
  insetsBottom,
  isVideo,
  isSaved,
  isOwnMeme,
  isUploadedTab,
  isPendingUpload,
  isPendingDelete,
  activeMemeRating,
  onCloseDetail,
  onOpenFullscreen,
  onCloseFullscreen,
  onRateMeme,
  onToggleSaveMeme,
  onShareMeme,
  onTagPress,
  onOpenSuggestTag,
  onOpenReport,
  onRequestDelete,
  onPressUploader,
  isAdmin = false,
}) => {
  const uploaderHandle = `@${activeMeme.uploaderNickname.replace(/^@+/, '')}`;
  const { width: windowWidth } = useWindowDimensions();
  const effectiveWidth = Platform.OS === 'web' && windowWidth > 500 ? 393 : windowWidth;
  const detailMediaWidth = Math.min(312, effectiveWidth - 64);
  const [slideIndex, setSlideIndex] = useState(0);

  useEffect(() => {
    setSlideIndex(0);
  }, [activeMeme.id]);

  return (
    <>
      {/* Meme Detail Popup Modal */}
      <Modal
        visible={detailVisible}
        transparent
        statusBarTranslucent
        animationType="fade"
        onRequestClose={onCloseDetail}
      >
        <View style={[profileModalStyles.reportOverlay, modalSafePadding]}>
          <Pressable style={StyleSheet.absoluteFill} onPress={onCloseDetail} />
          <View style={styles.detailPopupWrapper}>
            <View style={profileModalStyles.reportCardShadow} pointerEvents="none" />
            <View style={styles.detailPopupBody}>
              {/* Header: Full Meme Title + Report (and Delete if own meme) + Close */}
              <View style={styles.detailHeaderRow}>
                <View style={{ flex: 1 }}>
                  <Text style={styles.detailModalTitle}>{activeMeme.title}</Text>
                  {onPressUploader && activeMeme.uploaderNickname ? (
                    <Pressable
                      onPress={() => {
                        onCloseDetail();
                        onPressUploader(activeMeme.uploaderNickname);
                      }}
                      hitSlop={6}
                      style={{ alignSelf: 'flex-start', marginTop: 1 }}
                    >
                      <Text
                        style={[
                          styles.detailUploaderSub,
                          { color: '#0284C7', textDecorationLine: 'underline' },
                        ]}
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

                {isOwnMeme && (
                  <Pressable
                    onPress={() => onRequestDelete(activeMeme)}
                    style={[
                      styles.detailDeleteMiniBtn,
                      isPendingDelete && { backgroundColor: CARTOON_COLORS.orange },
                    ]}
                  >
                    {isPendingDelete ? (
                      <Clock size={15} color="#000000" strokeWidth={2.8} />
                    ) : (
                      <Trash2 size={15} color="#FFFFFF" strokeWidth={2.8} />
                    )}
                  </Pressable>
                )}

                {!isOwnMeme && !isUploadedTab && (
                  <Pressable
                    onPress={() => onOpenReport(activeMeme)}
                    style={styles.detailReportMiniBtn}
                  >
                    <CartoonCornerGloss size="xs" top={2} left={2} />
                    <Flag size={15} color="#FFFFFF" strokeWidth={2.8} />
                  </Pressable>
                )}

                <Pressable onPress={onCloseDetail} style={profileModalStyles.reportCloseBtn}>
                  <X size={18} color="#000000" strokeWidth={2.8} />
                </Pressable>
              </View>

              {/* Meme Media Preview Card (Single or Carousel) */}
              <CartoonCard
                borderRadius={18}
                shadowOffset={4}
                showGloss={false}
                style={styles.detailMediaCardWrap}
                contentStyle={styles.detailMediaCardInner}
              >
                <MemeMediaCarousel
                  meme={activeMeme}
                  width={detailMediaWidth}
                  height={215}
                  paused={!detailVisible}
                  contentFit="cover"
                  initialIndex={slideIndex}
                  onIndexChange={setSlideIndex}
                  onPressImage={onOpenFullscreen}
                />
                {(isPendingUpload || isPendingDelete) && (
                  <View style={styles.pinPendingBadge} pointerEvents="none">
                    <Clock size={10} color="#000000" strokeWidth={2.8} />
                    <Text style={styles.pinPendingBadgeText}>
                      {isPendingUpload ? 'Onay Bekliyor' : 'Silme Onayı'}
                    </Text>
                  </View>
                )}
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
                  initialRating={activeMemeRating}
                  onRate={(r) => onRateMeme(activeMeme.id, r)}
                  size={22}
                />

                <View style={styles.footerActionsGroup}>
                  <CartoonButton
                    onPress={() => onToggleSaveMeme(activeMeme.id)}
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
                    onPress={() => onShareMeme(activeMeme)}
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
                contentContainerStyle={styles.memeTagsContainer}
              >
                {(activeMeme.tags || []).map((tag, idx) => (
                  <CartoonBadge
                    key={`prof-detail-${tag}`}
                    tag={tag}
                    index={idx}
                    onPress={() => onTagPress(tag)}
                  />
                ))}

                {!isPendingUpload && !isAdmin && (
                  <CartoonButton
                    onPress={() => onOpenSuggestTag(activeMeme)}
                    bgColor={CARTOON_COLORS.yellow}
                    icon={<Plus size={15} color="#000000" strokeWidth={3.2} />}
                    borderRadius={14}
                    shadowSize={2.5}
                    style={styles.suggestPlusCartoonBtn}
                    faceStyle={styles.suggestPlusCartoonFace}
                  />
                )}
              </ScrollView>
            </View>
          </View>
        </View>
      </Modal>

      {/* Full-Screen Meme Lightbox Popup Modal */}
      <Modal
        visible={fullscreenVisible}
        transparent
        statusBarTranslucent
        animationType="fade"
        onRequestClose={onCloseFullscreen}
      >
        <View style={styles.fullscreenBackdrop}>
          <View
            style={[
              styles.fullscreenTopBar,
              { paddingTop: Math.max(insetsTop + 8, 24) },
            ]}
          >
            <View style={styles.fullscreenTitleBlock}>
              <Text style={styles.fullscreenTitleText}>{activeMeme.title}</Text>
              {onPressUploader && activeMeme.uploaderNickname ? (
                <Pressable
                  onPress={() => {
                    onCloseFullscreen();
                    onPressUploader(activeMeme.uploaderNickname);
                  }}
                  hitSlop={6}
                  style={{ alignSelf: 'flex-start' }}
                >
                  <Text
                    style={[
                      styles.fullscreenSubText,
                      { color: '#38BDF8', textDecorationLine: 'underline' },
                    ]}
                    numberOfLines={1}
                  >
                    {uploaderHandle}
                  </Text>
                </Pressable>
              ) : (
                <Text style={styles.fullscreenSubText} numberOfLines={1}>
                  {uploaderHandle}
                </Text>
              )}
              {(isPendingUpload || isPendingDelete) && (
                <View style={styles.fullscreenPendingBadge}>
                  <Clock size={11} color="#000000" strokeWidth={2.8} />
                  <Text style={styles.fullscreenPendingText}>
                    {isPendingUpload ? 'Onay Bekliyor' : 'Silme Onayı Bekliyor'}
                  </Text>
                </View>
              )}
            </View>

            <Pressable onPress={onCloseFullscreen} style={styles.fullscreenCloseBtn}>
              <CartoonCornerGloss size="sm" top={2} left={3} />
              <X size={22} color="#000000" strokeWidth={3} />
            </Pressable>
          </View>

          <View style={styles.fullscreenMediaArea}>
            <MemeMediaCarousel
              meme={activeMeme}
              width={effectiveWidth}
              height={Math.round(windowHeight * 0.62)}
              paused={!fullscreenVisible}
              contentFit="contain"
              initialIndex={slideIndex}
              onIndexChange={setSlideIndex}
            />
          </View>

          <View
            style={[
              styles.fullscreenBottomBar,
              { paddingBottom: Math.max(insetsBottom + 18, 28) },
            ]}
          >
            <View style={styles.fullscreenActionRow}>
              <CartoonButton
                onPress={() => onToggleSaveMeme(activeMeme.id)}
                bgColor={isSaved ? CARTOON_COLORS.green : CARTOON_COLORS.yellow}
                icon={
                  <Bookmark
                    size={18}
                    color="#000000"
                    fill={isSaved ? '#000000' : 'none'}
                    strokeWidth={2.8}
                  />
                }
                borderRadius={16}
                shadowSize={3}
                style={styles.fullscreenReportBtn}
                faceStyle={styles.fullscreenReportFace}
              />

              {!isOwnMeme && !isUploadedTab && (
                <CartoonButton
                  onPress={() => {
                    onCloseFullscreen();
                    onOpenReport(activeMeme);
                  }}
                  bgColor="#EF4444"
                  icon={<Flag size={18} color="#FFFFFF" strokeWidth={2.6} />}
                  borderRadius={16}
                  shadowSize={3}
                  style={styles.fullscreenReportBtn}
                  faceStyle={styles.fullscreenReportFace}
                />
              )}

              <CartoonButton
                label="Bu Meme'i Paylaş"
                onPress={() => onShareMeme(activeMeme)}
                bgColor={CARTOON_COLORS.cyan}
                icon={<Share2 size={18} color="#000000" strokeWidth={2.8} />}
                borderRadius={20}
                shadowSize={3.5}
                style={styles.fullscreenShareBtn}
                faceStyle={styles.fullscreenShareFace}
              />
            </View>
          </View>
        </View>
      </Modal>
    </>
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
  detailDeleteMiniBtn: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: '#EF4444',
    borderWidth: 2,
    borderColor: '#000000',
    alignItems: 'center',
    justifyContent: 'center',
  },
  detailReportMiniBtn: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: '#EF4444',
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
  memeTagsContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: 2,
    paddingVertical: 4,
  },
  pinPendingBadge: {
    position: 'absolute',
    top: 8,
    left: 8,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: CARTOON_COLORS.yellow,
    borderWidth: 2,
    borderColor: '#000000',
    borderRadius: 10,
    paddingHorizontal: 7,
    paddingVertical: 2,
    zIndex: 6,
  },
  pinPendingBadgeText: {
    ...CARTOON_FONTS.extraBold,
    fontSize: 10,
    color: '#000000',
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
    paddingVertical: 0,
    paddingHorizontal: 0,
    borderWidth: 2.5,
  },
  suggestPlusCartoonBtn: {
    alignSelf: 'center',
  },
  suggestPlusCartoonFace: {
    width: 32,
    height: 28,
    paddingVertical: 0,
    paddingHorizontal: 0,
    borderWidth: 2,
  },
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
  fullscreenSubText: {
    ...CARTOON_FONTS.semiBold,
    fontSize: 14,
    color: CARTOON_COLORS.yellow,
    marginTop: 2,
  },
  fullscreenPendingBadge: {
    marginTop: 6,
    alignSelf: 'flex-start',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: CARTOON_COLORS.yellow,
    borderWidth: 2,
    borderColor: '#000000',
    borderRadius: 10,
    paddingHorizontal: 8,
    paddingVertical: 2,
  },
  fullscreenPendingText: {
    ...CARTOON_FONTS.extraBold,
    fontSize: 11,
    color: '#000000',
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
  fullscreenBottomBar: {
    width: '100%',
    paddingHorizontal: 20,
    paddingTop: 10,
  },
  fullscreenActionRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  fullscreenReportBtn: {
    alignSelf: 'center',
  },
  fullscreenReportFace: {
    width: 44,
    height: 44,
    paddingVertical: 0,
    paddingHorizontal: 0,
  },
  fullscreenShareBtn: {
    flex: 1,
  },
  fullscreenShareFace: {
    width: '100%',
    height: 44,
    paddingVertical: 0,
  },
});
