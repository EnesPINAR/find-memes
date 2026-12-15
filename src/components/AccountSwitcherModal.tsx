import React from 'react';
import {
  ActivityIndicator,
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
  useWindowDimensions,
} from 'react-native';
import { Check, Plus, Trash2, X } from 'lucide-react-native';
import {
  CARTOON_COLORS,
  CARTOON_FONTS,
  CartoonButton,
  CartoonCard,
} from './cartoon/CartoonUI';
import { SavedAccountMeta } from '../services/accountSwitcherStore';

interface AccountSwitcherModalProps {
  visible: boolean;
  accounts: SavedAccountMeta[];
  currentUserId: string | null;
  switchingAccountId: string | null;
  onClose: () => void;
  onSelectAccount: (account: SavedAccountMeta) => void;
  onRemoveAccount: (account: SavedAccountMeta) => void;
  onAddAccount: () => void;
}

export const AccountSwitcherModal: React.FC<AccountSwitcherModalProps> = ({
  visible,
  accounts,
  currentUserId,
  switchingAccountId,
  onClose,
  onSelectAccount,
  onRemoveAccount,
  onAddAccount,
}) => {
  const { width: windowWidth, height: windowHeight } = useWindowDimensions();
  const isNarrow = windowWidth < 360;

  if (!visible) return null;

  return (
    <Modal
      visible={visible}
      transparent
      statusBarTranslucent
      animationType="fade"
      onRequestClose={onClose}
    >
      <View style={styles.backdrop}>
        <Pressable
          style={StyleSheet.absoluteFill}
          onPress={() => {
            if (!switchingAccountId) onClose();
          }}
        />
        <View style={styles.shell}>
          <CartoonCard
            borderRadius={24}
            shadowOffset={6}
            bgColor="#FFFFFF"
            showGloss={false}
            contentStyle={[styles.cardInner, isNarrow && styles.cardInnerNarrow]}
          >
            <View style={styles.headerRow}>
              <View style={{ flex: 1 }}>
                <Text style={styles.title}>Hesap Değiştir</Text>
                <Text style={styles.subtitle}>
                  Bu cihazda daha önce giriş yaptığın hesaplar arasında hızlıca geçiş yap.
                </Text>
              </View>
              <Pressable
                onPress={onClose}
                disabled={Boolean(switchingAccountId)}
                style={styles.closeBtn}
                hitSlop={8}
                accessibilityLabel="Kapat"
              >
                <X size={17} color="#000000" strokeWidth={2.8} />
              </Pressable>
            </View>

            <ScrollView
              style={[styles.listScroll, { maxHeight: Math.min(310, windowHeight * 0.44) }]}
              contentContainerStyle={styles.listContent}
              showsVerticalScrollIndicator={false}
            >
              {accounts.length === 0 ? (
                <View style={styles.emptyBox}>
                  <Text style={styles.emptyText}>
                    Henüz kayıtlı hesap yok. Aşağıdan yeni hesap ekleyebilirsin.
                  </Text>
                </View>
              ) : (
                accounts.map((account) => {
                  const isActive = account.id === currentUserId;
                  const isSwitching = switchingAccountId === account.id;
                  const cleanRole = (account.role || '').toUpperCase();
                  const isCeo = cleanRole === 'CEO';
                  const isMod = cleanRole === 'ADMIN';

                  return (
                    <View key={account.id} style={styles.accountRowWrap}>
                      <Pressable
                        disabled={isActive || Boolean(switchingAccountId)}
                        onPress={() => onSelectAccount(account)}
                        style={({ pressed }) => [
                          styles.accountRow,
                          isActive && styles.accountRowActive,
                          pressed && !isActive && styles.accountRowPressed,
                        ]}
                      >
                        <View
                          style={[
                            styles.avatarCircle,
                            { backgroundColor: account.avatarBg || CARTOON_COLORS.yellow },
                          ]}
                        >
                          <Text style={styles.avatarEmoji}>
                            {account.avatarEmoji || '🐹'}
                          </Text>
                        </View>

                        <View style={styles.infoCol}>
                          <View style={styles.usernameRow}>
                            <Text style={styles.usernameText} numberOfLines={1}>
                              @{account.username}
                            </Text>
                            {isCeo ? (
                              <View style={[styles.rolePill, styles.rolePillCeo]}>
                                <Text style={styles.rolePillText}>CEO</Text>
                              </View>
                            ) : isMod ? (
                              <View style={[styles.rolePill, styles.rolePillMod]}>
                                <Text style={styles.rolePillText}>MOD</Text>
                              </View>
                            ) : null}
                          </View>
                          <Text style={styles.fullNameText} numberOfLines={1}>
                            {account.fullName || account.username}
                          </Text>
                        </View>

                        {isSwitching ? (
                          <ActivityIndicator size="small" color="#000000" />
                        ) : isActive ? (
                          <View style={styles.activePill}>
                            <Check size={12} color="#000000" strokeWidth={3} />
                            <Text style={styles.activePillText}>Aktif</Text>
                          </View>
                        ) : (
                          <Pressable
                            onPress={() => onRemoveAccount(account)}
                            disabled={Boolean(switchingAccountId)}
                            hitSlop={8}
                            style={styles.removeBtn}
                            accessibilityLabel={`@${account.username} hesabını listeden kaldır`}
                          >
                            <Trash2 size={15} color="#B91C1C" strokeWidth={2.4} />
                          </Pressable>
                        )}
                      </Pressable>
                    </View>
                  );
                })
              )}
            </ScrollView>

            <CartoonButton
              label="Yeni Hesap Ekle"
              onPress={() => {
                if (!switchingAccountId) onAddAccount();
              }}
              bgColor={CARTOON_COLORS.yellow}
              textColor="#000000"
              icon={<Plus size={16} color="#000000" strokeWidth={3} />}
              borderRadius={16}
              shadowSize={3.5}
              style={styles.addBtn}
              faceStyle={styles.addBtnFace}
              textStyle={styles.addBtnText}
            />
          </CartoonCard>
        </View>
      </View>
    </Modal>
  );
};

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(15, 23, 42, 0.68)',
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 16,
  },
  shell: {
    width: '100%',
    maxWidth: 360,
  },
  cardInner: {
    padding: 16,
  },
  cardInnerNarrow: {
    padding: 13,
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    gap: 10,
    marginBottom: 12,
  },
  title: {
    ...CARTOON_FONTS.extraBold,
    fontSize: 18,
    color: '#000000',
  },
  subtitle: {
    ...CARTOON_FONTS.semiBold,
    fontSize: 12,
    lineHeight: 16,
    color: '#64748B',
    marginTop: 2,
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
    flexShrink: 0,
  },
  listScroll: {
    width: '100%',
    marginBottom: 12,
  },
  listContent: {
    gap: 8,
    paddingBottom: 2,
  },
  emptyBox: {
    backgroundColor: '#F8FAFC',
    borderWidth: 2,
    borderColor: '#E2E8F0',
    borderRadius: 16,
    padding: 14,
    alignItems: 'center',
  },
  emptyText: {
    ...CARTOON_FONTS.semiBold,
    fontSize: 12.5,
    color: '#475569',
    textAlign: 'center',
  },
  accountRowWrap: {
    width: '100%',
  },
  accountRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    backgroundColor: '#FFFFFF',
    borderWidth: 2.5,
    borderColor: '#000000',
    borderRadius: 16,
    paddingHorizontal: 10,
    paddingVertical: 9,
  },
  accountRowActive: {
    backgroundColor: '#FEF9C3',
  },
  accountRowPressed: {
    backgroundColor: '#F1F5F9',
  },
  avatarCircle: {
    width: 40,
    height: 40,
    borderRadius: 20,
    borderWidth: 2,
    borderColor: '#000000',
    alignItems: 'center',
    justifyContent: 'center',
    flexShrink: 0,
  },
  avatarEmoji: {
    fontSize: 20,
  },
  infoCol: {
    flex: 1,
    minWidth: 0,
  },
  usernameRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  usernameText: {
    ...CARTOON_FONTS.extraBold,
    fontSize: 13.5,
    color: '#000000',
    flexShrink: 1,
  },
  rolePill: {
    borderWidth: 1.5,
    borderColor: '#000000',
    borderRadius: 999,
    paddingHorizontal: 6,
    paddingVertical: 1,
  },
  rolePillCeo: {
    backgroundColor: CARTOON_COLORS.yellow,
  },
  rolePillMod: {
    backgroundColor: CARTOON_COLORS.orange,
  },
  rolePillText: {
    ...CARTOON_FONTS.extraBold,
    fontSize: 9.5,
    color: '#000000',
  },
  fullNameText: {
    ...CARTOON_FONTS.semiBold,
    fontSize: 11.5,
    color: '#475569',
    marginTop: 1,
  },
  activePill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
    backgroundColor: CARTOON_COLORS.green,
    borderWidth: 2,
    borderColor: '#000000',
    borderRadius: 999,
    paddingHorizontal: 8,
    paddingVertical: 3,
    flexShrink: 0,
  },
  activePillText: {
    ...CARTOON_FONTS.extraBold,
    fontSize: 11,
    color: '#000000',
  },
  removeBtn: {
    width: 30,
    height: 30,
    borderRadius: 15,
    backgroundColor: '#FEE2E2',
    borderWidth: 1.5,
    borderColor: '#000000',
    alignItems: 'center',
    justifyContent: 'center',
    flexShrink: 0,
  },
  addBtn: {
    width: '100%',
    alignSelf: 'stretch',
  },
  addBtnFace: {
    width: '100%',
    paddingVertical: 10,
    justifyContent: 'center',
  },
  addBtnText: {
    fontSize: 14,
  },
});
