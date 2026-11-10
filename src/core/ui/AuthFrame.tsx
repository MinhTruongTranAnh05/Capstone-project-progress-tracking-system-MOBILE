import type { ReactNode } from 'react';
import { Image, KeyboardAvoidingView, Platform, ScrollView, StyleSheet, Text, View, useWindowDimensions } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { AuthPromoBanner } from '@/components/AuthPromoBanner';
import { colors, borderRadius } from '@/constants/colors';
import { authStyles } from '@/features/auth/presentation/authStyles';

export function AuthFrame({ children }: { children: ReactNode }) {
  const insets = useSafeAreaInsets();
  const { width } = useWindowDimensions();
  const showPromo = width >= 1024;
  const compact = width < 640;
  return <View style={{ flex: 1, width: '100%', minWidth: 0 }}>
    <Image source={require('../../../assets/fpt-bg.jpg')} style={StyleSheet.absoluteFill} resizeMode="cover" blurRadius={1} />
    <View style={{ position: 'absolute', inset: 0, backgroundColor: colors.authOverlay }} />
    <KeyboardAvoidingView style={{ flex: 1, width: '100%' }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
    <ScrollView style={{ flex: 1, width: '100%' }} keyboardShouldPersistTaps="handled" keyboardDismissMode="on-drag" contentContainerStyle={{ flexGrow: 1, width: '100%', paddingHorizontal: compact ? 16 : 24, paddingTop: insets.top + 24, paddingBottom: insets.bottom + 24, justifyContent: 'center', alignItems: 'center' }}>
      <View style={{ width: '100%', maxWidth: 896, minWidth: 0, flexShrink: 0, alignSelf: 'center', borderRadius: borderRadius['2xl'], borderWidth: 1, borderColor: 'rgba(255,255,255,0.5)', overflow: 'hidden', backgroundColor: 'rgba(255,255,255,0.25)', flexDirection: showPromo ? 'row' : 'column', boxShadow: '0 30px 90px rgba(0,0,0,0.2)' }}>
        <View style={{ ...(showPromo ? { flex: 1 } : { width: '100%' as const }), minWidth: 0, padding: compact ? 28 : 36, gap: 20, backgroundColor: 'white' }}>
          <View style={authStyles.brandRow}><View style={authStyles.logo}><Text style={authStyles.logoText}>✓</Text></View><Text style={authStyles.brand}>MatchPoint FPT</Text></View>
          {children}
          <View style={[authStyles.footer, compact && { flexDirection: 'column', alignItems: 'flex-start', gap: 2 }]}><Text style={authStyles.footerText}>© 2026 Đại học FPT</Text><Text style={authStyles.footerText}>Hệ thống Đồ án tốt nghiệp Đại học FPT</Text></View>
        </View>
        <AuthPromoBanner />
      </View>
    </ScrollView>
    </KeyboardAvoidingView>
  </View>;
}
