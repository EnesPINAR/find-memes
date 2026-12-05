import React, { useEffect, useMemo, useState } from 'react';
import {
  Pressable,
  ScrollView,
  StyleProp,
  StyleSheet,
  Text,
  ViewStyle,
} from 'react-native';
import {
  CartoonBadge,
  CARTOON_COLORS,
  CARTOON_FONTS,
} from './CartoonUI';
import { memesApi } from '../../services/api';

const DEFAULT_FALLBACK_TAGS = ['hamster', 'yazılımcı', 'kedi', 'doge', 'sınav', 'pazartesi'];
let cachedPopularTags: string[] | null = null;

interface PopularTagsBarProps {
  onPressTag: (tag: string) => void;
  selectedTags?: string[];
  onClearSelected?: () => void;
  extraTags?: string[];
  limit?: number;
  badgeHeight?: number;
  style?: StyleProp<ViewStyle>;
  contentContainerStyle?: StyleProp<ViewStyle>;
  onLoadedTags?: (tags: string[]) => void;
}

export const PopularTagsBar: React.FC<PopularTagsBarProps> = ({
  onPressTag,
  selectedTags = [],
  onClearSelected,
  extraTags = [],
  limit = 15,
  badgeHeight,
  style,
  contentContainerStyle,
  onLoadedTags,
}) => {
  const [popularTags, setPopularTags] = useState<string[]>(
    cachedPopularTags || []
  );

  useEffect(() => {
    let cancelled = false;
    memesApi
      .getPopularTags(limit)
      .then((res) => {
        if (cancelled) return;
        const names = Array.isArray(res)
          ? res
              .map((t) => (typeof t === 'string' ? t : t?.name))
              .filter((t): t is string => Boolean(t))
          : [];
        if (names.length > 0) {
          cachedPopularTags = names;
          setPopularTags(names);
          onLoadedTags?.(names);
        }
      })
      .catch(() => {
        // Keep cached or fallback tags silently
      });
    return () => {
      cancelled = true;
    };
  }, [limit, onLoadedTags]);

  const orderedTags = useMemo(() => {
    const basePool =
      popularTags.length > 0
        ? popularTags
        : extraTags.length > 0
        ? extraTags
        : DEFAULT_FALLBACK_TAGS;

    const merged: string[] = [];
    const seen = new Set<string>();

    // Selected tags always stay pinned at the front
    for (const sel of selectedTags) {
      const key = sel.toLowerCase();
      if (!seen.has(key)) {
        seen.add(key);
        merged.push(sel);
      }
    }

    for (const tag of basePool) {
      const key = tag.toLowerCase();
      if (!seen.has(key)) {
        seen.add(key);
        merged.push(tag);
      }
    }

    return merged;
  }, [popularTags, extraTags, selectedTags]);

  return (
    <ScrollView
      horizontal
      showsHorizontalScrollIndicator={false}
      style={style}
      contentContainerStyle={contentContainerStyle}
    >
      {selectedTags.length > 0 && onClearSelected && (
        <Pressable
          onPress={onClearSelected}
          style={[
            styles.clearChip,
            badgeHeight ? { height: badgeHeight, borderRadius: badgeHeight / 2 } : null,
          ]}
        >
          <Text style={styles.clearChipText}>
            Temizle ({selectedTags.length}) ✕
          </Text>
        </Pressable>
      )}

      {orderedTags.map((tag, idx) => {
        const isSelected = selectedTags.some(
          (t) => t.toLowerCase() === tag.toLowerCase()
        );
        return (
          <CartoonBadge
            key={`popular-tag-${tag}`}
            tag={tag}
            index={idx}
            height={badgeHeight}
            selected={isSelected}
            onPress={() => onPressTag(tag)}
          />
        );
      })}
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  clearChip: {
    height: 38,
    backgroundColor: CARTOON_COLORS.pastelPink,
    borderWidth: 2.5,
    borderColor: '#000000',
    borderRadius: 19,
    paddingHorizontal: 14,
    justifyContent: 'center',
    marginBottom: 4,
  },
  clearChipText: {
    ...CARTOON_FONTS.extraBold,
    fontSize: 12.5,
    color: '#000000',
  },
});
