import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Animated,
  PanResponder,
  Pressable,
  StyleProp,
  StyleSheet,
  Text,
  TextStyle,
  View,
  ViewStyle,
} from 'react-native';
import { CARTOON_COLORS, CARTOON_FONTS } from './CartoonUI';

export interface CartoonSegmentedTabItem<T extends string = string> {
  key: T;
  label: string;
  countText?: string | number;
  icon?: (isActive: boolean) => React.ReactNode;
  activeColor?: string;
}

interface CartoonSegmentedTabsProps<T extends string = string> {
  tabs: CartoonSegmentedTabItem<T>[];
  activeKey: T;
  onChange: (key: T) => void;
  onDragStateChange?: (isDragging: boolean) => void;
  containerStyle?: StyleProp<ViewStyle>;
  segmentStyle?: StyleProp<ViewStyle>;
  countStyle?: StyleProp<TextStyle>;
  labelStyle?: StyleProp<TextStyle>;
  horizontalContent?: boolean;
}

export function CartoonSegmentedTabs<T extends string = string>({
  tabs,
  activeKey,
  onChange,
  onDragStateChange,
  containerStyle,
  segmentStyle,
  countStyle,
  labelStyle,
  horizontalContent = false,
}: CartoonSegmentedTabsProps<T>) {
  const initialIndex = Math.max(
    0,
    tabs.findIndex((t) => t.key === activeKey)
  );
  const tabAnim = useRef(new Animated.Value(initialIndex)).current;
  const tabsRef = useRef(tabs);
  tabsRef.current = tabs;

  const activeKeyRef = useRef(activeKey);
  activeKeyRef.current = activeKey;

  const touchDownKeyRef = useRef<T>(activeKey);
  const dragStartIdxRef = useRef(initialIndex);
  const isDraggingRef = useRef(false);

  const onChangeRef = useRef(onChange);
  onChangeRef.current = onChange;

  const onDragStateChangeRef = useRef(onDragStateChange);
  onDragStateChangeRef.current = onDragStateChange;

  const [segmentsWidth, setSegmentsWidth] = useState(0);
  const segmentsWidthRef = useRef(0);

  const tabsKeySignature = tabs.map((t) => t.key).join('|');
  const prevTabsSigRef = useRef(tabsKeySignature);

  useEffect(() => {
    const idx = Math.max(
      0,
      tabsRef.current.findIndex((t) => t.key === activeKey)
    );
    if (prevTabsSigRef.current !== tabsKeySignature) {
      prevTabsSigRef.current = tabsKeySignature;
      tabAnim.setValue(idx);
      return;
    }
    if (!isDraggingRef.current) {
      Animated.spring(tabAnim, {
        toValue: idx,
        useNativeDriver: true,
        friction: 8,
        tension: 80,
      }).start();
    }
  }, [activeKey, tabsKeySignature, tabAnim]);

  const pickerPanResponder = useMemo(
    () =>
      PanResponder.create({
        onStartShouldSetPanResponder: () => false,
        onStartShouldSetPanResponderCapture: () => false,
        onMoveShouldSetPanResponder: (_, gestureState) =>
          tabsRef.current.length > 1 &&
          Math.abs(gestureState.dx) > 7 &&
          Math.abs(gestureState.dx) > Math.abs(gestureState.dy),
        onMoveShouldSetPanResponderCapture: (_, gestureState) =>
          tabsRef.current.length > 1 &&
          Math.abs(gestureState.dx) > 7 &&
          Math.abs(gestureState.dx) > Math.abs(gestureState.dy),
        onPanResponderTerminationRequest: () => false,
        onShouldBlockNativeResponder: () => true,
        onPanResponderGrant: () => {
          isDraggingRef.current = true;
          onDragStateChangeRef.current?.(true);
          const list = tabsRef.current;
          const startKey = touchDownKeyRef.current || activeKeyRef.current;
          const startIdx = list.findIndex((t) => t.key === startKey);
          dragStartIdxRef.current = startIdx >= 0 ? startIdx : 0;
          tabAnim.stopAnimation();
          tabAnim.setValue(dragStartIdxRef.current);
          if (startIdx >= 0 && startKey !== activeKeyRef.current) {
            activeKeyRef.current = startKey;
            onChangeRef.current(startKey);
          }
        },
        onPanResponderMove: (_, gestureState) => {
          const list = tabsRef.current;
          if (list.length <= 1) return;
          const totalW = segmentsWidthRef.current || 320;
          const segW = totalW / list.length;
          const currentIdx = dragStartIdxRef.current + gestureState.dx / segW;
          const clampedIdx = Math.max(0, Math.min(list.length - 1, currentIdx));
          tabAnim.setValue(clampedIdx);
        },
        onPanResponderRelease: (_, gestureState) => {
          isDraggingRef.current = false;
          onDragStateChangeRef.current?.(false);
          const list = tabsRef.current;
          if (list.length === 0) return;
          const totalW = segmentsWidthRef.current || 320;
          const segW = totalW / list.length;
          const rawIdx = dragStartIdxRef.current + gestureState.dx / segW;
          const snappedIdx = Math.round(
            Math.max(0, Math.min(list.length - 1, rawIdx))
          );
          const targetTab = list[snappedIdx];
          if (targetTab) {
            touchDownKeyRef.current = targetTab.key;
            activeKeyRef.current = targetTab.key;
            onChangeRef.current(targetTab.key);
            Animated.spring(tabAnim, {
              toValue: snappedIdx,
              useNativeDriver: true,
              friction: 8,
              tension: 80,
            }).start();
          }
        },
        onPanResponderTerminate: () => {
          isDraggingRef.current = false;
          onDragStateChangeRef.current?.(false);
          const list = tabsRef.current;
          if (list.length === 0) return;
          const currentIdx = Math.max(
            0,
            list.findIndex((t) => t.key === activeKeyRef.current)
          );
          Animated.spring(tabAnim, {
            toValue: currentIdx,
            useNativeDriver: true,
            friction: 8,
            tension: 80,
          }).start();
        },
      }),
    [tabAnim]
  );

  if (tabs.length === 0) {
    return null;
  }

  const activeTabObj = tabs.find((t) => t.key === activeKey) || tabs[0];
  const activeThumbColor = activeTabObj?.activeColor || CARTOON_COLORS.yellow;

  return (
    <View style={[styles.track, containerStyle]}>
      <View
        style={styles.segmentsRow}
        onLayout={(e) => {
          const w = e.nativeEvent.layout.width;
          if (w > 0) {
            segmentsWidthRef.current = w;
            setSegmentsWidth(w);
          }
        }}
        {...pickerPanResponder.panHandlers}
      >
        {segmentsWidth > 0 && (
          <Animated.View
            pointerEvents="none"
            style={[
              styles.activeThumb,
              {
                width: segmentsWidth / tabs.length,
                backgroundColor: activeThumbColor,
                transform: [
                  {
                    translateX:
                      tabs.length <= 1
                        ? 0
                        : tabAnim.interpolate({
                            inputRange: tabs.map((_, i) => i),
                            outputRange: tabs.map(
                              (_, i) => (segmentsWidth / tabs.length) * i
                            ),
                            extrapolate: 'clamp',
                          }),
                  },
                ],
              },
            ]}
          />
        )}

        {tabs.map((tab) => {
          const isActive = tab.key === activeKey;
          return (
            <Pressable
              key={`seg-${tab.key}`}
              onPress={() => {
                touchDownKeyRef.current = tab.key;
                onChange(tab.key);
              }}
              onPressIn={() => {
                touchDownKeyRef.current = tab.key;
              }}
              style={[
                styles.segment,
                horizontalContent && styles.segmentHorizontal,
                segmentStyle,
              ]}
            >
              {tab.icon ? tab.icon(isActive) : null}
              {tab.countText !== undefined ? (
                <Text
                  style={[
                    styles.countText,
                    countStyle,
                    isActive && styles.countActive,
                  ]}
                  numberOfLines={1}
                >
                  {tab.countText}
                </Text>
              ) : null}
              <Text
                style={[
                  styles.labelText,
                  horizontalContent && styles.labelHorizontal,
                  labelStyle,
                  isActive && styles.labelActive,
                ]}
                numberOfLines={1}
              >
                {tab.label}
              </Text>
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  track: {
    width: '100%',
    backgroundColor: '#E2E8F0',
    borderWidth: 2.5,
    borderColor: '#000000',
    borderRadius: 16,
    padding: 4,
    marginBottom: 12,
    overflow: 'hidden',
  },
  segmentsRow: {
    width: '100%',
    flexDirection: 'row',
    alignItems: 'center',
    position: 'relative',
  },
  activeThumb: {
    position: 'absolute',
    top: 0,
    bottom: 0,
    left: 0,
    borderRadius: 12,
    borderWidth: 2,
    borderColor: '#000000',
    shadowColor: '#000000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.18,
    shadowRadius: 2,
    elevation: 2,
  },
  segment: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 6,
    paddingHorizontal: 2,
    borderRadius: 12,
    zIndex: 2,
  },
  segmentHorizontal: {
    flexDirection: 'row',
    gap: 6,
    paddingVertical: 9,
  },
  countText: {
    ...CARTOON_FONTS.extraBold,
    fontSize: 15,
    color: '#475569',
  },
  countActive: {
    color: '#000000',
  },
  labelText: {
    ...CARTOON_FONTS.bold,
    fontSize: 11.5,
    color: '#64748B',
    marginTop: 1,
  },
  labelHorizontal: {
    fontSize: 14,
    marginTop: 0,
  },
  labelActive: {
    ...CARTOON_FONTS.extraBold,
    color: '#000000',
  },
});
