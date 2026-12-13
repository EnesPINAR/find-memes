import React from 'react';
import {
  View,
  Text,
  TextInput,
  Pressable,
  ScrollView,
  StyleSheet,
} from 'react-native';
import { Plus, X } from 'lucide-react-native';
import {
  CartoonButton,
  CartoonBadge,
  CartoonCornerGloss,
  CARTOON_COLORS,
  CARTOON_FONTS,
} from '../cartoon/CartoonUI';

const SUGGESTED_TAGS = [
  'komik',
  'yazılımcı',
  'kedi',
  'hamster',
  'sınav',
  'pazartesi',
];

interface AddMemeTagsSectionProps {
  addedTags: string[];
  tagInput: string;
  onChangeTagInput: (val: string) => void;
  onAddTagFromInput: () => void;
  onRemoveTag: (tag: string) => void;
  onAppendTag: (tag: string) => void;
}

export const AddMemeTagsSection: React.FC<AddMemeTagsSectionProps> = ({
  addedTags,
  tagInput,
  onChangeTagInput,
  onAddTagFromInput,
  onRemoveTag,
  onAppendTag,
}) => {
  return (
    <View style={styles.sectionBlock}>
      <Text style={styles.fieldLabel}>Etiketler * (En az 1 etiket)</Text>

      {/* Added Tags shown directly under the "Etiketler" heading */}
      {addedTags.length > 0 ? (
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          style={styles.addedTagsScroll}
          contentContainerStyle={styles.addedTagsContainer}
        >
          {addedTags.map((tag, idx) => (
            <View key={tag + '-' + idx} style={styles.addedTagChipWrapper}>
              <View style={styles.addedTagChipShadow} />
              <View
                style={[
                  styles.addedTagChipFace,
                  {
                    backgroundColor:
                      idx % 3 === 0
                        ? CARTOON_COLORS.pastelYellow
                        : idx % 3 === 1
                        ? CARTOON_COLORS.pastelGreen
                        : CARTOON_COLORS.pastelBlue,
                  },
                ]}
              >
                <CartoonCornerGloss size="xs" top={2} left={3} />
                <Text style={styles.addedTagChipText} numberOfLines={1}>#{tag}</Text>
                <Pressable
                  onPress={() => onRemoveTag(tag)}
                  hitSlop={6}
                  style={styles.removeTagBtn}
                >
                  <X size={13} color="#000000" strokeWidth={3} />
                </Pressable>
              </View>
            </View>
          ))}
        </ScrollView>
      ) : (
        <Text style={styles.emptyTagsHint}>
          Henüz etiket eklenmedi. Aşağıdan yazıp &quot;Ekle&quot; butonuna basın:
        </Text>
      )}

      {/* Tag Input Row */}
      <View style={styles.tagInputRow}>
        <View style={[styles.inputBoxWrapper, styles.tagInputFlex]}>
          <View style={styles.inputShadow} pointerEvents="none" />
          <View style={styles.tagInputSurface}>
            <CartoonCornerGloss size="sm" top={2.5} left={4} />
            <Text style={styles.autoHashPrefix}>#</Text>
            <TextInput
              style={styles.tagFieldInput}
              placeholder="etiket yazın (örn: komik)"
              placeholderTextColor="#888888"
              value={tagInput}
              onChangeText={(val) => onChangeTagInput(val.replace(/^#+/, ''))}
              returnKeyType="done"
              onSubmitEditing={onAddTagFromInput}
              autoCapitalize="none"
              multiline={false}
              numberOfLines={1}
            />
          </View>
        </View>

        <CartoonButton
          label="Ekle"
          onPress={onAddTagFromInput}
          bgColor={CARTOON_COLORS.yellow}
          icon={<Plus size={18} color="#000000" strokeWidth={3} />}
          borderRadius={18}
          shadowSize={4}
          style={styles.addTagBtn}
        />
      </View>

      {/* Quick Suggested Tags */}
      <Text style={styles.suggestedLabel}>Hızlı ekle:</Text>
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        style={styles.suggestedTagsScroll}
        contentContainerStyle={styles.suggestedTagsRow}
      >
        {SUGGESTED_TAGS.map((tag, idx) => (
          <CartoonBadge
            key={tag}
            tag={tag}
            index={idx}
            onPress={() => onAppendTag(tag)}
          />
        ))}
      </ScrollView>
    </View>
  );
};

const styles = StyleSheet.create({
  sectionBlock: {
    width: '100%',
    maxWidth: 360,
    marginBottom: 14,
  },
  fieldLabel: {
    ...CARTOON_FONTS.extraBold,
    fontSize: 15,
    color: '#000000',
    marginBottom: 8,
    paddingHorizontal: 2,
  },
  addedTagsScroll: {
    width: '100%',
    maxHeight: 48,
    flexGrow: 0,
    marginBottom: 12,
  },
  addedTagsContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: 2,
    paddingVertical: 4,
  },
  addedTagChipWrapper: {
    position: 'relative',
    marginBottom: 2,
  },
  addedTagChipShadow: {
    position: 'absolute',
    top: 3,
    left: 3,
    width: '100%',
    height: '100%',
    borderRadius: 16,
    backgroundColor: '#000000',
    zIndex: 1,
  },
  addedTagChipFace: {
    position: 'relative',
    zIndex: 2,
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 2.5,
    borderColor: '#000000',
    borderRadius: 16,
    paddingLeft: 12,
    paddingRight: 8,
    paddingVertical: 5,
    gap: 6,
  },
  addedTagChipText: {
    ...CARTOON_FONTS.extraBold,
    fontSize: 14,
    color: '#000000',
  },
  removeTagBtn: {
    width: 20,
    height: 20,
    borderRadius: 10,
    backgroundColor: 'rgba(255,255,255,0.75)',
    borderWidth: 1.5,
    borderColor: '#000000',
    alignItems: 'center',
    justifyContent: 'center',
  },
  emptyTagsHint: {
    ...CARTOON_FONTS.semiBold,
    fontSize: 13,
    color: '#64748B',
    marginBottom: 10,
    paddingHorizontal: 2,
  },
  tagInputRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    width: '100%',
  },
  tagInputFlex: {
    flex: 1,
    marginBottom: 0,
  },
  inputBoxWrapper: {
    position: 'relative',
    marginBottom: 4,
  },
  inputShadow: {
    position: 'absolute',
    top: 4,
    left: 4,
    right: -4,
    bottom: -4,
    borderRadius: 18,
    backgroundColor: '#000000',
    zIndex: 1,
  },
  tagInputSurface: {
    position: 'relative',
    zIndex: 2,
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    borderWidth: 2.5,
    borderColor: '#000000',
    borderRadius: 18,
    paddingHorizontal: 12,
    height: 50,
  },
  autoHashPrefix: {
    ...CARTOON_FONTS.extraBold,
    fontSize: 18,
    color: '#8B5CF6',
    marginRight: 4,
  },
  tagFieldInput: {
    flex: 1,
    ...CARTOON_FONTS.semiBold,
    backgroundColor: '#FFFFFF',
    fontSize: 15,
    color: '#000000',
    paddingVertical: 6,
  },
  addTagBtn: {
    height: 50,
    justifyContent: 'center',
  },
  suggestedLabel: {
    ...CARTOON_FONTS.bold,
    fontSize: 13,
    color: '#475569',
    marginTop: 12,
    marginBottom: 4,
    paddingHorizontal: 2,
  },
  suggestedTagsScroll: {
    width: '100%',
    flexGrow: 0,
    marginTop: 2,
  },
  suggestedTagsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 2,
    paddingVertical: 4,
  },
});
