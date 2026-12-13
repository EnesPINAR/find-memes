import React from 'react';
import { View, Text, ActivityIndicator } from 'react-native';
import { CheckCircle2, Clock, Lock, User } from 'lucide-react-native';
import { CartoonCard, CartoonButton, CARTOON_COLORS } from '../cartoon/CartoonUI';
import { AdminSuggestedTag } from '../../services/api';
import { AdminMediaThumbnail, AdminFullscreenMediaPayload } from './AdminMediaThumbnail';
import { adminCardStyles, formatAdminDate } from './adminCardStyles';

interface AdminSuggestedTagsTabProps {
  items: AdminSuggestedTag[];
  actionInProgressId: string | null;
  currentAdminId?: string;
  onOpenFullscreen: (media: AdminFullscreenMediaPayload) => void;
  onApprove: (item: AdminSuggestedTag) => void;
  onReject: (item: AdminSuggestedTag) => void;
}

export const AdminSuggestedTagsTab: React.FC<AdminSuggestedTagsTabProps> = ({
  items,
  actionInProgressId,
  currentAdminId,
  onOpenFullscreen,
  onApprove,
  onReject,
}) => {
  return (
    <View style={adminCardStyles.tabContentBlock}>
      {items.length === 0 ? (
        <View style={adminCardStyles.emptyState}>
          <CheckCircle2 size={48} color="#10B981" strokeWidth={2.4} />
          <Text style={adminCardStyles.emptyTitle}>Bekleyen Etiket Önerisi Yok!</Text>
          <Text style={adminCardStyles.emptySub}>
            Topluluk tarafından önerilen tüm etiketler incelendi.
          </Text>
        </View>
      ) : (
        items.map((tagItem) => {
          const isLockedByOther = Boolean(
            tagItem.lockedBy && tagItem.lockedBy.adminId !== currentAdminId
          );
          return (
          <CartoonCard
            key={tagItem.id}
            borderRadius={20}
            shadowOffset={4}
            bgColor="#FFFDF7"
            style={adminCardStyles.cardItem}
            contentStyle={adminCardStyles.cardInner}
          >
            <View style={adminCardStyles.cardRow}>
              <AdminMediaThumbnail
                url={tagItem.meme.mediaUrl}
                title={tagItem.meme.title}
                mediaType={tagItem.meme.mediaType}
                thumbnailUrl={tagItem.meme.thumbnailUrl}
                mediaItems={(tagItem.meme as any).mediaItems}
                onOpenFullscreen={onOpenFullscreen}
              />

              <View style={adminCardStyles.cardDetails}>
                <Text style={adminCardStyles.memeTitle}>{tagItem.meme.title}</Text>
                <View style={adminCardStyles.metaRow}>
                  <User size={13} color="#64748B" />
                  <Text style={adminCardStyles.metaText}>@{tagItem.user.username}</Text>
                  <Clock size={13} color="#64748B" style={{ marginLeft: 8 }} />
                  <Text style={adminCardStyles.metaText}>{formatAdminDate(tagItem.createdAt)}</Text>
                </View>
                <View style={adminCardStyles.suggestedTagHighlight}>
                  <Text style={adminCardStyles.suggestedTagLabel}>Önerilen Etiket:</Text>
                  <Text style={adminCardStyles.suggestedTagValue}>#{tagItem.tagName}</Text>
                </View>
              </View>
            </View>

            {isLockedByOther && tagItem.lockedBy ? (
              <View style={adminCardStyles.lockBanner}>
                <Lock size={14} color="#92400E" strokeWidth={2.6} />
                <Text style={adminCardStyles.lockBannerText}>
                  Bu meme şu anda @{tagItem.lockedBy.username} tarafından işleniyor ({tagItem.lockedBy.action}).
                </Text>
              </View>
            ) : (
            <View style={adminCardStyles.actionButtonsRow}>
              {actionInProgressId === tagItem.id ? (
                <ActivityIndicator size="small" color="#000000" style={{ flex: 1 }} />
              ) : (
                <>
                  <CartoonButton
                    label="Etiketi Onayla 🏷️"
                    onPress={() => onApprove(tagItem)}
                    bgColor={CARTOON_COLORS.cyan}
                    borderRadius={14}
                    shadowSize={3}
                    style={adminCardStyles.actionBtnHalf}
                    faceStyle={adminCardStyles.actionBtnFace}
                    textStyle={adminCardStyles.actionBtnText}
                  />
                  <CartoonButton
                    label="Reddet ✕"
                    onPress={() => onReject(tagItem)}
                    bgColor="#E2E8F0"
                    textColor="#000000"
                    borderRadius={14}
                    shadowSize={3}
                    style={adminCardStyles.actionBtnHalf}
                    faceStyle={adminCardStyles.actionBtnFace}
                    textStyle={adminCardStyles.actionBtnText}
                  />
                </>
              )}
            </View>
            )}
          </CartoonCard>
          );
        })
      )}
    </View>
  );
};
