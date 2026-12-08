import React, { useEffect, useMemo, useState } from 'react';
import {
  Modal,
  View,
  Text,
  ScrollView,
  Pressable,
  StyleSheet,
  useWindowDimensions,
} from 'react-native';
import { Image as ExpoImage } from 'expo-image';
import { Ban, Eye, EyeOff, Film, Search, X, UserCheck } from 'lucide-react-native';
import {
  CartoonCard,
  CartoonButton,
  CARTOON_COLORS,
  CARTOON_FONTS,
} from '../cartoon/CartoonUI';
import {
  CartoonSegmentedTabs,
  CartoonSegmentedTabItem,
} from '../cartoon/CartoonSegmentedTabs';
import {
  getModerationState,
  subscribeModeration,
  unblockUsername,
  unhideDetectiveId,
  unhideMemeId,
  updateHiddenItemMeta,
} from '../../services/moderationStore';
import { memesApi, resolveMediaUrl } from '../../services/api';
import { extractYouTubeVideoId } from '../VideoPreviewPlayer';

interface BlockedUsersModalProps {
  visible: boolean;
  onClose: () => void;
}

type ModerationTab = 'blocked' | 'hidden';

function resolveHiddenThumb(previewUrl?: string | null): string | null {
  if (!previewUrl) return null;
  const ytId = extractYouTubeVideoId(previewUrl);
  if (ytId) return `https://img.youtube.com/vi/${ytId}/hqdefault.jpg`;
  return resolveMediaUrl(previewUrl);
}

export const BlockedUsersModal: React.FC<BlockedUsersModalProps> = ({
  visible,
  onClose,
}) => {
  const { height: windowHeight } = useWindowDimensions();
  const [modState, setModState] = useState(getModerationState());
  const [activeTab, setActiveTab] = useState<ModerationTab>('blocked');

  useEffect(() => {
    setModState(getModerationState());
    return subscribeModeration(() => {
      setModState(getModerationState());
    });
  }, []);

  useEffect(() => {
    if (!visible) return;
    const state = getModerationState();
    const missingIds = state.hiddenMemeIds.filter((id) => {
      const meta = state.hiddenItemsMeta?.[id];
      return !meta || !meta.title || meta.title === 'Gizlenen Meme' || !meta.previewUrl;
    });
    if (missingIds.length === 0) return;

    let cancelled = false;
    Promise.all(
      missingIds.map(async (id) => {
        try {
          const data = await memesApi.getById(id);
          if (!cancelled && data?.title) {
            const rawPreview = data.thumbnailUrl || data.mediaUrl || data.imageUrl || null;
            await updateHiddenItemMeta(id, {
              title: data.title,
              kind: 'meme',
              previewUrl: rawPreview ? resolveMediaUrl(rawPreview) : null,
              mediaType:
                (data.mediaType || '').toLowerCase() === 'video' ? 'video' : 'image',
            });
          }
        } catch {
          // ignore unavailable meme
        }
      })
    );

    return () => {
      cancelled = true;
    };
  }, [visible]);

  const blockedList = modState.blockedUsernames;

  const hiddenItems = useMemo(() => {
    const memes = modState.hiddenMemeIds.map((id) => {
      const meta = modState.hiddenItemsMeta?.[id];
      return {
        id,
        kind: 'meme' as const,
        title: meta?.title || 'Gizlenen Meme',
        previewUrl: resolveHiddenThumb(meta?.previewUrl),
        mediaType: meta?.mediaType || 'image',
      };
    });
    const detective = modState.hiddenDetectiveIds.map((id) => {
      const meta = modState.hiddenItemsMeta?.[id];
      return {
        id,
        kind: 'detective' as const,
        title: meta?.title || 'Gizlenen Dedektif İsteği',
        previewUrl: null as string | null,
        mediaType: 'image' as const,
      };
    });
    return [...memes, ...detective];
  }, [modState]);

  const tabs: CartoonSegmentedTabItem<ModerationTab>[] = [
    {
      key: 'blocked',
      label: `Engellenenler (${blockedList.length})`,
      activeColor: '#FEE2E2',
    },
    {
      key: 'hidden',
      label: `Gizlenenler (${hiddenItems.length})`,
      activeColor: CARTOON_COLORS.pastelYellow,
    },
  ];

  return (
    <Modal
      visible={visible}
      transparent
      statusBarTranslucent
      animationType="fade"
      onRequestClose={onClose}
    >
      <View style={styles.backdrop}>
        <View style={styles.modalShell}>
          <CartoonCard
            borderRadius={24}
            shadowOffset={5}
            bgColor="#FFFFFF"
            showGloss={false}
            contentStyle={styles.cardContent}
          >
            <View style={styles.headerRow}>
              <View style={styles.headerLeft}>
                <View style={styles.iconBox}>
                  {activeTab === 'blocked' ? (
                    <Ban size={20} color="#B91C1C" strokeWidth={2.6} />
                  ) : (
                    <EyeOff size={20} color="#0F172A" strokeWidth={2.6} />
                  )}
                </View>
                <Text style={styles.title}>Engellenenler & Gizlenenler</Text>
              </View>
              <Pressable onPress={onClose} style={styles.closeBtn} hitSlop={8}>
                <X size={18} color="#000000" strokeWidth={2.8} />
              </Pressable>
            </View>

            <View style={{ marginBottom: 12 }}>
              <CartoonSegmentedTabs
                tabs={tabs}
                activeKey={activeTab}
                onChange={setActiveTab}
              />
            </View>

            <ScrollView
              style={{ maxHeight: Math.round(windowHeight * 0.5) }}
              contentContainerStyle={styles.scrollContent}
              showsVerticalScrollIndicator={false}
            >
              {activeTab === 'blocked' ? (
                blockedList.length === 0 ? (
                  <View style={styles.emptyBox}>
                    <Text style={styles.emptyText}>
                      Henüz engellediğiniz bir kullanıcı bulunmuyor.
                    </Text>
                  </View>
                ) : (
                  <View style={styles.listWrap}>
                    {blockedList.map((uname) => (
                      <View key={uname} style={styles.userRow}>
                        <Text style={styles.usernameText} numberOfLines={1}>
                          @{uname}
                        </Text>
                        <CartoonButton
                          label="Engeli Kaldır"
                          onPress={() => unblockUsername(uname, true)}
                          bgColor={CARTOON_COLORS.green}
                          icon={<UserCheck size={13} color="#000000" strokeWidth={2.6} />}
                          borderRadius={10}
                          shadowSize={2}
                          faceStyle={{ paddingVertical: 6, paddingHorizontal: 10 }}
                          textStyle={{ fontSize: 11.5 }}
                        />
                      </View>
                    ))}
                  </View>
                )
              ) : hiddenItems.length === 0 ? (
                <View style={styles.emptyBox}>
                  <Text style={styles.emptyText}>
                    Akıştan gizlediğiniz bir gönderi bulunmuyor.
                  </Text>
                </View>
              ) : (
                <View style={styles.listWrap}>
                  {hiddenItems.map((item) => (
                    <View key={`${item.kind}-${item.id}`} style={styles.userRow}>
                      {item.kind === 'detective' ? (
                        <View
                          style={[
                            styles.thumbBox,
                            { backgroundColor: CARTOON_COLORS.yellow },
                          ]}
                        >
                          <Search size={18} color="#000000" strokeWidth={2.6} />
                        </View>
                      ) : item.previewUrl ? (
                        <ExpoImage
                          source={{ uri: item.previewUrl }}
                          style={styles.thumbImage}
                          contentFit="cover"
                        />
                      ) : (
                        <View style={[styles.thumbBox, { backgroundColor: '#0F172A' }]}>
                          <Film size={18} color={CARTOON_COLORS.yellow} strokeWidth={2.5} />
                        </View>
                      )}

                      <View style={{ flex: 1 }}>
                        <View
                          style={[
                            styles.kindBadge,
                            {
                              backgroundColor:
                                item.kind === 'meme' ? CARTOON_COLORS.cyan : CARTOON_COLORS.yellow,
                            },
                          ]}
                        >
                          <Text style={styles.kindBadgeText}>
                            {item.kind === 'meme' ? 'Meme' : 'Dedektif'}
                          </Text>
                        </View>
                        <Text style={styles.itemTitleText} numberOfLines={2}>
                          {item.title}
                        </Text>
                      </View>

                      <CartoonButton
                        label="Geri Al"
                        onPress={() =>
                          item.kind === 'meme'
                            ? unhideMemeId(item.id)
                            : unhideDetectiveId(item.id)
                        }
                        bgColor={CARTOON_COLORS.green}
                        icon={<Eye size={13} color="#000000" strokeWidth={2.6} />}
                        borderRadius={10}
                        shadowSize={2}
                        faceStyle={{ paddingVertical: 6, paddingHorizontal: 10 }}
                        textStyle={{ fontSize: 11.5 }}
                      />
                    </View>
                  ))}
                </View>
              )}
            </ScrollView>
          </CartoonCard>
        </View>
      </View>
    </Modal>
  );
};

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.68)',
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 14,
  },
  modalShell: {
    width: '100%',
    maxWidth: 440,
  },
  cardContent: {
    padding: 16,
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
    marginBottom: 12,
  },
  headerLeft: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  iconBox: {
    width: 36,
    height: 36,
    borderRadius: 11,
    backgroundColor: '#FEE2E2',
    borderWidth: 2.5,
    borderColor: '#000000',
    alignItems: 'center',
    justifyContent: 'center',
  },
  title: {
    flex: 1,
    ...CARTOON_FONTS.extraBold,
    fontSize: 15.5,
    color: '#000000',
  },
  closeBtn: {
    width: 34,
    height: 34,
    borderRadius: 17,
    backgroundColor: '#F1F5F9',
    borderWidth: 2,
    borderColor: '#000000',
    alignItems: 'center',
    justifyContent: 'center',
  },
  scrollContent: {
    gap: 10,
  },
  emptyBox: {
    backgroundColor: '#F8FAFC',
    borderWidth: 2,
    borderColor: '#000000',
    borderRadius: 14,
    padding: 14,
  },
  emptyText: {
    ...CARTOON_FONTS.semiBold,
    fontSize: 12.5,
    color: '#64748B',
    textAlign: 'center',
  },
  listWrap: {
    gap: 8,
  },
  userRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 9,
    backgroundColor: '#FFFFFF',
    borderWidth: 2,
    borderColor: '#000000',
    borderRadius: 12,
    paddingHorizontal: 10,
    paddingVertical: 8,
  },
  thumbImage: {
    width: 48,
    height: 48,
    borderRadius: 10,
    borderWidth: 2,
    borderColor: '#000000',
    backgroundColor: '#0F172A',
  },
  thumbBox: {
    width: 48,
    height: 48,
    borderRadius: 10,
    borderWidth: 2,
    borderColor: '#000000',
    alignItems: 'center',
    justifyContent: 'center',
  },
  usernameText: {
    flex: 1,
    ...CARTOON_FONTS.bold,
    fontSize: 13,
    color: '#000000',
  },
  itemTitleText: {
    ...CARTOON_FONTS.bold,
    fontSize: 12.5,
    lineHeight: 16,
    color: '#000000',
  },
  kindBadge: {
    alignSelf: 'flex-start',
    borderWidth: 1.5,
    borderColor: '#000000',
    borderRadius: 7,
    paddingHorizontal: 6,
    paddingVertical: 1,
    marginBottom: 3,
  },
  kindBadgeText: {
    ...CARTOON_FONTS.extraBold,
    fontSize: 10,
    color: '#000000',
  },
});
