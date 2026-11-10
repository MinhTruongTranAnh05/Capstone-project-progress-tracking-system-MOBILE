import { StyleSheet } from 'react-native';
// Direct Tailwind values from students/Overview, MemberGroup, StudentProfileAndApply,
// ActivityHistory. Kept local so unrelated legacy screens do not change.
export const roomStyles = StyleSheet.create({
  card: { padding: 32, borderRadius: 24, backgroundColor: '#FFFFFF', borderWidth: 1, borderColor: '#E8E2D9', gap: 20, boxShadow: '0 1px 3px rgba(0,0,0,0.1)' },
  inset: { padding: 20, borderRadius: 24, backgroundColor: '#FBF9F5', borderWidth: 1, borderColor: '#E8E2D9', gap: 12 },
  row: { flexDirection: 'row', alignItems: 'center', flexWrap: 'wrap', gap: 12 },
  title: { fontSize: 30, lineHeight: 36, fontWeight: '900', letterSpacing: -0.75, color: '#2C2825' },
  heading: { fontSize: 14, lineHeight: 20, fontWeight: '900', color: '#2C2825' },
  text: { fontSize: 12, lineHeight: 16, color: '#6B635B' },
  small: { fontSize: 11, lineHeight: 16.5, color: '#6B635B' },
  button: { paddingHorizontal: 16, paddingVertical: 10, borderRadius: 12, alignItems: 'center', backgroundColor: '#E65100' },
  buttonText: { fontSize: 12, lineHeight: 16, color: '#FFFFFF', fontWeight: '700', textAlign: 'center' },
  input: { padding: 12, borderRadius: 16, borderWidth: 1, borderColor: '#E8E2D9', backgroundColor: '#FBF9F5', color: '#2C2825', fontSize: 12, lineHeight: 16 },
});
