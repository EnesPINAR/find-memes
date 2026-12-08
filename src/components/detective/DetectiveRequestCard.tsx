import React from 'react';
import { View, Text, Pressable, Image, StyleSheet } from 'react-native';
import { Check, Award, MessageSquare, Film, Clock, MoreVertical } from 'lucide-react-native';
import {
  CartoonCornerGloss,
  CARTOON_COLORS,
  CARTOON_FONTS,
} from '../cartoon/CartoonUI';
import { extractYouTubeVideoId } from '../VideoPreviewPlayer';
import { MemeRequestItem } from '../../types/memeRequest';

interface DetectiveRequestCardProps {
  request: MemeRequestItem;
  onPress: (req: MemeRequestItem) => void;
  onPressSafety?: (req: MemeRequestItem) => void;
}

export const DetectiveRequestCard: React.FC<DetectiveRequestCardProps> = ({
  request,
  onPress,
  onPressSafety,
}) => {
  const isSolved = request.status === 'SOLVED';
  const correctSug = request.suggestions.find(
    (s) => s.id === request.correctSuggestionId
  );
  const isCorrectSugVideo = Boolean(
    correctSug?.memeUrl &&
      (extractYouTubeVideoId(correctSug.memeUrl) ||
        /\.(mp4|mov|webm|mkv|avi|m4v)(\?.*)?$/i.test(correctSug.memeUrl.trim()))
  );

  return (
    <Pressable onPress={() => onPress(request)} style={styles.requestCard}>
      {/* 3D Black Shadow */}
      <View style={styles.requestCardShadow} />

      {/* Card Inner */}
      <View style={styles.requestCardInner}>
        <CartoonCornerGloss size="sm" top={4} left={6} />

        {/* Author & Status Row */}
        <View style={styles.reqHeaderRow}>
          <View style={styles.reqUserRow}>
            <View
              style={[
                styles.avatarBubble,
                { backgroundColor: request.userAvatarBg || CARTOON_COLORS.yellow },
              ]}
            >
              <Text style={{ fontSize: 20 }}>{request.userAvatar || '🐹'}</Text>
            </View>
            <View>
              <Text style={styles.reqUserName}>{request.userName}</Text>
              <Text style={styles.reqTime}>{request.createdAt}</Text>
            </View>
          </View>

          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
            {isSolved ? (
              <View style={styles.statusBadgeSolved}>
                <Check size={12} color="#000000" strokeWidth={3.5} />
                <Text style={styles.statusBadgeTextSolved}>ÇÖZÜLDÜ</Text>
              </View>
            ) : (
              <View style={styles.statusBadgeOpen}>
                <Text style={styles.statusBadgeTextOpen}>⏳ ARANIYOR</Text>
              </View>
            )}
            {onPressSafety ? (
              <Pressable
                onPress={(e) => {
                  e.stopPropagation?.();
                  onPressSafety(request);
                }}
                hitSlop={8}
                style={{
                  width: 28,
                  height: 28,
                  borderRadius: 14,
                  backgroundColor: '#F1F5F9',
                  borderWidth: 2,
                  borderColor: '#000000',
                  alignItems: 'center',
                  justifyContent: 'center',
                }}
                accessibilityLabel="Seçenekler"
              >
                <MoreVertical size={14} color="#000000" strokeWidth={2.8} />
              </Pressable>
            ) : null}
          </View>
        </View>

        {/* Title */}
        <Text style={styles.reqTitle}>{request.title}</Text>

        {/* Description */}
        <Text style={styles.reqDescription} numberOfLines={3}>
          {request.description}
        </Text>

        {/* Solved Thumbnail Strip if Solved */}
        {isSolved && correctSug && (
          <View style={styles.solvedPreviewStrip}>
            {isCorrectSugVideo ? (
              <View
                style={[
                  styles.solvedPreviewThumb,
                  {
                    backgroundColor: '#0F172A',
                    alignItems: 'center',
                    justifyContent: 'center',
                  },
                ]}
              >
                <Film size={20} color={CARTOON_COLORS.yellow} strokeWidth={2.5} />
              </View>
            ) : (
              <Image
                source={{ uri: correctSug.memeUrl }}
                style={styles.solvedPreviewThumb}
                resizeMode="cover"
              />
            )}
            <View style={{ flex: 1, paddingLeft: 10 }}>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
                <Award size={13} color="#EAB308" strokeWidth={3} />
                <Text style={styles.solvedPreviewLabel}>Doğru Meme Bulundu!</Text>
              </View>
              <Text style={styles.solvedPreviewTitle} numberOfLines={1}>
                {correctSug.memeTitle || 'Onaylanan Çözüm'}
              </Text>
              {(() => {
                const cardStatus =
                  request.addedMemeStatus ||
                  (request.addedToSystem ? 'APPROVED' : 'NONE');
                if (cardStatus === 'APPROVED') {
                  return (
                    <View style={styles.addedToSystemBadge}>
                      <Check size={11} color="#000000" strokeWidth={3.5} />
                      <Text style={styles.addedToSystemBadgeText}>Sisteme Eklendi</Text>
                    </View>
                  );
                }
                if (cardStatus === 'PENDING') {
                  return (
                    <View
                      style={[
                        styles.addedToSystemBadge,
                        { backgroundColor: '#FEF08A' },
                      ]}
                    >
                      <Clock size={11} color="#000000" strokeWidth={3} />
                      <Text style={styles.addedToSystemBadgeText}>Ekleme Onayı Bekliyor</Text>
                    </View>
                  );
                }
                return null;
              })()}
            </View>
          </View>
        )}

        {/* Bottom Footer Info */}
        <View style={styles.reqFooterRow}>
          <View style={styles.reqStatsBox}>
            <MessageSquare size={16} color="#000000" strokeWidth={2.5} />
            <Text style={styles.reqStatsText}>
              {request.suggestions.length} Öneri / Yanıt
            </Text>
          </View>

          <View style={styles.reqActionBtn}>
            <Text style={styles.reqActionBtnText}>
              {isSolved ? 'Detayları Gör 🔍' : 'Meme Öner / Cevapla 💬'}
            </Text>
          </View>
        </View>
      </View>
    </Pressable>
  );
};

const styles = StyleSheet.create({
  requestCard: {
    position: 'relative',
    marginBottom: 16,
  },
  requestCardShadow: {
    position: 'absolute',
    top: 5,
    left: 4,
    right: -4,
    bottom: -5,
    backgroundColor: '#000000',
    borderRadius: 20,
  },
  requestCardInner: {
    backgroundColor: '#FFFFFF',
    borderWidth: 2.5,
    borderColor: '#000000',
    borderRadius: 20,
    padding: 14,
    position: 'relative',
  },
  reqHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 8,
  },
  reqUserRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  avatarBubble: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: CARTOON_COLORS.yellow,
    borderWidth: 2,
    borderColor: '#000000',
    alignItems: 'center',
    justifyContent: 'center',
  },
  reqUserName: {
    ...CARTOON_FONTS.extraBold,
    fontSize: 14,
    color: '#000000',
  },
  reqTime: {
    ...CARTOON_FONTS.semiBold,
    fontSize: 11,
    color: '#64748B',
  },
  statusBadgeSolved: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: CARTOON_COLORS.green,
    borderWidth: 2,
    borderColor: '#000000',
    borderRadius: 12,
    paddingHorizontal: 8,
    paddingVertical: 3,
  },
  statusBadgeTextSolved: {
    ...CARTOON_FONTS.extraBold,
    fontSize: 10,
    color: '#000000',
  },
  statusBadgeOpen: {
    backgroundColor: CARTOON_COLORS.yellow,
    borderWidth: 2,
    borderColor: '#000000',
    borderRadius: 12,
    paddingHorizontal: 8,
    paddingVertical: 3,
  },
  statusBadgeTextOpen: {
    ...CARTOON_FONTS.extraBold,
    fontSize: 10,
    color: '#000000',
  },
  reqTitle: {
    ...CARTOON_FONTS.extraBold,
    fontSize: 16,
    color: '#000000',
    lineHeight: 22,
    marginBottom: 6,
  },
  reqDescription: {
    ...CARTOON_FONTS.semiBold,
    fontSize: 13,
    color: '#334155',
    lineHeight: 18,
    marginBottom: 12,
  },
  addedToSystemBadge: {
    alignSelf: 'flex-start',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    marginTop: 5,
    backgroundColor: CARTOON_COLORS.pastelGreen,
    borderWidth: 1.5,
    borderColor: '#000000',
    borderRadius: 8,
    paddingHorizontal: 7,
    paddingVertical: 2,
  },
  addedToSystemBadgeText: {
    ...CARTOON_FONTS.extraBold,
    fontSize: 10,
    color: '#000000',
  },
  solvedPreviewStrip: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#F0FDF4',
    borderWidth: 2,
    borderColor: CARTOON_COLORS.green,
    borderRadius: 14,
    padding: 8,
    marginBottom: 12,
  },
  solvedPreviewThumb: {
    width: 44,
    height: 44,
    borderRadius: 8,
    borderWidth: 1.5,
    borderColor: '#000000',
  },
  solvedPreviewLabel: {
    ...CARTOON_FONTS.extraBold,
    fontSize: 11,
    color: '#15803D',
  },
  solvedPreviewTitle: {
    ...CARTOON_FONTS.bold,
    fontSize: 12,
    color: '#000000',
  },
  reqFooterRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingTop: 8,
    borderTopWidth: 1.5,
    borderTopColor: '#E2E8F0',
  },
  reqStatsBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
  },
  reqStatsText: {
    ...CARTOON_FONTS.bold,
    fontSize: 12,
    color: '#475569',
  },
  reqActionBtn: {
    backgroundColor: CARTOON_COLORS.pink,
    borderWidth: 1.8,
    borderColor: '#000000',
    borderRadius: 12,
    paddingHorizontal: 10,
    paddingVertical: 5,
  },
  reqActionBtnText: {
    ...CARTOON_FONTS.extraBold,
    fontSize: 11,
    color: '#FFFFFF',
  },
});
