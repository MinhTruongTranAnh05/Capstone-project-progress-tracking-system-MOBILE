import api from '@/services/api';
import { sessionStore } from '@/services/sessionStore';
import { canUseStaffSession } from '@/core/auth/access';
import { SessionError } from '@/services/apiError';
import type { LeaveRequest, Page } from '@/types/models';
import type { Room, RoomSemester, RoomStatus, SemesterRules } from '@/features/rooms/domain/models';
import type { ExportCheck } from '../domain/models';

export interface RoomCounts {
  totalStudents: number; withGroup: number; withoutGroup: number; ineligible: number;
  totalRooms: number; emptyRooms: number; roomsBelowMinimum: number; groups: number;
  pendingFinalizeRequests: number; openComplaints: number; pendingRequests: number; pendingInvites: number;
  roomsBySize: Record<string, number>; roomsByStatus: Record<string, number>;
}
export interface RoomStatistics { semesterCode: string; phase: string; total: RoomCounts; majors: { majorId: string; majorCode: string; majorName: string; counts: RoomCounts }[] }
export interface RoomPlan { majorId: string; majorCode: string; majorName: string; students: number; rooms: number; suggestedRooms: number; missingRooms: number }
export interface RoomFilter { q?: string; page?: number; size?: number; majorId?: string; status?: RoomStatus; belowMinimum?: boolean; finalized?: boolean }
const id = (value: string) => { if (!value.trim()) throw new Error('Thiếu định danh cho thao tác.'); return encodeURIComponent(value.trim()); };
function requireStaff() { if (!canUseStaffSession(sessionStore.getSnapshot().user)) throw new SessionError('FORBIDDEN', 'Bạn không có quyền thực hiện thao tác này.'); }
const get = <T>(path: string, params?: object, signal?: AbortSignal) => { requireStaff(); return api.get<T>(path, { params, signal }).then(r => r.data); };
const post = <T>(path: string, body?: object) => { requireStaff(); return api.post<T>(path, body).then(r => r.data); };
const put = <T>(path: string, body: object) => { requireStaff(); return api.put<T>(path, body).then(r => r.data); };

// Every operation below exists both in current Web source and the supplied v3 BE branch.
export const roomStaffApi = {
  semesters: (signal?: AbortSignal) => get<RoomSemester[]>('/semesters', undefined, signal),
  semester: (semester: string, signal?: AbortSignal) => get<RoomSemester>(`/semesters/${id(semester)}`, undefined, signal),
  rooms: (semester: string, params?: RoomFilter, signal?: AbortSignal) => get<Page<Room>>(`/semesters/${id(semester)}/rooms`, params, signal),
  room: (roomId: string, signal?: AbortSignal) => get<Room>(`/rooms/${id(roomId)}`, undefined, signal),
  plan: (semester: string, signal?: AbortSignal) => get<RoomPlan[]>(`/semesters/${id(semester)}/rooms/plan`, undefined, signal),
  pending: (semester: string, signal?: AbortSignal) => get<Room[]>(`/semesters/${id(semester)}/finalize-requests`, undefined, signal),
  statistics: (semester: string, signal?: AbortSignal) => get<RoomStatistics>(`/semesters/${id(semester)}/statistics`, undefined, signal),
  createRooms: (semester: string, data: { majorId: string; count: number; minSize: number }) => {
    if (!data.majorId || !Number.isInteger(data.count) || data.count <= 0 || !Number.isInteger(data.minSize) || data.minSize <= 0) throw new Error('Vui lòng chọn ngành và số lượng phòng hợp lệ.');
    return post<Room[]>(`/semesters/${id(semester)}/rooms`, data);
  },
  disband: (semester: string) => post<{ rooms: number; students: number }>(`/semesters/${id(semester)}/rooms/disband`, { allBelowMinimum: true }),
  add: (roomId: string, userId: string) => post<Room>(`/rooms/${id(roomId)}/moderation/add`, { userId: id(userId) }),
  move: (roomId: string, userId: string) => post<Room>(`/rooms/${id(roomId)}/moderation/move`, { userId: id(userId) }),
  remove: (roomId: string, userId: string, reason: string) => {
    if (!reason.trim()) throw new Error('Vui lòng nhập lý do.');
    return post<Room>(`/rooms/${id(roomId)}/moderation/remove`, { userId: id(userId), reason: reason.trim() });
  },
  appointLeader: (roomId: string, userId: string) => post<Room>(`/rooms/${id(roomId)}/moderation/leader`, { userId: id(userId) }),
  // Web handlers specify the operation; v3 controller records supply its actual wire fields.
  finalizeDecision: (roomId: string, approve: boolean) => post<Room>(`/rooms/${id(roomId)}/finalize-decision`, { approve, note: approve ? '' : 'Chưa đạt yêu cầu của Người điều phối' }),
  merge: (targetRoomId: string, sourceRoomId: string) => post<Room>(`/rooms/${id(targetRoomId)}/moderation/merge`, { sourceRoomId: id(sourceRoomId) }),
  saveSemester: (data: { code: string; name: string; startDate: string; endDate: string; formationOpensAt: string; deadline: string }, update: boolean) => {
    requireStaff();
    if (sessionStore.getSnapshot().user?.role !== 'ADMIN') throw new SessionError('FORBIDDEN', 'Bạn không có quyền thực hiện thao tác này.');
    return update ? put<RoomSemester>(`/semesters/${id(data.code)}`, data) : post<RoomSemester>('/semesters', data);
  },
  complaints: (semester: string, signal?: AbortSignal) => get<LeaveRequest[]>(`/semesters/${id(semester)}/complaints`, undefined, signal),
  decideLeave: (requestId: string, approve: boolean, note: string) => {
    if (!approve && !note.trim()) throw new Error('Vui lòng nhập lý do từ chối.');
    return post<LeaveRequest>(`/leave-requests/${id(requestId)}/moderator-decision`, { approve, note: note.trim() });
  },
  rules: (semester: string, signal?: AbortSignal) => get<SemesterRules>(`/semesters/${id(semester)}/rules`, undefined, signal),
  updateRules: (semester: string, maxGroupSize: number, defaultMinRoomSize: number) => {
    if (!Number.isInteger(maxGroupSize) || maxGroupSize < 1 || maxGroupSize > 10 || !Number.isInteger(defaultMinRoomSize) || defaultMinRoomSize < 1 || defaultMinRoomSize > 5) throw new Error('Sĩ số không hợp lệ.');
    return put<SemesterRules>(`/semesters/${id(semester)}/rules`, { maxGroupSize, defaultMinRoomSize });
  },
  deadline: (semester: string, deadline: string) => put<RoomSemester>(`/semesters/${id(semester)}/deadline`, { deadline }),
  transition: (semester: string, action: 'start-formation' | 'finalize-round1' | 'finalize-round2') => post<RoomSemester>(`/semesters/${id(semester)}/${action}`),
  exportCheck: (semester: string) => get<ExportCheck>(`/semesters/${id(semester)}/export-check`),
};
