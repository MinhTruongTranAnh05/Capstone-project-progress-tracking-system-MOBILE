import { createContext, useCallback, useContext, useState, type ReactNode } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useAuth } from '@/contexts/AuthContext';
import { canUseStudentFeatures } from '@/core/auth/access';
import { roomApi } from '../data/roomApi';
import { belongsToRoom, isRoomLeader, type Room, type RoomSemester } from '../domain/models';

interface RoomState {
  semesters: RoomSemester[]; semester: string; rooms: Room[]; room?: Room; isLeader: boolean;
  loading: boolean; refreshing: boolean; error: unknown; key: readonly string[];
  selectSemester: (code: string) => void; refresh: () => Promise<void>;
}
const Context = createContext<RoomState | null>(null);
// FE StudentDashboard.fetchStudentData: the current room comes from actual membership,
// never a guessed subject, saved group id, room code, or a cached role.
export function RoomProvider({ children }: { children: ReactNode }) {
  const { user } = useAuth();
  const client = useQueryClient();
  const userId = canUseStudentFeatures(user) ? user?.id : undefined;
  const key = ['rooms', userId ?? 'anonymous'] as const;
  const [selection, setSelection] = useState<{ userId: string; code: string } | null>(null);
  const semesters = useQuery({ queryKey: [...key, 'semesters'], queryFn: ({ signal }) => roomApi.semesters(signal), enabled: !!userId });
  const list = semesters.data ?? [];
  const semester = list.find(s => selection?.userId === userId && s.code === selection?.code)?.code ?? list[0]?.code ?? '';
  const rooms = useQuery({ queryKey: [...key, 'list', semester], queryFn: ({ signal }) => roomApi.rooms(semester, signal), enabled: !!userId && !!semester });
  const room = !rooms.isError ? rooms.data?.find(r => !!userId && belongsToRoom(r, userId)) : undefined;
  const refresh = useCallback(async () => { if (userId) await client.invalidateQueries({ queryKey: ['rooms', userId] }); }, [client, userId]);
  return <Context.Provider value={{ semesters: list, semester, rooms: rooms.data ?? [], room,
    isLeader: !!room && !!userId && isRoomLeader(room, userId), key,
    loading: !!userId && (semesters.isPending || (!!semester && rooms.isPending)),
    refreshing: semesters.isFetching || rooms.isFetching, error: semesters.error ?? rooms.error,
    selectSemester: code => { if (userId) setSelection({ userId, code }); }, refresh,
  }}>{children}</Context.Provider>;
}
export function useRooms() { const value = useContext(Context); if (!value) throw new Error('RoomProvider is required.'); return value; }
