import React, { useEffect, useState, useCallback } from 'react';
import {
  View,
  Text,
  Pressable,
  Modal,
  StyleSheet,
  ScrollView,
  Switch,
  ActivityIndicator,
  Alert,
} from 'react-native';
import { Crown, ShieldCheck, X } from 'lucide-react-native';
import {
  CartoonCard,
  CARTOON_COLORS,
  CARTOON_FONTS,
} from '../cartoon/CartoonUI';
import {
  adminApi,
  AdminAccountSummary,
  AdminPermissions,
} from '../../services/api';

const PERMISSION_LABELS: {
  key: keyof AdminPermissions;
  label: string;
}[] = [
  { key: 'manageUploads', label: 'Meme Ekleme Onayı' },
  { key: 'manageDeletes', label: 'Meme Silme Talepleri' },
  { key: 'manageTags', label: 'Etiket Önerileri' },
  { key: 'manageReports', label: 'Rapor Yönetimi' },
];

interface CeoManageAdminsModalProps {
  visible: boolean;
  onClose: () => void;
}

export const CeoManageAdminsModal: React.FC<CeoManageAdminsModalProps> = ({
  visible,
  onClose,
}) => {
  const [accounts, setAccounts] = useState<AdminAccountSummary[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [updatingKey, setUpdatingKey] = useState<string | null>(null);

  const loadAccounts = useCallback(async () => {
    setIsLoading(true);
    try {
      const list = await adminApi.getAdminAccounts();
      setAccounts(list || []);
    } catch (err: any) {
      Alert.alert('Hata', err?.message || 'Yönetici hesapları yüklenemedi.');
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    if (visible) {
      loadAccounts();
    }
  }, [visible, loadAccounts]);

  const handleTogglePermission = async (
    account: AdminAccountSummary,
    key: keyof AdminPermissions,
    nextValue: boolean,
  ) => {
    const prevPerms = { ...account.adminPermissions };
    const nextPerms = { ...prevPerms, [key]: nextValue };

    setAccounts((prev) =>
      prev.map((a) =>
        a.id === account.id ? { ...a, adminPermissions: nextPerms } : a
      )
    );
    setUpdatingKey(`${account.id}:${key}`);

    try {
      const updated = await adminApi.updateAdminPermissions(account.id, {
        [key]: nextValue,
      });
      setAccounts((prev) =>
        prev.map((a) => (a.id === account.id ? updated : a))
      );
    } catch (err: any) {
      setAccounts((prev) =>
        prev.map((a) =>
          a.id === account.id ? { ...a, adminPermissions: prevPerms } : a
        )
      );
      Alert.alert('Güncellenemedi', err?.message || 'Yetki güncellenemedi.');
    } finally {
      setUpdatingKey(null);
    }
  };

  return (
    <Modal
      visible={visible}
      transparent
      animationType="slide"
      onRequestClose={onClose}
    >
      <View style={styles.modalOverlay}>
        <Pressable style={StyleSheet.absoluteFill} onPress={onClose} />
        <View style={styles.modalCardWrap}>
          <CartoonCard
            borderRadius={24}
            shadowOffset={5}
            bgColor="#FFFFFF"
            style={{ width: '100%' }}
            contentStyle={styles.modalCardInner}
          >
            <View style={styles.modalHeaderRow}>
              <View style={styles.modalHeaderTitleGroup}>
                <View style={styles.modalHeaderBadge}>
                  <ShieldCheck size={16} color="#000000" strokeWidth={2.8} />
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={styles.modalHeaderTitle}>Admin Yetkileri</Text>
                  <Text style={styles.modalHeaderSub}>
                    Admin hesaplarının yetkilerini aç/kapat
                  </Text>
                </View>
              </View>
              <Pressable onPress={onClose} style={styles.modalCloseBtn}>
                <X size={18} color="#000000" strokeWidth={3} />
              </Pressable>
            </View>

            {isLoading ? (
              <View style={styles.loadingBox}>
                <ActivityIndicator size="large" color={CARTOON_COLORS.orange} />
                <Text style={styles.loadingText}>Hesaplar yükleniyor...</Text>
              </View>
            ) : accounts.length === 0 ? (
              <Text style={styles.emptyText}>Yönetici hesabı bulunamadı.</Text>
            ) : (
              <ScrollView
                style={styles.listScroll}
                contentContainerStyle={styles.listContent}
                showsVerticalScrollIndicator={false}
              >
                {accounts.map((acc) => {
                  const isCeoAccount = acc.role === 'CEO';
                  return (
                    <View key={acc.id} style={styles.accountCard}>
                      <View style={styles.accountHeader}>
                        <View
                          style={[
                            styles.avatarBubble,
                            { backgroundColor: acc.avatarBg || CARTOON_COLORS.yellow },
                          ]}
                        >
                          <Text style={{ fontSize: 18 }}>
                            {acc.avatarEmoji || (isCeoAccount ? '👑' : '🛡️')}
                          </Text>
                        </View>
                        <View style={{ flex: 1 }}>
                          <Text style={styles.accountName} numberOfLines={1}>
                            {acc.fullName}
                          </Text>
                          <Text style={styles.accountHandle} numberOfLines={1}>
                            @{acc.username}
                          </Text>
                        </View>
                        <View
                          style={[
                            styles.rolePill,
                            isCeoAccount && { backgroundColor: CARTOON_COLORS.yellow },
                          ]}
                        >
                          {isCeoAccount && (
                            <Crown size={11} color="#000000" strokeWidth={2.8} />
                          )}
                          <Text
                            style={[
                              styles.rolePillText,
                              isCeoAccount && { color: '#000000' },
                            ]}
                          >
                            {isCeoAccount ? 'CEO' : 'ADMIN'}
                          </Text>
                        </View>
                      </View>

                      {isCeoAccount ? (
                        <Text style={styles.ceoNote}>
                          CEO hesabı tüm yetkilere sınırsız sahiptir.
                        </Text>
                      ) : (
                        <View style={styles.permList}>
                          {PERMISSION_LABELS.map((perm) => {
                            const value = Boolean(acc.adminPermissions?.[perm.key]);
                            const busy = updatingKey === `${acc.id}:${perm.key}`;
                            return (
                              <View key={perm.key} style={styles.permRow}>
                                <Text style={styles.permLabel}>{perm.label}</Text>
                                <Switch
                                  value={value}
                                  disabled={busy}
                                  onValueChange={(nextVal) =>
                                    handleTogglePermission(acc, perm.key, nextVal)
                                  }
                                  trackColor={{
                                    false: '#CBD5E1',
                                    true: CARTOON_COLORS.green,
                                  }}
                                  thumbColor="#FFFFFF"
                                />
                              </View>
                            );
                          })}
                        </View>
                      )}
                    </View>
                  );
                })}
              </ScrollView>
            )}
          </CartoonCard>
        </View>
      </View>
    </Modal>
  );
};

const styles = StyleSheet.create({
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.65)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 16,
  },
  modalCardWrap: {
    width: '100%',
    maxWidth: 380,
    maxHeight: '88%',
  },
  modalCardInner: {
    padding: 16,
  },
  modalHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 12,
  },
  modalHeaderTitleGroup: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    flex: 1,
  },
  modalHeaderBadge: {
    width: 34,
    height: 34,
    borderRadius: 17,
    backgroundColor: CARTOON_COLORS.cyan,
    borderWidth: 2,
    borderColor: '#000000',
    alignItems: 'center',
    justifyContent: 'center',
  },
  modalHeaderTitle: {
    fontSize: 16,
    ...CARTOON_FONTS.extraBold,
    color: '#000000',
  },
  modalHeaderSub: {
    fontSize: 11.5,
    ...CARTOON_FONTS.bold,
    color: '#64748B',
    marginTop: 1,
  },
  modalCloseBtn: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: '#F1F5F9',
    borderWidth: 1.5,
    borderColor: '#000000',
    alignItems: 'center',
    justifyContent: 'center',
  },
  loadingBox: {
    paddingVertical: 30,
    alignItems: 'center',
    gap: 8,
  },
  loadingText: {
    ...CARTOON_FONTS.semiBold,
    fontSize: 13,
    color: '#64748B',
  },
  emptyText: {
    ...CARTOON_FONTS.semiBold,
    fontSize: 13,
    color: '#64748B',
    textAlign: 'center',
    paddingVertical: 20,
  },
  listScroll: {
    maxHeight: 440,
  },
  listContent: {
    gap: 12,
    paddingBottom: 4,
  },
  accountCard: {
    backgroundColor: '#F8FAFC',
    borderWidth: 2,
    borderColor: '#000000',
    borderRadius: 16,
    padding: 12,
  },
  accountHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 8,
  },
  avatarBubble: {
    width: 36,
    height: 36,
    borderRadius: 18,
    borderWidth: 2,
    borderColor: '#000000',
    alignItems: 'center',
    justifyContent: 'center',
  },
  accountName: {
    ...CARTOON_FONTS.extraBold,
    fontSize: 14,
    color: '#000000',
  },
  accountHandle: {
    ...CARTOON_FONTS.semiBold,
    fontSize: 11.5,
    color: '#64748B',
  },
  rolePill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
    backgroundColor: '#DC2626',
    borderWidth: 1.5,
    borderColor: '#000000',
    borderRadius: 10,
    paddingHorizontal: 7,
    paddingVertical: 2,
  },
  rolePillText: {
    ...CARTOON_FONTS.extraBold,
    fontSize: 10,
    color: '#FFFFFF',
  },
  ceoNote: {
    ...CARTOON_FONTS.semiBold,
    fontSize: 12,
    color: '#475569',
    paddingTop: 4,
  },
  permList: {
    borderTopWidth: 1.5,
    borderTopColor: '#E2E8F0',
    paddingTop: 6,
    gap: 4,
  },
  permRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 2,
  },
  permLabel: {
    ...CARTOON_FONTS.bold,
    fontSize: 12.5,
    color: '#1E293B',
    flex: 1,
    marginRight: 8,
  },
});
