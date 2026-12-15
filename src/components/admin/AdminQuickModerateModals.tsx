import React, { useEffect, useState } from 'react';
import {
  View,
  Text,
  TextInput,
  Pressable,
  ScrollView,
  Modal,
  StyleSheet,
  KeyboardAvoidingView,
  Platform,
  Alert,
} from 'react-native';
import { Check, Pencil, Plus, Trash2, X } from 'lucide-react-native';
import {
  CartoonButton,
  CartoonCornerGloss,
  CARTOON_COLORS,
  CARTOON_FONTS,
} from '../cartoon/CartoonUI';
import { MemeItem } from '../../types/meme';
import { adminApi } from '../../services/api';

export const ADMIN_DELETE_REASONS = [
  'Uygunsuz / Müstehcen İçerik',
  'Telif Hakkı İhlali',
  'Spam / Tekrar İçerik',
  'Nefret Söylemi / Hakaret',
  'Alakasız / Kalitesiz İçerik',
  'Diğer',
] as const;

interface AdminQuickModerateModalsProps {
  editTarget: MemeItem | null;
  deleteTarget: MemeItem | null;
  insetTop: number;
  insetBottom: number;
  onCloseEdit: () => void;
  onCloseDelete: () => void;
  onMemeUpdated: (memeId: string, updated: { title: string; tags: string[] }) => void;
  onMemeDeleted: (memeId: string) => void;
}

export const AdminQuickModerateModals: React.FC<AdminQuickModerateModalsProps> = ({
  editTarget,
  deleteTarget,
  insetTop,
  insetBottom,
  onCloseEdit,
  onCloseDelete,
  onMemeUpdated,
  onMemeDeleted,
}) => {
  // Edit state
  const [editTitle, setEditTitle] = useState('');
  const [editTags, setEditTags] = useState<string[]>([]);
  const [tagInput, setTagInput] = useState('');
  const [editError, setEditError] = useState<string | null>(null);
  const [isSavingEdit, setIsSavingEdit] = useState(false);

  // Delete state
  const [selectedReason, setSelectedReason] = useState('');
  const [deleteNote, setDeleteNote] = useState('');
  const [deleteError, setDeleteError] = useState<string | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);

  useEffect(() => {
    if (!editTarget) return;
    setEditTitle(editTarget.title || '');
    setEditTags(Array.isArray(editTarget.tags) ? [...editTarget.tags] : []);
    setTagInput('');
    setEditError(null);

    let cancelled = false;
    const targetId = editTarget.id;
    adminApi.acquireMemeLock(targetId, 'düzenleme').catch((err: any) => {
      if (!cancelled) {
        const msg = err?.message || 'Bu meme şu anda başka bir yönetici tarafından işleniyor.';
        if (Platform.OS === 'web' && typeof window !== 'undefined') {
          window.alert(msg);
        } else {
          Alert.alert('Meme Kilitli 🔒', msg);
        }
        onCloseEdit();
      }
    });

    const intervalId = setInterval(() => {
      adminApi.acquireMemeLock(targetId, 'düzenleme').catch(() => {});
    }, 30_000);

    return () => {
      cancelled = true;
      clearInterval(intervalId);
      adminApi.releaseMemeLock(targetId).catch(() => {});
    };
  }, [editTarget, onCloseEdit]);

  useEffect(() => {
    if (!deleteTarget) return;
    setSelectedReason('');
    setDeleteNote('');
    setDeleteError(null);

    let cancelled = false;
    const targetId = deleteTarget.id;
    adminApi.acquireMemeLock(targetId, 'silme').catch((err: any) => {
      if (!cancelled) {
        const msg = err?.message || 'Bu meme şu anda başka bir yönetici tarafından işleniyor.';
        if (Platform.OS === 'web' && typeof window !== 'undefined') {
          window.alert(msg);
        } else {
          Alert.alert('Meme Kilitli 🔒', msg);
        }
        onCloseDelete();
      }
    });

    const intervalId = setInterval(() => {
      adminApi.acquireMemeLock(targetId, 'silme').catch(() => {});
    }, 30_000);

    return () => {
      cancelled = true;
      clearInterval(intervalId);
      adminApi.releaseMemeLock(targetId).catch(() => {});
    };
  }, [deleteTarget, onCloseDelete]);

  const handleAddTag = () => {
    const parts = tagInput
      .split(',')
      .map((p) => p.replace(/^#+/, '').trim().toLowerCase())
      .filter(Boolean);
    if (parts.length === 0) return;

    setEditTags((prev) => {
      const next = [...prev];
      for (const p of parts) {
        if (!next.some((t) => t.toLowerCase() === p)) {
          next.push(p);
        }
      }
      return next;
    });
    setTagInput('');
    setEditError(null);
  };

  const handleSaveEdit = async () => {
    if (isSavingEdit || !editTarget) return;
    const cleanTitle = editTitle.trim();
    if (!cleanTitle) {
      setEditError('Meme başlığı boş bırakılamaz.');
      return;
    }

    const pendingTag = tagInput.replace(/^#+/, '').trim().toLowerCase();
    const finalTags = [...editTags];
    if (pendingTag && !finalTags.some((t) => t.toLowerCase() === pendingTag)) {
      finalTags.push(pendingTag);
    }
    if (finalTags.length === 0) {
      setEditError('En az bir etiket bulunmalıdır.');
      return;
    }

    setIsSavingEdit(true);
    setEditError(null);
    try {
      await adminApi.updateMeme(editTarget.id, {
        title: cleanTitle,
        tags: finalTags,
      });
      onMemeUpdated(editTarget.id, { title: cleanTitle, tags: finalTags });
      onCloseEdit();
      Alert.alert(
        'Güncellendi ✏️',
        'Meme başlığı ve etiketleri güncellendi, işlem admin geçmişine kaydedildi.'
      );
    } catch (err: any) {
      setEditError(err?.message || 'Meme güncellenemedi.');
    } finally {
      setIsSavingEdit(false);
    }
  };

  const handleConfirmDelete = async () => {
    if (isDeleting || !deleteTarget) return;
    if (!selectedReason.trim()) {
      setDeleteError('Lütfen bir silme sebebi seçin.');
      return;
    }

    setIsDeleting(true);
    setDeleteError(null);
    try {
      await adminApi.deleteMeme(
        deleteTarget.id,
        selectedReason.trim(),
        deleteNote.trim() || undefined
      );
      const deletedId = deleteTarget.id;
      onCloseDelete();
      onMemeDeleted(deletedId);
      Alert.alert(
        'Meme Silindi 🗑️',
        'Meme yayından kaldırıldı ve silme sebebiyle admin geçmişine kaydedildi.'
      );
    } catch (err: any) {
      setDeleteError(err?.message || 'Meme silinemedi.');
    } finally {
      setIsDeleting(false);
    }
  };

  const modalSafePadding = {
    paddingTop: Math.max(insetTop + 12, 20),
    paddingBottom: Math.max(insetBottom + 12, 20),
  };

  return (
    <>
      {/* Admin Edit Meme Modal */}
      <Modal
        visible={Boolean(editTarget)}
        transparent
        statusBarTranslucent
        animationType="fade"
        onRequestClose={onCloseEdit}
      >
        <KeyboardAvoidingView
          behavior={Platform.OS === 'ios' ? 'padding' : undefined}
          style={[styles.overlay, modalSafePadding]}
        >
          <Pressable style={StyleSheet.absoluteFill} onPress={onCloseEdit} />
          <View style={styles.cardWrapper}>
            <View style={styles.cardShadow} pointerEvents="none" />
            <View style={styles.cardBody}>
              <CartoonCornerGloss size="md" top={4} left={6} />

              <View style={styles.headerRow}>
                <View style={styles.headerLeft}>
                  <View style={[styles.headerBadge, { backgroundColor: CARTOON_COLORS.yellow }]}>
                    <Pencil size={15} color="#000000" strokeWidth={2.8} />
                  </View>
                  <Text style={styles.headerTitle} numberOfLines={1}>
                    Meme Düzenle
                  </Text>
                </View>
                <Pressable onPress={onCloseEdit} style={styles.closeBtn}>
                  <X size={18} color="#000000" strokeWidth={3} />
                </Pressable>
              </View>

              <ScrollView
                style={{ maxHeight: 360 }}
                showsVerticalScrollIndicator={false}
                keyboardShouldPersistTaps="handled"
              >
                <Text style={styles.fieldLabel}>Meme Başlığı *</Text>
                <TextInput
                  value={editTitle}
                  onChangeText={(val) => {
                    setEditTitle(val);
                    setEditError(null);
                  }}
                  placeholder="Meme başlığı"
                  placeholderTextColor="#94A3B8"
                  style={styles.textInput}
                  maxLength={200}
                />

                <Text style={styles.fieldLabel}>Etiket Ekle</Text>
                <View style={styles.tagInputRow}>
                  <TextInput
                    value={tagInput}
                    onChangeText={(val) => {
                      setTagInput(val);
                      setEditError(null);
                    }}
                    onSubmitEditing={handleAddTag}
                    placeholder="#etiket yazıp + basın"
                    placeholderTextColor="#94A3B8"
                    style={[styles.textInput, { flex: 1 }]}
                    autoCapitalize="none"
                    multiline={false}
                    numberOfLines={1}
                  />
                  <Pressable onPress={handleAddTag} style={styles.addTagBtn}>
                    <Plus size={18} color="#000000" strokeWidth={3} />
                  </Pressable>
                </View>

                <Text style={styles.fieldLabel}>Mevcut Etiketler ({editTags.length})</Text>
                <ScrollView
                  horizontal
                  showsHorizontalScrollIndicator={false}
                  style={styles.tagsScroll}
                  contentContainerStyle={styles.tagsScrollContent}
                >
                  {editTags.map((tag) => (
                    <Pressable
                      key={`adm-edit-${tag}`}
                      onPress={() => setEditTags((prev) => prev.filter((t) => t !== tag))}
                      style={styles.tagChip}
                    >
                      <Text style={styles.tagChipText} numberOfLines={1}>
                        #{tag}
                      </Text>
                      <X size={12} color="#000000" strokeWidth={3} />
                    </Pressable>
                  ))}
                </ScrollView>

                {editError ? <Text style={styles.errorText}>{editError}</Text> : null}
              </ScrollView>

              <View style={styles.actionsRow}>
                <CartoonButton
                  label={isSavingEdit ? 'Kaydediliyor...' : 'Değişiklikleri Kaydet ✅'}
                  bgColor={CARTOON_COLORS.green}
                  onPress={handleSaveEdit}
                  style={{ width: '100%' }}
                  faceStyle={{ width: '100%', paddingVertical: 11 }}
                />
              </View>
            </View>
          </View>
        </KeyboardAvoidingView>
      </Modal>

      {/* Admin Delete Meme Modal (Mandatory Reason) */}
      <Modal
        visible={Boolean(deleteTarget)}
        transparent
        statusBarTranslucent
        animationType="fade"
        onRequestClose={onCloseDelete}
      >
        <KeyboardAvoidingView
          behavior={Platform.OS === 'ios' ? 'padding' : undefined}
          style={[styles.overlay, modalSafePadding]}
        >
          <Pressable style={StyleSheet.absoluteFill} onPress={onCloseDelete} />
          <View style={styles.cardWrapper}>
            <View style={styles.cardShadow} pointerEvents="none" />
            <View style={styles.cardBody}>
              <CartoonCornerGloss size="md" top={4} left={6} />

              <View style={styles.headerRow}>
                <View style={styles.headerLeft}>
                  <View style={[styles.headerBadge, { backgroundColor: '#EF4444' }]}>
                    <Trash2 size={15} color="#FFFFFF" strokeWidth={2.8} />
                  </View>
                  <Text style={styles.headerTitle} numberOfLines={1}>
                    Meme Sil
                  </Text>
                </View>
                <Pressable onPress={onCloseDelete} style={styles.closeBtn}>
                  <X size={18} color="#000000" strokeWidth={3} />
                </Pressable>
              </View>

              {deleteTarget ? (
                <Text style={styles.targetTitle} numberOfLines={2}>
                  &ldquo;{deleteTarget.title}&rdquo;
                </Text>
              ) : null}

              <ScrollView
                style={{ maxHeight: 330 }}
                showsVerticalScrollIndicator={false}
                keyboardShouldPersistTaps="handled"
              >
                <Text style={styles.fieldLabel}>Silme Sebebi Seçin (Zorunlu) *</Text>
                <View style={styles.reasonsList}>
                  {ADMIN_DELETE_REASONS.map((reason) => {
                    const isSelected = selectedReason === reason;
                    return (
                      <Pressable
                        key={reason}
                        onPress={() => {
                          setSelectedReason(reason);
                          setDeleteError(null);
                        }}
                        style={[
                          styles.reasonItem,
                          isSelected && styles.reasonItemActive,
                        ]}
                      >
                        <Text
                          style={[
                            styles.reasonText,
                            isSelected && styles.reasonTextActive,
                          ]}
                        >
                          {reason}
                        </Text>
                        {isSelected ? (
                          <Check size={16} color="#000000" strokeWidth={3} />
                        ) : null}
                      </Pressable>
                    );
                  })}
                </View>

                <Text style={styles.fieldLabel}>Ek Not (İsteğe bağlı)</Text>
                <TextInput
                  value={deleteNote}
                  onChangeText={setDeleteNote}
                  placeholder={
                    selectedReason === 'Diğer'
                      ? 'Kullanıcı bildiriminde ve geçmişte görünecek açıklama...'
                      : 'Yönetici geçmişinde görünecek ek açıklama...'
                  }
                  placeholderTextColor="#94A3B8"
                  style={[styles.textInput, { minHeight: 58, textAlignVertical: 'top' }]}
                  multiline
                  maxLength={300}
                />

                {deleteError ? <Text style={styles.errorText}>{deleteError}</Text> : null}
              </ScrollView>

              <View style={styles.actionsRow}>
                <CartoonButton
                  label={isDeleting ? 'Siliniyor...' : 'Sebebi Onayla ve Sil 🗑️'}
                  bgColor="#F87171"
                  onPress={handleConfirmDelete}
                  style={{ width: '100%' }}
                  faceStyle={{ width: '100%', paddingVertical: 11 }}
                />
              </View>
            </View>
          </View>
        </KeyboardAvoidingView>
      </Modal>
    </>
  );
};

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.65)',
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 14,
  },
  cardWrapper: {
    width: '100%',
    maxWidth: 380,
    position: 'relative',
  },
  cardShadow: {
    position: 'absolute',
    top: 5,
    left: 4,
    right: -4,
    bottom: -5,
    backgroundColor: '#000000',
    borderRadius: 22,
  },
  cardBody: {
    backgroundColor: '#FFFDF7',
    borderWidth: 3,
    borderColor: '#000000',
    borderRadius: 22,
    padding: 16,
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 8,
  },
  headerLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    flex: 1,
    marginRight: 8,
  },
  headerBadge: {
    width: 30,
    height: 30,
    borderRadius: 15,
    borderWidth: 2,
    borderColor: '#000000',
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerTitle: {
    ...CARTOON_FONTS.extraBold,
    fontSize: 17,
    color: '#000000',
    flexShrink: 1,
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
  targetTitle: {
    ...CARTOON_FONTS.bold,
    fontSize: 13,
    color: '#475569',
    marginBottom: 6,
  },
  fieldLabel: {
    ...CARTOON_FONTS.extraBold,
    fontSize: 12,
    color: '#000000',
    marginTop: 10,
    marginBottom: 4,
  },
  textInput: {
    backgroundColor: '#FFFFFF',
    borderWidth: 2,
    borderColor: '#000000',
    borderRadius: 12,
    paddingHorizontal: 11,
    paddingVertical: 8,
    ...CARTOON_FONTS.bold,
    fontSize: 13,
    color: '#000000',
  },
  tagInputRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  addTagBtn: {
    width: 38,
    height: 38,
    borderRadius: 12,
    backgroundColor: CARTOON_COLORS.yellow,
    borderWidth: 2,
    borderColor: '#000000',
    alignItems: 'center',
    justifyContent: 'center',
  },
  tagsScroll: {
    width: '100%',
    maxHeight: 46,
    flexGrow: 0,
    marginTop: 2,
  },
  tagsScrollContent: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingRight: 8,
  },
  tagChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: CARTOON_COLORS.pastelYellow,
    borderWidth: 1.8,
    borderColor: '#000000',
    borderRadius: 12,
    paddingHorizontal: 9,
    paddingVertical: 4,
  },
  tagChipText: {
    ...CARTOON_FONTS.bold,
    fontSize: 12,
    color: '#000000',
  },
  reasonsList: {
    gap: 6,
    marginTop: 2,
  },
  reasonItem: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: '#FFFFFF',
    borderWidth: 2,
    borderColor: '#CBD5E1',
    borderRadius: 12,
    paddingHorizontal: 12,
    paddingVertical: 9,
  },
  reasonItemActive: {
    backgroundColor: CARTOON_COLORS.pastelYellow,
    borderColor: '#000000',
  },
  reasonText: {
    ...CARTOON_FONTS.bold,
    fontSize: 13,
    color: '#334155',
    flex: 1,
    marginRight: 8,
  },
  reasonTextActive: {
    color: '#000000',
    ...CARTOON_FONTS.extraBold,
  },
  errorText: {
    ...CARTOON_FONTS.bold,
    fontSize: 12,
    color: '#DC2626',
    marginTop: 8,
  },
  actionsRow: {
    marginTop: 14,
    width: '100%',
  },
});
