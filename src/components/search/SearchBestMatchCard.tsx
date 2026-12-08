import React, { useState } from 'react';
import {
  View,
  Text,
  Pressable,
  ScrollView,
  StyleSheet,
  useWindowDimensions,
  Platform,
} from 'react-native';
import {
  UserCircle,
  Share2,
  Maximize2,
  MoreVertical,
  Plus,
  Bookmark,
  Pencil,
  Trash2,
} from 'lucide-react-native';
import { MemeSafetyMenu } from '../safety/MemeSafetyMenu';
import { blockUsername, hideMemeId } from '../../services/moderationStore';
import { StarRating } from '../StarRating';
import { MemeMediaCarousel } from '../cartoon/MemeMediaCarousel';
import {
  CartoonCard,
  CartoonButton,
  CartoonBadge,
  RoughCornerAccent,
  CARTOON_COLORS,
  CARTOON_FONTS,
} from '../cartoon/CartoonUI';
import { MemeItem } from '../../types/meme';

const USERNAME_STROKE_OFFSETS = [
  { x: -1.5, y: -1.5 },
  { x: 1.5, y: -1.5 },
  { x: -1.5, y: 1.5 },
  { x: 1.5, y: 1.5 },
  { x: 0, y: 2 },
];

interface SearchBestMatchCardProps {
  meme: MemeItem;
  uploaderHandle: string;
  isSaved: boolean;
  isPaused?: boolean;
  onOpenFullscreen: () => void;
  onOpenReport: () => void;
  onRate: (score: number) => void;
  onToggleSave: () => void;
  onShare: () => void;
  onSelectTag: (tag: string) => void;
  onOpenTagSuggest: () => void;
  onPressUploader?: (username: string) => void;
  initialSlideIndex?: number;
  onSlideChange?: (index: number) => void;
  isAdmin?: boolean;
  onAdminEdit?: () => void;
  onAdminDelete?: () => void;
}

export const SearchBestMatchCard: React.FC<SearchBestMatchCardProps> = ({
  meme,
  uploaderHandle,
  isSaved,
  isPaused = false,
  onOpenFullscreen,
  onOpenReport,
  onRate,
  onToggleSave,
  onShare,
  onSelectTag,
  onOpenTagSuggest,
  onPressUploader,
  initialSlideIndex = 0,
  onSlideChange,
  isAdmin = false,
  onAdminEdit,
  onAdminDelete,
}) => {
  const { width: windowWidth } = useWindowDimensions();
  const effectiveWidth = Platform.OS === 'web' && windowWidth > 500 ? 393 : windowWidth;
  const cardWidth = Math.min(360, effectiveWidth - 36);
  const [safetyMenuVisible, setSafetyMenuVisible] = useState(false);

  return (
    <>
      {/* "En Uyumlu" Heading + Meme Title underneath with Right-Aligned Report Button */}
      <View style={styles.topSectionHeader}>
        <View style={styles.enUyumluTitleWrap}>
          <Text style={styles.questionText}>
            {meme.mediaType === 'video' ? 'En Uyumlu 🎬' : 'En Uyumlu'}
          </Text>
          <RoughCornerAccent width={100} height={10} color="#000000" />
        </View>

        <View style={styles.memeTitleAndReportRow}>
          <Text style={styles.compactMemeTitle}>{meme.title}</Text>

          {isAdmin && onAdminEdit ? (
            <CartoonButton
              onPress={onAdminEdit}
              bgColor={CARTOON_COLORS.yellow}
              icon={<Pencil size={15} color="#000000" strokeWidth={2.6} />}
              borderRadius={14}
              shadowSize={2.5}
              style={styles.reportIconBtn}
              faceStyle={styles.reportIconFace}
            />
          ) : null}

          {isAdmin && onAdminDelete ? (
            <CartoonButton
              onPress={onAdminDelete}
              bgColor="#EF4444"
              icon={<Trash2 size={15} color="#FFFFFF" strokeWidth={2.6} />}
              borderRadius={14}
              shadowSize={2.5}
              style={styles.reportIconBtn}
              faceStyle={styles.reportIconFace}
            />
          ) : (
            <CartoonButton
              onPress={() => setSafetyMenuVisible(true)}
              bgColor="#F1F5F9"
              icon={<MoreVertical size={16} color="#000000" strokeWidth={2.6} />}
              borderRadius={14}
              shadowSize={2.5}
              style={styles.reportIconBtn}
              faceStyle={styles.reportIconFace}
            />
          )}
        </View>
      </View>

      {/* Main Card: Tapping opens Full-Screen Popup */}
      <CartoonCard
        borderRadius={24}
        shadowOffset={6}
        showGloss={false}
        style={styles.mainCardWrapper}
        contentStyle={styles.mainMemeCard}
      >
        <MemeMediaCarousel
          meme={meme}
          width={cardWidth}
          height={225}
          paused={isPaused}
          contentFit="cover"
          initialIndex={initialSlideIndex}
          onIndexChange={onSlideChange}
          onPressImage={onOpenFullscreen}
        />

        {/* Top Right Uploader Username */}
        <View style={styles.topRightUploaderOverlay} pointerEvents="none">
          <View style={styles.outlinedIconWrap}>
            <View style={styles.iconStrokeShadow}>
              <UserCircle size={17} color="#000000" strokeWidth={3.5} />
            </View>
            <UserCircle size={17} color="#FFFFFF" strokeWidth={2.2} />
          </View>

          <Pressable
            disabled={!onPressUploader || !meme.uploaderNickname}
            onPress={() => onPressUploader?.(meme.uploaderNickname)}
            hitSlop={6}
            style={styles.outlinedUsernameWrap}
          >
            {USERNAME_STROKE_OFFSETS.map((offset, idx) => (
              <Text
                key={`u-stroke-${idx}`}
                numberOfLines={1}
                ellipsizeMode="tail"
                style={[
                  styles.overlayUsernameText,
                  styles.overlayUsernameStroke,
                  {
                    transform: [
                      { translateX: offset.x },
                      { translateY: offset.y },
                    ],
                  },
                ]}
              >
                {uploaderHandle}
              </Text>
            ))}
            <Text
              numberOfLines={1}
              ellipsizeMode="tail"
              style={[
                styles.overlayUsernameText,
                onPressUploader && meme.uploaderNickname ? { textDecorationLine: 'underline' } : null,
              ]}
            >
              {uploaderHandle}
            </Text>
          </Pressable>
        </View>

        {/* Subtle bottom-right fullscreen hint icon */}
        <Pressable
          onPress={onOpenFullscreen}
          style={[styles.expandHintIcon, { zIndex: 15, elevation: 15 }]}
          accessibilityLabel="Tam ekran aç"
        >
          <Maximize2 size={15} color="#FFFFFF" strokeWidth={2.8} />
        </Pressable>
      </CartoonCard>

      {/* Row under Card: 5 Cartoon Stars on Left + Save & Paylaş Button on Right */}
      <View style={styles.cardFooter}>
        <StarRating
          initialRating={(meme as any).userRating ?? 0}
          onRate={onRate}
          size={24}
        />

        <View style={styles.footerActionsGroup}>
          <CartoonButton
            onPress={onToggleSave}
            bgColor={isSaved ? CARTOON_COLORS.green : CARTOON_COLORS.yellow}
            icon={
              <Bookmark
                size={16}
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
            onPress={onShare}
            bgColor={CARTOON_COLORS.cyan}
            icon={<Share2 size={16} color="#000000" strokeWidth={2.8} />}
            borderRadius={16}
            shadowSize={2.5}
            style={styles.shareCartoonBtn}
            faceStyle={styles.shareCartoonFace}
            textStyle={styles.shareCartoonBtnText}
          />
        </View>
      </View>

      {/* Associated Meme Tags + End "+" Suggest Tag Button */}
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        style={styles.memeTagsScroll}
        contentContainerStyle={styles.memeTagsContainer}
      >
        {(meme.tags || []).map((tag, idx) => (
          <CartoonBadge
            key={tag}
            tag={tag}
            index={idx}
            onPress={() => onSelectTag(tag)}
          />
        ))}

        {!isAdmin && (
          <CartoonButton
            onPress={onOpenTagSuggest}
            bgColor={CARTOON_COLORS.yellow}
            icon={<Plus size={15} color="#000000" strokeWidth={3.2} />}
            borderRadius={14}
            shadowSize={2.5}
            style={styles.suggestPlusCartoonBtn}
            faceStyle={styles.suggestPlusCartoonFace}
          />
        )}
      </ScrollView>

      {!isAdmin && (
        <MemeSafetyMenu
          visible={safetyMenuVisible}
          title={meme.title}
          uploaderUsername={meme.uploaderNickname}
          useNativeModal={true}
          onClose={() => setSafetyMenuVisible(false)}
          onReport={onOpenReport}
          onHide={() =>
            hideMemeId(
              meme.id,
              meme.title,
              meme.thumbnailUrl || meme.imageUrl,
              meme.mediaType === 'video' ? 'video' : 'image'
            )
          }
          onBlockUser={() => blockUsername(meme.uploaderNickname, true)}
        />
      )}
    </>
  );
};

const styles = StyleSheet.create({
  topSectionHeader: {
    flexDirection: 'column',
    alignItems: 'flex-start',
    width: '100%',
    maxWidth: 360,
    marginBottom: 10,
    paddingHorizontal: 4,
    gap: 6,
  },
  enUyumluTitleWrap: {
    alignSelf: 'start' as any,
  },
  questionText: {
    ...CARTOON_FONTS.extraBold,
    fontSize: 22,
    color: '#000000',
  },
  memeTitleAndReportRow: {
    width: '100%',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
  },
  compactMemeTitle: {
    flex: 1,
    ...CARTOON_FONTS.extraBold,
    fontSize: 16.5,
    lineHeight: 21,
    color: '#0F172A',
    textAlign: 'left',
  },
  mainCardWrapper: {
    width: '100%',
    maxWidth: 360,
    marginBottom: 10,
  },
  mainMemeCard: {
    width: '100%',
    height: 225,
    backgroundColor: '#0F172A',
  },
  mainMemeImage: {
    width: '100%',
    height: 225,
  },
  topRightUploaderOverlay: {
    position: 'absolute',
    top: 10,
    right: 12,
    maxWidth: '72%',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: 'transparent',
  },
  outlinedIconWrap: {
    position: 'relative',
    width: 18,
    height: 18,
    alignItems: 'center',
    justifyContent: 'center',
  },
  iconStrokeShadow: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    alignItems: 'center',
    justifyContent: 'center',
  },
  outlinedUsernameWrap: {
    position: 'relative',
    flexShrink: 1,
  },
  overlayUsernameText: {
    ...CARTOON_FONTS.extraBold,
    fontSize: 13,
    color: '#FFFFFF',
    paddingHorizontal: 2,
    textShadowColor: '#000000',
    textShadowOffset: { width: 0, height: 1.5 },
    textShadowRadius: 3,
  },
  overlayUsernameStroke: {
    position: 'absolute',
    top: 0,
    left: 0,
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
  cardFooter: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    width: '100%',
    maxWidth: 360,
    marginTop: 6,
    marginBottom: 10,
    paddingHorizontal: 4,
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
    height: 38,
    paddingVertical: 0,
    paddingHorizontal: 14,
    borderWidth: 2.5,
  },
  shareCartoonBtnText: {
    fontSize: 13,
  },
  reportIconBtn: {
    alignSelf: 'center',
  },
  reportIconFace: {
    width: 38,
    height: 38,
    paddingHorizontal: 0,
    paddingVertical: 0,
    borderWidth: 2.5,
  },
  memeTagsScroll: {
    width: '100%',
    maxWidth: 360,
    flexGrow: 0,
    marginBottom: 16,
  },
  memeTagsContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 4,
    paddingVertical: 4,
  },
  suggestPlusCartoonBtn: {
    alignSelf: 'center',
    marginBottom: 4,
    marginRight: 4,
  },
  suggestPlusCartoonFace: {
    width: 34,
    height: 29,
    paddingHorizontal: 0,
    paddingVertical: 0,
    borderWidth: 2.5,
  },
});
