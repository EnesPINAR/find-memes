import React, { useState, useEffect, useRef, useMemo, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  Pressable,
  ActivityIndicator,
  Alert,
  RefreshControl,
  Animated,
  PanResponder,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useFocusEffect } from '@react-navigation/native';
import { ShieldAlert, ArrowLeft, UserPlus, ShieldCheck } from 'lucide-react-native';

import {
  CartoonCard,
  CartoonButton,
  CARTOON_COLORS,
  CARTOON_FONTS,
} from '../components/cartoon/CartoonUI';
import { BottomNavBar, TabType } from '../components/BottomNavBar';
import { AdminUploadRequestsTab } from '../components/admin/AdminUploadRequestsTab';
import { AdminDeleteRequestsTab } from '../components/admin/AdminDeleteRequestsTab';
import { AdminSuggestedTagsTab } from '../components/admin/AdminSuggestedTagsTab';
import { AdminReportsTab } from '../components/admin/AdminReportsTab';
import { AdminFullscreenMediaModal } from '../components/admin/AdminFullscreenMediaModal';
import { AdminEditMemeModal } from '../components/admin/AdminEditMemeModal';
import {
  AdminDismissReportModal,
  DISMISS_REASON_OPTIONS,
} from '../components/admin/AdminDismissReportModal';
import {
  AdminRejectMemeModal,
  REJECT_MEME_REASON_OPTIONS,
} from '../components/admin/AdminRejectMemeModal';
import { AdminCreateAdminModal } from '../components/admin/AdminCreateAdminModal';
import { CeoManageAdminsModal } from '../components/admin/CeoManageAdminsModal';
import {
  adminApi,
  usersApi,
  UserProfile,
  AdminDeleteRequest,
  AdminSuggestedTag,
  AdminReport,
  AdminPendingMeme,
  resolveMediaUrl,
  getEffectiveAdminPermissions,
} from '../services/api';

type AdminTab = 'upload_requests' | 'delete_requests' | 'suggested_tags' | 'reports';

interface AdminManagementScreenProps {
  onBackToHome: () => void;
  onTabPress: (tab: TabType) => void;
  isCeo?: boolean;
  currentUser?: UserProfile | null;
  onRefreshUserProfile?: (profile: UserProfile) => void;
}

export const AdminManagementScreen: React.FC<AdminManagementScreenProps> = ({
  onBackToHome,
  onTabPress,
  isCeo = false,
  currentUser,
  onRefreshUserProfile,
}) => {
  const insets = useSafeAreaInsets();
  const permissions = useMemo(
    () => getEffectiveAdminPermissions(currentUser),
    [currentUser]
  );

  const visibleTabs = useMemo<AdminTab[]>(() => {
    const list: AdminTab[] = [];
    if (permissions.manageUploads) list.push('upload_requests');
    if (permissions.manageDeletes) list.push('delete_requests');
    if (permissions.manageTags) list.push('suggested_tags');
    if (permissions.manageReports) list.push('reports');
    return list;
  }, [permissions]);

  const visibleTabsRef = useRef<AdminTab[]>(visibleTabs);
  visibleTabsRef.current = visibleTabs;

  // Active Tab & TabsPicker State
  const [activeTab, setActiveTab] = useState<AdminTab>('delete_requests');
  const [pageScrollEnabled, setPageScrollEnabled] = useState(true);

  const tabAnim = useRef(new Animated.Value(1)).current; // default to delete_requests (idx: 1)
  const activeTabRef = useRef<AdminTab>('delete_requests');
  const touchDownTabRef = useRef<AdminTab>('delete_requests');
  const dragStartIdxRef = useRef(1);
  const [segmentsWidth, setSegmentsWidth] = useState(0);
  const segmentsWidthRef = useRef(0);

  // Data states
  const [deleteRequests, setDeleteRequests] = useState<AdminDeleteRequest[]>([]);
  const [suggestedTags, setSuggestedTags] = useState<AdminSuggestedTag[]>([]);
  const [reports, setReports] = useState<AdminReport[]>([]);
  const [pendingUploads, setPendingUploads] = useState<AdminPendingMeme[]>([]);

  const [isLoading, setIsLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [actionInProgressId, setActionInProgressId] = useState<string | null>(null);

  // Fullscreen Viewer State
  const [fullscreenMedia, setFullscreenMedia] = useState<{
    url: string;
    title: string;
    isVideo?: boolean;
  } | null>(null);

  // Edit Upload Request State (Tab 1)
  const [editingUpload, setEditingUpload] = useState<AdminPendingMeme | null>(null);
  const [editUploadTitle, setEditUploadTitle] = useState('');
  const [editUploadTags, setEditUploadTags] = useState<string[]>([]);
  const [newUploadTagInput, setNewUploadTagInput] = useState('');

  // Edit Reported Meme State (Tab 4)
  const [editingReport, setEditingReport] = useState<AdminReport | null>(null);
  const [editReportTitle, setEditReportTitle] = useState('');
  const [editReportTags, setEditReportTags] = useState<string[]>([]);
  const [newReportTagInput, setNewReportTagInput] = useState('');
  const [isSavingReportEdit, setIsSavingReportEdit] = useState(false);

  // Dismiss Report with Reason State (Tab 4)
  const [dismissReportTarget, setDismissReportTarget] = useState<AdminReport | null>(null);
  const [selectedDismissReason, setSelectedDismissReason] = useState<string>(DISMISS_REASON_OPTIONS[0]);
  const [customDismissNote, setCustomDismissNote] = useState('');
  const [isDismissingReport, setIsDismissingReport] = useState(false);

  // Reject Pending Meme with Reason State (Tab 1)
  const [rejectMemeTarget, setRejectMemeTarget] = useState<{ id: string; title: string } | null>(null);
  const [selectedRejectReason, setSelectedRejectReason] = useState<string>(REJECT_MEME_REASON_OPTIONS[0]);
  const [customRejectNote, setCustomRejectNote] = useState('');
  const [isRejectingMeme, setIsRejectingMeme] = useState(false);

  // CEO: Create Admin & Manage Admin Permissions Modals
  const [createAdminModalVisible, setCreateAdminModalVisible] = useState(false);
  const [manageAdminsModalVisible, setManageAdminsModalVisible] = useState(false);

  // Tabs navigation
  const switchTab = useCallback(
    (nextTab: AdminTab) => {
      const targetIdx = visibleTabsRef.current.indexOf(nextTab);
      if (targetIdx === -1) return;
      activeTabRef.current = nextTab;
      touchDownTabRef.current = nextTab;
      setActiveTab(nextTab);

      Animated.spring(tabAnim, {
        toValue: targetIdx,
        useNativeDriver: true,
        friction: 8,
        tension: 80,
      }).start();
    },
    [tabAnim]
  );

  useEffect(() => {
    if (visibleTabs.length === 0) return;
    const currentIdx = visibleTabs.indexOf(activeTab);
    if (currentIdx === -1) {
      switchTab(visibleTabs[0]);
    } else {
      tabAnim.setValue(currentIdx);
    }
  }, [visibleTabs, activeTab, switchTab, tabAnim]);

  // PanResponder matching ProfileScreen exactly
  const pickerPanResponder = useMemo(
    () =>
      PanResponder.create({
        onStartShouldSetPanResponder: () => false,
        onStartShouldSetPanResponderCapture: () => false,
        onMoveShouldSetPanResponder: (_, gestureState) =>
          visibleTabsRef.current.length > 1 &&
          Math.abs(gestureState.dx) > 7 &&
          Math.abs(gestureState.dx) > Math.abs(gestureState.dy),
        onMoveShouldSetPanResponderCapture: (_, gestureState) =>
          visibleTabsRef.current.length > 1 &&
          Math.abs(gestureState.dx) > 7 &&
          Math.abs(gestureState.dx) > Math.abs(gestureState.dy),
        onPanResponderTerminationRequest: () => false,
        onShouldBlockNativeResponder: () => true,
        onPanResponderGrant: () => {
          setPageScrollEnabled(false);
          const tabs = visibleTabsRef.current;
          const startTab = touchDownTabRef.current || activeTabRef.current;
          const startIdx = tabs.indexOf(startTab);
          dragStartIdxRef.current = startIdx >= 0 ? startIdx : 0;
          tabAnim.stopAnimation();
          tabAnim.setValue(dragStartIdxRef.current);
          if (startTab !== activeTabRef.current) {
            activeTabRef.current = startTab;
            setActiveTab(startTab);
          }
        },
        onPanResponderMove: (_, gestureState) => {
          const tabs = visibleTabsRef.current;
          if (tabs.length <= 1) return;
          const totalW = segmentsWidthRef.current || 320;
          const segW = totalW / tabs.length;
          const currentIdx = dragStartIdxRef.current + gestureState.dx / segW;
          const clampedIdx = Math.max(0, Math.min(tabs.length - 1, currentIdx));
          tabAnim.setValue(clampedIdx);
        },
        onPanResponderRelease: (_, gestureState) => {
          setPageScrollEnabled(true);
          const tabs = visibleTabsRef.current;
          if (tabs.length === 0) return;
          const totalW = segmentsWidthRef.current || 320;
          const segW = totalW / tabs.length;
          const rawIdx = dragStartIdxRef.current + gestureState.dx / segW;
          const snappedIdx = Math.round(Math.max(0, Math.min(tabs.length - 1, rawIdx)));
          switchTab(tabs[snappedIdx]);
        },
        onPanResponderTerminate: () => {
          setPageScrollEnabled(true);
          const tabs = visibleTabsRef.current;
          if (tabs.length === 0) return;
          const currentIdx = tabs.indexOf(activeTabRef.current);
          switchTab(tabs[currentIdx >= 0 ? currentIdx : 0]);
        },
      }),
    [switchTab, tabAnim]
  );

  // Load Data
  const loadAdminData = useCallback(async () => {
    try {
      const freshProfile = await usersApi.getProfile().catch(() => null);
      if (freshProfile && onRefreshUserProfile) {
        onRefreshUserProfile(freshProfile);
      }
      const effectivePerms = getEffectiveAdminPermissions(freshProfile || currentUser);

      const [pendingData, deleteData, tagsData, reportsData] = await Promise.all([
        effectivePerms.manageUploads ? adminApi.getPendingMemes().catch(() => []) : Promise.resolve([]),
        effectivePerms.manageDeletes ? adminApi.getDeleteRequests('PENDING').catch(() => []) : Promise.resolve([]),
        effectivePerms.manageTags ? adminApi.getSuggestedTags('PENDING').catch(() => []) : Promise.resolve([]),
        effectivePerms.manageReports ? adminApi.getReports('PENDING').catch(() => []) : Promise.resolve([]),
      ]);

      const formattedPending: AdminPendingMeme[] = (pendingData || []).map((item) => {
        let formattedDate = item.submittedAt;
        if (item.submittedAt && !Number.isNaN(Date.parse(item.submittedAt))) {
          formattedDate = new Date(item.submittedAt).toLocaleString('tr-TR', {
            day: '2-digit',
            month: '2-digit',
            hour: '2-digit',
            minute: '2-digit',
          });
        }
        return {
          ...item,
          imageUrl: resolveMediaUrl(item.imageUrl),
          submittedAt: formattedDate,
        };
      });
      setPendingUploads(formattedPending);
      setDeleteRequests(deleteData || []);
      setSuggestedTags(tagsData || []);
      setReports(reportsData || []);
    } catch (err) {
      console.warn('Admin load error:', err);
    } finally {
      setIsLoading(false);
      setIsRefreshing(false);
    }
  }, [currentUser, onRefreshUserProfile]);

  useEffect(() => {
    loadAdminData();
  }, [loadAdminData]);

  useFocusEffect(
    useCallback(() => {
      loadAdminData();
    }, [loadAdminData])
  );

  const onRefresh = () => {
    setIsRefreshing(true);
    loadAdminData();
  };

  // ==================== TAB 1 ACTIONS (UPLOAD REQUESTS) ====================

  const handleOpenEditUpload = (item: AdminPendingMeme) => {
    setEditingUpload(item);
    setEditUploadTitle(item.title);
    setEditUploadTags([...item.tags]);
    setNewUploadTagInput('');
  };

  const handleRemoveUploadTag = (tagToRemove: string) => {
    setEditUploadTags((prev) => prev.filter((t) => t !== tagToRemove));
  };

  const handleAddUploadTag = () => {
    const clean = newUploadTagInput.trim().replace(/^#+/, '').toLowerCase();
    if (!clean) return;
    if (!editUploadTags.includes(clean)) {
      setEditUploadTags((prev) => [...prev, clean]);
    }
    setNewUploadTagInput('');
  };

  const handleSaveUploadEdit = async (autoApprove: boolean = false) => {
    if (!editingUpload) return;
    if (!editUploadTitle.trim()) {
      Alert.alert('Uyarı', 'Lütfen meme için bir başlık girin.');
      return;
    }

    const cleanTitle = editUploadTitle.trim();
    setActionInProgressId(editingUpload.id);
    try {
      if (autoApprove) {
        await adminApi.approvePendingMeme(editingUpload.id, {
          title: cleanTitle,
          tags: editUploadTags,
        });
        setPendingUploads((prev) => prev.filter((item) => item.id !== editingUpload.id));
        setEditingUpload(null);
        Alert.alert(
          'Onaylandı ve Yayına Alındı! 🚀',
          `"${cleanTitle}" güncellendi ve yayına alındı.`
        );
        loadAdminData();
      } else {
        await adminApi.updateMeme(editingUpload.id, {
          title: cleanTitle,
          tags: editUploadTags,
        });
        setPendingUploads((prev) =>
          prev.map((item) =>
            item.id === editingUpload.id
              ? { ...item, title: cleanTitle, tags: editUploadTags }
              : item
          )
        );
        setEditingUpload(null);
        Alert.alert('Kaydedildi', 'Meme bilgileri ve etiketleri güncellendi.');
      }
    } catch (err: any) {
      Alert.alert('Hata', err?.message || 'İşlem gerçekleştirilemedi.');
    } finally {
      setActionInProgressId(null);
    }
  };

  const handleApproveUpload = (id: string, title: string) => {
    Alert.alert('Meme Ekleme Onayı', `"${title}" başlıklı meme onaylanıp yayına alınsın mı?`, [
      { text: 'Vazgeç', style: 'cancel' },
      {
        text: 'Onayla ve Yayınla',
        onPress: async () => {
          setActionInProgressId(id);
          try {
            await adminApi.approvePendingMeme(id);
            setPendingUploads((prev) => prev.filter((item) => item.id !== id));
            Alert.alert('Başarılı! 🎉', 'Meme onaylandı ve keşfet akışına dahil edildi.');
            loadAdminData();
          } catch (err: any) {
            Alert.alert('Hata', err?.message || 'Meme onaylanamadı.');
          } finally {
            setActionInProgressId(null);
          }
        },
      },
    ]);
  };

  const handleRejectUpload = (id: string, title: string) => {
    setRejectMemeTarget({ id, title });
    setSelectedRejectReason(REJECT_MEME_REASON_OPTIONS[0]);
    setCustomRejectNote('');
  };

  const handleConfirmRejectUpload = async () => {
    if (!rejectMemeTarget) return;
    const finalReason =
      selectedRejectReason === 'Diğer (Özel Açıklama)'
        ? customRejectNote.trim() || 'Moderasyon kurallarına uygun değil'
        : selectedRejectReason;

    setIsRejectingMeme(true);
    try {
      await adminApi.rejectPendingMeme(rejectMemeTarget.id, finalReason);
      setPendingUploads((prev) => prev.filter((item) => item.id !== rejectMemeTarget.id));
      setRejectMemeTarget(null);
      Alert.alert(
        'Reddedildi ✕',
        `Meme isteği "${finalReason}" sebebiyle reddedildi ve kullanıcıya bildirim gönderildi.`
      );
      loadAdminData();
    } catch (err: any) {
      Alert.alert('Hata', err?.message || 'Meme reddedilemedi.');
    } finally {
      setIsRejectingMeme(false);
    }
  };

  // ==================== TAB 2 ACTIONS (DELETE REQUESTS) ====================

  const handleApproveDelete = async (req: AdminDeleteRequest) => {
    Alert.alert(
      'Meme Silme Onayı',
      `"${req.meme.title}" başlıklı meme kalıcı olarak silinecek. Onaylıyor musunuz?`,
      [
        { text: 'Vazgeç', style: 'cancel' },
        {
          text: 'Silmeyi Onayla',
          style: 'destructive',
          onPress: async () => {
            setActionInProgressId(req.id);
            try {
              await adminApi.approveDeleteRequest(req.id);
              setDeleteRequests((prev) => prev.filter((item) => item.id !== req.id));
              Alert.alert('Silindi', 'Meme başarıyla silindi ve arşivlendi.');
              loadAdminData();
            } catch (err: any) {
              Alert.alert('Hata', err.message || 'Silme işlemi gerçekleştirilemedi.');
            } finally {
              setActionInProgressId(null);
            }
          },
        },
      ]
    );
  };

  const handleRejectDelete = async (req: AdminDeleteRequest) => {
    Alert.alert(
      'Talebi Reddet',
      `"${req.meme.title}" için iletilen silme talebi reddedilsin ve meme aktif kalsın mı?`,
      [
        { text: 'Vazgeç', style: 'cancel' },
        {
          text: 'Reddet ve Aktif Tut',
          onPress: async () => {
            setActionInProgressId(req.id);
            try {
              await adminApi.rejectDeleteRequest(req.id, 'Moderasyon tarafından reddedildi.');
              setDeleteRequests((prev) => prev.filter((item) => item.id !== req.id));
              Alert.alert('Talebi Reddedildi', 'Meme aktif durumda kalmaya devam ediyor.');
              loadAdminData();
            } catch (err: any) {
              Alert.alert('Hata', err.message || 'İşlem gerçekleştirilemedi.');
            } finally {
              setActionInProgressId(null);
            }
          },
        },
      ]
    );
  };

  // ==================== TAB 3 ACTIONS (SUGGESTED TAGS) ====================

  const handleApproveTag = async (tagItem: AdminSuggestedTag) => {
    setActionInProgressId(tagItem.id);
    try {
      await adminApi.approveSuggestedTag(tagItem.id);
      setSuggestedTags((prev) => prev.filter((item) => item.id !== tagItem.id));
      Alert.alert('Onaylandı', `#${tagItem.tagName} etiketi meme'e eklendi.`);
      loadAdminData();
    } catch (err: any) {
      Alert.alert('Hata', err.message || 'Etiket onaylanamadı.');
    } finally {
      setActionInProgressId(null);
    }
  };

  const handleRejectTag = async (tagItem: AdminSuggestedTag) => {
    setActionInProgressId(tagItem.id);
    try {
      await adminApi.rejectSuggestedTag(tagItem.id);
      setSuggestedTags((prev) => prev.filter((item) => item.id !== tagItem.id));
      Alert.alert('Reddedildi', `#${tagItem.tagName} etiketi reddedildi.`);
      loadAdminData();
    } catch (err: any) {
      Alert.alert('Hata', err.message || 'İşlem gerçekleştirilemedi.');
    } finally {
      setActionInProgressId(null);
    }
  };

  // ==================== TAB 4 ACTIONS (REPORTS & EDIT) ====================

  const handleOpenEditReport = (rep: AdminReport) => {
    setEditingReport(rep);
    setEditReportTitle(rep.meme.title);
    setEditReportTags([]);
    setNewReportTagInput('');
  };

  const handleRemoveReportTag = (tagToRemove: string) => {
    setEditReportTags((prev) => prev.filter((t) => t !== tagToRemove));
  };

  const handleAddReportTag = () => {
    const clean = newReportTagInput.trim().replace(/^#+/, '').toLowerCase();
    if (!clean) return;
    if (!editReportTags.includes(clean)) {
      setEditReportTags((prev) => [...prev, clean]);
    }
    setNewReportTagInput('');
  };

  const handleSaveReportEdit = async (resolveReport: boolean = false) => {
    if (!editingReport) return;
    if (!editReportTitle.trim()) {
      Alert.alert('Uyarı', 'Lütfen meme için bir başlık girin.');
      return;
    }

    setIsSavingReportEdit(true);
    try {
      await adminApi.updateMeme(editingReport.meme.id, {
        title: editReportTitle.trim(),
        tags: editReportTags.length > 0 ? editReportTags : undefined,
      });

      if (resolveReport) {
        await adminApi.updateReportStatus(editingReport.id, 'RESOLVED');
        setReports((prev) => prev.filter((r) => r.id !== editingReport.id));
        setEditingReport(null);
        Alert.alert(
          'Başarılı! ✅',
          'Meme başlığı ve etiketleri güncellendi, rapor çözüldü olarak kapatıldı.'
        );
      } else {
        setReports((prev) =>
          prev.map((r) =>
            r.id === editingReport.id
              ? { ...r, meme: { ...r.meme, title: editReportTitle.trim() } }
              : r
          )
        );
        setEditingReport(null);
        Alert.alert('Kaydedildi', 'Meme bilgileri başarıyla güncellendi.');
      }
      loadAdminData();
    } catch (err: any) {
      Alert.alert('Hata', err.message || 'Meme güncellenemedi.');
    } finally {
      setIsSavingReportEdit(false);
    }
  };

  const handleResolveReport = async (rep: AdminReport) => {
    Alert.alert(
      'Raporu Kapat',
      `"${rep.meme.title}" hakkındaki şikayet çözüldü olarak işaretlensin mi?`,
      [
        { text: 'Vazgeç', style: 'cancel' },
        {
          text: 'Çözüldü Olarak İşaretle',
          onPress: async () => {
            setActionInProgressId(rep.id);
            try {
              await adminApi.updateReportStatus(rep.id, 'RESOLVED');
              setReports((prev) => prev.filter((item) => item.id !== rep.id));
              Alert.alert('Kapatıldı', 'Şikayet çözüldü olarak arşive kaldırıldı.');
              loadAdminData();
            } catch (err: any) {
              Alert.alert('Hata', err.message || 'İşlem gerçekleştirilemedi.');
            } finally {
              setActionInProgressId(null);
            }
          },
        },
      ]
    );
  };

  const handleOpenDismissModal = (rep: AdminReport) => {
    setDismissReportTarget(rep);
    setSelectedDismissReason(DISMISS_REASON_OPTIONS[0]);
    setCustomDismissNote('');
  };

  const handleConfirmDismiss = async () => {
    if (!dismissReportTarget) return;
    setIsDismissingReport(true);
    try {
      const finalReason =
        selectedDismissReason === 'Diğer (Özel Açıklama)'
          ? customDismissNote.trim() || 'Açıklama belirtilmedi'
          : selectedDismissReason;

      await adminApi.updateReportStatus(
        dismissReportTarget.id,
        'DISMISSED',
        finalReason
      );

      setReports((prev) => prev.filter((r) => r.id !== dismissReportTarget.id));
      setDismissReportTarget(null);
      Alert.alert(
        'Rapor Geçersiz Sayıldı ✕',
        `Şikayet "${finalReason}" gerekçesiyle kapatıldı.`
      );
      loadAdminData();
    } catch (err: any) {
      Alert.alert('Hata', err.message || 'Rapor kapatılamadı.');
    } finally {
      setIsDismissingReport(false);
    }
  };

  return (
    <View style={styles.safeArea}>
      <ScrollView
        contentContainerStyle={[
          styles.scrollContent,
          { paddingTop: Math.max(insets.top + 6, 20) },
        ]}
        showsVerticalScrollIndicator={false}
        scrollEnabled={pageScrollEnabled}
        refreshControl={
          <RefreshControl
            refreshing={isRefreshing}
            onRefresh={onRefresh}
            tintColor={CARTOON_COLORS.orange}
            colors={[CARTOON_COLORS.orange]}
          />
        }
      >
        {/* Header */}
        <View style={styles.topHeader}>
          <Pressable onPress={onBackToHome} style={styles.backButton}>
            <ArrowLeft size={22} color="#000000" strokeWidth={2.8} />
          </Pressable>

          <View style={styles.headerTitleGroup}>
            <View
              style={[
                styles.shieldPill,
                isCeo && { backgroundColor: CARTOON_COLORS.yellow },
              ]}
            >
              <ShieldAlert
                size={14}
                color={isCeo ? '#000000' : '#FFFFFF'}
                strokeWidth={3}
              />
              <Text
                style={[
                  styles.shieldPillText,
                  isCeo && { color: '#000000' },
                ]}
              >
                {isCeo ? 'CEO • MODERASYON' : 'MODERASYON'}
              </Text>
            </View>
            <Text style={styles.headerTitle}>Meme Yönetimi</Text>
          </View>

          <View style={{ width: 40 }} />
        </View>

        {isCeo && (
          <View style={styles.ceoActionWrapper}>
            <CartoonButton
              label="Admin Oluştur"
              onPress={() => setCreateAdminModalVisible(true)}
              bgColor={CARTOON_COLORS.yellow}
              icon={<UserPlus size={15} color="#000000" strokeWidth={2.8} />}
              borderRadius={16}
              shadowSize={3}
              style={{ flex: 1 }}
              faceStyle={{ width: '100%', height: 42, paddingVertical: 0, paddingHorizontal: 8 }}
              textStyle={{ ...CARTOON_FONTS.extraBold, fontSize: 12.5 }}
            />
            <CartoonButton
              label="Admin Yetkileri"
              onPress={() => setManageAdminsModalVisible(true)}
              bgColor={CARTOON_COLORS.cyan}
              icon={<ShieldCheck size={15} color="#000000" strokeWidth={2.8} />}
              borderRadius={16}
              shadowSize={3}
              style={{ flex: 1 }}
              faceStyle={{ width: '100%', height: 42, paddingVertical: 0, paddingHorizontal: 8 }}
              textStyle={{ ...CARTOON_FONTS.extraBold, fontSize: 12.5 }}
            />
          </View>
        )}

        {visibleTabs.length === 0 ? (
          <View style={styles.statsBarWrapper}>
            <CartoonCard
              borderRadius={20}
              shadowOffset={4}
              bgColor="#FFFFFF"
              style={styles.statsCard}
              contentStyle={{ padding: 22, alignItems: 'center' }}
            >
              <Text style={{ fontSize: 30, marginBottom: 8 }}>🔒</Text>
              <Text style={{ ...CARTOON_FONTS.extraBold, fontSize: 16, color: '#000000', textAlign: 'center' }}>
                Aktif Moderasyon Yetkiniz Bulunmuyor
              </Text>
              <Text style={{ ...CARTOON_FONTS.semiBold, fontSize: 13, color: '#64748B', textAlign: 'center', marginTop: 6 }}>
                CEO hesabından size moderasyon yetkisi tanımlandığında ilgili sekmeler burada görünecektir.
              </Text>
            </CartoonCard>
          </View>
        ) : (
          <>
            {/* SwiftUI TabsPickerStyle Track */}
            <View style={styles.tabsPickerTrack}>
              <View
                style={styles.tabsSegmentsRow}
                onLayout={(e) => {
                  const w = e.nativeEvent.layout.width;
                  if (w > 0) {
                    setSegmentsWidth(w);
                    segmentsWidthRef.current = w;
                  }
                }}
                {...pickerPanResponder.panHandlers}
              >
                {segmentsWidth > 0 && (
                  <Animated.View
                    pointerEvents="none"
                    style={[
                      styles.tabsPickerActiveThumb,
                      {
                        width: segmentsWidth / visibleTabs.length,
                        backgroundColor:
                          activeTab === 'upload_requests'
                            ? CARTOON_COLORS.green
                            : activeTab === 'delete_requests'
                            ? '#F87171'
                            : activeTab === 'suggested_tags'
                            ? CARTOON_COLORS.cyan
                            : CARTOON_COLORS.yellow,
                        transform: [
                          {
                            translateX:
                              visibleTabs.length <= 1
                                ? 0
                                : tabAnim.interpolate({
                                    inputRange: visibleTabs.map((_, i) => i),
                                    outputRange: visibleTabs.map(
                                      (_, i) => (segmentsWidth / visibleTabs.length) * i
                                    ),
                                    extrapolate: 'clamp',
                                  }),
                          },
                        ],
                      },
                    ]}
                  />
                )}

                {visibleTabs.map((tabKey) => {
                  const count =
                    tabKey === 'upload_requests'
                      ? pendingUploads.length
                      : tabKey === 'delete_requests'
                      ? deleteRequests.length
                      : tabKey === 'suggested_tags'
                      ? suggestedTags.length
                      : reports.length;
                  const label =
                    tabKey === 'upload_requests'
                      ? 'Ekleme'
                      : tabKey === 'delete_requests'
                      ? 'Silme'
                      : tabKey === 'suggested_tags'
                      ? 'Etiket'
                      : 'Rapor';
                  const isActive = activeTab === tabKey;
                  return (
                    <Pressable
                      key={`tab-${tabKey}`}
                      onPress={() => switchTab(tabKey)}
                      onPressIn={() => {
                        touchDownTabRef.current = tabKey;
                      }}
                      style={styles.tabsPickerSegment}
                    >
                      <Text
                        style={[
                          styles.tabsPickerCountText,
                          isActive && styles.tabsPickerCountActive,
                        ]}
                        numberOfLines={1}
                      >
                        {count}
                      </Text>
                      <Text
                        style={[
                          styles.tabsPickerLabelText,
                          isActive && styles.tabsPickerLabelActive,
                        ]}
                        numberOfLines={1}
                      >
                        {label}
                      </Text>
                    </Pressable>
                  );
                })}
              </View>
            </View>
          </>
        )}

        {/* Loading Indicator */}
        {isLoading && visibleTabs.length > 0 && (
          <View style={styles.centerLoading}>
            <ActivityIndicator size="large" color={CARTOON_COLORS.orange} />
            <Text style={styles.loadingText}>Yönetim kuyrukları yükleniyor...</Text>
          </View>
        )}

        {/* TAB 1: MEME EKLEME İSTEKLERİ YÖNETİMİ */}
        {!isLoading && permissions.manageUploads && activeTab === 'upload_requests' && (
          <AdminUploadRequestsTab
            items={pendingUploads}
            actionInProgressId={actionInProgressId}
            onOpenFullscreen={setFullscreenMedia}
            onEdit={handleOpenEditUpload}
            onApprove={handleApproveUpload}
            onReject={handleRejectUpload}
          />
        )}

        {/* TAB 2: MEME SİLME TALEPLERİ YÖNETİMİ */}
        {!isLoading && permissions.manageDeletes && activeTab === 'delete_requests' && (
          <AdminDeleteRequestsTab
            items={deleteRequests}
            actionInProgressId={actionInProgressId}
            onOpenFullscreen={setFullscreenMedia}
            onApprove={handleApproveDelete}
            onReject={handleRejectDelete}
          />
        )}

        {/* TAB 3: ETİKET EKLEME TALEPLERİ YÖNETİMİ */}
        {!isLoading && permissions.manageTags && activeTab === 'suggested_tags' && (
          <AdminSuggestedTagsTab
            items={suggestedTags}
            actionInProgressId={actionInProgressId}
            onOpenFullscreen={setFullscreenMedia}
            onApprove={handleApproveTag}
            onReject={handleRejectTag}
          />
        )}

        {/* TAB 4: MEME RAPORLARI YÖNETİMİ */}
        {!isLoading && permissions.manageReports && activeTab === 'reports' && (
          <AdminReportsTab
            items={reports}
            actionInProgressId={actionInProgressId}
            onOpenFullscreen={setFullscreenMedia}
            onEdit={handleOpenEditReport}
            onResolve={handleResolveReport}
            onDismiss={handleOpenDismissModal}
          />
        )}
      </ScrollView>

      {/* FULLSCREEN MEDIA MODAL */}
      <AdminFullscreenMediaModal
        media={fullscreenMedia}
        insetTop={insets.top}
        onClose={() => setFullscreenMedia(null)}
      />

      {/* EDIT UPLOAD REQUEST MODAL (TAB 1) */}
      <AdminEditMemeModal
        visible={Boolean(editingUpload)}
        headerTitle="Meme Ekleme Düzenle"
        badgeBgColor={CARTOON_COLORS.yellow}
        titleLabel="Meme Başlığı"
        titlePlaceholder="Meme başlığını yazın..."
        title={editUploadTitle}
        onChangeTitle={setEditUploadTitle}
        tagsLabel="Etiketler (Hashtag'ler)"
        emptyTagsText="Henüz etiket eklenmemiş."
        tags={editUploadTags}
        onRemoveTag={handleRemoveUploadTag}
        newTagInput={newUploadTagInput}
        onChangeNewTagInput={setNewUploadTagInput}
        onAddTag={handleAddUploadTag}
        saveOnlyLabel="Kaydet 💾"
        saveAndApproveLabel="Kaydet & Onayla 🚀"
        onSaveOnly={() => handleSaveUploadEdit(false)}
        onSaveAndApprove={() => handleSaveUploadEdit(true)}
        onClose={() => setEditingUpload(null)}
      />

      {/* EDIT REPORTED MEME MODAL (TAB 4) */}
      <AdminEditMemeModal
        visible={Boolean(editingReport)}
        headerTitle="Raporlanan Meme'i Düzenle"
        badgeBgColor={CARTOON_COLORS.cyan}
        reportReason={editingReport?.reason}
        titleLabel="Meme Başlığını Düzelt"
        titlePlaceholder="Meme başlığı..."
        title={editReportTitle}
        onChangeTitle={setEditReportTitle}
        tagsLabel="Etiketleri Düzenle"
        emptyTagsText="Henüz etiket bulunmuyor."
        tags={editReportTags}
        onRemoveTag={handleRemoveReportTag}
        newTagInput={newReportTagInput}
        onChangeNewTagInput={setNewReportTagInput}
        onAddTag={handleAddReportTag}
        isSaving={isSavingReportEdit}
        saveOnlyLabel="Yalnızca Kaydet 💾"
        saveAndApproveLabel="Kaydet & Çözüldü ✅"
        onSaveOnly={() => handleSaveReportEdit(false)}
        onSaveAndApprove={() => handleSaveReportEdit(true)}
        onClose={() => setEditingReport(null)}
      />

      {/* DISMISS REPORT REASON MODAL (TAB 4) */}
      <AdminDismissReportModal
        visible={Boolean(dismissReportTarget)}
        selectedReason={selectedDismissReason}
        onSelectReason={setSelectedDismissReason}
        customNote={customDismissNote}
        onChangeCustomNote={setCustomDismissNote}
        isDismissing={isDismissingReport}
        onConfirm={handleConfirmDismiss}
        onClose={() => setDismissReportTarget(null)}
      />

      {/* REJECT PENDING MEME REASON MODAL (TAB 1) */}
      <AdminRejectMemeModal
        visible={Boolean(rejectMemeTarget)}
        memeTitle={rejectMemeTarget?.title}
        selectedReason={selectedRejectReason}
        onSelectReason={setSelectedRejectReason}
        customNote={customRejectNote}
        onChangeCustomNote={setCustomRejectNote}
        isRejecting={isRejectingMeme}
        onConfirm={handleConfirmRejectUpload}
        onClose={() => setRejectMemeTarget(null)}
      />

      {/* CEO: CREATE ADMIN ACCOUNT & MANAGE PERMISSIONS MODALS */}
      {isCeo && (
        <>
          <AdminCreateAdminModal
            visible={createAdminModalVisible}
            onCreated={(created) => {
              setCreateAdminModalVisible(false);
              Alert.alert(
                'Admin Hesabı Oluşturuldu 👑',
                `${created.fullName} (@${created.username}) sisteme admin olarak eklendi.`
              );
            }}
            onClose={() => setCreateAdminModalVisible(false)}
          />
          <CeoManageAdminsModal
            visible={manageAdminsModalVisible}
            onClose={() => setManageAdminsModalVisible(false)}
          />
        </>
      )}

      {/* Floating Bottom Nav Bar */}
      <BottomNavBar
        activeTab="admin_manage"
        onTabPress={onTabPress}
        isAdmin={true}
      />
    </View>
  );
};

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: '#0F172A',
  },
  scrollContent: {
    paddingHorizontal: 14,
    paddingBottom: 120,
    alignItems: 'center',
  },
  topHeader: {
    width: '100%',
    maxWidth: 366,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 12,
  },
  backButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: CARTOON_COLORS.yellow,
    borderWidth: 2.5,
    borderColor: '#000000',
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerTitleGroup: {
    alignItems: 'center',
    gap: 3,
  },
  shieldPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: '#DC2626',
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 8,
    borderWidth: 1.5,
    borderColor: '#000000',
  },
  shieldPillText: {
    fontSize: 10,
    ...CARTOON_FONTS.bold,
    color: '#FFFFFF',
    letterSpacing: 0.5,
  },
  headerTitle: {
    fontSize: 20,
    ...CARTOON_FONTS.extraBold,
    color: '#FFFFFF',
  },
  statsBarWrapper: {
    width: '100%',
    maxWidth: 366,
    marginBottom: 14,
  },
  ceoActionWrapper: {
    width: '100%',
    maxWidth: 366,
    flexDirection: 'row',
    gap: 8,
    marginBottom: 12,
  },
  statsCard: {
    width: '100%',
  },
  tabsPickerTrack: {
    width: '100%',
    maxWidth: 366,
    backgroundColor: '#E2E8F0',
    borderWidth: 2.5,
    borderColor: '#000000',
    borderRadius: 16,
    padding: 3,
    marginBottom: 16,
    overflow: 'hidden',
  },
  tabsSegmentsRow: {
    flexDirection: 'row',
    position: 'relative',
    height: 50,
    alignItems: 'center',
  },
  tabsPickerActiveThumb: {
    position: 'absolute',
    top: 0,
    bottom: 0,
    left: 0,
    borderRadius: 12,
    borderWidth: 2,
    borderColor: '#000000',
    shadowColor: '#000000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.15,
    shadowRadius: 2,
    elevation: 3,
  },
  tabsPickerSegment: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 4,
    paddingHorizontal: 2,
    zIndex: 2,
  },
  tabsPickerCountText: {
    ...CARTOON_FONTS.extraBold,
    fontSize: 14,
    color: '#475569',
  },
  tabsPickerCountActive: {
    color: '#000000',
  },
  tabsPickerLabelText: {
    ...CARTOON_FONTS.bold,
    fontSize: 11,
    color: '#64748B',
    marginTop: 1,
  },
  tabsPickerLabelActive: {
    ...CARTOON_FONTS.extraBold,
    color: '#000000',
  },
  centerLoading: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 40,
  },
  loadingText: {
    fontSize: 14,
    ...CARTOON_FONTS.semiBold,
    color: '#475569',
    marginTop: 10,
  },
});
