// FE: services/roomService.js. Contract: v3 branch team/RoomResponse.java.
import type { GroupMember, JoinRequest, Page } from '@/types/models';
export type { GroupMember, JoinRequest, Page };
export type SemesterPhase = 'OPENING' | 'FORMING' | 'SUPPLEMENT' | 'CLOSED';
export type RoomStatus = 'EMPTY' | 'OPEN' | 'FULL' | 'LOCKED' | 'FINALIZE_REQUESTED' | 'DEADLINE_LOCKED' | 'FINALIZED' | 'CLOSED';
export interface Room {
  id: string; code: string | null; name: string; roomNo: number; wantedSkills: string | null;
  semesterCode: string; semesterPhase: SemesterPhase; majorId: string; majorCode: string; majorName: string;
  size: number; minSize: number; maxSize: number; belowMinimum: boolean; status: RoomStatus; statusLabel: string;
  full: boolean; locked: boolean; finalizeStatus: 'NONE' | 'REQUESTED' | 'APPROVED' | 'RETURNED';
  finalizeRequestedAt: string | null; finalizeNote: string | null; finalized: boolean; finalizedAt: string | null;
  leaderId: string | null; leaderName: string | null; members: GroupMember[]; createdAt: string;
}
export interface SemesterRules {
  maxGroupSize: number; defaultMinRoomSize: number; maxPendingRequests: number; requestTtlMinutes: number;
  minDeadlineNoticeMinutes: number; maxGroupSizeOnlyIncreases: boolean;
}
export interface RoomSemester {
  code: string; name: string; startDate: string; endDate: string; phase: SemesterPhase; phaseLabel: string;
  beforeDeadline: boolean; formationOpensAt: string | null; deadline: string | null;
  rules: SemesterRules; moderator: { id: string; fullName: string; email: string } | null;
  studentCount: number; roomCount: number; groupCount: number; majorCount: number;
}
export interface JoinRoomResponse { joined: boolean; leader: boolean; request: JoinRequest | null; room: Room | null }
export function isRoomFinalized(room: Room) { return room.finalized || room.status === 'FINALIZED'; }
export function belongsToRoom(room: Room, userId: string) {
  return room.members.some(member => member.userId === userId);
}
export function isRoomLeader(room: Room, userId: string) {
  return room.leaderId === userId || room.members.some(member => member.userId === userId && member.leader);
}
