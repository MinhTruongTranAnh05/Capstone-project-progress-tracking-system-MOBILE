import api from '@/services/api';
import type { User } from '@/types/auth';
import type { JoinRequest, JoinRoomResponse, Page, Room, RoomSemester } from '../domain/models';

const id = (value: string) => {
  if (!value.trim()) throw new Error('Thiếu định danh cho thao tác.');
  return encodeURIComponent(value.trim());
};

// Both shapes are handled by the actual FE. No errors are converted into empty data.
export function listContent<T>(data: T[] | Page<T>): T[] {
  if (Array.isArray(data)) return data;
  if (data && Array.isArray(data.content)) return data.content;
  throw new Error('Phản hồi danh sách từ máy chủ không hợp lệ.');
}

export const roomApi = {
  semesters: (signal?: AbortSignal) => api.get<RoomSemester[]>('/semesters', { signal }).then(r => listContent(r.data)),
  semester: (code: string, signal?: AbortSignal) => api.get<RoomSemester>(`/semesters/${id(code)}`, { signal }).then(r => r.data),
  rooms: (semester: string, signal?: AbortSignal) => api.get<Page<Room>>(`/semesters/${id(semester)}/rooms`, { signal }).then(r => listContent(r.data)),
  room: (roomId: string, signal?: AbortSignal) => api.get<Room>(`/rooms/${id(roomId)}`, { signal }).then(r => r.data),
  search: (semester: string, signal?: AbortSignal) => api.get<Page<Room>>(`/semesters/${id(semester)}/rooms/search`, { params: { available: true }, signal }).then(r => listContent(r.data)),
  myRequests: (semester: string, signal?: AbortSignal) => api.get<JoinRequest[]>(`/semesters/${id(semester)}/my-requests`, { signal }).then(r => listContent(r.data)),
  requests: (roomId: string, signal?: AbortSignal) => api.get<JoinRequest[]>(`/rooms/${id(roomId)}/requests`, { signal }).then(r => listContent(r.data)),
  // FE Overview.handleInviteSubmit; v3 RequestController.InviteBody confirms the room operation.
  invite: (roomId: string, studentCode: string) => {
    if (!studentCode.trim()) throw new Error('Vui lòng nhập MSSV.');
    return api.post<JoinRequest>(`/rooms/${id(roomId)}/invitations`, { studentCode: studentCode.trim().toUpperCase() }).then(r => r.data);
  },
  profile: (signal?: AbortSignal) => api.get<User>('/me/profile', { signal }).then(r => r.data),
  saveSkills: (profile: User, skills: string) => api.put<User>('/me/profile', {
    phone: profile.phone, skills, strengths: profile.strengths, weaknesses: profile.weaknesses, profilePrivate: profile.profilePrivate,
  }).then(r => r.data),
  join: (roomId: string) => api.post<JoinRoomResponse>(`/rooms/${id(roomId)}/join`).then(r => r.data),
  answer: (requestId: string, accept: boolean, reason?: string) => api.post<JoinRequest>(`/requests/${id(requestId)}/${accept ? 'accept' : 'reject'}`, accept ? undefined : { reason }).then(r => r.data),
  lock: (roomId: string, locked: boolean) => api.post<Room>(`/rooms/${id(roomId)}/${locked ? 'lock' : 'unlock'}`).then(r => r.data),
  requestFinalize: (roomId: string) => api.post<Room>(`/rooms/${id(roomId)}/finalize-request`).then(r => r.data),
  withdrawFinalize: (roomId: string) => api.delete<Room>(`/rooms/${id(roomId)}/finalize-request`).then(r => r.data),
  kick: (roomId: string, userId: string) => api.delete<Room>(`/rooms/${id(roomId)}/members/${id(userId)}`).then(r => r.data),
};
