import React from 'react';
import {
  Modal,
  View,
  Text,
  ScrollView,
  Pressable,
  Linking,
  StyleSheet,
  useWindowDimensions,
} from 'react-native';
import { ShieldAlert, Mail, X, CheckCircle2 } from 'lucide-react-native';
import {
  CartoonCard,
  CartoonButton,
  CARTOON_COLORS,
  CARTOON_FONTS,
} from '../cartoon/CartoonUI';
import { SUPPORT_EMAIL } from '../../services/moderationStore';

interface EulaAndSafetyModalProps {
  visible: boolean;
  mode: 'gate' | 'info';
  onAccept?: () => void;
  onClose?: () => void;
}

export const EulaAndSafetyModal: React.FC<EulaAndSafetyModalProps> = ({
  visible,
  mode,
  onAccept,
  onClose,
}) => {
  const { height: windowHeight } = useWindowDimensions();

  const handleOpenMail = () => {
    const url = `mailto:${SUPPORT_EMAIL}?subject=${encodeURIComponent(
      'NeydiO? Uygunsuz İçerik / Destek Bildirimi'
    )}`;
    Linking.openURL(url).catch(() => {});
  };

  return (
    <Modal
      visible={visible}
      transparent
      statusBarTranslucent
      animationType="fade"
      onRequestClose={() => {
        if (mode === 'info' && onClose) {
          onClose();
        }
      }}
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
                <View style={styles.shieldBadge}>
                  <ShieldAlert size={20} color="#000000" strokeWidth={2.6} />
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={styles.title}>Kullanım Koşulları (EULA)</Text>
                  <Text style={styles.subtitle}>18+ Topluluk Güvenliği & Sıfır Tolerans</Text>
                </View>
              </View>
              {mode === 'info' && onClose ? (
                <Pressable onPress={onClose} style={styles.closeBtn} hitSlop={8}>
                  <X size={18} color="#000000" strokeWidth={2.8} />
                </Pressable>
              ) : null}
            </View>

            <ScrollView
              style={{ maxHeight: Math.round(windowHeight * 0.48) }}
              contentContainerStyle={styles.scrollContent}
              showsVerticalScrollIndicator={false}
            >
              <View style={styles.ruleBox}>
                <Text style={styles.ruleTitle}>1. 18+ Yaş Sınırı</Text>
                <Text style={styles.ruleText}>
                  NeydiO? platformu kullanıcılar tarafından üretilen mizah içerikleri barındırır ve
                  yalnızca 18 yaş ve üzeri kullanıcılar içindir.
                </Text>
              </View>

              <View style={styles.ruleBox}>
                <Text style={styles.ruleTitle}>2. Sıfır Tolerans Politikası</Text>
                <Text style={styles.ruleText}>
                  Platform 18+ mizah içerikleri barındırsa da; açık cinsel/pornografik içeriklere,
                  nefret söylemine, taciz ve zorbalığa, şiddet teşvikine, yasa dışı veya
                  başkalarının haklarını ihlal eden sakıncalı içeriklere ve kötüye kullanan
                  kullanıcılara karşı kesinlikle sıfır tolerans uygulanır. İhlal eden içerikler
                  kaldırılır ve ilgili hesap kalıcı olarak kapatılır.
                </Text>
              </View>

              <View style={styles.ruleBox}>
                <Text style={styles.ruleTitle}>3. 24 Saat İçinde Müdahale</Text>
                <Text style={styles.ruleText}>
                  Kullanıcılar tarafından bildirilen tüm içerikler ve şikayetler en geç 24 saat
                  içinde incelenir; ihlal tespit edildiğinde içerik yayından kaldırılır ve ilgili
                  kullanıcı platformdan uzaklaştırılır.
                </Text>
              </View>

              <View style={styles.ruleBox}>
                <Text style={styles.ruleTitle}>4. Anında Gizleme ve Engelleme</Text>
                <Text style={styles.ruleText}>
                  Herhangi bir gönderiyi bildirebilir, tek dokunuşla akışınızdan anında gizleyebilir
                  veya rahatsız edici bulduğunuz kullanıcıları engelleyebilirsiniz. Engellediğiniz
                  kullanıcıların tüm içerikleri akışınızdan derhal kaldırılır.
                </Text>
              </View>

              <View style={styles.ruleBox}>
                <Text style={styles.ruleTitle}>5. Toplanan Veriler ve Kullanım İstatistikleri</Text>
                <Text style={styles.ruleText}>
                  Uygulamayı kullandığınızda yalnızca hizmetin çalışması, hesap güvenliği ve
                  uygulama içi istatistik/alışkanlık analizleri için şu veriler işlenir:{'\n'}
                  • Hesap Bilgileri: Kullanıcı adı, isim-soyisim, e-posta adresi, profil/avatar
                  tercihleri, bildirim ayarı ve tek cihaz oturum güvenliği için aktif oturum
                  bilgisi.{'\n'}
                  • Etkileşim ve Kullanım Verileri: Yüklediğiniz içerikler (tür ve etiketler),
                  verdiğiniz yıldız puanları, kaydettiğiniz memeler, Meme Dedektifi
                  talepleri/önerileri, etiket önerileri, şikayet/engelleme kayıtları ve bu
                  işlemlerin gerçekleşme tarih/saatleri.{'\n'}
                  Bu veriler yalnızca platform deneyimini iyileştirmek, topluluk güvenliğini
                  sağlamak ve genel kullanım yoğunluğunu ölçmek için kullanılır; üçüncü taraflara
                  satılmaz.
                </Text>
              </View>

              <View style={styles.ruleBox}>
                <Text style={styles.ruleTitle}>6. İletişim ve Bildirim</Text>
                <Text style={styles.ruleText}>
                  Uygunsuz içerik veya güvenlik bildirimi için doğrudan bize ulaşabilirsiniz:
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
            </ScrollView>

            <View style={styles.footer}>
              {mode === 'gate' ? (
                <CartoonButton
                  label="18+ Yaşındayım ve Koşulları Kabul Ediyorum"
                  onPress={() => onAccept?.()}
                  bgColor={CARTOON_COLORS.yellow}
                  icon={<CheckCircle2 size={17} color="#000000" strokeWidth={2.6} />}
                  borderRadius={16}
                  shadowSize={3.5}
                  faceStyle={{ paddingVertical: 12, paddingHorizontal: 12 }}
                  textStyle={{ fontSize: 13.5, textAlign: 'center' }}
                />
              ) : (
                <CartoonButton
                  label="Kapat"
                  onPress={() => onClose?.()}
                  bgColor={CARTOON_COLORS.yellow}
                  borderRadius={16}
                  shadowSize={3}
                  faceStyle={{ paddingVertical: 11 }}
                  textStyle={{ fontSize: 14 }}
                />
              )}
            </View>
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
  shieldBadge: {
    width: 38,
    height: 38,
    borderRadius: 12,
    backgroundColor: CARTOON_COLORS.yellow,
    borderWidth: 2.5,
    borderColor: '#000000',
    alignItems: 'center',
    justifyContent: 'center',
  },
  title: {
    ...CARTOON_FONTS.extraBold,
    fontSize: 17,
    color: '#000000',
  },
  subtitle: {
    ...CARTOON_FONTS.semiBold,
    fontSize: 11.5,
    color: '#475569',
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
    paddingBottom: 4,
  },
  ruleBox: {
    backgroundColor: '#F8FAFC',
    borderWidth: 2,
    borderColor: '#000000',
    borderRadius: 14,
    padding: 11,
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
    lineHeight: 18,
    color: '#1E293B',
  },
  emailText: {
    ...CARTOON_FONTS.extraBold,
    fontSize: 13.5,
    color: '#0369A1',
    marginTop: 4,
  },
  footer: {
    marginTop: 14,
  },
});
