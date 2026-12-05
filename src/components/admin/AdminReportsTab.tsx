import React from 'react';
import { View, Text, ActivityIndicator } from 'react-native';
import { CheckCircle2, Clock, MessageSquare, User } from 'lucide-react-native';
import { CartoonCard, CartoonButton, CARTOON_COLORS } from '../cartoon/CartoonUI';
import { AdminReport } from '../../services/api';
import { AdminMediaThumbnail, AdminFullscreenMediaPayload } from './AdminMediaThumbnail';
import { adminCardStyles, formatAdminDate } from './adminCardStyles';

interface AdminReportsTabProps {
  items: AdminReport[];
  actionInProgressId: string | null;
  onOpenFullscreen: (media: AdminFullscreenMediaPayload) => void;
  onEdit: (rep: AdminReport) => void;
  onRemoveMeme: (rep: AdminReport) => void;
  onResolve: (rep: AdminReport) => void;
  onDismiss: (rep: AdminReport) => void;
}

export const AdminReportsTab: React.FC<AdminReportsTabProps> = ({
  items,
  actionInProgressId,
  onOpenFullscreen,
  onEdit,
  onRemoveMeme,
  onResolve,
  onDismiss,
}) => {
  return (
    <View style={adminCardStyles.tabContentBlock}>
      {items.length === 0 ? (
        <View style={adminCardStyles.emptyState}>
          <CheckCircle2 size={48} color="#10B981" strokeWidth={2.4} />
          <Text style={adminCardStyles.emptyTitle}>Açık Şikayet veya Rapor Yok!</Text>
          <Text style={adminCardStyles.emptySub}>Topluluk güvenliği kontrol altında.</Text>
        </View>
      ) : (
        items.map((rep) => (
          <CartoonCard
            key={rep.id}
            borderRadius={20}
            shadowOffset={4}
            bgColor="#FFFDF7"
            style={adminCardStyles.cardItem}
            contentStyle={adminCardStyles.cardInner}
          >
            <View style={adminCardStyles.cardRow}>
              <AdminMediaThumbnail
                url={rep.meme.mediaUrl}
                title={rep.meme.title}
                mediaType={rep.meme.mediaType}
                thumbnailUrl={rep.meme.thumbnailUrl}
                mediaItems={(rep.meme as any).mediaItems}
                onOpenFullscreen={onOpenFullscreen}
              />

              <View style={adminCardStyles.cardDetails}>
                <Text style={adminCardStyles.memeTitle}>{rep.meme.title}</Text>
                <View style={adminCardStyles.metaRow}>
                  <User size={13} color="#64748B" />
                  <Text style={adminCardStyles.metaText}>Raporlayan: @{rep.reporter.username}</Text>
                  <Clock size={13} color="#64748B" style={{ marginLeft: 8 }} />
                  <Text style={adminCardStyles.metaText}>{formatAdminDate(rep.createdAt)}</Text>
                </View>
                <View style={[adminCardStyles.reasonBadge, { backgroundColor: '#FEE2E2' }]}>
                  <Text style={[adminCardStyles.reasonBadgeText, { color: '#B91C1C' }]}>
                    Şikayet: {rep.reason}
                  </Text>
                </View>
                {rep.meme.tags && rep.meme.tags.length > 0 && (
                  <View style={adminCardStyles.tagsRow}>
                    {rep.meme.tags.map((t) => (
                      <View key={t} style={adminCardStyles.tagPill}>
                        <Text style={adminCardStyles.tagPillText}>#{t}</Text>
                      </View>
                    ))}
                  </View>
                )}
                {rep.description && (
                  <View style={adminCardStyles.noteBox}>
                    <MessageSquare size={13} color="#64748B" />
                    <Text style={adminCardStyles.noteText}>{rep.description}</Text>
                  </View>
                )}
              </View>
            </View>

            {/* 4 Buton (2x2 satır): Düzenle, Meme'i Kaldır / Çözüldü, Geçersiz */}
            {actionInProgressId === rep.id ? (
              <View style={adminCardStyles.actionButtonsRow}>
                <ActivityIndicator size="small" color="#000000" style={{ flex: 1 }} />
              </View>
            ) : (
              <View style={{ marginTop: 12, gap: 8 }}>
                <View style={{ flexDirection: 'row', gap: 8 }}>
                  <CartoonButton
                    label="Düzenle ✏️"
                    onPress={() => onEdit(rep)}
                    bgColor={CARTOON_COLORS.cyan}
                    borderRadius={14}
                    shadowSize={3}
                    style={{ flex: 1 }}
                    faceStyle={adminCardStyles.actionBtnFace}
                    textStyle={adminCardStyles.actionBtnText}
                  />
                  <CartoonButton
                    label="Meme'i Kaldır 🗑"
                    onPress={() => onRemoveMeme(rep)}
                    bgColor="#EF4444"
                    textColor="#FFFFFF"
                    borderRadius={14}
                    shadowSize={3}
                    style={{ flex: 1 }}
                    faceStyle={adminCardStyles.actionBtnFace}
                    textStyle={adminCardStyles.actionBtnText}
                  />
                </View>
                <View style={{ flexDirection: 'row', gap: 8 }}>
                  <CartoonButton
                    label="Çözüldü ✅"
                    onPress={() => onResolve(rep)}
                    bgColor={CARTOON_COLORS.green}
                    borderRadius={14}
                    shadowSize={3}
                    style={{ flex: 1 }}
                    faceStyle={adminCardStyles.actionBtnFace}
                    textStyle={adminCardStyles.actionBtnText}
                  />
                  <CartoonButton
                    label="Geçersiz ✕"
                    onPress={() => onDismiss(rep)}
                    bgColor="#E2E8F0"
                    textColor="#000000"
                    borderRadius={14}
                    shadowSize={3}
                    style={{ flex: 1 }}
                    faceStyle={adminCardStyles.actionBtnFace}
                    textStyle={adminCardStyles.actionBtnText}
                  />
                </View>
              </View>
            )}
          </CartoonCard>
        ))
      )}
    </View>
  );
};
