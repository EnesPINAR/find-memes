import React from 'react';
import { View, Text, ActivityIndicator } from 'react-native';
import { CheckCircle2, Clock, Lock, MessageSquare, User } from 'lucide-react-native';
import { CartoonCard, CartoonButton } from '../cartoon/CartoonUI';
import { AdminDeleteRequest } from '../../services/api';
import { AdminMediaThumbnail, AdminFullscreenMediaPayload } from './AdminMediaThumbnail';
import { adminCardStyles, formatAdminDate } from './adminCardStyles';

interface AdminDeleteRequestsTabProps {
  items: AdminDeleteRequest[];
  actionInProgressId: string | null;
  currentAdminId?: string;
  onOpenFullscreen: (media: AdminFullscreenMediaPayload) => void;
  onApprove: (req: AdminDeleteRequest) => void;
  onReject: (req: AdminDeleteRequest) => void;
}

export const AdminDeleteRequestsTab: React.FC<AdminDeleteRequestsTabProps> = ({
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
          <Text style={adminCardStyles.emptyTitle}>Bekleyen Silme Talebi Yok!</Text>
          <Text style={adminCardStyles.emptySub}>
            Kullanıcılar tarafından iletilen tüm silme talepleri işlendi.
          </Text>
        </View>
      ) : (
        items.map((req) => {
          const isLockedByOther = Boolean(
            req.lockedBy && req.lockedBy.adminId !== currentAdminId
          );
          return (
          <CartoonCard
            key={req.id}
            borderRadius={20}
            shadowOffset={4}
            bgColor="#FFFDF7"
            style={adminCardStyles.cardItem}
            contentStyle={adminCardStyles.cardInner}
          >
            <View style={adminCardStyles.cardRow}>
              <AdminMediaThumbnail
                url={req.meme.mediaUrl}
                title={req.meme.title}
                mediaType={req.meme.mediaType}
                thumbnailUrl={req.meme.thumbnailUrl}
                mediaItems={(req.meme as any).mediaItems}
                onOpenFullscreen={onOpenFullscreen}
              />

              <View style={adminCardStyles.cardDetails}>
                <Text style={adminCardStyles.memeTitle}>{req.meme.title}</Text>
                <View style={adminCardStyles.metaRow}>
                  <User size={13} color="#64748B" />
                  <Text style={adminCardStyles.metaText}>@{req.user.username}</Text>
                  <Clock size={13} color="#64748B" style={{ marginLeft: 8 }} />
                  <Text style={adminCardStyles.metaText}>{formatAdminDate(req.createdAt)}</Text>
                </View>
                <View style={adminCardStyles.reasonBadge}>
                  <Text style={adminCardStyles.reasonBadgeText}>Nedeni: {req.reason}</Text>
                </View>
                {req.note && (
                  <View style={adminCardStyles.noteBox}>
                    <MessageSquare size={13} color="#64748B" />
                    <Text style={adminCardStyles.noteText}>{req.note}</Text>
                  </View>
                )}
              </View>
            </View>

            {isLockedByOther && req.lockedBy ? (
              <View style={adminCardStyles.lockBanner}>
                <Lock size={14} color="#92400E" strokeWidth={2.6} />
                <Text style={adminCardStyles.lockBannerText}>
                  Bu meme şu anda @{req.lockedBy.username} tarafından işleniyor ({req.lockedBy.action}).
                </Text>
              </View>
            ) : (
            <View style={adminCardStyles.actionButtonsRow}>
              {actionInProgressId === req.id ? (
                <ActivityIndicator size="small" color="#000000" style={{ flex: 1 }} />
              ) : (
                <>
                  <CartoonButton
                    label="Silmeyi Onayla 🗑️"
                    onPress={() => onApprove(req)}
                    bgColor="#EF4444"
                    textColor="#FFFFFF"
                    borderRadius={14}
                    shadowSize={3}
                    style={adminCardStyles.actionBtnHalf}
                    faceStyle={adminCardStyles.actionBtnFace}
                    textStyle={adminCardStyles.actionBtnText}
                  />
                  <CartoonButton
                    label="Talebi Reddet ✕"
                    onPress={() => onReject(req)}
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
