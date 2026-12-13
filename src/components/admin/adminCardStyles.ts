import { StyleSheet } from 'react-native';
import { CARTOON_FONTS } from '../cartoon/CartoonUI';

export const formatAdminDate = (isoString?: string): string => {
  if (!isoString) return '';
  try {
    const d = new Date(isoString);
    return d.toLocaleDateString('tr-TR', {
      day: 'numeric',
      month: 'short',
      hour: '2-digit',
      minute: '2-digit',
    });
  } catch {
    return isoString;
  }
};

export const adminCardStyles = StyleSheet.create({
  tabContentBlock: {
    width: '100%',
    maxWidth: 366,
    gap: 12,
  },
  infoBanner: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 10,
    backgroundColor: '#FEF3C7',
    borderWidth: 2.5,
    borderColor: '#000000',
    borderRadius: 16,
    padding: 12,
  },
  infoBannerTitle: {
    fontSize: 14,
    ...CARTOON_FONTS.bold,
    color: '#92400E',
  },
  infoBannerSub: {
    fontSize: 12,
    ...CARTOON_FONTS.semiBold,
    color: '#B45309',
    marginTop: 2,
    lineHeight: 16,
  },
  emptyState: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 40,
    backgroundColor: '#FFFFFF',
    borderWidth: 2.5,
    borderColor: '#000000',
    borderRadius: 20,
    paddingHorizontal: 20,
  },
  emptyTitle: {
    fontSize: 18,
    ...CARTOON_FONTS.bold,
    color: '#000000',
    marginTop: 12,
  },
  emptySub: {
    fontSize: 13,
    ...CARTOON_FONTS.semiBold,
    color: '#64748B',
    textAlign: 'center',
    marginTop: 4,
  },
  cardItem: {
    width: '100%',
    marginBottom: 4,
  },
  cardInner: {
    padding: 12,
  },
  cardRow: {
    flexDirection: 'row',
    gap: 12,
  },
  thumbnailWrapper: {
    position: 'relative',
    width: 84,
    height: 84,
    borderRadius: 14,
    borderWidth: 2,
    borderColor: '#000000',
    overflow: 'hidden',
    backgroundColor: '#E2E8F0',
  },
  thumbnail: {
    width: '100%',
    height: '100%',
  },
  zoomHintIcon: {
    position: 'absolute',
    bottom: 4,
    right: 4,
    backgroundColor: 'rgba(0,0,0,0.65)',
    borderRadius: 6,
    padding: 3,
  },
  cardDetails: {
    flex: 1,
    justifyContent: 'space-between',
  },
  memeTitle: {
    fontSize: 15,
    ...CARTOON_FONTS.bold,
    color: '#000000',
    lineHeight: 18,
  },
  metaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginVertical: 4,
  },
  metaText: {
    fontSize: 11,
    ...CARTOON_FONTS.semiBold,
    color: '#64748B',
    marginLeft: 3,
  },
  tagsRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 4,
    marginTop: 2,
  },
  tagPill: {
    backgroundColor: '#EFF6FF',
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 6,
    borderWidth: 1,
    borderColor: '#BFDBFE',
  },
  tagPillText: {
    fontSize: 10,
    ...CARTOON_FONTS.semiBold,
    color: '#1D4ED8',
  },
  reasonBadge: {
    backgroundColor: '#F1F5F9',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#CBD5E1',
    alignSelf: 'flex-start',
    marginTop: 2,
  },
  reasonBadgeText: {
    fontSize: 11,
    ...CARTOON_FONTS.bold,
    color: '#334155',
  },
  suggestedTagHighlight: {
    backgroundColor: '#E0F2FE',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 10,
    borderWidth: 1.5,
    borderColor: '#7DD3FC',
    marginTop: 3,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  suggestedTagLabel: {
    fontSize: 11,
    ...CARTOON_FONTS.semiBold,
    color: '#0369A1',
  },
  suggestedTagValue: {
    fontSize: 13,
    ...CARTOON_FONTS.bold,
    color: '#0284C7',
  },
  noteBox: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 4,
    backgroundColor: '#F8FAFC',
    padding: 6,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    marginTop: 4,
  },
  noteText: {
    fontSize: 11,
    ...CARTOON_FONTS.semiBold,
    color: '#475569',
    flex: 1,
    lineHeight: 14,
  },
  actionButtonsRow: {
    flexDirection: 'row',
    gap: 8,
    marginTop: 12,
    paddingTop: 10,
    borderTopWidth: 2,
    borderTopColor: '#F1F5F9',
    width: '100%',
  },
  actionBtnHalf: {
    flex: 1,
    minWidth: 0,
    alignSelf: 'stretch',
  },
  actionBtnThird: {
    flex: 1,
    minWidth: 0,
    alignSelf: 'stretch',
  },
  actionBtnFace: {
    width: '100%',
    height: 38,
    paddingVertical: 0,
    paddingHorizontal: 4,
    borderWidth: 2.2,
    alignItems: 'center',
    justifyContent: 'center',
  },
  actionBtnText: {
    ...CARTOON_FONTS.bold,
    fontSize: 11.5,
    textAlign: 'center',
  },
  lockBanner: {
    marginTop: 10,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: '#FEF3C7',
    borderWidth: 2,
    borderColor: '#D97706',
    borderRadius: 12,
    paddingHorizontal: 10,
    paddingVertical: 8,
  },
  lockBannerText: {
    flex: 1,
    ...CARTOON_FONTS.bold,
    fontSize: 12,
    color: '#92400E',
  },
});
