import React from 'react';
import {
  View,
  Text,
  Pressable,
  ScrollView,
  Modal,
  StyleSheet,
  useWindowDimensions,
  Platform,
} from 'react-native';
import { Bookmark, Flag, Plus, Share2, X } from 'lucide-react-native';
import {
  CartoonButton,
  CartoonBadge,
  CartoonCornerGloss,
  CARTOON_COLORS,
  CARTOON_FONTS,
} from '../cartoon/CartoonUI';
import { MemeMediaCarousel } from '../cartoon/MemeMediaCarousel';
import { MemeItem } from '../../types/meme';
import { exploreModalStyles } from './exploreModalStyles';

interface ExploreFullscreenModalProps {
  visible: boolean;
  meme: MemeItem | null;
  uploaderHandle: string;
  isSaved: boolean;
  insetTop: number;
  insetBottom: number;
  windowHeight: number;
  onClose: () => void;
  onSelectTag: (tag: string) => void;
  onOpenTagSuggest: (meme: MemeItem) => void;
  onToggleSave: (memeId: string) => void;
  onOpenReport: (meme: MemeItem) => void;
  onShare: (meme: MemeItem) => void;
  onPressUploader?: (username: string) => void;
  initialSlideIndex?: number;
  onSlideChange?: (index: number) => void;
  isAdmin?: boolean;
}

export const ExploreFullscreenModal: React.FC<ExploreFullscreenModalProps> = ({
  visible,
  meme,
  uploaderHandle,
  isSaved,
  insetTop,
  insetBottom,
  windowHeight,
  onClose,
  onSelectTag,
  onOpenTagSuggest,
  onToggleSave,
  onOpenReport,
  onShare,
  onPressUploader,
  initialSlideIndex = 0,
  onSlideChange,
  isAdmin = false,
}) => {
  const { width: windowWidth } = useWindowDimensions();
  const fsWidth = Platform.OS === 'web' && windowWidth > 500 ? 393 : windowWidth;
  const fsHeight = Math.round(windowHeight * 0.62);
  return (
    <Modal
      visible={visible}
      transparent
      statusBarTranslucent
      animationType="fade"
      onRequestClose={onClose}
    >
      <View style={styles.fullscreenBackdrop}>
        {meme && (
          <>
            <View
              style={[
                styles.fullscreenTopBar,
                { paddingTop: Math.max(insetTop + 8, 24) },
              ]}
            >
              <View style={styles.fullscreenTitleBlock}>
                <Text style={styles.fullscreenTitleText}>{meme.title}</Text>
                {onPressUploader && meme.uploaderNickname ? (
                  <Pressable
                    onPress={() => {
                      onClose();
                      onPressUploader(meme.uploaderNickname);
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
              </View>

              <Pressable onPress={onClose} style={styles.fullscreenCloseBtn}>
                <CartoonCornerGloss size="sm" top={2} left={3} />
                <X size={22} color="#000000" strokeWidth={3} />
              </Pressable>
            </View>

            <View style={styles.fullscreenMediaArea}>
              <MemeMediaCarousel
                meme={meme}
                width={fsWidth}
                height={fsHeight}
                paused={!visible}
                contentFit="contain"
                initialIndex={initialSlideIndex}
                onIndexChange={onSlideChange}
              />
            </View>

            <View
              style={[
                styles.fullscreenBottomBar,
                { paddingBottom: Math.max(insetBottom + 18, 28) },
              ]}
            >
              <ScrollView
                horizontal
                showsHorizontalScrollIndicator={false}
                style={styles.fullscreenTagsScroll}
                contentContainerStyle={styles.fullscreenTagsRow}
              >
                {(meme.tags || []).map((tag, idx) => (
                  <CartoonBadge
                    key={`fs-${tag}`}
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

              <View style={styles.fullscreenActionRow}>
                <CartoonButton
                  onPress={() => onToggleSave(meme.id)}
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

                <CartoonButton
                  onPress={() => onOpenReport(meme)}
                  bgColor="#EF4444"
                  icon={<Flag size={18} color="#FFFFFF" strokeWidth={2.6} />}
                  borderRadius={16}
                  shadowSize={3}
                  style={styles.fullscreenReportBtn}
                  faceStyle={styles.fullscreenReportFace}
                />

                <CartoonButton
                  label="Bu Meme'i Paylaş"
                  onPress={() => onShare(meme)}
                  bgColor={CARTOON_COLORS.cyan}
                  icon={<Share2 size={18} color="#000000" strokeWidth={2.8} />}
                  borderRadius={20}
                  shadowSize={3.5}
                  style={styles.fullscreenShareBtn}
                  faceStyle={styles.fullscreenShareFace}
                />
              </View>
            </View>
          </>
        )}
      </View>
    </Modal>
  );
};

const styles = StyleSheet.create({
  fullscreenBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(10, 15, 28, 0.94)',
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
    width: '100%',
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 12,
  },
  fullscreenImage: {
    width: '100%',
  },
  fullscreenBottomBar: {
    width: '100%',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingTop: 12,
    gap: 12,
  },
  fullscreenTagsScroll: {
    width: '100%',
    maxWidth: 360,
    flexGrow: 0,
  },
  fullscreenTagsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 4,
    paddingVertical: 4,
  },
  fullscreenActionRow: {
    width: '100%',
    maxWidth: 360,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  fullscreenReportBtn: {
    flexShrink: 0,
  },
  fullscreenReportFace: {
    width: 44,
    height: 44,
    paddingHorizontal: 0,
    paddingVertical: 0,
    borderWidth: 2.5,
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
