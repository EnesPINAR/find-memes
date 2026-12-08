import React, { useEffect, useState } from 'react';
import {
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { Ban, Bell, Check, Lock, LogOut, Mail, Settings, ShieldAlert, Trash2, X } from 'lucide-react-native';
import { CARTOON_COLORS, CARTOON_FONTS, CartoonButton } from '../cartoon/CartoonUI';
import { profileModalStyles } from './profileModalStyles';

interface ProfileSettingsModalProps {
  visible: boolean;
  modalSafePadding: { paddingTop: number };
  userNickname: string;
  userEmail?: string;
  emailAddress: string;
  onChangeEmail: (val: string) => void;
  currentPassword: string;
  onChangeCurrentPassword: (val: string) => void;
  newPassword: string;
  onChangeNewPassword: (val: string) => void;
  confirmNewPassword: string;
  onChangeConfirmNewPassword: (val: string) => void;
  passwordError: string | null;
  passwordMessage: string | null;
  onUpdatePassword: () => void;
  notificationsEnabled: boolean;
  onToggleNotifications: () => void;
  isAdmin: boolean;
  onLogout: () => void;
  onRequestDeleteAccount: () => void;
  onOpenBlockedUsers: () => void;
  onOpenSafety: () => void;
  onClose: () => void;
}

export const ProfileSettingsModal: React.FC<ProfileSettingsModalProps> = ({
  visible,
  modalSafePadding,
  userNickname,
  userEmail,
  emailAddress,
  onChangeEmail,
  currentPassword,
  onChangeCurrentPassword,
  newPassword,
  onChangeNewPassword,
  confirmNewPassword,
  onChangeConfirmNewPassword,
  passwordError,
  passwordMessage,
  onUpdatePassword,
  notificationsEnabled,
  onToggleNotifications,
  isAdmin,
  onLogout,
  onRequestDeleteAccount,
  onOpenBlockedUsers,
  onOpenSafety,
  onClose,
}) => {
  const [passwordModalVisible, setPasswordModalVisible] = useState(false);

  useEffect(() => {
    if (!visible) {
      setPasswordModalVisible(false);
    }
  }, [visible]);

  return (
    <>
    <Modal
      visible={visible && !passwordModalVisible}
      transparent
      statusBarTranslucent
      animationType="fade"
      onRequestClose={onClose}
    >
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        style={[profileModalStyles.reportOverlay, modalSafePadding]}
      >
        <Pressable style={StyleSheet.absoluteFill} onPress={onClose} />
        <View style={profileModalStyles.reportCardWrapper}>
          <View style={profileModalStyles.reportCardShadow} pointerEvents="none" />
          <View style={profileModalStyles.reportCardBody}>
            <View style={profileModalStyles.reportHeaderRow}>
              <View style={profileModalStyles.reportHeaderTitleGroup}>
                <View
                  style={[
                    profileModalStyles.reportBadgeIcon,
                    { backgroundColor: CARTOON_COLORS.cyan },
                  ]}
                >
                  <Settings size={16} color="#000000" strokeWidth={2.8} />
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={profileModalStyles.reportModalTitle}>Hesap Ayarları</Text>
                  <Text style={profileModalStyles.reportModalSubtitle}>@{userNickname}</Text>
                </View>
              </View>

              <Pressable onPress={onClose} style={profileModalStyles.reportCloseBtn}>
                <X size={18} color="#000000" strokeWidth={2.8} />
              </Pressable>
            </View>

            <ScrollView
              style={profileModalStyles.reportScrollArea}
              contentContainerStyle={profileModalStyles.reportScrollContent}
              showsVerticalScrollIndicator={false}
              keyboardShouldPersistTaps="handled"
            >
              {/* E-posta Bilgisi */}
              <View style={styles.settingsSectionHeader}>
                <Mail size={15} color="#000000" strokeWidth={2.8} />
                <Text style={profileModalStyles.reportSectionLabel}>E-posta Adresi</Text>
              </View>
              <View style={profileModalStyles.editFieldBox}>
                <TextInput
                  value={emailAddress}
                  onChangeText={onChangeEmail}
                  placeholder={userEmail || 'ornek@eposta.com'}
                  keyboardType="email-address"
                  autoCapitalize="none"
                  placeholderTextColor="#777777"
                  style={profileModalStyles.editFieldInput}
                />
              </View>

              {/* Bildirim Ayarı */}
              <Pressable
                onPress={onToggleNotifications}
                style={profileModalStyles.notificationToggleRow}
              >
                <View style={profileModalStyles.notificationLabelGroup}>
                  <Bell size={16} color="#000000" strokeWidth={2.8} />
                  <Text style={profileModalStyles.notificationToggleText}>
                    Etiket & Onay Bildirimleri
                  </Text>
                </View>
                <View
                  style={[
                    profileModalStyles.togglePill,
                    notificationsEnabled
                      ? { backgroundColor: CARTOON_COLORS.green }
                      : { backgroundColor: '#CBD5E1' },
                  ]}
                >
                  <Text style={profileModalStyles.togglePillText}>
                    {notificationsEnabled ? 'AÇIK' : 'KAPALI'}
                  </Text>
                </View>
              </Pressable>

              {/* Şifre Değiştirme Butonu (Popup açar) */}
              <CartoonButton
                label="Şifre Değiştir"
                onPress={() => setPasswordModalVisible(true)}
                bgColor={CARTOON_COLORS.yellow}
                icon={<Lock size={16} color="#000000" strokeWidth={2.8} />}
                borderRadius={16}
                shadowSize={2.5}
                style={[profileModalStyles.reportSubmitBtn, { marginTop: 8 }]}
                faceStyle={profileModalStyles.reportSubmitFace}
              />

              <CartoonButton
                label="Engellenenler & Gizlenenler"
                onPress={onOpenBlockedUsers}
                bgColor="#FEE2E2"
                textColor="#991B1B"
                icon={<Ban size={16} color="#991B1B" strokeWidth={2.8} />}
                borderRadius={16}
                shadowSize={2.5}
                style={[profileModalStyles.reportSubmitBtn, { marginTop: 8 }]}
                faceStyle={profileModalStyles.reportSubmitFace}
              />

              <CartoonButton
                label="Güvenlik, EULA & İletişim"
                onPress={onOpenSafety}
                bgColor={CARTOON_COLORS.cyan}
                icon={<ShieldAlert size={16} color="#000000" strokeWidth={2.8} />}
                borderRadius={16}
                shadowSize={2.5}
                style={[profileModalStyles.reportSubmitBtn, { marginTop: 8 }]}
                faceStyle={profileModalStyles.reportSubmitFace}
              />

              <CartoonButton
                label="Hesaptan Çıkış Yap"
                onPress={onLogout}
                bgColor={CARTOON_COLORS.pastelPink}
                icon={<LogOut size={16} color="#000000" strokeWidth={2.8} />}
                borderRadius={16}
                shadowSize={2.5}
                style={[profileModalStyles.reportSubmitBtn, { marginTop: 8 }]}
                faceStyle={profileModalStyles.reportSubmitFace}
              />

              {!isAdmin && (
                <CartoonButton
                  label="Hesabı Sil"
                  onPress={onRequestDeleteAccount}
                  bgColor="#EF4444"
                  textColor="#FFFFFF"
                  icon={<Trash2 size={16} color="#FFFFFF" strokeWidth={2.8} />}
                  borderRadius={16}
                  shadowSize={2.5}
                  style={[profileModalStyles.reportSubmitBtn, { marginTop: 8 }]}
                  faceStyle={profileModalStyles.reportSubmitFace}
                />
              )}
            </ScrollView>
          </View>
        </View>
      </KeyboardAvoidingView>
    </Modal>

    <Modal
      visible={visible && passwordModalVisible}
      transparent
      statusBarTranslucent
      animationType="fade"
      onRequestClose={() => setPasswordModalVisible(false)}
    >
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        style={[profileModalStyles.reportOverlay, modalSafePadding]}
      >
        <Pressable
          style={StyleSheet.absoluteFill}
          onPress={() => setPasswordModalVisible(false)}
        />
        <View style={profileModalStyles.reportCardWrapper}>
          <View style={profileModalStyles.reportCardShadow} pointerEvents="none" />
          <View style={profileModalStyles.reportCardBody}>
            <View style={profileModalStyles.reportHeaderRow}>
              <View style={profileModalStyles.reportHeaderTitleGroup}>
                <View
                  style={[
                    profileModalStyles.reportBadgeIcon,
                    { backgroundColor: CARTOON_COLORS.yellow },
                  ]}
                >
                  <Lock size={16} color="#000000" strokeWidth={2.8} />
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={profileModalStyles.reportModalTitle}>Şifre Değiştir</Text>
                  <Text style={profileModalStyles.reportModalSubtitle}>@{userNickname}</Text>
                </View>
              </View>

              <Pressable
                onPress={() => setPasswordModalVisible(false)}
                style={profileModalStyles.reportCloseBtn}
              >
                <X size={18} color="#000000" strokeWidth={2.8} />
              </Pressable>
            </View>

            <View style={profileModalStyles.editFieldBox}>
              <TextInput
                value={currentPassword}
                onChangeText={onChangeCurrentPassword}
                placeholder="Mevcut şifreniz"
                secureTextEntry
                placeholderTextColor="#777777"
                style={profileModalStyles.editFieldInput}
              />
            </View>

            <View style={profileModalStyles.editFieldBox}>
              <TextInput
                value={newPassword}
                onChangeText={onChangeNewPassword}
                placeholder="Yeni şifre (en az 6 karakter)"
                secureTextEntry
                placeholderTextColor="#777777"
                style={profileModalStyles.editFieldInput}
              />
            </View>

            <View style={profileModalStyles.editFieldBox}>
              <TextInput
                value={confirmNewPassword}
                onChangeText={onChangeConfirmNewPassword}
                placeholder="Yeni şifre tekrar"
                secureTextEntry
                placeholderTextColor="#777777"
                style={profileModalStyles.editFieldInput}
              />
            </View>

            {passwordError ? (
              <Text style={profileModalStyles.reportErrorText}>{passwordError}</Text>
            ) : null}

            {passwordMessage ? (
              <Text style={styles.passwordSuccessText}>{passwordMessage}</Text>
            ) : null}

            <CartoonButton
              label="Şifreyi Güncelle"
              onPress={onUpdatePassword}
              bgColor={CARTOON_COLORS.green}
              icon={<Check size={16} color="#000000" strokeWidth={3.2} />}
              borderRadius={16}
              shadowSize={3}
              style={profileModalStyles.reportSubmitBtn}
              faceStyle={profileModalStyles.reportSubmitFace}
            />
          </View>
        </View>
      </KeyboardAvoidingView>
    </Modal>
    </>
  );
};

const styles = StyleSheet.create({
  settingsSectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginTop: 4,
    marginBottom: 6,
  },
  passwordSuccessText: {
    ...CARTOON_FONTS.extraBold,
    fontSize: 12.5,
    color: '#16A34A',
    marginBottom: 8,
  },
});
