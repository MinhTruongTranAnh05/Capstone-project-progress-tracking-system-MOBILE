import { Text, View, useWindowDimensions } from 'react-native';

export function AuthPromoBanner() {
  const { width } = useWindowDimensions();
  return <View style={{ backgroundColor: 'rgba(230,81,0,0.7)', padding: width < 640 ? 28 : 36, gap: 20, ...(width >= 1024 ? { flex: 1 } : {}), overflow: 'hidden', borderLeftWidth: 1, borderColor: 'rgba(255,255,255,0.3)' }}>
    <View style={{ position: 'absolute', right: -40, bottom: -40, width: 192, height: 192, borderRadius: 96, backgroundColor: 'rgba(255,255,255,0.08)' }} />
    <Text style={{ color: '#FFFFFF', fontSize: 12, lineHeight: 16, fontWeight: '700', letterSpacing: 0.6, backgroundColor: 'rgba(255,255,255,0.2)', paddingHorizontal: 12, paddingVertical: 4, borderRadius: 8, borderWidth: 1, borderColor: 'rgba(255,255,255,0.3)', alignSelf: 'flex-start' }}>Cổng thông tin Đồ án</Text>
    <Text style={{ color: '#FFFFFF', fontSize: width < 640 ? 20 : 24, lineHeight: width < 640 ? 27.5 : 33, fontWeight: '900', letterSpacing: -0.5 }}>Hệ thống ghép nhóm Đồ án tốt nghiệp chuyên ngành</Text>
    {['Ghép nhóm chuyên ngành khép kín đảm bảo tính chính xác cao.', 'Quy mô nhóm chuẩn mực từ 3 đến 5 thành viên chính thức.', 'Điều phối và kiểm duyệt minh bạch toàn bộ học kỳ bởi Giảng viên điều phối.'].map(text => <View key={text}
      style={{ flexDirection: 'row', alignItems: 'center', gap: 14, padding: 14, backgroundColor: 'rgba(255,255,255,0.15)', borderRadius: 16, borderWidth: 1, borderColor: 'rgba(255,255,255,0.3)' }}>
      <View style={{ width: 28, height: 28, borderRadius: 10, backgroundColor: 'white', alignItems: 'center', justifyContent: 'center' }}><Text style={{ color: '#E65100', fontWeight: '900', fontSize: 12 }}>✓</Text></View><Text style={{ color: '#FFFFFF', flex: 1, fontSize: 12, lineHeight: 20 }}>{text}</Text>
    </View>)}
    <View style={{ flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', gap: 8, marginTop: 8 }}><Text style={{ color: '#FFEDD5', fontSize: 11, fontWeight: '700' }}>MatchPoint FPT University</Text><Text style={{ color: '#FFEDD5', fontSize: 11, fontWeight: '700' }}>Hệ thống quản lý khép kín</Text></View>
  </View>;
}
