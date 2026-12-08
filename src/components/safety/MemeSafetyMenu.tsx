import React from 'react';
import {
  Alert,
  Modal,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { Ban, EyeOff, Flag, X } from 'lucide-react-native';
import {
  CARTOON_FONTS,
  CartoonButton,
  CartoonCard,
} from '../cartoon/CartoonUI';

interface MemeSafetyMenuProps {
  visible: boolean;
  title?: string;
  uploaderUsername?: string;
  useNativeModal?: boolean;
  onClose: () => void;
  onReport: () => void;
  onHide: () => void;
  onBlockUser?: () => void;
}

export const MemeSafetyMenu: React.FC<MemeSafetyMenuProps> = ({
  visible,
  title,
  uploaderUsername,
  useNativeModal = true,
  onClose,
  onReport,
  onHide,
  onBlockUser,
}) => {
  if (!visible) return null;

  const cleanUser = (uploaderUsername || '').replace(/^@+/, '').trim();

  const handleBlockPress = () => {
    if (!cleanUser || !onBlockUser) return;
    const msg = `@${cleanUser} kullanıcısını engellemek istiyor musunuz? Bu kullanıcının tüm gönderileri akışınızdan kaldırılacak.`;
    if (Platform.OS === 'web' && typeof window !== 'undefined') {
      if (window.confirm(msg)) {
        onClose();
        onBlockUser();
      }
      return;
    }
    Alert.alert('Kullanıcıyı Engelle', msg, [
      { text: 'Vazgeç', style: 'cancel' },
      {
        text: 'Engelle',
        style: 'destructive',
        onPress: () => {
          onClose();
          onBlockUser();
        },
      },
    ]);
  };

  const content = (
    <View style={styles.backdrop}>
      <Pressable style={StyleSheet.absoluteFill} onPress={onClose} />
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
              <Text style={styles.title}>Seçenekler</Text>
              {title ? (
                <Text style={styles.subtitle} numberOfLines={1}>
                  {title}
                </Text>
              ) : null}
            </View>
            <Pressable onPress={onClose} style={styles.closeBtn} hitSlop={8}>
              <X size={17} color="#000000" strokeWidth={2.8} />
            </Pressable>
          </View>

          <View style={styles.actionsCol}>
            <CartoonButton
              label="Şikayet Et / Bildir"
              onPress={() => {
                onClose();
                onReport();
              }}
              bgColor="#FEE2E2"
              textColor="#B91C1C"
              icon={<Flag size={16} color="#B91C1C" strokeWidth={2.6} />}
              borderRadius={14}
              shadowSize={2.5}
              style={styles.fullWidthBtn}
              faceStyle={styles.btnFace}
              textStyle={styles.btnText}
            />

            <CartoonButton
              label="Akıştan Gizle"
              onPress={() => {
                onClose();
                onHide();
              }}
              bgColor="#F1F5F9"
              textColor="#0F172A"
              icon={<EyeOff size={16} color="#0F172A" strokeWidth={2.6} />}
              borderRadius={14}
              shadowSize={2.5}
              style={styles.fullWidthBtn}
              faceStyle={styles.btnFace}
              textStyle={styles.btnText}
            />

            {cleanUser && onBlockUser ? (
              <CartoonButton
                label={`Kullanıcıyı Engelle (@${cleanUser})`}
                onPress={handleBlockPress}
                bgColor="#EF4444"
                textColor="#FFFFFF"
                icon={<Ban size={16} color="#FFFFFF" strokeWidth={2.6} />}
                borderRadius={14}
                shadowSize={2.5}
                style={styles.fullWidthBtn}
                faceStyle={styles.btnFace}
                textStyle={styles.btnText}
              />
            ) : null}
          </View>
        </CartoonCard>
      </View>
    </View>
  );

  if (!useNativeModal) {
    return <View style={styles.inlineOverlay}>{content}</View>;
  }

  return (
    <Modal
      visible={visible}
      transparent
      statusBarTranslucent
      animationType="fade"
      onRequestClose={onClose}
    >
      {content}
    </Modal>
  );
};

const styles = StyleSheet.create({
  inlineOverlay: {
    position: 'absolute',
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    zIndex: 99,
    elevation: 99,
  },
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.6)',
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 18,
  },
  shell: {
    width: '100%',
    maxWidth: 340,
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
