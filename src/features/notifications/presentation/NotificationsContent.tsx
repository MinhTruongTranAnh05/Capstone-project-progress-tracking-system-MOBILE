import { Text, TouchableOpacity, View } from 'react-native';
import { useQuery } from '@tanstack/react-query';
import { useAuth } from '@/contexts/AuthContext';
import { ErrorState } from '@/core/ui/primitives';
import { useNotificationAction } from './useNotificationAction';
import { notificationService } from '@/services/notificationService';
import { getNotificationPresentation } from '../domain/presentation';

export function NotificationsContent({ compact = false, onOpenRequest }: { compact?: boolean; onOpenRequest?: (requestId: string, groupId: string | null) => void }) {
  const { user } = useAuth(); const action = useNotificationAction();
  const count = useQuery({ queryKey: ['formation', user?.id, 'unread'], queryFn: () => notificationService.getUnreadCount(), enabled: !!user, refetchOnMount: 'always' });
  const query = useQuery({ queryKey: ['formation', user?.id, 'notifications'], queryFn: ({ signal }) => notificationService.getNotifications(undefined, signal), enabled: !!user, refetchOnMount: 'always' });
  const items = query.data?.content ?? [];
  const read = (item: (typeof items)[number]) => item.read || item.readAt != null;
  return <View>
    {action.feedback}
    <View style={{ paddingHorizontal: 20, paddingVertical: 16, backgroundColor: '#FBF9F5', borderBottomWidth: 1, borderColor: '#E8E2D9', flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 12 }}>
      <View style={{ flex: 1, gap: 2 }}>{!compact && <Text style={{ fontSize: 12, fontWeight: '900', letterSpacing: 0.6, color: '#2C2825', textTransform: 'uppercase' }}>Trung tâm Thông báo</Text>}<Text style={{ color: '#6B635B', fontSize: 11, lineHeight: 16.5 }}>Bạn có <Text style={{ color: '#E65100', fontWeight: '700' }}>{count.data?.unread ?? 0}</Text> thông báo chưa đọc</Text></View>
      <TouchableOpacity accessibilityRole="button" disabled={!count.data?.unread || action.busy} onPress={() => action.run(() => notificationService.markAllAsRead())} style={{ borderWidth: 1, borderColor: '#E8E2D9', borderRadius: 12, backgroundColor: 'white', paddingHorizontal: 12, paddingVertical: 6, opacity: count.data?.unread ? 1 : 0.4 }}><Text style={{ color: '#E65100', fontSize: 11, fontWeight: '800' }}>Đọc tất cả</Text></TouchableOpacity>
    </View>
    {count.error && <ErrorState error={count.error} retry={() => void count.refetch()} />}
    {query.isPending && <Text style={{ fontSize: 12, color: '#6B635B', textAlign: 'center', paddingVertical: 48 }}>Đang tải thông báo...</Text>}
    {query.error && <ErrorState error={query.error} retry={() => void query.refetch()} />}
    {query.isSuccess && !items.length && <View style={{ paddingHorizontal: 24, paddingVertical: 48, alignItems: 'center', gap: 8 }}><Text style={{ fontSize: 30 }}>🔔</Text><Text style={{ fontSize: 12, color: '#2C2825', fontWeight: '900' }}>Chưa có thông báo nào</Text><Text style={{ color: '#6B635B', fontSize: 11 }}>Các cập nhật mới từ hệ thống sẽ hiển thị tại đây.</Text></View>}
    {items.map(item => <View key={item.id} style={{ paddingHorizontal: 20, paddingVertical: 14, backgroundColor: read(item) ? 'white' : 'rgba(255,247,237,0.5)', opacity: read(item) ? 0.8 : 1, borderBottomWidth: 1, borderColor: 'rgba(232,226,217,0.6)', flexDirection: 'row', gap: 14 }}>
      <View style={{ width: 36, height: 36, borderRadius: 16, borderWidth: 1, borderColor: '#E8E2D9', backgroundColor: 'white', alignItems: 'center', justifyContent: 'center' }}><Text style={{ fontSize: 16 }}>{getNotificationPresentation(item.type, item.message).icon}</Text></View>
      <View style={{ flex: 1, minWidth: 0, gap: 4 }}><View style={{ flexDirection: 'row', justifyContent: 'space-between', gap: 8 }}><Text style={{ flex: 1, fontSize: 10, lineHeight: 15, color: '#E65100', fontWeight: '900', textTransform: 'uppercase', letterSpacing: 0.5 }}>{getNotificationPresentation(item.type, item.message).label}</Text>{!read(item) && <View style={{ width: 8, height: 8, borderRadius: 4, backgroundColor: '#E65100' }} />}</View>
        <Text style={{ fontSize: 12, lineHeight: 19.5, fontWeight: '700', color: '#2C2825' }}>{item.message}</Text>
        {!!item.details && <Text style={{ fontSize: 11, color: '#6B635B', backgroundColor: 'white', borderWidth: 1, borderColor: '#E8E2D9', padding: 8, borderRadius: 12 }}>Chi tiết: {item.details}</Text>}
        {onOpenRequest && item.entityId && item.type === 'LEADER_LEAVE_REQUESTED' && <TouchableOpacity accessibilityRole="button" onPress={() => { onOpenRequest(item.entityId!, item.groupId); if (!read(item)) action.run(() => notificationService.markAsRead(item.id)); }}><Text style={{ fontSize: 11, fontWeight: '900', color: '#E65100' }}>Xem yêu cầu rời nhóm →</Text></TouchableOpacity>}
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', gap: 8, paddingTop: 4 }}><Text style={{ fontSize: 10, color: '#8A8178' }}>{item.createdAt ? new Date(item.createdAt).toLocaleString('vi-VN') : ''}</Text>{!read(item) && <TouchableOpacity accessibilityRole="button" disabled={action.busy} onPress={() => action.run(() => notificationService.markAsRead(item.id))}><Text style={{ fontSize: 10, fontWeight: '800', color: '#E65100' }}>Đánh dấu đã đọc</Text></TouchableOpacity>}</View>
      </View>
    </View>)}
    <View style={{ backgroundColor: '#FBF9F5', borderTopWidth: 1, borderColor: '#E8E2D9', padding: 12 }}><TouchableOpacity accessibilityRole="button" onPress={() => { void query.refetch(); void count.refetch(); }} style={{ backgroundColor: 'white', borderWidth: 1, borderColor: '#E8E2D9', paddingVertical: 8, borderRadius: 12, alignItems: 'center' }}><Text style={{ fontSize: 12, color: '#6B635B', fontWeight: '800' }}>Làm mới thông báo</Text></TouchableOpacity></View>
  </View>;
}
