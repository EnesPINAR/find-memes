import React from 'react';
import {
  Modal,
  Pressable,
  StyleSheet,
  Text,
  View,
  useWindowDimensions,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Image as ExpoImage } from 'expo-image';
import { X } from 'lucide-react-native';
import {
  CARTOON_COLORS,
  CARTOON_FONTS,
  CartoonCornerGloss,
} from './cartoon/CartoonUI';

interface ImageLightboxModalProps {
  image: { url: string; title?: string } | null;
  onClose: () => void;
}

export const ImageLightboxModal: React.FC<ImageLightboxModalProps> = ({
  image,
  onClose,
}) => {
  const insets = useSafeAreaInsets();
  const { height: windowHeight } = useWindowDimensions();

  return (
    <Modal
      visible={Boolean(image?.url)}
      transparent
      statusBarTranslucent
      animationType="fade"
      onRequestClose={onClose}
    >
      <View style={styles.backdrop}>
        <View
          style={[
            styles.topBar,
            { paddingTop: Math.max(insets.top + 8, 24) },
          ]}
        >
          <View style={styles.titleBlock}>
            {image?.title ? (
              <Text style={styles.titleText} numberOfLines={2}>
                {image.title}
              </Text>
            ) : null}
          </View>
          <Pressable
            onPress={onClose}
            style={styles.closeBtn}
            accessibilityLabel="Kapat"
          >
            <CartoonCornerGloss size="sm" top={2} left={3} />
            <X size={22} color="#000000" strokeWidth={3} />
          </Pressable>
        </View>

        <Pressable
          style={[
            styles.mediaArea,
            { paddingBottom: Math.max(insets.bottom + 18, 28) },
          ]}
          onPress={onClose}
        >
          {image?.url ? (
            <ExpoImage
              source={{ uri: image.url }}
              style={[styles.image, { height: windowHeight * 0.74 }]}
              contentFit="contain"
              cachePolicy="memory-disk"
            />
          ) : null}
        </Pressable>
      </View>
    </Modal>
  );
};

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(10, 15, 28, 0.96)',
    justifyContent: 'space-between',
  },
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    paddingBottom: 12,
    gap: 12,
  },
  titleBlock: {
    flex: 1,
  },
  titleText: {
    ...CARTOON_FONTS.extraBold,
    fontSize: 18,
    color: '#FFFFFF',
  },
  closeBtn: {
    width: 42,
    height: 42,
    borderRadius: 21,
    backgroundColor: CARTOON_COLORS.pink,
    borderWidth: 2.5,
    borderColor: '#000000',
    alignItems: 'center',
    justifyContent: 'center',
  },
  mediaArea: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 12,
  },
  image: {
    width: '100%',
  },
});
