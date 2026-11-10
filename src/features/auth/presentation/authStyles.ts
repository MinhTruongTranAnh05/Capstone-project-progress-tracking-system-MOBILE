import { StyleSheet } from 'react-native';
import { colors } from '@/constants/colors';

export const authStyles = StyleSheet.create({
  brandRow: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  logo: { width: 32, height: 32, borderRadius: 12, backgroundColor: colors.primary, alignItems: 'center', justifyContent: 'center', boxShadow: '0 3px 6px rgba(230,81,0,0.18)' },
  logoText: { color: colors.textLight, fontSize: 12, fontWeight: '700' },
  brand: { color: colors.authText, fontSize: 14, fontWeight: '900', letterSpacing: -0.2 },
  heading: { color: colors.authText, fontSize: 20, lineHeight: 28, fontWeight: '900', letterSpacing: -0.5 },
  body: { color: colors.authBody, fontSize: 12, lineHeight: 19.5, fontWeight: '500' },
  label: { color: '#262626', fontSize: 12, lineHeight: 16, fontWeight: '700' },
  fieldError: { color: colors.error, fontSize: 12, lineHeight: 18 },
  input: { backgroundColor: 'rgba(255,255,255,0.9)', borderWidth: 1, borderColor: '#E5E5E5', borderRadius: 12, minWidth: 0, paddingHorizontal: 14, paddingVertical: 10, fontSize: 12, lineHeight: 16, color: colors.authText },
  primaryButton: { backgroundColor: colors.primary, borderRadius: 12, padding: 12, alignItems: 'center', justifyContent: 'center', boxShadow: '0 4px 6px rgba(0,0,0,0.1)' },
  primaryButtonText: { color: colors.textLight, fontSize: 12, lineHeight: 16, fontWeight: '700', textAlign: 'center' },
  separator: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  separatorLine: { flex: 1, height: 1, backgroundColor: colors.authBorder },
  separatorText: { color: colors.authText, flexShrink: 1, textAlign: 'center', fontSize: 12, lineHeight: 18, fontWeight: '600' },
  footnote: { color: colors.authBody, fontSize: 13, lineHeight: 20 },
  footer: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', borderTopWidth: 1, borderTopColor: colors.authBorder, paddingTop: 12, gap: 8 },
  footerText: { color: colors.authText, fontSize: 11, lineHeight: 16.5 },
});
