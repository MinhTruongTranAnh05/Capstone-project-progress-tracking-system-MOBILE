import { useState } from 'react';
import { Text, View, useWindowDimensions } from 'react-native';
import { useAuth } from '@/contexts/AuthContext';
import { GoogleAuthSection } from '@/components/GoogleAuthSection';
import { AuthFrame } from '@/core/ui/AuthFrame';
import { ui } from '@/components/FormationUI';
import { authStyles } from '@/features/auth/presentation/authStyles';
import { PasswordLoginForm } from '@/features/auth/presentation/PasswordLoginForm';

export default function LoginScreen() {
  const { sessionNotice } = useAuth();
  const [busy, setBusy] = useState(false);
  const { width } = useWindowDimensions();
  return <AuthFrame><View style={{ gap: 14 }}>
    <View style={{ gap: 4 }}><Text accessibilityRole="header" style={[authStyles.heading, width >= 640 && { fontSize: 24, lineHeight: 32 }]}>Đăng nhập hệ thống</Text>
    <Text style={authStyles.body}>Sinh viên xác thực bằng Google; Quản trị viên và Điều phối viên dùng mật khẩu hệ thống.</Text></View>
    {!!sessionNotice && <Text accessibilityRole="alert" style={ui.error}>{sessionNotice}</Text>}
    <PasswordLoginForm disabled={busy} onBusyChange={setBusy} />
    <View style={[authStyles.separator, { marginTop: 2 }]}><View style={authStyles.separatorLine} /><Text style={authStyles.separatorText}>Hoặc đăng nhập bằng Google</Text><View style={authStyles.separatorLine} /></View>
    <GoogleAuthSection compact disabled={busy} onBusyChange={setBusy} />
  </View></AuthFrame>;
}
