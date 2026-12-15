import React, { useEffect, useState } from 'react';
import { Platform, Pressable, StyleSheet, Vibration, View } from 'react-native';
import {
  Search,
  PlusCircle,
  Compass,
  UserCircle,
  ShieldAlert,
  BarChart3,
} from 'lucide-react-native';
import Svg, { Circle, Path } from 'react-native-svg';
import { CARTOON_COLORS, CartoonCornerGloss } from './cartoon/CartoonUI';
import { openAccountSwitcher } from '../services/accountSwitcherStore';

export type TabType =
  | 'search'
  | 'detective'
  | 'add'
  | 'explore'
  | 'profile'
  | 'admin_manage'
  | 'ceo_analytics';

let globalIsCeo = false;
const ceoModeListeners = new Set<() => void>();

export function setBottomNavCeoMode(isCeo: boolean): void {
  if (globalIsCeo === isCeo) return;
  globalIsCeo = isCeo;
  ceoModeListeners.forEach((listener) => listener());
}

const DetectiveCircleIcon: React.FC<{
  size?: number;
  color?: string;
  strokeWidth?: number;
}> = ({ size = 25, color = '#000000', strokeWidth = 2.5 }) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
    <Circle
      cx="12"
      cy="12"
      r="10"
      stroke={color}
      strokeWidth={strokeWidth}
      strokeLinecap="round"
      strokeLinejoin="round"
    />
    <Path
      d="M8.1 11.4L9.1 7.6C9.3 6.9 10.1 6.6 10.8 6.9L12 7.4L13.2 6.9C13.9 6.6 14.7 6.9 14.9 7.6L15.9 11.4"
      stroke={color}
      strokeWidth={1.8}
      strokeLinecap="round"
      strokeLinejoin="round"
    />
    <Path
      d="M6.2 12.1C9.2 11 14.8 11 17.8 12.1"
      stroke={color}
      strokeWidth={1.9}
      strokeLinecap="round"
    />
    <Circle cx="9.1" cy="15.4" r="2.1" stroke={color} strokeWidth={1.8} />
    <Circle cx="14.9" cy="15.4" r="2.1" stroke={color} strokeWidth={1.8} />
    <Path
      d="M11.1 15.1C11.6 14.6 12.4 14.6 12.9 15.1"
      stroke={color}
      strokeWidth={1.6}
      strokeLinecap="round"
    />
  </Svg>
);

interface BottomNavBarProps {
  activeTab?: TabType;
  onTabPress: (tab: TabType) => void;
  isAdmin?: boolean;
  isCeo?: boolean;
}

export const BottomNavBar: React.FC<BottomNavBarProps> = ({
  activeTab = 'search',
  onTabPress,
  isAdmin = false,
  isCeo,
}) => {
  const [pressedTab, setPressedTab] = useState<TabType | null>(null);
  const [syncedIsCeo, setSyncedIsCeo] = useState(globalIsCeo);

  useEffect(() => {
    setSyncedIsCeo(globalIsCeo);
    const onChange = () => setSyncedIsCeo(globalIsCeo);
    ceoModeListeners.add(onChange);
    return () => {
      ceoModeListeners.delete(onChange);
    };
  }, []);

  const effectiveIsCeo = isCeo ?? syncedIsCeo;

  const tabItems = [
    { id: 'search' as TabType, color: CARTOON_COLORS.yellow, Icon: Search },
    { id: 'detective' as TabType, color: CARTOON_COLORS.purple, Icon: DetectiveCircleIcon },
    isAdmin
      ? { id: 'admin_manage' as TabType, color: CARTOON_COLORS.orange, Icon: ShieldAlert }
      : { id: 'add' as TabType, color: CARTOON_COLORS.green, Icon: PlusCircle },
    ...(effectiveIsCeo
      ? [{ id: 'ceo_analytics' as TabType, color: CARTOON_COLORS.green, Icon: BarChart3 }]
      : []),
    { id: 'explore' as TabType, color: CARTOON_COLORS.cyan, Icon: Compass },
    { id: 'profile' as TabType, color: CARTOON_COLORS.pink, Icon: UserCircle },
  ];

  const isCompact = tabItems.length > 5;

  return (
    <View style={styles.container}>
      <View style={styles.barWrapper}>
        {/* 3D Cartoon Hard Black Shadow */}
        <View style={styles.barShadow} />

        {/* Main Cartoon Capsule Nav Bar */}
        <View style={[styles.pillBar, isCompact && styles.pillBarCompact]}>
          <CartoonCornerGloss size="lg" top={4} left={8} />
          {tabItems.map(({ id, color, Icon }) => {
            const isActive = activeTab === id;
            const isPressed = pressedTab === id;

            return (
              <Pressable
                key={id}
                onPress={() => onTabPress(id)}
                delayLongPress={320}
                onLongPress={
                  id === 'profile'
                    ? () => {
                        if (Platform.OS !== 'web') {
                          try {
                            Vibration.vibrate(25);
                          } catch {
                            // ignore vibration errors
                          }
                        }
                        openAccountSwitcher();
                      }
                    : undefined
                }
                onPressIn={() => setPressedTab(id)}
                onPressOut={() => setPressedTab(null)}
                style={styles.tabTouch}
              >
                <View
                  style={[
                    styles.iconBadge,
                    isCompact && styles.iconBadgeCompact,
                    isActive && {
                      backgroundColor: color,
                      borderWidth: 2.5,
                      borderColor: '#000000',
                    },
                    isPressed && {
                      transform: [{ translateY: 2 }, { scale: 0.94 }],
                    },
                  ]}
                >
                  {isActive && <CartoonCornerGloss size="sm" top={2} left={3} />}
                  <Icon
                    size={isCompact ? 21 : 25}
                    color="#000000"
                    strokeWidth={2.5}
                  />
                </View>
              </Pressable>
            );
          })}
        </View>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    position: 'absolute',
    bottom: 22,
    left: 0,
    right: 0,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 20,
    zIndex: 90,
  },
  barWrapper: {
    width: '100%',
    maxWidth: 360,
    height: 66,
    position: 'relative',
  },
  barShadow: {
    position: 'absolute',
    top: 5,
    left: 5,
    width: '100%',
    height: '100%',
    borderRadius: 36,
    backgroundColor: '#000000',
  },
  pillBar: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-around',
    backgroundColor: '#FFFFFF',
    borderRadius: 36,
    borderWidth: 3,
    borderColor: '#000000',
    paddingHorizontal: 8,
  },
  pillBarCompact: {
    paddingHorizontal: 6,
  },
  tabTouch: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    height: '100%',
  },
  iconBadge: {
    width: 44,
    height: 44,
    borderRadius: 22,
    alignItems: 'center',
    justifyContent: 'center',
  },
  iconBadgeCompact: {
    width: 38,
    height: 38,
    borderRadius: 19,
  },
});
