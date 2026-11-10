import { useState } from 'react';
import { Text, View } from 'react-native';
import { useQuery } from '@tanstack/react-query';
import { Badge, Button, Card, Empty, Field, SectionHeading, ui } from '@/core/ui/primitives';
import { formatDate } from '@/constants/formation';
import { staffApi } from '../data/staffApi';
import { exportReport } from '../data/reportExport';
import type { RoomSemester as Semester } from '@/features/rooms/domain/models';
import { roomStaffApi } from '../data/roomStaffApi';
import { toInstant, toLocalDateTime } from '../domain/validation';
import { FormDialog, LoadState, type FormSpec, useStaffAction } from './controls';
import { useStaff } from './StaffContext';


export function SemestersPanel() {
  const f = useStaff(); const action = useStaffAction();
  const [q, setQ] = useState(''); const [form, setForm] = useState<FormSpec | null>(null);
  const query = useQuery({ queryKey: [...f.key, 'semesters', 'search', q], queryFn: ({ signal }) => roomStaffApi.semesters(signal).then(items => items.filter(item => `${item.code} ${item.name}`.toLowerCase().includes(q.toLowerCase()))) });
  const now = new Date(); const openingDate = new Date(now); openingDate.setDate(now.getDate() - 1); const deadlineDate = new Date(now); deadlineDate.setDate(now.getDate() + 5);
  const date = (value: Date) => toLocalDateTime(value.toISOString()).slice(0, 10);
  const edit = (semester?: Semester) => setForm({ title: semester ? 'Chỉnh sửa học kỳ' : 'Tạo học kỳ mới',
    fields: [{ key: 'code', label: 'Mã học kỳ (Code)', required: true, readOnly: !!semester }, { key: 'name', label: 'Tên học kỳ', required: true }, { key: 'startDate', label: 'Ngày bắt đầu', required: true, placeholder: 'YYYY-MM-DD' }, { key: 'endDate', label: 'Ngày kết thúc', required: true, placeholder: 'YYYY-MM-DD' }, { key: 'formationOpensAt', label: 'Mở lập nhóm', required: true, placeholder: 'YYYY-MM-DDTHH:mm' }, { key: 'defaultDeadline', label: 'Deadline mặc định', required: true, placeholder: 'YYYY-MM-DDTHH:mm' },
      { key: 'moderator', label: 'Phân công Giảng viên phụ trách kỳ', listKey: 'semester-moderators', loadOptions: async (q, page, signal) => { const data = await staffApi.users({ role: 'LECTURER', q, page, size: 20 }, signal); return { content: data.content.map(user => ({ value: user.id, label: `${user.fullName} (${user.email})` })), totalPages: data.totalPages }; } }],
    initial: { code: semester?.code ?? 'SU27', name: semester?.name ?? 'Summer 2027', startDate: semester?.startDate ?? date(now), endDate: semester?.endDate ?? date(deadlineDate), formationOpensAt: toLocalDateTime(semester?.formationOpensAt ?? openingDate.toISOString()), defaultDeadline: toLocalDateTime(semester?.deadline ?? deadlineDate.toISOString()), moderator: semester?.moderator?.id ?? '' },
    onSubmit: values => action.execute(async () => {
      const input = { code: semester?.code ?? values.code, name: values.name, startDate: values.startDate, endDate: values.endDate, formationOpensAt: toInstant(values.formationOpensAt), deadline: toInstant(values.defaultDeadline) };
      const saved = await roomStaffApi.saveSemester(input, !!semester);
      if (values.moderator) await staffApi.assignModerator(saved.code, values.moderator);
      return saved;
    }) });
  const assign = (semester: Semester) => setForm({ title: `Phân công Điều phối viên · ${semester.name}`, fields: [{ key: 'moderator', label: 'Điều phối viên', required: true, listKey: 'moderators', loadOptions: async (q, page, signal) => {
    const data = await staffApi.users({ role: 'LECTURER', q, page, size: 20 }, signal);
    return { content: data.content.map(u => ({ value: u.id, label: `${u.fullName} · ${u.email}` })), totalPages: data.totalPages };
  } }], onSubmit: values => action.execute(() => staffApi.assignModerator(semester.code, values.moderator)) });
  return <>{action.feedback}<Card><SectionHeading title="Quản lý học kỳ" subtitle="Thời gian lập nhóm và phân công giảng viên điều phối." /><Field label="Tìm theo mã hoặc tên học kỳ" value={q} onChangeText={setQ} /><Button title="+ Tạo học kỳ" onPress={() => edit()} /></Card>
    <LoadState pending={query.isPending} error={query.error} retry={() => void query.refetch()}>
      {!query.data?.length && <Empty text="Chưa có học kỳ phù hợp." />}
      {query.data?.map(semester => <Card key={semester.code}><View style={ui.row}><Badge>{semester.code}</Badge><Text style={ui.heading}>{semester.name}</Text></View>
        <Text style={ui.text}>{semester.startDate} → {semester.endDate}</Text><Text style={ui.text}>Mở lập nhóm: {formatDate(semester.formationOpensAt)}</Text><Text style={ui.text}>Hạn lập nhóm: {formatDate(semester.deadline)}</Text>
        <Text style={ui.text}>Điều phối viên: {semester.moderator?.fullName ?? 'Chưa phân công'}</Text><Text style={ui.text}>{semester.studentCount} sinh viên · {semester.groupCount} nhóm · {semester.roomCount} phòng</Text>
        <Button title="Chỉnh sửa học kỳ" secondary onPress={() => edit(semester)} /><Button title="Phân công Điều phối viên" secondary onPress={() => assign(semester)} />
        {!!semester.moderator && <Button title="Gỡ phân công" secondary onPress={() => setForm({ title: 'Gỡ phân công Điều phối viên', description: `Gỡ phân công cho học kỳ ${semester.name}?`, onSubmit: () => action.execute(() => staffApi.assignModerator(semester.code, '')) })} />}
        <Button title="Xuất Excel" secondary busy={action.busy} onPress={() => action.run(() => exportReport(semester.code))} />
        <Button title="Xóa học kỳ" tone="danger" secondary onPress={() => setForm({ title: 'Xóa học kỳ', description: `Xóa học kỳ ${semester.name}?`, danger: true, submitLabel: 'Xác nhận xóa', onSubmit: () => action.execute(() => staffApi.deleteSemester(semester.code)) })} />
      </Card>)}
    </LoadState>
    {form && <FormDialog form={form} onClose={() => setForm(null)} />}
  </>;
}
