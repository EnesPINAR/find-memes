import React, { useState } from 'react';
import {
  View,
  Pressable,
  StyleSheet,
  ImageBackground,
  Keyboard,
  ScrollView,
  useWindowDimensions,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Search, X } from 'lucide-react-native';
import { ColorfulTitle } from '../components/ColorfulTitle';
import { BottomNavBar, TabType } from '../components/BottomNavBar';
import {
  CartoonSearchInput,
  CartoonCornerGloss,
  CARTOON_COLORS,
} from '../components/cartoon/CartoonUI';
import { PopularTagsBar } from '../components/cartoon/PopularTagsBar';

interface SearchHomeScreenProps {
  onSearch: (query: string) => void;
  onTabPress: (tab: TabType) => void;
  isAdmin?: boolean;
}

const BG_SOURCE = require('../../assets/images/rainbow_hamsters.jpg');

export const SearchHomeScreen: React.FC<SearchHomeScreenProps> = React.memo(({
  onSearch,
  onTabPress,
  isAdmin = false,
}) => {
  const [query, setQuery] = useState('');
  const [topPopularTag, setTopPopularTag] = useState<string>('hamster');
  const insets = useSafeAreaInsets();
  const { width: windowWidth } = useWindowDimensions();
  // Consistent top spacing from the very top of the full-bleed background image across Web, iOS, and Android
  const topOffset = Math.max(insets.top + 82, 142);
  const logoWidth = Math.round(Math.min(windowWidth - 40, 360) * 0.9);

  const handleSearchSubmit = () => {
    if (query.trim()) {
      Keyboard.dismiss();
      onSearch(query.trim());
    } else {
      onSearch(topPopularTag || 'hamster');
    }
  };

  return (
    <View style={styles.container}>
      {/* Background illustration loaded synchronously from local device bundle cache */}
      <ImageBackground
        source={BG_SOURCE}
        style={styles.backgroundImage}
        resizeMode="cover"
      >
        <View style={styles.safeArea}>
          <ScrollView
            contentContainerStyle={styles.scrollContent}
            keyboardShouldPersistTaps="handled"
            showsVerticalScrollIndicator={false}
          >
            {/* Top Spacing to position right under the rainbow consistently on Web & Mobile */}
            <View style={{ height: topOffset }} />

            {/* NeydiO? Logo */}
            <View style={styles.titleContainer}>
              <ColorfulTitle width={logoWidth} />
            </View>

            {/* Cartoon 3D Search Bar */}
            <View style={styles.searchBarContainer}>
              <CartoonSearchInput
                value={query}
                onChangeText={setQuery}
                placeholder="Meme veya etiket ara..."
                returnKeyType="search"
                onSubmitEditing={handleSearchSubmit}
                autoCorrect={false}
                rightElement={
                  <View style={styles.searchActions}>
                    {query.length > 0 && (
                      <Pressable
                        onPress={() => setQuery('')}
                        style={styles.clearBtn}
                      >
                        <X size={18} color="#000000" strokeWidth={2.5} />
                      </Pressable>
                    )}
                    <Pressable
                      onPress={handleSearchSubmit}
                      style={styles.searchTriggerBtn}
                    >
                      <CartoonCornerGloss size="sm" top={2} left={3} />
                      <Search size={22} color="#000000" strokeWidth={2.8} />
                    </Pressable>
                  </View>
                }
              />
            </View>

            {/* Shared Popular Tags Bar */}
            <PopularTagsBar
              limit={20}
              onPressTag={onSearch}
              style={styles.tagsScroll}
              contentContainerStyle={styles.tagsContainer}
              onLoadedTags={(tags) => {
                if (tags[0]) setTopPopularTag(tags[0]);
              }}
            />
          </ScrollView>

          {/* Cartoon 3D Bottom Navigation Bar */}
          <BottomNavBar activeTab="search" onTabPress={onTabPress} isAdmin={isAdmin} />
        </View>
      </ImageBackground>
    </View>
  );
});

SearchHomeScreen.displayName = 'SearchHomeScreen';

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#86E0FE',
  },
  backgroundImage: {
    flex: 1,
    width: '100%',
    height: '100%',
  },
  safeArea: {
    flex: 1,
  },
  scrollContent: {
    paddingHorizontal: 20,
    alignItems: 'center',
    paddingBottom: 120,
  },
  topSpace: {
    height: 126,
  },
  titleContainer: {
    width: '100%',
    marginBottom: 20,
    alignItems: 'center',
  },
  searchBarContainer: {
    width: '100%',
    maxWidth: 360,
    marginBottom: 20,
  },
  searchActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  clearBtn: {
    width: 26,
    height: 26,
    borderRadius: 13,
    backgroundColor: CARTOON_COLORS.pastelPink,
    borderWidth: 2,
    borderColor: '#000000',
    alignItems: 'center',
    justifyContent: 'center',
  },
  searchTriggerBtn: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: CARTOON_COLORS.yellow,
    borderWidth: 2.5,
    borderColor: '#000000',
    alignItems: 'center',
    justifyContent: 'center',
  },
  tagsScroll: {
    width: '100%',
    maxWidth: 360,
    flexGrow: 0,
    marginTop: 4,
  },
  tagsContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: 4,
    paddingVertical: 4,
  },
});
