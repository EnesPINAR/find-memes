import React, { useEffect, useMemo, useState } from 'react';
import {
  Linking,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { Image as ExpoImage } from 'expo-image';
import {
  Ban,
  Eye,
  EyeOff,
  Film,
  Mail,
  MessageSquare,
  Search,
  ShieldCheck,
  UserCheck,
} from 'lucide-react-native';
import {
  CARTOON_COLORS,
  CARTOON_FONTS,
  CartoonButton,
  CartoonCard,
} from '../cartoon/CartoonUI';
import {
  CartoonSegmentedTabItem,
  CartoonSegmentedTabs,
} from '../cartoon/CartoonSegmentedTabs';
import {
  FEEDBACK_EMAIL,
  SUPPORT_EMAIL,
  getModerationState,
  subscribeModeration,
  unblockUsername,
  unhideDetectiveId,
  unhideMemeId,
  updateHiddenItemMeta,
} from '../../services/moderationStore';
import { memesApi, resolveMediaUrl } from '../../services/api';
import { extractYouTubeVideoId } from '../VideoPreviewPlayer';

type ModerationTab = 'blocked' | 'hidden';

function resolveHiddenThumb(previewUrl?: string | null): string | null {
  if (!previewUrl) return null;
  const ytId = extractYouTubeVideoId(previewUrl);
  if (ytId) return `https://img.youtube.com/vi/${ytId}/hqdefault.jpg`;
  return resolveMediaUrl(previewUrl);
}

export const SettingsBlockedSubPage: React.FC = () => {
  const [modState, setModState] = useState(getModerationState());
  const [activeTab, setActiveTab] = useState<ModerationTab>('blocked');

  useEffect(() => {
    setModState(getModerationState());
    return subscribeModeration(() => {
      setModState(getModerationState());
    });
  }, []);

  useEffect(() => {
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
            const rawPreview =
              data.thumbnailUrl || data.mediaUrl || data.imageUrl || null;
            await updateHiddenItemMeta(id, {
              title: data.title,
              kind: 'meme',
              previewUrl: rawPreview ? resolveMediaUrl(rawPreview) : null,
              mediaType:
                (data.mediaType || '').toLowerCase() === 'video'
                  ? 'video'
                  : 'image',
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
  }, []);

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
      activeColor: '#FEF3C7',
    },
  ];

  return (
    <View style={styles.pageWrap}>
      <CartoonSegmentedTabs
        tabs={tabs}
        activeKey={activeTab}
        onChange={setActiveTab}
        containerStyle={{ marginBottom: 14 }}
      />

      {activeTab === 'blocked' ? (
        blockedList.length === 0 ? (
          <CartoonCard
            borderRadius={20}
            shadowOffset={4}
            bgColor="#FFFDF7"
            showGloss={false}
            contentStyle={styles.emptyCard}
          >
            <Ban size={32} color="#94A3B8" strokeWidth={2.2} />
            <Text style={styles.emptyTitle}>Engellenen Kullanıcı Yok</Text>
            <Text style={styles.emptyDesc}>
              Bir kullanıcıyı engellediğinde tüm içerikleri akışından hemen
              kaldırılır ve burada listelenir.
            </Text>
          </CartoonCard>
        ) : (
          <View style={styles.listGap}>
            {blockedList.map((uname) => (
              <CartoonCard
                key={uname}
                borderRadius={18}
                shadowOffset={3}
                bgColor="#FFFDF7"
                showGloss={false}
                contentStyle={styles.itemRow}
              >
                <View style={styles.userLeft}>
                  <View style={styles.blockedBadge}>
                    <Ban size={15} color="#991B1B" strokeWidth={2.5} />
                  </View>
                  <Text style={styles.usernameText} numberOfLines={1}>
                    @{uname}
                  </Text>
                </View>

                <Pressable
                  onPress={() => unblockUsername(uname)}
                  style={styles.unblockBtn}
                >
                  <UserCheck size={14} color="#000000" strokeWidth={2.5} />
                  <Text style={styles.unblockBtnText}>Engeli Kaldır</Text>
                </Pressable>
              </CartoonCard>
            ))}
          </View>
        )
      ) : hiddenItems.length === 0 ? (
        <CartoonCard
          borderRadius={20}
          shadowOffset={4}
          bgColor="#FFFDF7"
          showGloss={false}
          contentStyle={styles.emptyCard}
        >
          <EyeOff size={32} color="#94A3B8" strokeWidth={2.2} />
          <Text style={styles.emptyTitle}>Gizlenen İçerik Yok</Text>
          <Text style={styles.emptyDesc}>
            Akıştan gizlediğin memeler burada görünür ve istediğin zaman geri
            alabilirsin.
          </Text>
        </CartoonCard>
      ) : (
        <View style={styles.listGap}>
          {hiddenItems.map((item) => (
            <CartoonCard
              key={`${item.kind}-${item.id}`}
              borderRadius={18}
              shadowOffset={3}
              bgColor="#FFFDF7"
              showGloss={false}
              contentStyle={styles.itemRow}
            >
              <View style={styles.hiddenLeft}>
                {item.kind === 'meme' && item.previewUrl ? (
                  <View style={styles.thumbBox}>
                    <ExpoImage
                      source={{ uri: item.previewUrl }}
                      style={styles.thumbImg}
                      contentFit="cover"
                      cachePolicy="memory-disk"
                    />
                    {item.mediaType === 'video' && (
                      <View style={styles.thumbVideoTag}>
                        <Film size={10} color="#FFFFFF" strokeWidth={2.5} />
                      </View>
                    )}
                  </View>
                ) : (
                  <View
                    style={[
                      styles.hiddenBadge,
                      item.kind === 'detective' && {
                        backgroundColor: CARTOON_COLORS.pastelPurple,
                      },
                    ]}
                  >
                    {item.kind === 'detective' ? (
                      <Search size={16} color="#000000" strokeWidth={2.5} />
                    ) : (
                      <EyeOff size={16} color="#92400E" strokeWidth={2.5} />
                    )}
                  </View>
                )}

                <View style={{ flex: 1, minWidth: 0 }}>
                  <Text style={styles.hiddenTitle} numberOfLines={2}>
                    {item.title}
                  </Text>
                  <Text style={styles.hiddenSub}>
                    {item.kind === 'meme'
                      ? item.mediaType === 'video'
                        ? 'Video Meme'
                        : 'Meme'
                      : 'Dedektif İsteği'}
                  </Text>
                </View>
              </View>

              <Pressable
                onPress={() =>
                  item.kind === 'meme'
                    ? unhideMemeId(item.id)
                    : unhideDetectiveId(item.id)
                }
                style={styles.unhideBtn}
              >
                <Eye size={14} color="#000000" strokeWidth={2.5} />
                <Text style={styles.unblockBtnText}>Geri Al</Text>
              </Pressable>
            </CartoonCard>
          ))}
        </View>
      )}
    </View>
  );
};

export const SettingsSafetySubPage: React.FC<{
  onOpenEula: () => void;
}> = ({ onOpenEula }) => {
  const handleOpenMail = () => {
    const url = `mailto:${SUPPORT_EMAIL}?subject=${encodeURIComponent(
      'NeydiO? Güvenlik & Destek'
    )}`;
    Linking.openURL(url).catch(() => {});
  };

  const handleOpenFeedbackMail = () => {
    const url = `mailto:${FEEDBACK_EMAIL}?subject=${encodeURIComponent(
      'NeydiO? Geri Bildirim'
    )}`;
    Linking.openURL(url).catch(() => {});
  };

  return (
    <View style={styles.pageWrap}>
      <Text style={styles.sectionLabel}>DESTEK VE KURALLAR</Text>
      <CartoonCard
        borderRadius={20}
        shadowOffset={4}
        bgColor="#FFFDF7"
        showGloss={false}
        style={styles.cardMargin}
        contentStyle={styles.cardPadding}
      >
        <Text style={styles.boxTitle}>Destek & İhlal Bildirimi</Text>
        <Text style={styles.boxDesc}>
          Uygunsuz içerik veya kötüye kullanım bildirimleri en geç 24 saat
          içinde incelenir.
        </Text>
        <Text style={styles.emailText}>{SUPPORT_EMAIL}</Text>
        <View style={styles.btnRow}>
          <CartoonButton
            label="E-posta Gönder"
            onPress={handleOpenMail}
            bgColor={CARTOON_COLORS.cyan}
            icon={<Mail size={14} color="#000000" strokeWidth={2.6} />}
            borderRadius={12}
            shadowSize={2.5}
            style={{ flex: 1 }}
            faceStyle={{ paddingVertical: 9, paddingHorizontal: 10 }}
            textStyle={{ fontSize: 12.5 }}
          />
          <CartoonButton
            label="EULA & Kurallar"
            onPress={onOpenEula}
            bgColor={CARTOON_COLORS.yellow}
            icon={<ShieldCheck size={14} color="#000000" strokeWidth={2.6} />}
            borderRadius={12}
            shadowSize={2.5}
            style={{ flex: 1 }}
            faceStyle={{ paddingVertical: 9, paddingHorizontal: 10 }}
            textStyle={{ fontSize: 12.5 }}
          />
        </View>
      </CartoonCard>

      <Text style={styles.sectionLabel}>GERİ BİLDİRİM</Text>
      <CartoonCard
        borderRadius={20}
        shadowOffset={4}
        bgColor="#FFFDF7"
        showGloss={false}
        style={styles.cardMargin}
        contentStyle={styles.cardPadding}
      >
        <Text style={styles.boxTitle}>Geri Bildirim Gönder</Text>
        <Text style={styles.boxDesc}>
          Öneri, hata bildirimi veya yeni özellik fikirlerin için bize
          yazabilirsin.
        </Text>
        <Text style={styles.emailText}>{FEEDBACK_EMAIL}</Text>
        <CartoonButton
          label="Geri Bildirim Gönder"
          onPress={handleOpenFeedbackMail}
          bgColor={CARTOON_COLORS.pastelYellow}
          icon={<MessageSquare size={14} color="#000000" strokeWidth={2.6} />}
          borderRadius={12}
          shadowSize={2.5}
          faceStyle={{ paddingVertical: 9, paddingHorizontal: 12 }}
          textStyle={{ fontSize: 12.5 }}
        />
      </CartoonCard>
    </View>
  );
};

export const SettingsEulaSubPage: React.FC = () => {
  const handleOpenMail = () => {
    const url = `mailto:${SUPPORT_EMAIL}?subject=${encodeURIComponent(
      'NeydiO? Uygunsuz İçerik / Destek Bildirimi'
    )}`;
    Linking.openURL(url).catch(() => {});
  };

  return (
    <View style={styles.pageWrap}>
      <CartoonCard
        borderRadius={20}
        shadowOffset={4}
        bgColor="#FFFDF7"
        showGloss={false}
        style={styles.cardMargin}
        contentStyle={styles.eulaList}
      >
        <View style={styles.ruleBox}>
          <Text style={styles.ruleTitle}>1. 18+ Yaş Sınırı</Text>
          <Text style={styles.ruleText}>
            NeydiO? platformu kullanıcılar tarafından üretilen mizah içerikleri
            barındırır ve yalnızca 18 yaş ve üzeri kullanıcılar içindir.
          </Text>
        </View>

        <View style={styles.ruleBox}>
          <Text style={styles.ruleTitle}>2. Sıfır Tolerans Politikası</Text>
          <Text style={styles.ruleText}>
            Platform 18+ mizah içerikleri barındırsa da; açık cinsel/pornografik
            içeriklere, nefret söylemine, taciz ve zorbalığa, şiddet teşvikine,
            yasa dışı veya başkalarının haklarını ihlal eden sakıncalı
            içeriklere ve kötüye kullanan kullanıcılara karşı kesinlikle sıfır
            tolerans uygulanır. İhlal eden içerikler kaldırılır ve ilgili hesap
            kalıcı olarak kapatılır.
          </Text>
        </View>

        <View style={styles.ruleBox}>
          <Text style={styles.ruleTitle}>3. 24 Saat İçinde Müdahale</Text>
          <Text style={styles.ruleText}>
            Kullanıcılar tarafından bildirilen tüm içerikler ve şikayetler en
            geç 24 saat içinde incelenir; ihlal tespit edildiğinde içerik
            yayından kaldırılır ve ilgili kullanıcı platformdan uzaklaştırılır.
          </Text>
        </View>

        <View style={styles.ruleBox}>
          <Text style={styles.ruleTitle}>4. Anında Gizleme ve Engelleme</Text>
          <Text style={styles.ruleText}>
            Herhangi bir gönderiyi bildirebilir, tek dokunuşla akışınızdan
            anında gizleyebilir veya rahatsız edici bulduğunuz kullanıcıları
            engelleyebilirsiniz. Engellediğiniz kullanıcıların tüm içerikleri
            akışınızdan derhal kaldırılır.
          </Text>
        </View>

        <View style={styles.ruleBox}>
          <Text style={styles.ruleTitle}>
            5. Toplanan Veriler ve Kullanım İstatistikleri
          </Text>
          <Text style={styles.ruleText}>
            Uygulamayı kullandığınızda yalnızca hizmetin çalışması, hesap
            güvenliği ve uygulama içi istatistik/alışkanlık analizleri için şu
            veriler işlenir:{'\n'}
            • Hesap Bilgileri: Kullanıcı adı, isim-soyisim, e-posta adresi,
            profil/avatar tercihleri, bildirim ayarı ve tek cihaz oturum
            güvenliği için aktif oturum bilgisi.{'\n'}
            • Etkileşim ve Kullanım Verileri: Yüklediğiniz içerikler (tür ve
            etiketler), verdiğiniz yıldız puanları, kaydettiğiniz memeler, Meme
            Dedektifi talepleri/önerileri, etiket önerileri, şikayet/engelleme
            kayıtları ve bu işlemlerin gerçekleşme tarih/saatleri.{'\n'}
            Bu veriler yalnızca platform deneyimini iyileştirmek, topluluk
            güvenliğini sağlamak ve genel kullanım yoğunluğunu ölçmek için
            kullanılır; üçüncü taraflara satılmaz.
          </Text>
        </View>

        <View style={styles.ruleBox}>
          <Text style={styles.ruleTitle}>6. İletişim ve Bildirim</Text>
          <Text style={styles.ruleText}>
            Uygunsuz içerik veya güvenlik bildirimi için doğrudan bize
            ulaşabilirsiniz:
          </Text>
          <Text style={styles.emailText}>{SUPPORT_EMAIL}</Text>
          <CartoonButton
            label="E-posta Gönder"
            onPress={handleOpenMail}
            bgColor={CARTOON_COLORS.cyan}
            icon={<Mail size={15} color="#000000" strokeWidth={2.6} />}
            borderRadius={12}
            shadowSize={2.5}
            style={{ marginTop: 8 }}
            faceStyle={{ paddingVertical: 8, paddingHorizontal: 12 }}
            textStyle={{ fontSize: 13 }}
          />
        </View>
      </CartoonCard>
    </View>
  );
};

const styles = StyleSheet.create({
  pageWrap: {
    width: '100%',
    maxWidth: 420,
  },
  sectionLabel: {
    ...CARTOON_FONTS.extraBold,
    fontSize: 11.5,
    color: '#64748B',
    letterSpacing: 0.6,
    marginBottom: 6,
    paddingHorizontal: 4,
  },
  cardMargin: {
    marginBottom: 16,
  },
  cardPadding: {
    padding: 14,
  },
  listGap: {
    gap: 10,
  },
  emptyCard: {
    alignItems: 'center',
    paddingVertical: 28,
    paddingHorizontal: 16,
    gap: 6,
  },
  emptyTitle: {
    ...CARTOON_FONTS.extraBold,
    fontSize: 15,
    color: '#000000',
  },
  emptyDesc: {
    ...CARTOON_FONTS.semiBold,
    fontSize: 12.5,
    color: '#475569',
    textAlign: 'center',
    lineHeight: 18,
  },
  itemRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
    paddingHorizontal: 12,
    paddingVertical: 10,
  },
  userLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    flex: 1,
    minWidth: 0,
  },
  hiddenLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    flex: 1,
    minWidth: 0,
  },
  thumbBox: {
    width: 48,
    height: 48,
    borderRadius: 12,
    borderWidth: 2,
    borderColor: '#000000',
    overflow: 'hidden',
    backgroundColor: '#0F172A',
    position: 'relative',
    flexShrink: 0,
  },
  thumbImg: {
    width: '100%',
    height: '100%',
  },
  thumbVideoTag: {
    position: 'absolute',
    bottom: 2,
    right: 2,
    backgroundColor: 'rgba(0,0,0,0.75)',
    borderRadius: 6,
    padding: 2,
  },
  blockedBadge: {
    width: 30,
    height: 30,
    borderRadius: 15,
    backgroundColor: '#FEE2E2',
    borderWidth: 2,
    borderColor: '#000000',
    alignItems: 'center',
    justifyContent: 'center',
  },
  hiddenBadge: {
    width: 40,
    height: 40,
    borderRadius: 12,
    backgroundColor: '#FEF3C7',
    borderWidth: 2,
    borderColor: '#000000',
    alignItems: 'center',
    justifyContent: 'center',
    flexShrink: 0,
  },
  usernameText: {
    ...CARTOON_FONTS.extraBold,
    fontSize: 14,
    color: '#000000',
    flex: 1,
  },
  hiddenTitle: {
    ...CARTOON_FONTS.extraBold,
    fontSize: 13.5,
    color: '#000000',
  },
  hiddenSub: {
    ...CARTOON_FONTS.semiBold,
    fontSize: 11,
    color: '#64748B',
  },
  unblockBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: CARTOON_COLORS.yellow,
    borderWidth: 2,
    borderColor: '#000000',
    borderRadius: 12,
    paddingHorizontal: 10,
    paddingVertical: 6,
    flexShrink: 0,
  },
  unhideBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: CARTOON_COLORS.cyan,
    borderWidth: 2,
    borderColor: '#000000',
    borderRadius: 12,
    paddingHorizontal: 10,
    paddingVertical: 6,
    flexShrink: 0,
  },
  unblockBtnText: {
    ...CARTOON_FONTS.extraBold,
    fontSize: 12,
    color: '#000000',
  },
  boxTitle: {
    ...CARTOON_FONTS.extraBold,
    fontSize: 15,
    color: '#000000',
    marginBottom: 4,
  },
  boxDesc: {
    ...CARTOON_FONTS.semiBold,
    fontSize: 12.5,
    color: '#475569',
    lineHeight: 18,
  },
  emailText: {
    ...CARTOON_FONTS.extraBold,
    fontSize: 13,
    color: '#0F172A',
    marginTop: 6,
    marginBottom: 8,
  },
  btnRow: {
    flexDirection: 'row',
    gap: 8,
  },
  eulaList: {
    padding: 12,
    gap: 10,
  },
  ruleBox: {
    backgroundColor: '#F8FAFC',
    borderWidth: 2,
    borderColor: '#000000',
    borderRadius: 14,
    padding: 12,
  },
  ruleTitle: {
    ...CARTOON_FONTS.extraBold,
    fontSize: 13.5,
    color: '#000000',
    marginBottom: 4,
  },
  ruleText: {
    ...CARTOON_FONTS.semiBold,
    fontSize: 12.5,
    color: '#1E293B',
    lineHeight: 18,
  },
});
