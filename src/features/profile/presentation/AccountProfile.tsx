import { ActivityIndicator, StyleSheet, Text, View, useWindowDimensions } from 'react-native';
import { useQuery } from '@tanstack/react-query';
import { useAuth } from '@/contexts/AuthContext';
import { Avatar, ErrorState } from '@/core/ui/primitives';
import { colors } from '@/constants/colors';
import { authService } from '@/services/authService';

export function AccountProfile({ majorName }: { majorName?: string }) {
  const { user: session } = useAuth(); const { width } = useWindowDimensions();
  const query = useQuery({ queryKey: ['accountProfile', session?.id], queryFn: authService.getCurrentUser, enabled: !!session, refetchOnMount: 'always' });
  const user = query.data;
  const role = user?.role === 'ADMIN' ? 'Quản trị viên' : user?.role === 'LECTURER' ? 'LECTURER' : 'Sinh viên';
  const padding = width < 640 ? 24 : 32; const active = user?.status === 'ACTIVE';
  if (query.isPending) return <View style={{ minHeight: 288, alignItems: 'center', justifyContent: 'center', gap: 8 }}><ActivityIndicator color={colors.primary} /><Text style={p.value}>Đang tải thông tin hồ sơ...</Text></View>;
  if (query.error) return <ErrorState error={query.error} retry={() => void query.refetch()} />;
  const info = (label: string, value: string | null | undefined, icon: string, inset = true) => <View style={[inset ? p.field : {}, inset && { padding: width < 640 ? 16 : 20 }, { flexDirection: 'row', gap: 14 }]}><View style={p.icon}><Text style={{ fontSize: 16, color: colors.primary }}>{icon}</Text></View><View style={{ flex: 1, minWidth: 0, gap: 6 }}><Text style={p.label}>{label}</Text><Text style={p.value}>{value || 'Chưa cập nhật'}</Text></View></View>;
  return <View style={{ gap: 24 }}>
    <View style={[p.card, { padding: width < 768 ? 24 : 32, overflow: 'hidden' }]}><View style={{ position: 'absolute', bottom: 0, left: 0, right: 0, height: 6, experimental_backgroundImage: 'linear-gradient(90deg, #E65100, #FB923C, transparent)' }} /><View style={{ flexDirection: 'row', alignItems: 'center', gap: 16 }}><View style={[p.icon, { width: 48, height: 48, borderRadius: 16 }]}><Text style={{ fontSize: 24, color: colors.primary }}>✓</Text></View><View style={{ flex: 1, gap: 4 }}><Text style={p.eyebrow}>Tài khoản của tôi</Text><Text style={{ color: '#171717', fontSize: width < 640 ? 24 : 30, lineHeight: 36, fontWeight: '900', letterSpacing: -0.75 }}>Hồ sơ cá nhân</Text><Text style={[p.label, { fontSize: width < 640 ? 12 : 14, color: '#525252', lineHeight: 22 }]}>Thông tin định danh và vai trò trong hệ thống quản lý đồ án tốt nghiệp.</Text></View></View></View>
    <View style={{ flexDirection: width >= 1280 ? 'row' : 'column', gap: 24, alignItems: 'stretch' }}>
      <View style={[p.card, width >= 1280 && { flex: 0.8 }, { overflow: 'hidden' }]}><View style={{ height: 6, experimental_backgroundImage: 'linear-gradient(90deg, #E65100, #FB923C, #FED7AA)' }} /><View style={{ padding, gap: 16 }}>
        <View style={{ alignItems: 'center', gap: 12 }}><View style={{ borderWidth: 4, borderColor: 'rgba(255,255,255,0.8)', borderRadius: 80, backgroundColor: '#FFEDD5', padding: 4 }}><Avatar name={user?.fullName} uri={user?.avatarUrl} size={width < 640 ? 120 : 136} /><View style={{ position: 'absolute', right: -4, bottom: 0, width: 36, height: 36, borderRadius: 18, borderWidth: 4, borderColor: 'white', backgroundColor: colors.primary, alignItems: 'center', justifyContent: 'center' }}><Text style={{ color: 'white', fontSize: 14, fontWeight: '700' }}>✓</Text></View></View>
          <Text style={{ fontSize: width < 640 ? 20 : 24, lineHeight: 32, fontWeight: '900', textAlign: 'center', color: '#171717', marginTop: 8 }}>{user?.fullName || 'Chưa cập nhật họ tên'}</Text><Text style={[p.label, { textAlign: 'center', color: '#525252' }]}>{user?.email || 'Chưa cập nhật thư điện tử'}</Text><Text style={{ borderWidth: 1, borderColor: '#FED7AA', borderRadius: 999, backgroundColor: '#FFF7ED', color: colors.primary, paddingHorizontal: 20, paddingVertical: 8, fontSize: 12, fontWeight: '700', marginTop: 8 }}>♛ {role}</Text><Text style={p.label}>Thành viên hệ thống đồ án tốt nghiệp</Text>
        </View><View style={{ height: 1, backgroundColor: 'rgba(229,229,229,0.6)', marginVertical: 12 }} />{info('Mã số sinh viên', user?.studentCode, '🎓', false)}{info('Chuyên ngành', majorName, '🏛', false)}{info('Vai trò hệ thống', role, '👥', false)}
      </View></View>
      <View style={[p.card, width >= 1280 && { flex: 1.5 }, { padding, gap: 24, minWidth: 0 }]}><View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 12 }}><View style={{ gap: 4 }}><Text style={p.eyebrow}>Thông tin tài khoản</Text><Text style={{ fontSize: 20, lineHeight: 28, fontWeight: '900', color: '#171717' }}>Thông tin chi tiết</Text></View><Text style={[p.label, { padding: 8, borderRadius: 12, backgroundColor: 'rgba(255,255,255,0.8)', borderWidth: 1, borderColor: '#E5E5E5' }]}>Chỉ xem</Text></View>
        <View style={{ backgroundColor: 'rgba(255,247,237,0.6)', borderWidth: 1, borderColor: 'rgba(254,215,170,0.8)', borderRadius: 16, padding: 16, gap: 4 }}><Text style={[p.value, { color: colors.primary }]}>✦ Thông tin hồ sơ Đồ án tốt nghiệp</Text><Text style={[p.label, { color: '#525252', lineHeight: 19.5 }]}>Dữ liệu được đồng bộ trực tiếp từ danh sách do Phòng Đào tạo cung cấp vào hệ thống.</Text></View>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 16 }}>{[
          ['Họ và tên', user?.fullName, '♙'], ['Mã số sinh viên', user?.studentCode, '🎓'],
          ['Thư điện tử hệ thống', user?.email, '✉'], ['Chuyên ngành', majorName, '🏛'],
          ['Trạng thái tài khoản', active ? '● Đang hoạt động' : '● Vô hiệu hóa', '●'], ['Vai trò hệ thống', role, '♛'],
        ].map(([label, value, icon]) => <View key={label} style={{ flexBasis: width >= 640 ? '45%' : '100%', flexGrow: 1, minWidth: 0 }}>{info(label!, value, icon!)}</View>)}</View>
        <Text style={[p.label, { borderTopWidth: 1, borderColor: 'rgba(229,229,229,0.6)', paddingTop: 20 }]}>● Thông tin cấu hình theo phạm vi ngành học đồ án tốt nghiệp.</Text>
      </View>
    </View>
  </View>;
}
const p = StyleSheet.create({
  card: { borderRadius: 24, borderWidth: 1, borderColor: 'rgba(255,255,255,0.6)', backgroundColor: 'rgba(255,255,255,0.75)', boxShadow: '0 20px 50px rgba(0,0,0,0.05)' },
  field: { borderRadius: 16, borderWidth: 1, borderColor: 'rgba(255,255,255,0.8)', backgroundColor: 'rgba(255,255,255,0.6)', minWidth: 0 },
  icon: { width: 40, height: 40, borderRadius: 12, backgroundColor: 'rgba(255,237,213,0.8)', alignItems: 'center', justifyContent: 'center' },
  label: { color: '#737373', fontSize: 12, lineHeight: 16, fontWeight: '600' },
  value: { color: '#171717', fontSize: 14, lineHeight: 24, fontWeight: '700' },
  eyebrow: { fontSize: 12, lineHeight: 16, fontWeight: '700', letterSpacing: 0.6, textTransform: 'uppercase', color: '#E65100' },
});
