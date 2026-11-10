import { RoomShell } from '@/features/rooms/presentation/RoomShell';
import { AccountProfile } from './AccountProfile';

export default function ProfileScreen() {
  return <RoomShell independent><AccountProfile /></RoomShell>;
}
