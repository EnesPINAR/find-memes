import React, { useState } from 'react';
import {
  ActivityIndicator,
  Modal,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { CheckCircle2, Clock, Lock, MessageSquare, User, X } from 'lucide-react-native';
import {
  CARTOON_COLORS,
  CARTOON_FONTS,
  CartoonButton,
  CartoonCard,
} from '../cartoon/CartoonUI';
import { AdminReport } from '../../services/api';
import { AdminMediaThumbnail, AdminFullscreenMediaPayload } from './AdminMediaThumbnail';
import { adminCardStyles, formatAdminDate } from './adminCardStyles';

interface AdminReportsTabProps {
  items: AdminReport[];
  actionInProgressId: string | null;
  currentAdminId?: string;
  onOpenFullscreen: (media: AdminFullscreenMediaPayload) => void;
  onEdit: (rep: AdminReport) => void;
  onRemoveMeme: (rep: AdminReport) => void;
  onBanUser?: (rep: AdminReport) => void;
  onResolve: (rep: AdminReport) => void;
  onDismiss: (rep: AdminReport) => void;
}

export const AdminReportsTab: React.FC<AdminReportsTabProps> = ({
  items,
  actionInProgressId,
  currentAdminId,
  onOpenFullscreen,
  onEdit,
  onRemoveMeme,
  onBanUser,
  onResolve,
  onDismiss,
}) => {
  const [actionMenuTarget, setActionMenuTarget] = useState<AdminReport | null>(null);

  return (
    <View style={adminCardStyles.tabContentBlock}>
      {items.length === 0 ? (
        <View style={adminCardStyles.emptyState}>
          <CheckCircle2 size={48} color="#10B981" strokeWidth={2.4} />
          <Text style={adminCardStyles.emptyTitle}>Açık Şikayet veya Rapor Yok!</Text>
          <Text style={adminCardStyles.emptySub}>Topluluk güvenliği kontrol altında.</Text>
        </View>
      ) : (
        items.map((rep) => {
          const isLockedByOther = Boolean(
            rep.lockedBy && rep.lockedBy.adminId !== currentAdminId
          );
          return (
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
                {rep.description && (
                  <View style={adminCardStyles.noteBox}>
                    <MessageSquare size={13} color="#64748B" />
                    <Text style={adminCardStyles.noteText}>{rep.description}</Text>
                  </View>
                )}
              </View>
            </View>

            {/* Sade 2 Buton: Geçersiz | İşlem Yap ⚡ */}
            {isLockedByOther && rep.lockedBy ? (
              <View style={adminCardStyles.lockBanner}>
                <Lock size={14} color="#92400E" strokeWidth={2.6} />
                <Text style={adminCardStyles.lockBannerText}>
                  Bu meme şu anda @{rep.lockedBy.username} tarafından işleniyor ({rep.lockedBy.action}).
                </Text>
              </View>
            ) : actionInProgressId === rep.id ? (
              <View style={adminCardStyles.actionButtonsRow}>
                <ActivityIndicator size="small" color="#000000" style={{ flex: 1 }} />
              </View>
            ) : (
              <View style={adminCardStyles.actionButtonsRow}>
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
                <CartoonButton
                  label="İşlem Yap ⚡"
                  onPress={() => setActionMenuTarget(rep)}
                  bgColor={CARTOON_COLORS.yellow}
                  textColor="#000000"
                  borderRadius={14}
                  shadowSize={3}
                  style={{ flex: 1 }}
                  faceStyle={adminCardStyles.actionBtnFace}
                  textStyle={adminCardStyles.actionBtnText}
                />
              </View>
            )}
          </CartoonCard>
          );
        })
      )}

      <Modal
        visible={Boolean(actionMenuTarget)}
        transparent
        statusBarTranslucent
        animationType="fade"
        onRequestClose={() => setActionMenuTarget(null)}
      >
        <View style={styles.backdrop}>
          <Pressable
            style={StyleSheet.absoluteFill}
            onPress={() => setActionMenuTarget(null)}
          />
          <View style={styles.shell}>
            <CartoonCard
              borderRadius={22}
              shadowOffset={5}
              bgColor="#FFFFFF"
              showGloss={false}
              contentStyle={styles.cardInner}
            >
              <View style={styles.headerRow}>
                <View style={{ flex: 1 }}>
                  <Text style={styles.title}>İşlem Seç</Text>
                  {actionMenuTarget ? (
                    <Text style={styles.subtitle} numberOfLines={1}>
                      {actionMenuTarget.meme.title}
                    </Text>
                  ) : null}
                </View>
                <Pressable
                  onPress={() => setActionMenuTarget(null)}
                  style={styles.closeBtn}
                  hitSlop={8}
                >
                  <X size={17} color="#000000" strokeWidth={2.8} />
                </Pressable>
              </View>

              {actionMenuTarget ? (
                <View style={styles.actionsCol}>
                  <CartoonButton
                    label="Düzenle ✏️"
                    onPress={() => {
                      const target = actionMenuTarget;
                      setActionMenuTarget(null);
                      onEdit(target);
                    }}
                    bgColor={CARTOON_COLORS.cyan}
                    textColor="#000000"
                    borderRadius={14}
                    shadowSize={2.5}
                    style={styles.fullWidthBtn}
                    faceStyle={styles.btnFace}
                    textStyle={styles.btnText}
                  />

                  <CartoonButton
                    label="Çözüldü ✅"
                    onPress={() => {
                      const target = actionMenuTarget;
                      setActionMenuTarget(null);
                      onResolve(target);
                    }}
                    bgColor={CARTOON_COLORS.green}
                    textColor="#000000"
                    borderRadius={14}
                    shadowSize={2.5}
                    style={styles.fullWidthBtn}
                    faceStyle={styles.btnFace}
                    textStyle={styles.btnText}
                  />

                  <CartoonButton
                    label="Meme'i Kaldır 🗑"
                    onPress={() => {
                      const target = actionMenuTarget;
                      setActionMenuTarget(null);
                      onRemoveMeme(target);
                    }}
                    bgColor="#EF4444"
                    textColor="#FFFFFF"
                    borderRadius={14}
                    shadowSize={2.5}
                    style={styles.fullWidthBtn}
                    faceStyle={styles.btnFace}
                    textStyle={styles.btnText}
                  />

                  {onBanUser ? (
                    <CartoonButton
                      label="Kullanıcıyı Yasakla & İçeriği Sil 🚫"
                      onPress={() => {
                        const target = actionMenuTarget;
                        setActionMenuTarget(null);
                        onBanUser(target);
                      }}
                      bgColor="#991B1B"
                      textColor="#FFFFFF"
                      borderRadius={14}
                      shadowSize={2.5}
                      style={styles.fullWidthBtn}
                      faceStyle={styles.btnFace}
                      textStyle={styles.btnText}
                    />
                  ) : null}
                </View>
              ) : null}
            </CartoonCard>
          </View>
        </View>
      </Modal>
    </View>
  );
};

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.6)',
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 18,
  },
  shell: {
    width: '100%',
    maxWidth: 350,
  },
  cardInner: {
    padding: 15,
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
    marginBottom: 12,
  },
  title: {
    ...CARTOON_FONTS.extraBold,
    fontSize: 16,
    color: '#000000',
  },
  subtitle: {
    ...CARTOON_FONTS.semiBold,
    fontSize: 12,
    color: '#64748B',
    marginTop: 1,
  },
  closeBtn: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: '#F1F5F9',
    borderWidth: 2,
    borderColor: '#000000',
    alignItems: 'center',
    justifyContent: 'center',
  },
  actionsCol: {
    gap: 9,
    width: '100%',
  },
  fullWidthBtn: {
    width: '100%',
    alignSelf: 'stretch',
  },
  btnFace: {
    width: '100%',
    paddingVertical: 10,
    paddingHorizontal: 12,
    justifyContent: 'flex-start',
  },
  btnText: {
    fontSize: 13.5,
  },
});
