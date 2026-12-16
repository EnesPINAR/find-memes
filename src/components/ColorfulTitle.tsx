import React from 'react';
import { Image, StyleSheet, View } from 'react-native';

interface ColorfulTitleProps {
  fontSize?: number;
  width?: number;
}

const LOGO_ASPECT_RATIO = 1024 / 352;

export const ColorfulTitle: React.FC<ColorfulTitleProps> = ({
  fontSize = 38,
  width,
}) => {
  const computedHeight = width
    ? Math.ceil(width / LOGO_ASPECT_RATIO) + 2
    : Math.ceil(fontSize * 1.35) + 2;
  const computedWidth = width ?? Math.round(computedHeight * LOGO_ASPECT_RATIO);

  return (
    <View style={styles.container}>
      <Image
        source={require('../../assets/neydio-logo.png')}
        style={{ height: computedHeight, width: computedWidth, maxWidth: '100%' }}
        resizeMode="contain"
        accessibilityLabel="NeydiO?"
      />
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    width: '100%',
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'visible',
  },
});
