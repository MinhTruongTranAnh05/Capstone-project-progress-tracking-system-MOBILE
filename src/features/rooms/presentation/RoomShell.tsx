import { useState, type ReactNode } from 'react';
import { ActivityIndicator, Modal, ScrollView, Text, TouchableOpacity, View, useWindowDimensions } from 'react-native';
import { usePathname, useRouter } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useQuery } from '@tanstack/react-query';
import { Ionicons } from '@expo/vector-icons';
import { useAuth } from '@/contexts/AuthContext';
import { colors } from '@/constants/colors';
import { ErrorState } from '@/core/ui/primitives';
import { notificationService } from '@/services/notificationService';
import { NotificationsPopup } from '@/features/notifications/presentation/NotificationsPopup';
import { useRooms } from './RoomContext';
import { roomStyles as s } from './roomStyles';

export function RoomShell({ children, independent = false }: { children: ReactNode; independent?: boolean }) {
  const f = useRooms(); const { user, logout } = useAuth();
  const router = useRouter(); const path = usePathname(); const { width } = useWindowDimensions();
  const insets = useSafeAreaInsets(); const [menu, setMenu] = useState(false); const [notifications, setNotifications] = useState(false);
  const [semesterOpen, setSemesterOpen] = useState(false);
  // Retain the existing native drawer accommodation. Web has no phone sidebar reference.
  const wide = width >= 1000;
  const unread = useQuery({ queryKey: ['formation', user?.id, 'unread'], queryFn: () => notificationService.getUnreadCount(), refetchInterval: 30000 });
  const pages = f.room ? [
    { path: '/', href: '/(tabs)' as const, icon: '📊', label: 'Tổng quan phòng' },
    { path: '/members', href: '/(tabs)/members' as const, icon: '👥', label: 'Thành viên trong phòng' },
  ] : [{ path: '/', href: '/(tabs)' as const, icon: '🔍', label: 'Tìm & Vào Phòng' }];
  const allPages = [...pages, { path: '/history', href: '/(tabs)/history' as const, icon: '📜', label: 'Nhật ký hoạt động' }, { path: '/profile', href: '/(tabs)/profile' as const, icon: '⚙️', label: 'Hồ sơ cá nhân' }];
  const sidebar = <View style={{ flex: 1, backgroundColor: 'white', borderRightWidth: 1, borderColor: colors.border }}>
    <ScrollView contentContainerStyle={{ padding: 24, gap: 24, flexGrow: 1 }}>
      <View style={[s.row, { flexWrap: 'nowrap', gap: 14 }]}><View style={{ width: 40, height: 40, borderRadius: 16, backgroundColor: colors.primary, alignItems: 'center', justifyContent: 'center', boxShadow: '0 4px 6px rgba(230,81,0,0.2)' }}><Text style={{ color: 'white', fontWeight: '700' }}>✓</Text></View><View><Text style={s.heading}>Hệ thống Ghép nhóm</Text><Text style={s.small}>Hệ thống Quản lý Đồ án</Text></View></View>
      <View style={[s.inset, { padding: 16, borderRadius: 16, gap: 8 }]}><View style={[s.row, { justifyContent: 'space-between' }]}><Text style={[s.text, { fontWeight: '700' }]}>Phòng:</Text><Text style={[s.text, { fontWeight: '900', color: f.room ? '#059669' : '#D97706' }]}>{f.room ? f.room.code || f.room.name.replace(/^(Room|Phòng)\s*/i, '') : 'Chưa vào phòng'}</Text></View>
        {f.room && <View style={[s.row, { justifyContent: 'space-between' }]}><Text style={[s.text, { fontWeight: '700' }]}>Vai trò:</Text><Text style={[s.text, { color: colors.primary, fontWeight: '700' }]}>{f.isLeader ? 'Trưởng nhóm' : 'Thành viên'}</Text></View>}
      </View>
      <View style={{ gap: 6 }}>{allPages.map(page => <TouchableOpacity key={page.path} accessibilityRole="button" accessibilityState={{ selected: path === page.path }} onPress={() => { setMenu(false); router.navigate(page.href); }} style={{ flexDirection: 'row', gap: 12, paddingHorizontal: 16, paddingVertical: 12, borderRadius: 16, backgroundColor: path === page.path ? colors.primary : 'transparent' }}><Text>{page.icon}</Text><Text style={[s.text, { flex: 1, fontWeight: '700', color: path === page.path ? 'white' : colors.textSecondary }]}>{page.label}</Text></TouchableOpacity>)}</View>
      <View style={{ flex: 1 }} />
      <View style={{ borderTopWidth: 1, borderColor: colors.border, paddingTop: 16, gap: 12 }}><View style={[s.row, { flexWrap: 'nowrap' }]}><View style={{ width: 36, height: 36, borderRadius: 12, backgroundColor: '#FFEDD5', alignItems: 'center', justifyContent: 'center' }}><Text style={{ color: colors.primary, fontSize: 12, fontWeight: '900' }}>{user?.fullName.slice(0, 2).toUpperCase()}</Text></View><View style={{ flex: 1 }}><Text numberOfLines={1} style={[s.text, { fontWeight: '900', color: colors.text }]}>{user?.fullName}</Text><Text numberOfLines={1} style={[s.small, { fontSize: 10 }]}>{user?.email}</Text></View></View>
        <TouchableOpacity accessibilityRole="button" onPress={() => void logout()} style={{ backgroundColor: '#FEF2F2', borderRadius: 12, paddingVertical: 10, alignItems: 'center' }}><Text style={[s.text, { color: '#DC2626', fontWeight: '700' }]}>Đăng xuất</Text></TouchableOpacity>
      </View>
    </ScrollView>
  </View>;
  return <View style={{ flex: 1, flexDirection: 'row', backgroundColor: colors.background, paddingTop: insets.top, paddingLeft: insets.left, paddingRight: insets.right }}>
    {wide && <View style={{ width: 288 }}>{sidebar}</View>}
    <View style={{ flex: 1, minWidth: 0 }}>
      <View style={{ minHeight: 72, backgroundColor: 'white', borderBottomWidth: 1, borderColor: colors.border, paddingHorizontal: wide ? 32 : 12, flexDirection: 'row', alignItems: 'center', gap: 12 }}>
        {!wide && <TouchableOpacity accessibilityRole="button" accessibilityLabel="Mở menu điều hướng" onPress={() => setMenu(true)}><Ionicons name="menu-outline" size={24} /></TouchableOpacity>}
        <View style={{ flex: 1 }}><Text style={[s.text, { alignSelf: 'flex-start', color: colors.primary, backgroundColor: '#FFF7ED', borderWidth: 1, borderColor: '#FFEDD5', borderRadius: 12, paddingHorizontal: 12, paddingVertical: 6, fontWeight: '800' }]}>Học kỳ: {f.semester}</Text></View>
        {!!f.semesters.length && <TouchableOpacity accessibilityRole="button" accessibilityLabel="Chọn học kỳ" accessibilityState={{ expanded: semesterOpen }} onPress={() => setSemesterOpen(true)} style={{ paddingHorizontal: 12, paddingVertical: 6, backgroundColor: colors.background, borderWidth: 1, borderColor: colors.border, borderRadius: 12 }}><Text style={[s.text, { color: colors.primary, fontWeight: '700' }]}>{f.semester} ▾</Text></TouchableOpacity>}
        <TouchableOpacity accessibilityRole="button" accessibilityLabel="Làm mới" onPress={() => void f.refresh()} disabled={f.refreshing}><Text style={[s.text, { color: colors.primary, fontWeight: '700' }]}>Làm mới</Text></TouchableOpacity>
        <TouchableOpacity accessibilityRole="button" accessibilityLabel={`Thông báo, ${unread.data?.unread ?? 0} chưa đọc`} accessibilityState={{ expanded: notifications }} onPress={() => setNotifications(true)} style={{ width: 40, height: 40, borderRadius: 16, borderWidth: 1, borderColor: colors.border, alignItems: 'center', justifyContent: 'center' }}><Ionicons name="notifications-outline" size={19} color={colors.text} />{!!unread.data?.unread && <View style={{ position: 'absolute', right: -4, top: -4, backgroundColor: colors.error, borderRadius: 10, minWidth: 20, alignItems: 'center', paddingHorizontal: 4 }}><Text style={{ color: 'white', fontSize: 10, lineHeight: 20, fontWeight: '900' }}>{unread.data.unread > 99 ? '99+' : unread.data.unread}</Text></View>}</TouchableOpacity>
      </View>
      <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={{ width: '100%', maxWidth: 1280, alignSelf: 'center', padding: 32, paddingBottom: 32 + insets.bottom, gap: 24 }}>
        {!independent && f.loading ? <><ActivityIndicator color={colors.primary} /><Text style={s.text}>Đang kiểm tra trạng thái Room đồ án...</Text></> : !independent && f.error ? <ErrorState error={f.error} retry={() => void f.refresh()} /> : children}
      </ScrollView>
    </View>
    <Modal visible={menu && !wide} transparent animationType="fade" onRequestClose={() => setMenu(false)}><View style={{ flex: 1, flexDirection: 'row', backgroundColor: colors.overlayDark }}><View style={{ width: Math.min(width - 40, 320), paddingTop: insets.top, paddingBottom: insets.bottom, backgroundColor: 'white' }}><TouchableOpacity accessibilityRole="button" accessibilityLabel="Đóng menu" onPress={() => setMenu(false)} style={{ padding: 16, alignSelf: 'flex-end' }}><Ionicons name="close" size={24} /></TouchableOpacity>{sidebar}</View><TouchableOpacity accessibilityRole="button" accessibilityLabel="Đóng menu" onPress={() => setMenu(false)} style={{ flex: 1 }} /></View></Modal>
    {notifications && <NotificationsPopup onClose={() => setNotifications(false)} />}
    <Modal visible={semesterOpen} transparent animationType="fade" onRequestClose={() => setSemesterOpen(false)}><View style={{ flex: 1, backgroundColor: colors.overlayDark, justifyContent: 'center', padding: 24 }}><View style={[s.card, { padding: 16 }]}>{f.semesters.map(semester => <TouchableOpacity key={semester.code} accessibilityRole="radio" accessibilityState={{ checked: semester.code === f.semester }} onPress={() => { f.selectSemester(semester.code); setSemesterOpen(false); }} style={{ padding: 12 }}><Text style={[s.text, { color: semester.code === f.semester ? colors.primary : colors.text }]}>{semester.code}</Text></TouchableOpacity>)}<TouchableOpacity accessibilityRole="button" accessibilityLabel="Đóng lựa chọn học kỳ" onPress={() => setSemesterOpen(false)} style={{ padding: 12 }}><Text style={s.text}>Đóng</Text></TouchableOpacity></View></View></Modal>
  </View>;
}
