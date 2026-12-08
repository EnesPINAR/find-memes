import React, { useState } from 'react';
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
import { Mail, MessageSquare, ShieldCheck, X } from 'lucide-react-native';
import {
  CartoonCard,
  CartoonButton,
  CARTOON_COLORS,
  CARTOON_FONTS,
} from '../cartoon/CartoonUI';
import { FEEDBACK_EMAIL, SUPPORT_EMAIL } from '../../services/moderationStore';
import { EulaAndSafetyModal } from './EulaAndSafetyModal';

interface SafetyContactModalProps {
  visible: boolean;
  onClose: () => void;
}

export const SafetyContactModal: React.FC<SafetyContactModalProps> = ({
  visible,
  onClose,
}) => {
  const { height: windowHeight } = useWindowDimensions();
  const [eulaOpen, setEulaOpen] = useState(false);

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
    <>
      <Modal
        visible={visible}
        transparent
        statusBarTranslucent
        animationType="fade"
        onRequestClose={onClose}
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
                  <View style={styles.iconBox}>
                    <ShieldCheck size={20} color="#000000" strokeWidth={2.6} />
                  </View>
                  <Text style={styles.title}>Güvenlik, EULA & İletişim</Text>
                </View>
                <Pressable onPress={onClose} style={styles.closeBtn} hitSlop={8}>
                  <X size={18} color="#000000" strokeWidth={2.8} />
                </Pressable>
              </View>

              <ScrollView
                style={{ maxHeight: Math.round(windowHeight * 0.58) }}
                contentContainerStyle={styles.scrollContent}
                showsVerticalScrollIndicator={false}
              >
                <View style={styles.sectionBox}>
                  <Text style={styles.sectionTitle}>Destek & İhlal Bildirimi</Text>
                  <Text style={styles.sectionDesc}>
                    Uygunsuz içerik veya kötüye kullanım bildirimleri 24 saat içinde incelenir.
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
                      faceStyle={{ paddingVertical: 8, paddingHorizontal: 10 }}
                      textStyle={{ fontSize: 12.5 }}
                    />
                    <CartoonButton
                      label="EULA & Kurallar"
                      onPress={() => setEulaOpen(true)}
                      bgColor={CARTOON_COLORS.yellow}
                      icon={<ShieldCheck size={14} color="#000000" strokeWidth={2.6} />}
                      borderRadius={12}
                      shadowSize={2.5}
                      style={{ flex: 1 }}
                      faceStyle={{ paddingVertical: 8, paddingHorizontal: 10 }}
                      textStyle={{ fontSize: 12.5 }}
                    />
                  </View>
                </View>

                <View style={styles.sectionBox}>
                  <Text style={styles.sectionTitle}>Geri Bildirim</Text>
                  <Text style={styles.sectionDesc}>
                    Öneri, hata bildirimi veya yeni özellik fikirlerin için bize yazabilirsin.
                  </Text>
                  <Text style={styles.emailText}>{FEEDBACK_EMAIL}</Text>
                  <View style={styles.btnRow}>
                    <CartoonButton
                      label="Geri Bildirim Gönder"
                      onPress={handleOpenFeedbackMail}
                      bgColor={CARTOON_COLORS.pastelYellow}
                      icon={<MessageSquare size={14} color="#000000" strokeWidth={2.6} />}
                      borderRadius={12}
                      shadowSize={2.5}
                      style={{ flex: 1 }}
                      faceStyle={{ paddingVertical: 8, paddingHorizontal: 10 }}
                      textStyle={{ fontSize: 12.5 }}
                    />
                  </View>
                </View>
              </ScrollView>
            </CartoonCard>
          </View>
        </View>
      </Modal>

      <EulaAndSafetyModal
        visible={eulaOpen}
        mode="info"
        onClose={() => setEulaOpen(false)}
      />
    </>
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
  iconBox: {
    width: 36,
    height: 36,
    borderRadius: 11,
    backgroundColor: CARTOON_COLORS.cyan,
    borderWidth: 2.5,
    borderColor: '#000000',
    alignItems: 'center',
    justifyContent: 'center',
  },
  title: {
    flex: 1,
    ...CARTOON_FONTS.extraBold,
    fontSize: 16,
    color: '#000000',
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
    gap: 12,
  },
  sectionBox: {
    backgroundColor: '#F8FAFC',
    borderWidth: 2,
    borderColor: '#000000',
    borderRadius: 14,
    padding: 12,
  },
  sectionTitle: {
    ...CARTOON_FONTS.extraBold,
    fontSize: 14,
    color: '#000000',
  },
  sectionDesc: {
    ...CARTOON_FONTS.semiBold,
    fontSize: 12,
    color: '#475569',
    marginTop: 4,
    lineHeight: 17,
  },
  emailText: {
    ...CARTOON_FONTS.extraBold,
    fontSize: 13.5,
    color: '#0369A1',
    marginTop: 6,
  },
  btnRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    marginTop: 10,
  },
});
