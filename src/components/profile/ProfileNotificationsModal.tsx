import React from 'react';
import {
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import * as SecureStore from 'expo-secure-store';
import {
  Bell,
  Check,
  CheckCircle2,
  Clock,
  Info,
  Star,
  Tag,
  Trash2,
  X,
} from 'lucide-react-native';
import { CARTOON_COLORS, CARTOON_FONTS, CartoonCard } from '../cartoon/CartoonUI';
import { profileModalStyles } from './profileModalStyles';

export interface ProfileNotificationItem {
  id: string;
  type: 'tag_approved' | 'meme_approved' | 'meme_rejected' | 'rating' | 'delete_request' | 'system';
  title: string;
  message: string;
  targetType?: string;
  targetId?: string;
  time: string;
  isRead: boolean;
}

export const DEFAULT_NOTIFICATIONS: ProfileNotificationItem[] = [
  {
    id: 'notif-welcome',
    type: 'system',
    title: "Meme'ini Bul'a Hoş Geldin! 👋",
    message: 'En komik memeleri keşfet, oyla ve kendi koleksiyonunu oluştur.',
    time: 'Yeni',
    isRead: false,
  },
];

function getNotificationsStorageKey(userKey: string): string {
  return `memeini_notifications_${userKey.replace(/[^a-zA-Z0-9._-]/g, '_')}`;
}

export async function getStoredNotifications(userKey: string): Promise<ProfileNotificationItem[]> {
  const key = getNotificationsStorageKey(userKey);
  try {
    const raw =
      Platform.OS === 'web'
        ? typeof localStorage !== 'undefined'
          ? localStorage.getItem(key)
          : null
        : await SecureStore.getItemAsync(key);

    if (raw === null) return DEFAULT_NOTIFICATIONS;
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : DEFAULT_NOTIFICATIONS;
  } catch {
    return DEFAULT_NOTIFICATIONS;
  }
}

export async function saveStoredNotifications(
  userKey: string,
  items: ProfileNotificationItem[]
): Promise<void> {
  const key = getNotificationsStorageKey(userKey);
  const serialized = JSON.stringify(items);
  try {
    if (Platform.OS === 'web') {
      if (typeof localStorage !== 'undefined') {
        localStorage.setItem(key, serialized);
      }
    } else {
      await SecureStore.setItemAsync(key, serialized);
    }
  } catch (e) {
    console.warn('Failed to save notifications:', e);
  }
}

interface ProfileNotificationsModalProps {
  visible: boolean;
  modalSafePadding: { paddingTop: number };
  notificationsList: ProfileNotificationItem[];
  unreadCount: number;
  notificationsEnabled: boolean;
  onClose: () => void;
  onMarkAllRead: () => void;
  onClearAll: () => void;
  onToggleRead: (id: string) => void;
  onPressNotification?: (item: ProfileNotificationItem) => void;
  onDelete: (id: string) => void;
  onToggleNotificationsEnabled: () => void;
}

export const ProfileNotificationsModal: React.FC<ProfileNotificationsModalProps> = ({
  visible,
  modalSafePadding,
  notificationsList,
  unreadCount,
  notificationsEnabled,
  onClose,
  onMarkAllRead,
  onClearAll,
  onToggleRead,
  onPressNotification,
  onDelete,
  onToggleNotificationsEnabled,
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
                  <Bell size={16} color="#000000" strokeWidth={2.8} />
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={profileModalStyles.reportModalTitle}>Bildirimler</Text>
                  <Text style={profileModalStyles.reportModalSubtitle}>
                    {unreadCount > 0
                      ? `${unreadCount} okunmamış bildirim`
                      : 'Tüm bildirimler okundu'}
                  </Text>
                </View>
              </View>

              <Pressable onPress={onClose} style={profileModalStyles.reportCloseBtn}>
                <X size={18} color="#000000" strokeWidth={2.8} />
              </Pressable>
            </View>

            {notificationsList.length > 0 && (
              <View style={styles.notifActionBar}>
                {unreadCount > 0 ? (
                  <Pressable onPress={onMarkAllRead} style={styles.notifActionBtn}>
                    <Check size={13} color="#000000" strokeWidth={3} />
                    <Text style={styles.notifActionText}>Tümünü Okundu Say</Text>
                  </Pressable>
                ) : (
                  <View style={{ flex: 1 }} />
                )}

                <Pressable onPress={onClearAll} style={styles.notifActionBtn}>
                  <Trash2 size={13} color="#EF4444" strokeWidth={2.6} />
                  <Text style={[styles.notifActionText, { color: '#EF4444' }]}>Temizle</Text>
                </Pressable>
              </View>
            )}

            <ScrollView
              style={profileModalStyles.reportScrollArea}
              contentContainerStyle={profileModalStyles.reportScrollContent}
              showsVerticalScrollIndicator={false}
            >
              {notificationsList.length === 0 ? (
                <CartoonCard
                  borderRadius={18}
                  shadowOffset={3}
                  bgColor={CARTOON_COLORS.pastelYellow}
                  style={{ width: '100%', marginVertical: 14 }}
                  contentStyle={{ padding: 18, alignItems: 'center' }}
                >
                  <Bell size={32} color="#000000" strokeWidth={2.4} style={{ marginBottom: 8 }} />
                  <Text style={styles.emptyStateTitle}>Henüz Bildirim Yok!</Text>
                  <Text style={[styles.emptyStateDesc, { textAlign: 'center' }]}>
                    Yeni etiket onayları, meme değerlendirmeleri ve duyurular burada görünecektir.
                  </Text>
                </CartoonCard>
              ) : (
                notificationsList.map((item) => {
                  const isTag = item.type === 'tag_approved';
                  const isMeme = item.type === 'meme_approved';
                  const isRejected = item.type === 'meme_rejected';
                  const isRating = item.type === 'rating';

                  const badgeBg = isTag
                    ? CARTOON_COLORS.cyan
                    : isMeme
                    ? CARTOON_COLORS.green
                    : isRejected
                    ? CARTOON_COLORS.pastelPink
                    : isRating
                    ? CARTOON_COLORS.yellow
                    : CARTOON_COLORS.pastelPink;

                  return (
                    <Pressable
                      key={item.id}
                      onPress={() =>
                        onPressNotification ? onPressNotification(item) : onToggleRead(item.id)
                      }
                      style={[
                        styles.notifItemCard,
                        !item.isRead && styles.notifItemUnread,
                      ]}
                    >
                      <View style={[styles.notifItemIconBadge, { backgroundColor: badgeBg }]}>
                        {isTag ? (
                          <Tag size={14} color="#000000" strokeWidth={2.8} />
                        ) : isMeme ? (
                          <CheckCircle2 size={14} color="#000000" strokeWidth={2.8} />
                        ) : isRejected ? (
                          <X size={14} color="#DC2626" strokeWidth={3} />
                        ) : isRating ? (
                          <Star size={14} color="#000000" strokeWidth={2.8} fill="#000000" />
                        ) : (
                          <Info size={14} color="#000000" strokeWidth={2.8} />
                        )}
                      </View>

                      <View style={styles.notifItemContent}>
                        <View style={styles.notifItemTopRow}>
                          <Text style={styles.notifItemTitle} numberOfLines={1}>
                            {item.title}
                          </Text>
                          {!item.isRead && <View style={styles.notifUnreadDot} />}
                        </View>
                        <Text style={styles.notifItemMessage}>{item.message}</Text>
                        <View style={styles.notifItemBottomRow}>
                          <View style={styles.notifTimeRow}>
                            <Clock size={11} color="#64748B" />
                            <Text style={styles.notifTimeText}>{item.time}</Text>
                            {item.targetType && item.targetId ? (
                              <Text style={styles.notifTargetLinkText}>• İncele →</Text>
                            ) : null}
                          </View>

                          <Pressable
                            hitSlop={8}
                            onPress={() => onDelete(item.id)}
                            style={styles.notifDeleteMiniBtn}
                          >
                            <X size={13} color="#94A3B8" strokeWidth={2.6} />
                          </Pressable>
                        </View>
                      </View>
                    </Pressable>
                  );
                })
              )}

              <Pressable
                onPress={onToggleNotificationsEnabled}
                style={[
                  profileModalStyles.notificationToggleRow,
                  { marginTop: 12, marginBottom: 4 },
                ]}
              >
                <View style={profileModalStyles.notificationLabelGroup}>
                  <Bell size={16} color="#000000" strokeWidth={2.8} />
                  <Text style={profileModalStyles.notificationToggleText}>
                    Etiket & Onay Bildirimleri
                  </Text>
                </View>
                <View
                  style={[
                    profileModalStyles.togglePill,
                    notificationsEnabled
                      ? { backgroundColor: CARTOON_COLORS.green }
                      : { backgroundColor: '#CBD5E1' },
                  ]}
                >
                  <Text style={profileModalStyles.togglePillText}>
                    {notificationsEnabled ? 'AÇIK' : 'KAPALI'}
                  </Text>
                </View>
              </Pressable>
            </ScrollView>
          </View>
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
};

const styles = StyleSheet.create({
  emptyStateTitle: {
    ...CARTOON_FONTS.extraBold,
    fontSize: 17,
    color: '#000000',
    textAlign: 'center',
  },
  emptyStateDesc: {
    ...CARTOON_FONTS.semiBold,
    fontSize: 13.5,
    color: '#334155',
    textAlign: 'center',
    marginTop: 4,
  },
  notifActionBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 6,
    paddingHorizontal: 2,
    marginBottom: 8,
  },
  notifActionBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingVertical: 4,
    paddingHorizontal: 8,
    borderRadius: 10,
    backgroundColor: 'rgba(0, 0, 0, 0.05)',
  },
  notifActionText: {
    ...CARTOON_FONTS.bold,
    fontSize: 11.5,
    color: '#000000',
  },
  notifItemCard: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    borderWidth: 2,
    borderColor: '#000000',
    padding: 10,
    marginBottom: 8,
    gap: 10,
  },
  notifItemUnread: {
    backgroundColor: CARTOON_COLORS.pastelYellow,
    borderWidth: 2.5,
  },
  notifItemIconBadge: {
    width: 32,
    height: 32,
    borderRadius: 16,
    borderWidth: 2,
    borderColor: '#000000',
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 2,
  },
  notifItemContent: {
    flex: 1,
  },
  notifItemTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 2,
  },
  notifItemTitle: {
    ...CARTOON_FONTS.extraBold,
    fontSize: 13.5,
    color: '#000000',
    flex: 1,
    paddingRight: 6,
  },
  notifUnreadDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: '#EF4444',
  },
  notifItemMessage: {
    ...CARTOON_FONTS.semiBold,
    fontSize: 12,
    color: '#334155',
    lineHeight: 16,
    marginBottom: 4,
  },
  notifItemBottomRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  notifTimeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  notifTimeText: {
    ...CARTOON_FONTS.bold,
    fontSize: 11,
    color: '#64748B',
  },
  notifTargetLinkText: {
    ...CARTOON_FONTS.extraBold,
    fontSize: 11,
    color: '#2563EB',
    marginLeft: 4,
  },
  notifDeleteMiniBtn: {
    padding: 2,
  },
});
