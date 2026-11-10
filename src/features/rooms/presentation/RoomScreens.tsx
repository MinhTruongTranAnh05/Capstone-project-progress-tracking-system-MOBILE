import { Children, useEffect, useRef, useState, type ReactNode } from 'react';
import { ActivityIndicator, Modal, Text, TextInput, TouchableOpacity, View, useWindowDimensions } from 'react-native';
import { Redirect } from 'expo-router';
import { useMutation, useQuery } from '@tanstack/react-query';
import { useAuth } from '@/contexts/AuthContext';
import { colors } from '@/constants/colors';
import { ConfirmButton, ErrorState } from '@/core/ui/primitives';
import { getErrorMessage } from '@/services/apiError';
import type { User } from '@/types/auth';
import { roomApi } from '../data/roomApi';
import { belongsToRoom, isRoomFinalized, type GroupMember, type Room } from '../domain/models';
import { useRooms } from './RoomContext';
import { RoomShell } from './RoomShell';
import { roomStyles as s } from './roomStyles';

function ActionButton({ title, onPress, disabled, color = colors.primary }: { title: string; onPress?: () => void; disabled?: boolean; color?: string }) {
  return <TouchableOpacity accessibilityRole="button" accessibilityState={{ disabled: !!disabled }} disabled={disabled} onPress={onPress} style={[s.button, { backgroundColor: color }, disabled && { opacity: 0.5 }]}><Text style={s.buttonText}>{title}</Text></TouchableOpacity>;
}
function Label({ children, color = colors.primary, background = '#FFEDD5' }: { children: ReactNode; color?: string; background?: string }) {
  return <View style={{ alignSelf: 'flex-start', borderRadius: 8, paddingHorizontal: 10, paddingVertical: 4, backgroundColor: background }}><Text style={{ fontSize: 10, lineHeight: 15, fontWeight: '900', color }}>{children}</Text></View>;
}
function ResponsiveGrid({ children, largeColumns = 3 }: { children: ReactNode; largeColumns?: number }) {
  const { width } = useWindowDimensions(); const [measured, setMeasured] = useState(0);
  const columns = width >= 1024 ? largeColumns : width >= 640 ? 2 : 1;
  return <View onLayout={event => setMeasured(event.nativeEvent.layout.width)} style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 16, alignItems: 'stretch' }}>{Children.toArray(children).map((child, index) => <View key={index} style={{ width: columns === 1 || !measured ? '100%' : (measured - 16 * (columns - 1)) / columns }}>{child}</View>)}</View>;
}
function useRoomAction() {
  const f = useRooms(); const pending = useRef(false); const [toast, setToast] = useState('');
  const mutation = useMutation({ mutationFn: (task: () => Promise<string>) => task(), onSuccess: async message => { setToast(message); await f.refresh(); }, onSettled: () => { pending.current = false; } });
  useEffect(() => { if (!toast) return; const timer = setTimeout(() => setToast(''), 3000); return () => clearTimeout(timer); }, [toast]);
  return { busy: mutation.isPending, run: (task: () => Promise<string>) => { if (!pending.current) { pending.current = true; setToast(''); mutation.mutate(task); } },
    feedback: mutation.error ? <Text accessibilityRole="alert" style={{ color: colors.error, fontSize: 12 }}>{getErrorMessage(mutation.error)}</Text> : toast ? <Text accessibilityRole="alert" style={{ backgroundColor: colors.text, color: 'white', padding: 16, borderRadius: 16, fontSize: 12, fontWeight: '700' }}>{toast}</Text> : null };
}
export function RoomHomeScreen() {
  const f = useRooms();
  return <RoomShell>{f.room ? <RoomOverview key={f.room.id} room={f.room} /> : f.semester ? <RoomSearch key={f.semester} /> : <Text style={s.text}>Chưa có học kỳ.</Text>}</RoomShell>;
}

function SkillsForm({ profile }: { profile: User }) {
  const [skills, setSkills] = useState(profile.skills ?? ''); const action = useRoomAction();
  return <View style={[s.card, { padding: 24, gap: 12 }]}><Text style={s.heading}>📄 Hồ sơ & Kỹ năng cá nhân</Text>{action.feedback}
    <TextInput accessibilityLabel="Hồ sơ & Kỹ năng cá nhân" multiline value={skills} onChangeText={setSkills} placeholder="Nhập kỹ năng của bạn (VD: ReactJS, Tailwind, Spring Boot...)" style={[s.input, { minHeight: 80, textAlignVertical: 'top' }]} />
    <View style={{ alignSelf: 'flex-start' }}><ActionButton title="Lưu hồ sơ" disabled={action.busy} onPress={() => action.run(async () => { await roomApi.saveSkills(profile, skills); return 'Đã lưu thông tin kỹ năng hồ sơ!'; })} /></View>
  </View>;
}
function RoomSearch() {
  const f = useRooms(); const [search, setSearch] = useState(''); const action = useRoomAction();
  const rooms = useQuery({ queryKey: [...f.key, 'search', f.semester], queryFn: ({ signal }) => roomApi.search(f.semester, signal) });
  const profile = useQuery({ queryKey: [...f.key, 'profile'], queryFn: ({ signal }) => roomApi.profile(signal) });
  const requests = useQuery({ queryKey: [...f.key, 'myRequests', f.semester], queryFn: ({ signal }) => roomApi.myRequests(f.semester, signal) });
  const invites = requests.data?.filter(item => item.status === 'PENDING' && item.type === 'INVITE') ?? [];
  const filtered = rooms.data?.filter(room => room.name.toLowerCase().includes(search.toLowerCase()) || room.wantedSkills?.toLowerCase().includes(search.toLowerCase())) ?? [];
  return <View style={{ gap: 24 }}>{action.feedback}
    <View style={[s.card, { padding: 24, gap: 16, backgroundColor: 'rgba(255,247,237,0.2)', borderColor: '#FED7AA' }]}><Text style={[s.heading, { color: colors.primary, textTransform: 'uppercase', letterSpacing: 1 }]}>📬 Lời mời tham gia phòng từ các Trưởng nhóm khác ({invites.length})</Text>
      {requests.isPending && <ActivityIndicator color={colors.primary} />}{requests.error && <ErrorState error={requests.error} retry={() => void requests.refetch()} />}
      {requests.isSuccess && !invites.length && <Text style={[s.text, { fontStyle: 'italic' }]}>Bạn chưa nhận được lời mời tham gia phòng nào từ các Trưởng nhóm khác.</Text>}
      {invites.map(invite => <View key={invite.id} style={[s.inset, { backgroundColor: 'white', borderColor: '#FED7AA', padding: 16, borderRadius: 16 }]}><Text style={s.heading}>Phòng: {invite.groupName || invite.groupCode || 'Phòng đồ án'}</Text><Text style={s.small}>Trưởng nhóm đã gửi lời mời bạn gia nhập đội ngũ. Hãy phản hồi bên dưới.</Text><View style={s.row}><ActionButton title="✓ Chấp nhận" color="#059669" disabled={action.busy} onPress={() => action.run(async () => { await roomApi.answer(invite.id, true); return 'Đã chấp nhận lời mời vào phòng thành công!'; })} /><ActionButton title="✕ Từ chối" color="#DC2626" disabled={action.busy} onPress={() => action.run(async () => { await roomApi.answer(invite.id, false, 'Từ chối lời mời'); return 'Đã từ chối lời mời.'; })} /></View></View>)}
    </View>
    {profile.isPending && <ActivityIndicator color={colors.primary} />}{profile.error && <ErrorState error={profile.error} retry={() => void profile.refetch()} />}{profile.data && <SkillsForm key={profile.data.id} profile={profile.data} />}
    <View style={[s.card, { padding: 24, gap: 16 }]}><View style={{ borderBottomWidth: 1, borderColor: colors.border, paddingBottom: 12, gap: 8 }}><Text style={s.heading}>🔍 Tìm Phòng trong Ngành học</Text><Text style={s.small}>Vào Phòng trống sẽ trở thành Trưởng nhóm. Phòng mở tự do vào ngay, Phòng khóa cần Trưởng nhóm duyệt.</Text><TextInput accessibilityLabel="Tìm theo tên Phòng hoặc kỹ năng cần tuyển" value={search} onChangeText={setSearch} placeholder="Tìm theo tên Phòng hoặc kỹ năng cần tuyển..." style={[s.input, { borderRadius: 12, paddingHorizontal: 16, paddingVertical: 8 }]} /></View>
      {rooms.isPending && <Text style={s.text}>Đang tải danh sách Phòng...</Text>}{rooms.error && <ErrorState error={rooms.error} retry={() => void rooms.refetch()} />}
      {rooms.isSuccess && !filtered.length && <Text style={[s.text, { textAlign: 'center', paddingVertical: 32, fontStyle: 'italic' }]}>Không tìm thấy Room nào phù hợp.</Text>}
      <ResponsiveGrid>{filtered.map(room => <View key={room.id} style={[s.inset, { flex: 1, justifyContent: 'space-between' }]}><View style={{ gap: 4 }}><View style={[s.row, { justifyContent: 'space-between' }]}><Text style={[s.heading, { color: colors.primary }]}>{room.name}</Text><Label background="#E5E7EB" color={colors.text}>{room.size}/{room.maxSize} người</Label></View><Text style={s.small}>Kỹ năng cần: {room.wantedSkills || 'Chưa cập nhật'}</Text></View>
        <ActionButton title={room.size === 0 ? '👑 Vào và làm Trưởng nhóm' : room.locked ? '🔒 Gửi đơn xin vào' : '🚀 Vào ngay'} color={room.size === 0 ? '#9333EA' : room.locked ? '#D97706' : colors.primary} disabled={action.busy} onPress={() => action.run(async () => { await roomApi.join(room.id); return room.locked ? 'Đã gửi yêu cầu vào Room đang khóa tới Trưởng nhóm!' : 'Vào Room thành công!'; })} />
      </View>)}</ResponsiveGrid>
    </View>
  </View>;
}

function MemberCard({ member, room, compact = false }: { member: GroupMember; room: Room; compact?: boolean }) {
  const { user } = useAuth(); const f = useRooms(); const action = useRoomAction();
  const me = member.userId === user?.id;
  return <View style={[s.inset, { gap: 16, borderColor: me ? '#6EE7B7' : member.leader ? '#FDBA74' : colors.border, backgroundColor: me ? '#F0FDF9' : member.leader ? '#FFFAF5' : colors.background, experimental_backgroundImage: me ? `linear-gradient(${compact ? '180deg' : '90deg'}, rgba(236,253,245,0.5), white, white)` : member.leader ? `linear-gradient(${compact ? '180deg' : '90deg'}, rgba(255,247,237,0.5), white, white)` : undefined }]}>
    {action.feedback}<View style={[s.row, { flexDirection: compact ? 'column' : 'row', alignItems: compact ? 'center' : 'flex-start', gap: 16 }]}>
      <View style={{ width: compact ? 56 : 48, height: compact ? 56 : 48, borderRadius: 16, backgroundColor: me ? '#059669' : member.leader ? colors.primary : colors.text, alignItems: 'center', justifyContent: 'center' }}><Text style={{ color: 'white', fontSize: compact ? 14 : 12, fontWeight: '900' }}>{member.fullName.slice(0, 2).toUpperCase()}</Text></View>
      <View style={{ gap: 6, flex: compact ? undefined : 1, alignItems: compact ? 'center' : 'flex-start' }}><Text style={[s.heading, { fontSize: compact ? 12 : 14 }]}>{member.fullName}</Text><Text style={[s.text, { color: colors.primary, fontWeight: '700' }]}>{member.studentCode}</Text>
        {!compact && <Text style={s.small}>✉️ Email: {member.profile?.full && member.profile.email ? member.profile.email : me ? user?.email : 'Chưa có email'}</Text>}
        <Label background={me ? '#D1FAE5' : member.leader ? '#FEF3C7' : 'white'} color={me ? '#065F46' : member.leader ? '#78350F' : colors.textSecondary}>{compact ? me ? 'Thành viên (Bạn)' : member.leader ? 'Trưởng nhóm' : 'Thành viên' : member.leader ? '👑 Trưởng nhóm' : me ? '👤 Tài khoản của bạn' : 'Thành viên'}</Label>
      </View>
    </View>
    {!compact && f.isLeader && !member.leader && !isRoomFinalized(room) && <View style={s.row}>
      <ActionButton title="⭐ Nhường Leader" color="#7E22CE" disabled />
      <ConfirmButton title="✕ Xóa khỏi phòng" tone="danger" message={`Xác nhận đưa ${member.fullName} ra khỏi Room?`} busy={action.busy} onConfirm={() => action.run(async () => { await roomApi.kick(room.id, member.userId); return ''; })} />
    </View>}
  </View>;
}

function RoomOverview({ room }: { room: Room }) {
  const f = useRooms(); const action = useRoomAction();
  const [rejectId, setRejectId] = useState<string | null>(null); const [reason, setReason] = useState(''); const [studentCode, setStudentCode] = useState('');
  const semester = useQuery({ queryKey: [...f.key, 'detail', f.semester], queryFn: ({ signal }) => roomApi.semester(f.semester, signal) });
  const requests = useQuery({ queryKey: [...f.key, 'requests', room.id], queryFn: ({ signal }) => roomApi.requests(room.id, signal) });
  const applications = requests.data?.filter(r => r.status === 'PENDING' && r.type === 'APPLY') ?? [];
  const finalized = isRoomFinalized(room); const requested = room.finalizeStatus === 'REQUESTED';
  return <View style={{ gap: 24, paddingBottom: 48 }}>{action.feedback}
    <View style={{ backgroundColor: finalized ? '#059669' : '#EA580C', experimental_backgroundImage: finalized ? 'linear-gradient(90deg, #059669, #0D9488, #0E7490)' : 'linear-gradient(90deg, #EA580C, #D97706, #CA8A04)', borderRadius: 24, padding: 24, gap: 4, boxShadow: '0 20px 25px rgba(0,0,0,0.1)' }}><Label background="rgba(255,255,255,0.2)" color="white">{finalized ? 'Đã duyệt chính thức' : 'Phòng Thảo Luận & Lập Nhóm'}</Label><Text style={{ color: 'white', fontSize: 16, lineHeight: 24, fontWeight: '900' }}>{finalized ? 'Phòng đã được duyệt chốt thành Nhóm Đồ án Chính thức!' : 'Tiến trình ghép nhóm đang diễn ra'}</Text><Text style={{ color: '#FFF7ED', fontSize: 11, lineHeight: 16.5 }}>{finalized ? 'Danh sách thành viên trong phòng đã được khóa và không thể thay đổi nữa.' : 'Hoàn tất sĩ số và chuẩn bị sẵn sàng để báo chốt với Giảng viên điều phối.'}</Text></View>
    {room.locked && !finalized && <View style={[s.inset, { padding: 16, borderRadius: 16, backgroundColor: '#FFFBEB', borderColor: '#FDE68A' }]}><Text style={[s.heading, { fontSize: 12, color: '#78350F' }]}>🔒 Phòng đang ở trạng thái KHÓA!</Text></View>}
    <View style={s.card}><View style={s.row}><Label>{room.code || 'PHÒNG THẢO LUẬN'}</Label></View><Text style={s.title}>Phòng: {room.name}</Text><Text style={s.text}>🏛️ Chuyên ngành đào tạo: <Text style={{ color: colors.text, fontWeight: '700' }}>{room.majorCode || room.majorName}</Text></Text>
      {semester.error ? <ErrorState error={semester.error} retry={() => void semester.refetch()} /> : <Text style={s.text}>👤 Giảng viên điều phối (Moderator): <Text style={{ color: colors.primary, fontWeight: '700' }}>{semester.isPending ? 'Đang tải...' : semester.data?.moderator?.fullName || 'Chưa phân công'}</Text></Text>}
      <View style={[s.inset, { borderRadius: 16 }]}><View style={[s.row, { justifyContent: 'space-between' }]}><Text style={[s.text, { fontWeight: '700' }]}>👥 Sĩ số nhóm hiện tại</Text><Label background="#D1FAE5" color="#047857">{room.members.length}/{room.maxSize} người</Label></View><View style={{ height: 10, backgroundColor: colors.border, borderRadius: 5, overflow: 'hidden' }}><View style={{ height: 10, width: `${Math.min(100, Math.round(room.members.length / room.maxSize * 100))}%`, backgroundColor: '#10B981' }} /></View><Text style={s.small}>Quy định: {room.minSize} - {room.maxSize} bạn</Text></View>
    </View>
    <View style={s.card}><Text style={[s.heading, { textTransform: 'uppercase', letterSpacing: 1 }]}>Thành viên chính thức trong phòng ({room.members.length})</Text><Text style={s.text}>Danh sách thành viên thực tế từ cơ sở dữ liệu học kỳ.</Text><ResponsiveGrid largeColumns={5}>{room.members.map(member => <MemberCard key={member.userId} member={member} room={room} compact />)}</ResponsiveGrid></View>
    {f.isLeader && !finalized && <>
      <View style={[s.card, { padding: 24, gap: 16 }]}><Text style={[s.heading, { fontSize: 12, color: colors.textSecondary, textTransform: 'uppercase', letterSpacing: 1 }]}>🔒 Quản trị trạng thái phòng & Báo chốt</Text><Text style={s.small}>Trạng thái khóa: {room.locked ? 'Đang Khóa' : 'Đang Mở tự do'}</Text>
        <ActionButton title={requested ? 'Hủy báo chốt' : '📌 Báo chốt / Chốt danh sách phòng gửi Giảng viên'} color="#059669" disabled={action.busy} onPress={() => action.run(async () => { if (requested) await roomApi.withdrawFinalize(room.id); else await roomApi.requestFinalize(room.id); return requested ? 'Đã hủy yêu cầu báo chốt.' : 'Đã gửi báo chốt phòng thành công đến Giảng viên (Moderator)!'; })} />
        <ActionButton title={room.locked ? '🔓 Mở khóa phòng ngay' : '🔒 Khóa phòng ngay'} disabled={action.busy} onPress={() => action.run(async () => { await roomApi.lock(room.id, !room.locked); return room.locked ? 'Đã mở khóa phòng thành công!' : 'Đã khóa phòng thành công!'; })} />
      </View>
      <View style={[s.card, { padding: 24, gap: 16 }]}><Text style={[s.heading, { fontSize: 12, color: colors.textSecondary, textTransform: 'uppercase', letterSpacing: 1 }]}>✉️ Mời thành viên bằng Mã số sinh viên</Text><TextInput accessibilityLabel="Mã số sinh viên" value={studentCode} onChangeText={setStudentCode} placeholder="Nhập MSSV (VD: SE192639)..." style={s.input} /><ActionButton title="Gửi lời mời tham gia" color={colors.text} disabled={action.busy || !studentCode.trim()} onPress={() => action.run(async () => { const code = studentCode.trim().toUpperCase(); await roomApi.invite(room.id, code); setStudentCode(''); return `Đã gửi lời mời thành công đến sinh viên ${code}!`; })} /></View>
      <View style={[s.card, { padding: 24 }]}><Text style={s.heading}>Đơn xin vào phòng / Ứng tuyển đang chờ ({applications.length})</Text>
        {requests.isPending && <ActivityIndicator color={colors.primary} />}{requests.error && <ErrorState error={requests.error} retry={() => void requests.refetch()} />}
        {requests.isSuccess && !applications.length && <Text style={[s.text, { textAlign: 'center', fontStyle: 'italic', paddingVertical: 16 }]}>Hiện không có yêu cầu xin vào phòng nào đang chờ xử lý.</Text>}
        {applications.map(request => <View key={request.id} style={[s.inset, { borderRadius: 16, padding: 16 }]}><Text style={s.heading}>{request.student.fullName} ({request.student.studentCode})</Text>{request.message && <Text style={s.text}>{request.message}</Text>}<View style={s.row}><ActionButton title="✓ Duyệt" color="#059669" disabled={action.busy} onPress={() => action.run(async () => { await roomApi.answer(request.id, true); return 'Đã chấp nhận yêu cầu tham gia của sinh viên thành công!'; })} /><ActionButton title="✕ Từ chối" color="#DC2626" disabled={action.busy} onPress={() => { setRejectId(request.id); setReason(''); }} /></View></View>)}
      </View>
    </>}
    <Modal visible={!!rejectId} transparent animationType="fade" onRequestClose={() => setRejectId(null)}><View style={{ flex: 1, padding: 16, backgroundColor: 'rgba(0,0,0,0.4)', justifyContent: 'center', alignItems: 'center' }}><View style={[s.card, { padding: 24, width: '100%', maxWidth: 448, gap: 16 }]}><Text style={s.heading}>Từ chối đơn xin vào phòng</Text>{action.feedback}<TextInput accessibilityLabel="Lý do từ chối" multiline value={reason} onChangeText={setReason} placeholder="Nhập lý do từ chối..." style={[s.input, { minHeight: 80 }]} /><View style={s.row}><ActionButton title="Hủy" color={colors.textSecondary} disabled={action.busy} onPress={() => setRejectId(null)} /><ActionButton title="Xác nhận từ chối" color="#DC2626" disabled={!reason.trim() || action.busy} onPress={() => { if (rejectId) action.run(async () => { await roomApi.answer(rejectId, false, reason.trim()); setRejectId(null); return 'Đã từ chối yêu cầu.'; }); }} /></View></View></View></Modal>
  </View>;
}

export function RoomMembersScreen() {
  const f = useRooms();
  if (!f.loading && !f.error && !f.room) return <Redirect href="/(tabs)" />;
  return <RoomShell>{f.room && <View style={{ gap: 24, paddingBottom: 48 }}>{isRoomFinalized(f.room) && <View style={[s.inset, { backgroundColor: '#ECFDF5', borderColor: '#A7F3D0', borderRadius: 16, padding: 16 }]}><Text style={s.heading}>🔒 Danh sách thành viên đã được khóa cố định</Text><Text style={s.small}>Sau khi Moderator duyệt chốt nhóm, mọi thay đổi thành viên hoặc trưởng nhóm cần thông qua Đơn xin chuyển nhóm.</Text><Text style={s.text}>Mã nhóm: {f.room.code}</Text></View>}<View style={s.card}><Text style={[s.heading, { textTransform: 'uppercase', letterSpacing: 1 }]}>👥 Thành viên chính thức trong phòng ({f.room.members.length} người)</Text><Text style={s.text}>Quản lý phân quyền và danh sách thành viên thực tế của nhóm.</Text>{f.room.members.map(member => <MemberCard key={member.userId} member={member} room={f.room!} />)}</View></View>}</RoomShell>;
}

export function RoomHistoryScreen() {
  const f = useRooms(); const { user } = useAuth();
  const query = useQuery({ queryKey: [...f.key, 'history', f.semester, f.rooms.filter(r => !!user && (belongsToRoom(r, user.id) || r.leaderId === user.id)).map(r => r.id)], enabled: !!f.semester && !f.loading && !f.error,
    queryFn: async ({ signal }) => {
      const owned = f.rooms.filter(r => !!user && (belongsToRoom(r, user.id) || r.leaderId === user.id));
      const requests = (await Promise.all(owned.map(async room => (await roomApi.requests(room.id, signal)).map(request => ({ ...request, roomName: room.name || room.code || request.groupName }))))).flat();
      return requests.sort((a, b) => Date.parse(b.createdAt || '1970-01-01') - Date.parse(a.createdAt || '1970-01-01'));
    } });
  return <RoomShell><View style={[s.card, { gap: 24 }]}><View style={{ borderBottomWidth: 1, borderColor: colors.border, paddingBottom: 16, gap: 4 }}><Label>📜 NHẬT KÝ HOẠT ĐỘNG</Label><Text style={[s.heading, { fontSize: 16, lineHeight: 24 }]}>Lịch sử yêu cầu & Lời mời trong học kỳ</Text><Text style={s.text}>Toàn bộ lịch sử các lượt gửi đơn, lời mời và trạng thái xử lý của phòng bạn tham gia.</Text><Text style={s.text}>Tổng số: {query.data?.length ?? 0} hoạt động</Text></View>
    {query.isPending && <Text style={s.text}>Đang tải lịch sử hoạt động từ hệ thống...</Text>}{query.error && <ErrorState error={query.error} retry={() => void query.refetch()} />}
    {query.isSuccess && !query.data.length && <View style={[s.inset, { padding: 40, borderStyle: 'dashed', alignItems: 'center' }]}><Text style={s.heading}>Chưa có lịch sử hoạt động</Text><Text style={s.small}>Không ghi nhận yêu cầu hoặc lời mời nào trong phòng của bạn.</Text></View>}
    {query.data?.map(item => <View key={item.id} style={[s.inset, { padding: 16, borderRadius: 16 }]}><View style={s.row}><Label background={item.type === 'APPLY' ? '#EFF6FF' : '#FAF5FF'} color={item.type === 'APPLY' ? '#1D4ED8' : '#7E22CE'}>{item.type === 'APPLY' ? 'Đơn ứng tuyển' : 'Lời mời'}</Label><Text style={s.heading}>{item.roomName}</Text></View><Text style={s.text}>Thành viên: {item.student.fullName} {item.student.studentCode && `(${item.student.studentCode})`}</Text>{!!item.message && <Text style={[s.small, { backgroundColor: 'white', padding: 10, borderRadius: 12 }]}>Lời nhắn: &quot;{item.message}&quot;</Text>}<Text style={[s.small, { fontSize: 10 }]}>🕒 Thời gian: {item.createdAt ? new Date(item.createdAt).toLocaleString('vi-VN') : 'N/A'}</Text><Label background={item.status === 'ACCEPTED' ? '#D1FAE5' : item.status === 'REJECTED' ? '#FEE2E2' : item.status === 'WITHDRAWN' ? '#F3F4F6' : '#FEF3C7'} color={item.status === 'ACCEPTED' ? '#065F46' : item.status === 'REJECTED' ? '#B91C1C' : item.status === 'WITHDRAWN' ? '#374151' : '#92400E'}>{item.status === 'ACCEPTED' ? 'Đã chấp nhận' : item.status === 'REJECTED' ? 'Đã từ chối' : item.status === 'WITHDRAWN' ? 'Đã thu hồi' : 'Đang chờ duyệt'}</Label></View>)}
  </View></RoomShell>;
}
