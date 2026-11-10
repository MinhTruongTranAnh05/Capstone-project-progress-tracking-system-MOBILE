const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const React = require('react');
const { renderToStaticMarkup } = require('react-dom/server');
const { createHarness } = require('./testHarness.cjs');
const contract = JSON.parse(fs.readFileSync(path.join(__dirname, '../docs/contracts/live-20261110.json'), 'utf8').replace(/^\uFEFF/, ''));
const uid = n => `00000000-0000-4000-8000-${String(n).padStart(12, '0')}`;
const user = { id: uid(1), fullName: 'Test Student', email: 'student@example.test', role: 'STUDENT', status: 'ACTIVE', profilePrivate: false };
const member = { userId: uid(1), fullName: user.fullName, studentCode: 'SE000001', leader: true, profile: { full: false, fullName: user.fullName, studentCode: 'SE000001' } };
const room = { id: uid(2), name: 'Room 1', code: null, majorId: uid(3), majorCode: 'SE', majorName: 'Software', size: 1, minSize: 3, maxSize: 5, status: 'OPEN', statusLabel: 'Đang mở', locked: false, finalized: false, finalizeStatus: 'NONE', members: [member], leaderId: user.id, semesterCode: 'SP27' };
const semester = { code: 'SP27', name: 'Spring 2027', phase: 'FORMING', rules: { maxGroupSize: 5, defaultMinRoomSize: 3 }, deadline: '2027-01-01T00:00:00Z', moderator: null };
const response = (config, data) => ({ config, data, headers: {}, status: 200, statusText: 'OK' });
function resolve(schema) { return schema?.$ref ? resolve(schema.$ref.split('/').slice(1).reduce((value, key) => value[key], contract)) : schema; }
function validate(value, raw, where) {
  const schema = resolve(raw);
  if (value === undefined || value === null || !schema) return;
  if (schema.type === 'object') {
    for (const key of schema.required ?? []) assert.ok(Object.hasOwn(value, key), `${where}.${key} required`);
    for (const [key, child] of Object.entries(value)) { assert.ok(schema.properties?.[key], `${where}.${key} is not a v3 field`); validate(child, schema.properties[key], `${where}.${key}`); }
  } else if (schema.type === 'array') { assert.ok(Array.isArray(value)); value.forEach(item => validate(item, schema.items, where)); }
  else if (schema.type === 'integer') assert.ok(Number.isInteger(value), where);
  else if (schema.type) assert.equal(typeof value, schema.type, where);
  if (schema.enum) assert.ok(schema.enum.includes(value), where);
}
function installContractAdapter(h) {
  const calls = [];
  h.api.defaults.adapter = async config => {
    const url = '/api/v1' + config.url;
    const template = contract.paths[url] ? url : Object.keys(contract.paths).find(p => new RegExp('^' + p.replace(/\{[^}]+\}/g, '[^/]+') + '$').test(url));
    assert.ok(template, `Missing path ${url}`);
    const operation = contract.paths[template][config.method]; assert.ok(operation, `${config.method} ${template}`);
    assert.equal(config.headers.get('Authorization'), 'Bearer test-token');
    for (const [key, value] of Object.entries(config.params ?? {})) if (value !== undefined) {
      const parameter = operation.parameters?.find(p => p.in === 'query' && p.name === key);
      assert.ok(parameter, `${template}?${key} absent`); validate(value, parameter.schema, `${template}?${key}`);
    }
    const multipart = config.data instanceof FormData;
    if (multipart) {
      assert.ok(operation.requestBody?.content?.['multipart/form-data']);
      assert.ok(config.data.get('file') instanceof Blob);
      assert.match(config.headers.get('Content-Type'), /^multipart\/form-data/);
    } else if (config.data !== undefined) { const schema = operation.requestBody?.content?.['application/json']?.schema; assert.ok(schema, `Unexpected body ${template}`); validate(JSON.parse(config.data), schema, template); }
    calls.push({ url: config.url, method: config.method, body: !multipart && config.data ? JSON.parse(config.data) : undefined, params: config.params });
    return response(config, config.method === 'get' && /rooms$|rooms\/search$|requests$|semesters$/.test(config.url) ? [] : room);
  };
  return calls;
}
async function signed(role = 'STUDENT') { const h = createHarness(); await h.store.accept(h.store.begin(), { accessToken: 'test-token', user: { ...user, role } }); return h; }

test('all active student room operations match the independently retrieved v3 contract', async () => {
  const h = await signed(); const calls = installContractAdapter(h); const { roomApi: api } = h.load('src/features/rooms/data/roomApi.ts');
  await api.semesters(); await api.semester('SP27'); await api.rooms('SP27'); await api.room(room.id); await api.search('SP27'); await api.myRequests('SP27'); await api.requests(room.id); await api.profile();
  await api.saveSkills({ ...user, phone: '0123', strengths: 'A', weaknesses: 'B', profilePrivate: true }, 'React');
  await api.join(room.id); await api.answer(uid(4), true); await api.answer(uid(4), false, 'Reason'); await api.lock(room.id, true); await api.lock(room.id, false); await api.requestFinalize(room.id); await api.withdrawFinalize(room.id); await api.kick(room.id, uid(5)); await api.invite(room.id, ' se000002 ');
  assert.equal(calls.length, 18);
  assert.deepEqual(calls.find(c => c.url.endsWith('/invitations')).body, { studentCode: 'SE000002' });
  assert.deepEqual(calls.find(c => c.url.endsWith('/join')).body, undefined);
  assert.deepEqual(calls.find(c => c.method === 'put' && c.url === '/me/profile').body, { phone: '0123', skills: 'React', strengths: 'A', weaknesses: 'B', profilePrivate: true });
  assert.deepEqual(calls.find(c => c.url.endsWith('/search')).params, { available: true });
  assert.ok(calls.every(c => !c.url.includes('/subjects/') && !c.url.includes('/groups/')));
});
test('all active room coordination operations match v3 path, method, query and payload', async () => {
  const h = await signed('LECTURER'); const calls = installContractAdapter(h); const { roomStaffApi: api } = h.load('src/features/staff/data/roomStaffApi.ts');
  await api.semesters(); await api.semester('SP27'); await api.rooms('SP27', { q: 'Room', page: 0, size: 50, finalized: true }); await api.room(room.id); await api.plan('SP27'); await api.pending('SP27'); await api.statistics('SP27');
  await api.createRooms('SP27', { majorId: uid(3), count: 10, minSize: 3 }); await api.disband('SP27'); await api.add(room.id, uid(5)); await api.move(room.id, uid(5)); await api.remove(room.id, uid(5), ' Reason '); await api.appointLeader(room.id, uid(5));
  await api.complaints('SP27'); await api.decideLeave(uid(4), false, ' Refused '); await api.rules('SP27'); await api.updateRules('SP27', 5, 3); await api.deadline('SP27', '2027-01-01T00:00:00Z');
  for (const action of ['start-formation', 'finalize-round1', 'finalize-round2']) await api.transition('SP27', action);
  await api.exportCheck('SP27'); await api.merge(room.id, uid(6)); await api.finalizeDecision(room.id, true); await api.finalizeDecision(room.id, false); assert.equal(calls.length, 25);
  assert.deepEqual(calls.find(c => c.url.endsWith('/moderation/merge')).body, { sourceRoomId: uid(6) });
  assert.deepEqual(calls.find(c => c.url.endsWith('/finalize-decision')).body, { approve: true, note: '' });
  assert.deepEqual(calls.find(c => c.url.endsWith('/moderator-decision')).body, { approve: false, note: 'Refused' });
  assert.deepEqual(calls.find(c => c.url.endsWith('/rooms/disband')).body, { allBelowMinimum: true });
});
test('unverified and student accounts cannot call the new staff API; invalid forms make no requests', async () => {
  for (const role of [null, 'STUDENT']) {
    const h = role ? await signed(role) : createHarness(); const calls = installContractAdapter(h); const { roomStaffApi: api } = h.load('src/features/staff/data/roomStaffApi.ts');
    for (const call of [() => api.semesters(), () => api.rooms('SP27'), () => api.createRooms('SP27', { majorId: uid(3), count: 1, minSize: 3 }), () => api.decideLeave(uid(4), true, '')]) await assert.rejects(async () => call(), { code: 'FORBIDDEN' });
    assert.equal(calls.length, 0);
  }
  const h = await signed('LECTURER'); const calls = installContractAdapter(h); const { roomStaffApi: api } = h.load('src/features/staff/data/roomStaffApi.ts');
  for (const call of [() => api.rooms(' '), () => api.createRooms('SP27', { majorId: uid(3), count: 0, minSize: 3 }), () => api.remove(room.id, uid(5), ' '), () => api.decideLeave(uid(4), false, ''), () => api.updateRules('SP27', 11, 3)]) await assert.rejects(async () => call());
  assert.equal(calls.length, 0);
});
test('active Admin account, roster, import and semester operations match the v3 contract', async () => {
  const h = await signed('ADMIN'); const calls = installContractAdapter(h);
  const { staffApi: api } = h.load('src/features/staff/data/staffApi.ts'); const { roomStaffApi: rooms } = h.load('src/features/staff/data/roomStaffApi.ts');
  await api.users({ role: 'STUDENT', page: 0, size: 20 }); await api.createModerator({ fullName: 'Test Staff', email: 'staff@example.test', password: ' pass word ', phone: '' });
  await api.updateUser(uid(6), { fullName: 'Test Staff', email: 'staff@example.test', phone: '', status: 'ACTIVE' }); await api.resetPassword(uid(6), ' pass word ');
  await api.majors(); await api.createMajor({ code: 'SE', name: 'Software' }); await api.updateMajor(uid(3), { code: 'SE', name: 'Software' });
  await api.students('SP27', { page: 0, size: 20, eligibility: 'INELIGIBLE' }); await api.updateStudent(uid(7), { fullName: 'Test Student', email: 'student@example.test', phone: '' }); await api.eligibility(uid(8), { eligibility: 'INELIGIBLE', reason: 'Reason' });
  await api.assignModerator('SP27', uid(6)); await api.deleteSemester('SP27'); await api.exportCheck('SP27'); await api.exportExcel('SP27');
  const input = { code: 'SP27', name: 'Spring', startDate: '2027-01-01', endDate: '2027-05-01', formationOpensAt: '2026-12-01T00:00:00Z', deadline: '2026-12-30T00:00:00Z' };
  await rooms.saveSemester(input, false); await rooms.saveSemester(input, true);
  for (const kind of ['students', 'eligibility']) for (const preview of [true, false]) {
    const file = new FormData(); file.append('file', new Blob(['studentCode']), 'test.csv'); await api.importFile('SP27', kind, file, preview);
  }
  assert.deepEqual(calls.find(c => c.url === '/semesters' && c.method === 'post').body, input);
  assert.equal(calls.length, 20);
});
test('room membership, leader and finalized guards use actual v3 fields', () => {
  const { belongsToRoom, isRoomLeader, isRoomFinalized } = createHarness().load('src/features/rooms/domain/models.ts');
  assert.equal(belongsToRoom(room, user.id), true); assert.equal(belongsToRoom(room, uid(9)), false);
  assert.equal(isRoomLeader(room, user.id), true); assert.equal(isRoomLeader(room, uid(9)), false);
  assert.equal(isRoomFinalized(room), false); assert.equal(isRoomFinalized({ ...room, finalized: true }), true); assert.equal(isRoomFinalized({ ...room, status: 'FINALIZED' }), true);
  assert.equal(isRoomFinalized({ ...room, code: 'SE-001' }), false, 'A code is not an invented finalized status');
  const { listContent } = createHarness().load('src/features/rooms/data/roomApi.ts'); assert.throws(() => listContent({ error: 'Denied' }));
});

test('room screens render actual membership, search, history, errors and finalized restrictions', () => {
  const host = ({ children }) => React.createElement('div', null, children);
  const button = ({ title, disabled }) => React.createElement('button', { disabled }, title);
  let currentRoom = room; let fail = false;
  const f = { room, rooms: [room], semester: 'SP27', semesters: [semester], isLeader: true, key: ['rooms', user.id], loading: false, refresh: async () => {} };
  const h = createHarness(null, {
    'react-native': { StyleSheet: { create: v => v }, View: host, Text: host, TextInput: host, TouchableOpacity: ({ children, disabled }) => React.createElement('button', { disabled }, children), Modal: ({ visible, children }) => visible ? React.createElement(host, null, children) : null, ActivityIndicator: host, useWindowDimensions: () => ({ width: 390 }) },
    '@/contexts/AuthContext': { useAuth: () => ({ user }) }, './RoomContext': { useRooms: () => ({ ...f, room: currentRoom }) }, './RoomShell': { RoomShell: host },
    '@/core/ui/primitives': { ConfirmButton: button, ErrorState: ({ error }) => React.createElement('div', null, error.message) },
    'expo-router': { Redirect: () => null },
    '@tanstack/react-query': { useMutation: () => ({ isPending: false }), useQuery: ({ queryKey }) => {
      const type = queryKey[2];
      const data = type === 'search' ? [room] : type === 'profile' ? user : type === 'detail' ? semester : type === 'history' ? [{ id: uid(4), roomName: 'Room 1', type: 'APPLY', status: 'ACCEPTED', student: member, createdAt: '2026-11-10T00:00:00Z' }] : [];
      return { data: fail ? undefined : data, error: fail ? new Error('Backend denial') : null, isSuccess: !fail, isPending: false };
    } },
  });
  const screens = h.load('src/features/rooms/presentation/RoomScreens.tsx');
  let html = renderToStaticMarkup(React.createElement(screens.RoomHomeScreen)); assert.ok(html.includes('Tiến trình ghép nhóm đang diễn ra')); assert.ok(html.includes('Báo chốt')); assert.ok(!html.includes('Tạo nhóm mới'));
  html = renderToStaticMarkup(React.createElement(screens.RoomMembersScreen)); assert.ok(html.includes('Thành viên chính thức')); assert.ok(html.includes('SE000001'));
  currentRoom = { ...room, finalized: true }; html = renderToStaticMarkup(React.createElement(screens.RoomHomeScreen)); assert.ok(!html.includes('Khóa phòng ngay')); assert.ok(!html.includes('Gửi lời mời tham gia'));
  currentRoom = undefined; html = renderToStaticMarkup(React.createElement(screens.RoomHomeScreen)); assert.ok(html.includes('Hồ sơ &amp; Kỹ năng cá nhân')); assert.ok(html.includes('Vào và làm Trưởng nhóm') === false); assert.ok(html.includes('Vào ngay'));
  html = renderToStaticMarkup(React.createElement(screens.RoomHistoryScreen)); assert.ok(html.includes('Đã chấp nhận')); assert.ok(html.includes('Room 1'));
  fail = true; html = renderToStaticMarkup(React.createElement(screens.RoomHomeScreen)); assert.ok(html.includes('Backend denial')); assert.ok(!html.includes('Không tìm thấy Room nào phù hợp'));
});
test('active routes and coordinator navigation no longer expose subject and scope workflows', () => {
  const root = path.join(__dirname, '..');
  assert.ok(fs.readFileSync(path.join(root, 'app/_layout.tsx'), 'utf8').includes('<RoomProvider>'));
  for (const filename of ['index', 'members', 'history']) assert.match(fs.readFileSync(path.join(root, `app/(tabs)/${filename}.tsx`), 'utf8'), /features\/rooms/);
  const { getStaffNavigation } = createHarness().load('src/features/staff/domain/navigation.ts');
  assert.deepEqual(getStaffNavigation('LECTURER').map(item => item.key), ['groups', 'group-control', 'timeline', 'leave-requests', 'profile']);
  assert.equal(getStaffNavigation('COUNCIL').length, 0); assert.equal(getStaffNavigation('INSTRUCTOR').length, 0);
});
test('login denial and throttling messages follow the actual Web presentation mapping', () => {
  const axios = require('axios'); const messages = createHarness().load('src/features/auth/domain/messages.ts');
  const error = (status, errorCode, message) => new axios.AxiosError('Request failed', 'ERR_BAD_RESPONSE', {}, null, { status, data: { errorCode, message } });
  assert.equal(messages.getPasswordLoginMessage(error(429, null, 'Server rate limit')), 'Bạn đã thử đăng nhập quá nhiều lần. Vui lòng chờ trong giây lát.');
  assert.equal(messages.getPasswordLoginMessage(error(401, 'INVALID_CREDENTIALS', 'Bad credentials')), 'Thư điện tử hoặc mật khẩu không chính xác. Vui lòng kiểm tra lại.');
  assert.equal(messages.getGoogleLoginMessage(error(403, 'REGISTRATION_REQUIRED', 'Not registered')), 'Thư điện tử của bạn chưa có trong danh sách đồ án được nhập từ phòng đào tạo.');
  assert.equal(messages.getGoogleLoginMessage(error(403, 'OTHER', 'Actual backend denial')), 'Actual backend denial');
});
test('student room bell opens and closes in place without changing routes', () => {
  let cursor = 0; const states = []; let navigations = 0;
  const h = createHarness(null, {
    react: { ...React, useState: initial => { const index = cursor++; if (!(index in states)) states[index] = initial; return [states[index], value => { states[index] = value; }]; } },
    'react-native': { StyleSheet: { create: v => v }, View: 'View', Text: 'Text', ScrollView: 'ScrollView', TouchableOpacity: 'Button', Modal: 'Modal', useWindowDimensions: () => ({ width: 390 }) },
    'react-native-safe-area-context': { useSafeAreaInsets: () => ({ top: 0, bottom: 0, left: 0, right: 0 }) },
    '@expo/vector-icons': { Ionicons: 'Icon' },
    'expo-router': { usePathname: () => '/', useRouter: () => ({ navigate: () => navigations++ }) },
    '@tanstack/react-query': { useQuery: () => ({ data: { unread: 1 } }) },
    '@/contexts/AuthContext': { useAuth: () => ({ user, logout() {} }) },
    './RoomContext': { useRooms: () => ({ semesters: [], rooms: [], semester: 'SP27', room, isLeader: true }) },
  });
  const { RoomShell } = h.load('src/features/rooms/presentation/RoomShell.tsx');
  const render = () => { cursor = 0; return RoomShell({ children: null }); };
  const nodes = tree => !tree || typeof tree !== 'object' ? [] : Array.isArray(tree) ? tree.flatMap(nodes) : [tree, ...nodes(tree.props?.children)];
  const popup = tree => nodes(tree).find(node => node.type?.name === 'NotificationsPopup');
  const initial = render(); assert.equal(popup(initial), undefined);
  const bell = nodes(initial).find(node => node.props?.accessibilityLabel === 'Thông báo, 1 chưa đọc'); assert.ok(bell); bell.props.onPress();
  const opened = popup(render()); assert.ok(opened); assert.equal(navigations, 0); opened.props.onClose(); assert.equal(popup(render()), undefined);
});
