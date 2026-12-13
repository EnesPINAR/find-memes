import React from 'react';
import { View, Text, ActivityIndicator } from 'react-native';
import { CheckCircle2, Clock, Lock, Sparkles, User } from 'lucide-react-native';
import { CartoonCard, CartoonButton, CARTOON_COLORS } from '../cartoon/CartoonUI';
import { AdminPendingMeme } from '../../services/api';
import { AdminMediaThumbnail, AdminFullscreenMediaPayload } from './AdminMediaThumbnail';
import { adminCardStyles } from './adminCardStyles';

interface AdminUploadRequestsTabProps {
  items: AdminPendingMeme[];
  actionInProgressId: string | null;
  currentAdminId?: string;
  onOpenFullscreen: (media: AdminFullscreenMediaPayload) => void;
  onEdit: (item: AdminPendingMeme) => void;
  onApprove: (id: string, title: string) => void;
  onReject: (id: string, title: string) => void;
}

export const AdminUploadRequestsTab: React.FC<AdminUploadRequestsTabProps> = ({
  items,
  actionInProgressId,
  currentAdminId,
  onOpenFullscreen,
  onEdit,
  onApprove,
  onReject,
}) => {
  return (
    <View style={adminCardStyles.tabContentBlock}>
      <View style={adminCardStyles.infoBanner}>
        <Sparkles size={20} color="#D97706" strokeWidth={2.4} />
        <View style={{ flex: 1 }}>
          <Text style={adminCardStyles.infoBannerTitle}>Meme Ekleme Onay Sistemi</Text>
          <Text style={adminCardStyles.infoBannerSub}>
            Kullanıcıların yüklediği memeleri inceleyebilir, başlık ve etiketleri düzenleyip yayına alabilirsiniz.
          </Text>
        </View>
      </View>

      {items.length === 0 ? (
        <View style={adminCardStyles.emptyState}>
          <CheckCircle2 size={48} color="#10B981" strokeWidth={2.4} />
          <Text style={adminCardStyles.emptyTitle}>Tüm Ekleme İstekleri İncelendi!</Text>
          <Text style={adminCardStyles.emptySub}>
            Bekleyen yeni bir meme ekleme isteği bulunmuyor.
          </Text>
        </View>
      ) : (
        items.map((item) => {
          const isLockedByOther = Boolean(
            item.lockedBy && item.lockedBy.adminId !== currentAdminId
          );
          return (
          <CartoonCard
            key={item.id}
            borderRadius={20}
            shadowOffset={4}
            bgColor="#FFFFFF"
            style={adminCardStyles.cardItem}
            contentStyle={adminCardStyles.cardInner}
          >
            <View style={adminCardStyles.cardRow}>
              <AdminMediaThumbnail
                url={item.imageUrl}
                title={item.title}
                mediaType={item.mediaType}
                thumbnailUrl={item.thumbnailUrl}
                mediaItems={item.mediaItems}
                onOpenFullscreen={onOpenFullscreen}
              />

              <View style={adminCardStyles.cardDetails}>
                <Text style={adminCardStyles.memeTitle}>{item.title}</Text>
                <View style={adminCardStyles.metaRow}>
                  <User size={13} color="#64748B" />
                  <Text style={adminCardStyles.metaText}>@{item.uploaderName}</Text>
                  <Clock size={13} color="#64748B" style={{ marginLeft: 8 }} />
                  <Text style={adminCardStyles.metaText}>{item.submittedAt}</Text>
                </View>
                <View style={adminCardStyles.tagsRow}>
                  {item.tags.map((t) => (
                    <View key={t} style={adminCardStyles.tagPill}>
                      <Text style={adminCardStyles.tagPillText}>#{t}</Text>
                    </View>
                  ))}
                </View>
              </View>
            </View>

            {/* 3 Eşit Buton: Düzenle, Onayla, Reddet */}
            {isLockedByOther && item.lockedBy ? (
              <View style={adminCardStyles.lockBanner}>
                <Lock size={14} color="#92400E" strokeWidth={2.6} />
                <Text style={adminCardStyles.lockBannerText}>
                  Bu meme şu anda @{item.lockedBy.username} tarafından işleniyor ({item.lockedBy.action}).
                </Text>
              </View>
            ) : (
            <View style={adminCardStyles.actionButtonsRow}>
              {actionInProgressId === item.id ? (
                <ActivityIndicator size="small" color="#000000" style={{ flex: 1 }} />
              ) : (
                <>
                  <CartoonButton
                    label="Düzenle ✏️"
                    onPress={() => onEdit(item)}
                    bgColor={CARTOON_COLORS.pastelYellow}
                    borderRadius={14}
                    shadowSize={3}
                    style={adminCardStyles.actionBtnThird}
                    faceStyle={adminCardStyles.actionBtnFace}
                    textStyle={adminCardStyles.actionBtnText}
                  />
                  <CartoonButton
                    label="Onayla ✅"
                    onPress={() => onApprove(item.id, item.title)}
                    bgColor={CARTOON_COLORS.green}
                    borderRadius={14}
                    shadowSize={3}
                    style={adminCardStyles.actionBtnThird}
                    faceStyle={adminCardStyles.actionBtnFace}
                    textStyle={adminCardStyles.actionBtnText}
                  />
                  <CartoonButton
                    label="Reddet ✕"
                    onPress={() => onReject(item.id, item.title)}
                    bgColor="#EF4444"
                    textColor="#FFFFFF"
                    borderRadius={14}
                    shadowSize={3}
                    style={adminCardStyles.actionBtnThird}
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
