import React, { useState, useEffect } from 'react';
import { View, StyleSheet, Alert, ActivityIndicator, Platform, AppState } from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { NavigationBar } from 'expo-navigation-bar';
import { useFonts } from 'expo-font';
import { Asset } from 'expo-asset';
import { NavigationContainer, createNavigationContainerRef, DefaultTheme } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { enableScreens } from 'react-native-screens';

const navTheme = {
  ...DefaultTheme,
  colors: {
    ...DefaultTheme.colors,
    background: '#FFFFFF',
  },
};

import { IOSContainer } from './src/components/IOSContainer';
import { SearchHomeScreen } from './src/screens/SearchHomeScreen';
import { SearchResultsScreen } from './src/screens/SearchResultsScreen';
import { AddMemeScreen } from './src/screens/AddMemeScreen';
import { ExploreScreen } from './src/screens/ExploreScreen';
import { ProfileScreen } from './src/screens/ProfileScreen';
import { PublicProfileScreen } from './src/screens/PublicProfileScreen';
import { AuthScreen } from './src/screens/AuthScreen';
import { AdminManagementScreen } from './src/screens/AdminManagementScreen';
import { CeoAnalyticsScreen } from './src/screens/CeoAnalyticsScreen';
import { MemeDetectiveScreen } from './src/screens/MemeDetectiveScreen';
import { MemeDetectiveDetailScreen } from './src/screens/MemeDetectiveDetailScreen';
import { TabType, setBottomNavCeoMode } from './src/components/BottomNavBar';
import { MemeItem } from './src/types/meme';
import { MemeRequestItem } from './src/types/memeRequest';
import { MOCK_MEMES } from './src/data/mockMemes';
import {
  authApi,
  memesApi,
  usersApi,
  getStoredToken,
  setUnauthorizedSessionHandler,
  UserProfile,
  isAdminOrCeo,
  isCeoRole,
  getEffectiveAdminPermissions,
} from './src/services/api';
import { memeRequestsService } from './src/services/memeRequestsService';
import { initializeAds, setAdsDisabledForUser } from './src/services/adManager';
import { EulaAndSafetyModal } from './src/components/safety/EulaAndSafetyModal';
import {
  initModerationStore,
  getModerationState,
  subscribeModeration,
  acceptEula,
  syncBlockedUsersFromBackend,
} from './src/services/moderationStore';

enableScreens(true);

export type RootStackParamList = {
  SearchHome: undefined;
  SearchResults: { query: string };
  AddMeme: {
    defaultTag?: string;
    initialMediaUrl?: string;
    detectiveRequestId?: string;
    detectiveSuggestionId?: string;
    pendingMemeId?: string;
  } | undefined;
  Explore: undefined;
  Profile: undefined;
  PublicProfile: { username: string };
  Auth: undefined;
  AdminManagement: undefined;
  CeoAnalytics: undefined;
  MemeDetective: undefined;
  MemeDetectiveDetail: { request: MemeRequestItem };
};

export const navigationRef = createNavigationContainerRef<RootStackParamList>();
const Stack = createNativeStackNavigator<RootStackParamList>();

export default function App() {
  // Load static latin-ext (Turkish supported) Baloo 2 TTFs for iOS, Android, and Web
  const [fontsLoaded, fontError] = useFonts({
    'Baloo2-SemiBold': require('./assets/fonts/Baloo2-SemiBold.ttf'),
    'Baloo2-Bold': require('./assets/fonts/Baloo2-Bold.ttf'),
    'Baloo2-ExtraBold': require('./assets/fonts/Baloo2-ExtraBold.ttf'),
  });

  // On Web, also inject Google Fonts CSS v2 with full latin-ext (Turkish) weights (600, 700, 800)
  useEffect(() => {
    initializeAds();
    if (Platform.OS === 'android') {
      const hideAndroidNavBar = () => {
        try {
          NavigationBar.setHidden(true);
        } catch {
          // ignore on unsupported runtimes
        }
      };
      hideAndroidNavBar();
      const sub = AppState.addEventListener('change', (state) => {
        if (state === 'active') {
          hideAndroidNavBar();
        }
      });
      return () => {
        sub.remove();
      };
    }
    if (Platform.OS === 'web' && typeof document !== 'undefined') {
      const linkId = 'cartoon-turkish-fonts-link';
      if (!document.getElementById(linkId)) {
        const link = document.createElement('link');
        link.id = linkId;
        link.rel = 'stylesheet';
        link.href =
          'https://fonts.googleapis.com/css2?family=Baloo+2:wght@600;700;800&family=Fredoka:wght@600;700&display=swap&subset=latin,latin-ext';
        document.head.appendChild(link);
      }

      const styleId = 'cartoon-turkish-fonts-override';
      if (!document.getElementById(styleId)) {
        const style = document.createElement('style');
        style.id = styleId;
        style.textContent = `
          * {
            font-family: 'Baloo 2', 'Fredoka', -apple-system, BlinkMacSystemFont, sans-serif !important;
          }
        `;
        document.head.appendChild(style);
      }
    }
  }, []);

  // Preload local device assets (cached directly on device)
  const [assetsLoaded, setAssetsLoaded] = useState(false);
  const [moderationReady, setModerationReady] = useState(false);
  const [eulaAccepted, setEulaAccepted] = useState(getModerationState().eulaAccepted);

  useEffect(() => {
    let mounted = true;
    initModerationStore().then((state) => {
      if (mounted) {
        setEulaAccepted(state.eulaAccepted);
        setModerationReady(true);
      }
    });
    const unsub = subscribeModeration(() => {
      setEulaAccepted(getModerationState().eulaAccepted);
    });
    return () => {
      mounted = false;
      unsub();
    };
  }, []);

  useEffect(() => {
    async function preloadAssets() {
      try {
        await Asset.loadAsync([
          require('./assets/images/rainbow_hamsters.jpg'),
        ]);
      } catch {
        // continue gracefully
      } finally {
        setAssetsLoaded(true);
      }
    }
    preloadAssets();
  }, []);

  // Auth & Session State
  const [currentUser, setCurrentUser] = useState<UserProfile | null>(null);
  const [isCheckingAuth, setIsCheckingAuth] = useState(true);
  const [searchQuery, setSearchQuery] = useState('Ornek arama');
  const [activeDefaultTag, setActiveDefaultTag] = useState('');
  const [userNickname, setUserNickname] = useState('kullanici');
  const [savedMemeIds, setSavedMemeIds] = useState<string[]>([]);

  useEffect(() => {
    setAdsDisabledForUser(isAdminOrCeo(currentUser?.role));
    setBottomNavCeoMode(isCeoRole(currentUser?.role));
    if (currentUser?.id) {
      syncBlockedUsersFromBackend();
    }
  }, [currentUser?.id, currentUser?.role]);

  const loadSavedMemeIds = async () => {
    try {
      const saved = await usersApi.getSavedMemes();
      const items = Array.isArray(saved) ? saved : (saved as any)?.data || [];
      setSavedMemeIds(items.map((m: any) => m.id));
    } catch {
      // keep empty for new/guest user
    }
  };

  useEffect(() => {
    setUnauthorizedSessionHandler((reason) => {
      setCurrentUser(null);
      setSavedMemeIds([]);
      setBottomNavCeoMode(false);
      if (navigationRef.isReady()) {
        navigationRef.reset({ index: 0, routes: [{ name: 'Auth' }] });
      }
      const msg =
        reason ||
        'Bu hesaba başka bir cihazdan giriş yapıldı. Güvenliğiniz için oturumunuz sonlandırıldı.';
      if (Platform.OS === 'web' && typeof window !== 'undefined') {
        window.alert(msg);
      } else {
        Alert.alert('Oturum Sonlandırıldı', msg);
      }
    });
    return () => {
      setUnauthorizedSessionHandler(null);
    };
  }, []);

  // Initial Auth Check: load token and fetch user profile from live backend
  useEffect(() => {
    async function verifyAuth() {
      try {
        const token = await getStoredToken();
        if (token) {
          const profile = await authApi.getMe();
          if (profile) {
            setCurrentUser(profile);
            setUserNickname(profile.username);
            loadSavedMemeIds();
          }
        }
      } catch {
        // Token expired or invalid
        setCurrentUser(null);
      } finally {
        setIsCheckingAuth(false);
      }
    }
    verifyAuth();
  }, []);

  const handleAuthSuccess = (user: UserProfile) => {
    setCurrentUser(user);
    setUserNickname(user.username);
    loadSavedMemeIds();
    if (isAdminOrCeo(user.role)) {
      if (navigationRef.isReady()) {
        navigationRef.reset({ index: 0, routes: [{ name: 'AdminManagement' }] });
      }
      Alert.alert(
        isCeoRole(user.role) ? 'CEO Girişi Yapıldı 👑' : 'Yönetici Girişi Yapıldı 🛡️',
        `${user.fullName} olarak giriş yapıldı. Meme Yönetim Paneli açıldı.`
      );
    } else {
      if (navigationRef.isReady()) {
        navigationRef.reset({ index: 0, routes: [{ name: 'SearchHome' }] });
      }
      Alert.alert('Hoş Geldin! 🎉', `${user.fullName} olarak başarıyla giriş yapıldı.`);
    }
  };

  const handleLogout = async () => {
    try {
      await authApi.logout();
    } finally {
      setCurrentUser(null);
      setUserNickname('');
      setSavedMemeIds([]);
      Alert.alert('Çıkış Yapıldı 👋', 'Hesabınızdan güvenli bir şekilde çıkış yapıldı.');
    }
  };

  const handleToggleSaveMeme = async (memeId: string) => {
    setSavedMemeIds((prev) =>
      prev.includes(memeId)
        ? prev.filter((id) => id !== memeId)
        : [memeId, ...prev]
    );
    try {
      await memesApi.toggleSave(memeId);
    } catch (err) {
      console.warn('Toggle save failed:', err);
    }
  };

  const handleStartSearch = (query: string) => {
    setSearchQuery(query);
    if (navigationRef.isReady()) {
      navigationRef.navigate('SearchResults', { query });
    }
  };

  const handleOpenAddMeme = (
    tag?: string,
    initialMediaUrl?: string,
    detectiveRequestId?: string,
    detectiveSuggestionId?: string,
    pendingMemeId?: string
  ) => {
    if (!currentUser) {
      Alert.alert(
        'Giriş Yapmalısınız 🔒',
        'Yeni meme eklemek için lütfen giriş yapın veya ücretsiz hesap oluşturun.'
      );
      if (navigationRef.isReady()) {
        navigationRef.navigate('Auth');
      }
      return;
    }
    const canAdminAddFromDetective =
      isAdminOrCeo(currentUser?.role) &&
      getEffectiveAdminPermissions(currentUser).manageUploads &&
      Boolean(initialMediaUrl || detectiveRequestId || pendingMemeId);

    if (isAdminOrCeo(currentUser?.role) && !canAdminAddFromDetective) {
      Alert.alert(
        'Yönetici Hesabı 🛡️',
        'Yönetici hesapları yeni meme ekleyemez. Meme yönetim ekranına yönlendiriliyorsunuz.'
      );
      if (navigationRef.isReady()) {
        navigationRef.navigate('AdminManagement');
      }
      return;
    }
    const targetTag = tag !== undefined ? tag : '';
    setActiveDefaultTag(targetTag);
    if (navigationRef.isReady()) {
      navigationRef.navigate('AddMeme', {
        defaultTag: targetTag,
        initialMediaUrl,
        detectiveRequestId,
        detectiveSuggestionId,
        pendingMemeId,
      });
    }
  };

  const handleOpenMemeDetective = () => {
    if (navigationRef.isReady()) {
      navigationRef.navigate('MemeDetective');
    }
  };

  const handleOpenUserProfile = (username: string) => {
    if (!navigationRef.isReady()) return;
    const clean = username.replace(/^@+/, '').trim().toLowerCase();
    if (!clean || clean === 'anonim') return;
    if (currentUser?.username?.toLowerCase() === clean) {
      navigationRef.navigate('Profile');
    } else {
      navigationRef.navigate('PublicProfile', { username: clean });
    }
  };

  const handleOpenDetectiveRequestById = async (requestId: string) => {
    if (!navigationRef.isReady()) return;
    try {
      const requests = await memeRequestsService.getRequests();
      const found = requests.find((r) => r.id === requestId);
      if (found) {
        navigationRef.navigate('MemeDetectiveDetail', { request: found });
        return;
      }
    } catch {
      // Fallback to MemeDetective list
    }
    navigationRef.navigate('MemeDetective');
  };

  const handleTabPress = (tab: TabType) => {
    if (!navigationRef.isReady()) return;

    if (tab === 'search') {
      navigationRef.navigate('SearchHome');
    } else if (tab === 'detective') {
      navigationRef.navigate('MemeDetective');
    } else if (tab === 'add') {
      if (!currentUser) {
        Alert.alert(
          'Giriş Yapmalısınız 🔒',
          'Yeni bir meme yüklemek için lütfen önce hesabınıza giriş yapın.',
          [
            { text: 'Vazgeç', style: 'cancel' },
            { text: 'Giriş Yap', onPress: () => navigationRef.navigate('Auth') },
          ]
        );
        return;
      }
      if (isAdminOrCeo(currentUser.role)) {
        navigationRef.navigate('AdminManagement');
        return;
      }
      handleOpenAddMeme();
    } else if (tab === 'admin_manage') {
      navigationRef.navigate('AdminManagement');
    } else if (tab === 'ceo_analytics') {
      if (isCeoRole(currentUser?.role)) {
        navigationRef.navigate('CeoAnalytics');
      }
    } else if (tab === 'explore') {
      navigationRef.navigate('Explore');
    } else if (tab === 'profile') {
      if (!currentUser) {
        navigationRef.navigate('Auth');
      } else {
        navigationRef.navigate('Profile');
      }
    }
  };

  const handleAddNewMeme = (meme: MemeItem) => {
    // Note: Do NOT add to MOCK_MEMES yet; newly added memes are PENDING moderation until approved by admin!
    setSearchQuery(meme.tags[0] || meme.title);
    if (navigationRef.isReady()) {
      navigationRef.navigate('Profile');
    }
  };

  if ((!fontsLoaded && !fontError) || !assetsLoaded || isCheckingAuth) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color="#FFE600" />
      </View>
    );
  }

  if (!currentUser) {
    return (
      <SafeAreaProvider>
        <IOSContainer>
          <View style={styles.container}>
            <AuthScreen onAuthSuccess={handleAuthSuccess} />
          </View>
        </IOSContainer>
      </SafeAreaProvider>
    );
  }

  return (
    <SafeAreaProvider>
      {Platform.OS === 'android' ? <NavigationBar hidden /> : null}
      <IOSContainer>
        <NavigationContainer ref={navigationRef} theme={navTheme}>
          <Stack.Navigator
            initialRouteName="SearchHome"
            screenOptions={{
              headerShown: false,
              animation: 'ios_from_right',
              gestureEnabled: true,
              fullScreenGestureEnabled: false,
              contentStyle: { backgroundColor: '#FFFFFF' },
            }}
          >
            <Stack.Screen name="SearchHome">
              {(props) => (
                <SearchHomeScreen
                  onSearch={(q) => {
                    setSearchQuery(q);
                    props.navigation.navigate('SearchResults', { query: q });
                  }}
                  onTabPress={handleTabPress}
                  isAdmin={isAdminOrCeo(currentUser?.role)}
                />
              )}
            </Stack.Screen>

            <Stack.Screen name="SearchResults">
              {(props) => (
                <SearchResultsScreen
                  initialQuery={props.route.params?.query || searchQuery}
                  onBackToHome={() => props.navigation.goBack()}
                  onOpenAddMeme={(tag) => handleOpenAddMeme(tag)}
                  onTabPress={handleTabPress}
                  onOpenMemeDetective={handleOpenMemeDetective}
                  savedMemeIds={savedMemeIds}
                  onToggleSaveMeme={handleToggleSaveMeme}
                  isAdmin={isAdminOrCeo(currentUser?.role)}
                  onOpenUserProfile={handleOpenUserProfile}
                />
              )}
            </Stack.Screen>

            <Stack.Screen name="Explore">
              {(props) => (
                <ExploreScreen
                  onBackToHome={() => props.navigation.goBack()}
                  onSearchTagOrQuery={(q) => {
                    setSearchQuery(q);
                    props.navigation.navigate('SearchResults', { query: q });
                  }}
                  onOpenAddMeme={(tag) => handleOpenAddMeme(tag)}
                  onTabPress={handleTabPress}
                  onOpenMemeDetective={handleOpenMemeDetective}
                  savedMemeIds={savedMemeIds}
                  onToggleSaveMeme={handleToggleSaveMeme}
                  isAdmin={isAdminOrCeo(currentUser?.role)}
                  onOpenUserProfile={handleOpenUserProfile}
                />
              )}
            </Stack.Screen>

            <Stack.Screen name="AddMeme">
              {(props) => (
                <AddMemeScreen
                  onBack={() => props.navigation.goBack()}
                  onAddMeme={handleAddNewMeme}
                  onTabPress={handleTabPress}
                  defaultTag={props.route.params?.defaultTag ?? activeDefaultTag}
                  initialMediaUrl={props.route.params?.initialMediaUrl}
                  detectiveRequestId={props.route.params?.detectiveRequestId}
                  detectiveSuggestionId={props.route.params?.detectiveSuggestionId}
                  pendingMemeId={props.route.params?.pendingMemeId}
                  isAdmin={isAdminOrCeo(currentUser?.role)}
                  currentUserNickname={userNickname}
                />
              )}
            </Stack.Screen>

            <Stack.Screen name="Profile">
              {(props) => (
                <ProfileScreen
                  onBackToHome={() => props.navigation.goBack()}
                  onSearchTagOrQuery={(q) => {
                    setSearchQuery(q);
                    props.navigation.navigate('SearchResults', { query: q });
                  }}
                  onOpenAddMeme={(tag) => handleOpenAddMeme(tag)}
                  onTabPress={handleTabPress}
                  userNickname={userNickname}
                  onUpdateNickname={(next) => {
                    setUserNickname(next);
                    setCurrentUser((prev) =>
                      prev ? { ...prev, username: next } : prev
                    );
                  }}
                  onUpdateUserProfile={(updated) => {
                    setUserNickname(updated.username);
                    setCurrentUser((prev) =>
                      prev ? { ...prev, ...updated } : updated
                    );
                  }}
                  savedMemeIds={savedMemeIds}
                  onToggleSaveMeme={handleToggleSaveMeme}
                  onLogout={handleLogout}
                  currentUser={currentUser}
                  onOpenDetectiveRequest={handleOpenDetectiveRequestById}
                  onOpenUserProfile={handleOpenUserProfile}
                />
              )}
            </Stack.Screen>

            <Stack.Screen name="PublicProfile">
              {(props) => (
                <PublicProfileScreen
                  username={props.route.params.username}
                  onBack={() => props.navigation.goBack()}
                  onTabPress={handleTabPress}
                  onSearchTagOrQuery={(q) => {
                    setSearchQuery(q);
                    props.navigation.navigate('SearchResults', { query: q });
                  }}
                  savedMemeIds={savedMemeIds}
                  onToggleSaveMeme={handleToggleSaveMeme}
                  isAdmin={isAdminOrCeo(currentUser?.role)}
                  onOpenUserProfile={handleOpenUserProfile}
                />
              )}
            </Stack.Screen>

            <Stack.Screen name="MemeDetective">
              {(props) => (
                <MemeDetectiveScreen
                  onBackToHome={() => props.navigation.goBack()}
                  onTabPress={handleTabPress}
                  currentUser={currentUser}
                  isAdmin={isAdminOrCeo(currentUser?.role)}
                  onOpenDetail={(req) => {
                    props.navigation.navigate('MemeDetectiveDetail', { request: req });
                  }}
                  onAddAsMeme={(url, requestId, suggestionId, pendingMemeId) =>
                    handleOpenAddMeme('', url, requestId, suggestionId, pendingMemeId)
                  }
                />
              )}
            </Stack.Screen>

            <Stack.Screen name="MemeDetectiveDetail">
              {(props) => (
                <MemeDetectiveDetailScreen
                  request={props.route.params.request}
                  currentUser={currentUser}
                  isAdmin={isAdminOrCeo(currentUser?.role)}
                  onBack={() => props.navigation.goBack()}
                  onAddAsMeme={(url, requestId, suggestionId, pendingMemeId) =>
                    handleOpenAddMeme('', url, requestId, suggestionId, pendingMemeId)
                  }
                />
              )}
            </Stack.Screen>

            <Stack.Screen name="AdminManagement">
              {(props) => (
                <AdminManagementScreen
                  onBackToHome={() => props.navigation.goBack()}
                  onTabPress={handleTabPress}
                  isCeo={isCeoRole(currentUser?.role)}
                  currentUser={currentUser}
                  onRefreshUserProfile={(profile) => {
                    setUserNickname(profile.username);
                    setCurrentUser((prev) =>
                      prev ? { ...prev, ...profile } : profile
                    );
                  }}
                />
              )}
            </Stack.Screen>

            <Stack.Screen name="CeoAnalytics">
              {(props) => (
                <CeoAnalyticsScreen
                  onBackToHome={() => props.navigation.goBack()}
                  onTabPress={handleTabPress}
                  onOpenUserProfile={handleOpenUserProfile}
                />
              )}
            </Stack.Screen>

            <Stack.Screen name="Auth">
              {() => <AuthScreen onAuthSuccess={handleAuthSuccess} />}
            </Stack.Screen>
          </Stack.Navigator>
        </NavigationContainer>
        <EulaAndSafetyModal
          visible={moderationReady && !eulaAccepted}
          mode="gate"
          onAccept={() => {
            acceptEula();
          }}
        />
      </IOSContainer>
    </SafeAreaProvider>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#FFFFFF',
  },
  loadingContainer: {
    flex: 1,
    backgroundColor: '#0F172A',
    alignItems: 'center',
    justifyContent: 'center',
  },
});
