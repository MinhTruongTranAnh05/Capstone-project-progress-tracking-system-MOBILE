import { useEffect, useRef, useState } from 'react';
import { ActivityIndicator, Platform, Text, View } from 'react-native';
import { useQuery } from '@tanstack/react-query';
import { GoogleSignInButton, getGoogleSignInUnavailableReason } from './GoogleSignInButton';
import { Button, ui } from './FormationUI';
import { useAuth } from '@/contexts/AuthContext';
import { authService } from '@/services/authService';
import { getErrorMessage } from '@/services/apiError';
import { colors } from '@/constants/colors';
import { authStyles } from '@/features/auth/presentation/authStyles';
import { googleServerClientId } from '@/features/auth/domain/google';
import { getGoogleLoginMessage } from '@/features/auth/domain/messages';

export function GoogleAuthSection({ compact = false, disabled = false, onBusyChange }: { compact?: boolean; disabled?: boolean; onBusyChange?: (busy: boolean) => void }) {
  const { loginWithGoogle } = useAuth();
  const unavailable = getGoogleSignInUnavailableReason();
  const configuredClientId = googleServerClientId(Platform.OS,
    process.env.EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID, process.env.EXPO_PUBLIC_GOOGLE_MOBILE_WEB_CLIENT_ID);
  // The public endpoint advertises the browser client, so native builds use their
  // own explicit server audience. BE still validates the token at POST /auth/google.
  const settings = useQuery({ queryKey: ['public', 'googleConfig'], queryFn: authService.getGoogleConfig, enabled: Platform.OS === 'web' && !unavailable && !configuredClientId });
  const clientId = configuredClientId || (settings.data?.enabled ? settings.data.clientId : null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<unknown>(null);
  const mounted = useRef(false);
  useEffect(() => { mounted.current = true; return () => { mounted.current = false; }; }, []);
  return <View style={{ gap: compact ? 10 : 14 }}>
    {clientId || unavailable ? <GoogleSignInButton clientId={clientId || ''}
        disabled={disabled || busy || !!unavailable} onBusyChange={value => { if (mounted.current) { setBusy(value); onBusyChange?.(value); if (value) setError(null); } }}
        onCredential={async idToken => { await loginWithGoogle({ idToken }); }}
        onError={failure => { if (mounted.current) setError(failure); }} />
      : settings.isPending ? <><ActivityIndicator color={colors.primary} /><Text style={authStyles.body}>Đang kiểm tra đăng nhập Google...</Text></>
      : settings.isError ? <><Text accessibilityRole="alert" style={ui.error}>{getErrorMessage(settings.error)}</Text><Button title="Thử lại" secondary onPress={() => void settings.refetch()} /></>
      : <Text style={authStyles.footnote}>Đăng nhập Google chưa được bật: máy chủ chưa cấu hình Google.</Text>}
    {!!unavailable && <Text style={ui.notice}>{unavailable}</Text>}
    {busy && <ActivityIndicator color={colors.primary} />}
    {!!error && <Text accessibilityRole="alert" style={ui.error}>{getGoogleLoginMessage(error)}</Text>}
    {!compact && <Text style={authStyles.body}>Dùng email Google cá nhân đã có trong danh sách của phòng đào tạo. Tài khoản @fpt.edu.vn không được hỗ trợ cho đăng nhập sinh viên.</Text>}
  </View>;
}
