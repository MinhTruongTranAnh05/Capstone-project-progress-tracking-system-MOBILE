import { useState } from 'react';
import { Text, View } from 'react-native';
import { useQuery } from '@tanstack/react-query';
import { Button, Card, ConfirmButton, Empty, Field, SectionHeading, ui } from '@/core/ui/primitives';
import type { RoomSemester } from '@/features/rooms/domain/models';
import { roomStaffApi } from '../data/roomStaffApi';
import { toInstant, toLocalDateTime } from '../domain/validation';
import { LoadState, useStaffAction } from './controls';
import { useStaff } from './StaffContext';

// Exact feature and field set: Web ModeratorTimeline.jsx.
export function RoomTimelinePanel() {
  const f = useStaff();
  const query = useQuery({ queryKey: [...f.key, 'roomTimeline', f.semester], queryFn: ({ signal }) => roomStaffApi.semester(f.semester, signal), enabled: !!f.semester });
  if (!f.semester) return <Empty text="Chưa có học kỳ." />;
  return <LoadState pending={query.isPending} error={query.error} retry={() => void query.refetch()}>{query.data && <TimelineForm key={`${query.data.code}:${query.data.deadline}:${query.data.rules.maxGroupSize}:${query.data.rules.defaultMinRoomSize}`} semester={query.data} />}</LoadState>;
}
function TimelineForm({ semester }: { semester: RoomSemester }) {
  const action = useStaffAction(); const [max, setMax] = useState(String(semester.rules.maxGroupSize)); const [min, setMin] = useState(String(semester.rules.defaultMinRoomSize)); const [deadline, setDeadline] = useState(toLocalDateTime(semester.deadline));
  return <View style={{ gap: 24 }}>{action.feedback}<Card><SectionHeading eyebrow={`GIAI ĐOẠN HỌC KỲ HIỆN TẠI: ${semester.phase}`} title={`Điều hành Timeline & Hạn Chót Học kỳ ${semester.code}`} subtitle="Điều chỉnh quy tắc sĩ số tối đa nhóm và mốc thời gian Hạn chót chung cho học kỳ." /></Card>
    <Card><SectionHeading title="⚙️ Quy tắc Học kỳ" /><Field label="Sĩ số tối đa một nhóm" value={max} onChangeText={setMax} keyboardType="number-pad" /><Field label="Sĩ số tối thiểu mặc định" value={min} onChangeText={setMin} keyboardType="number-pad" /><Text style={ui.notice}>💡 Sĩ số tối đa được tự do chỉnh sửa khi học kỳ ở giai đoạn OPENING, và chỉ được phép tăng thêm ở các giai đoạn sau.</Text><Button title="Lưu quy tắc Học kỳ" busy={action.busy} onPress={() => action.run(() => roomStaffApi.updateRules(semester.code, Number(max), Number(min)))} /></Card>
    <Card><SectionHeading title="⏱ Hạn chót chung Học kỳ" /><Field label="Chọn mốc thời gian Deadline (Ít nhất sau 48h)" value={deadline} onChangeText={setDeadline} placeholder="YYYY-MM-DDTHH:mm" /><Text style={ui.text}>* Mốc hạn chót chung áp dụng cho sinh viên tự do lập nhóm trước khi chốt đợt 1.</Text><Button title="Cập nhật Deadline chung" busy={action.busy} disabled={!deadline} onPress={() => action.run(() => roomStaffApi.deadline(semester.code, toInstant(deadline)))} /></Card>
    <Card><SectionHeading title="🚀 Điều phối Chuyển Giai đoạn Học kỳ (Theo Swagger)" /><Text style={ui.text}>Thực hiện các mốc chuyển giai đoạn chuẩn của hệ thống:</Text>{([
      ['start-formation', '▶️ Mở học kỳ → Lập nhóm (Start Formation)', 'Mở học kỳ -> Lập nhóm'],
      ['finalize-round1', '🔄 Chốt đợt 1 (Finalize Round 1)', 'Chốt đợt 1 (Sang Bổ sung / Kết thúc)'],
      ['finalize-round2', '✓ Chốt đợt 2 / Kết thúc (Finalize Round 2)', 'Chốt đợt 2 (Kết thúc ghép nhóm hoàn toàn)'],
    ] as const).map(([operation, label, message]) => <ConfirmButton key={operation} title={label} message={`Xác nhận thực hiện thao tác: ${message}?`} busy={action.busy} onConfirm={() => action.run(() => roomStaffApi.transition(semester.code, operation))} />)}</Card>
  </View>;
}
