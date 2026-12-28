import { useEffect, useState } from 'react';
import API from './api';
import { User, AttendanceRecord, CAMark, Result, Notification, AttendanceWindow, StudentRanking, Fee } from './types';


type ApiStudent = User & { register_no?: string; rollNo?: string; department?: string };
type ApiAttendance = { id: number | string; studentId: number | string; studentName?: string; rollNo?: string; subject?: string; date: string; hour?: number | string; time?: string; status: string };

type ApiFee = { id: number | string; student_id: number | string; student__name: string; student__register_no: string; semester: number; amount_due: number; amount_paid: number; due_date: string | null; fine_amount: number; fine_reason?: string | null };

let users: User[] = [];
let attendance: AttendanceRecord[] = [];
let caMarks: CAMark[] = [];
let results: Result[] = [];
let fees: Fee[] = [];
let notifications: Notification[] = [];
let currentUser: User | null = null;
let attendanceWindow: AttendanceWindow | null = null;
const STORAGE_KEY = 'sams-current-user';

const notifyDataChanged = () => window.dispatchEvent(new Event('sams-data-changed'));
const normalizeStatus = (status: string): AttendanceRecord['status'] => {
    const value = status.toLowerCase();
    return value === 'late' ? 'late' : value === 'absent' ? 'absent' : 'present';
};
const formatTime = (hour?: number | string, time?: string) => time || (hour === undefined ? '' : `Hour ${hour}`);

export async function refreshData(): Promise<void> {
    const [studentsResponse, staffResponse, attendanceResponse, marksResponse, sessionsResponse, resultsResponse, feesResponse, notificationsResponse] = await Promise.all([
        API.get<ApiStudent[]>('students/'),
        API.get<User[]>('staffs/'),
        API.get<ApiAttendance[]>('attendance/'),
        API.get<Record<string, unknown>[]>('marks/'),
        API.get<AttendanceWindow[]>('attendance/sessions/'),
        API.get<Record<string, unknown>[]>('results/'),
        API.get<ApiFee[]>('fees/'),
        API.get<Record<string, unknown>[]>('notifications/'),
    ]);
    users = [...studentsResponse.data, ...staffResponse.data].map(user => ({
        ...user,
        id: String(user.id),
        rollNo: user.rollNo || user.register_no,
        department: user.department || (user as User & { department_name?: string }).department_name || '',
        staffId: user.staffId || (user as User & { staff_id?: string }).staff_id,
    }));
    attendance = attendanceResponse.data.map(record => ({
        id: String(record.id),
        studentId: String(record.student || record.studentId || record.student_id || ''),
        studentName: String(record.student_name || ''),
        rollNo: String(record.register_no || ''),
        date: record.date,
        time: formatTime(record.hour, record.time),
        status: normalizeStatus(record.status),
        markedBy: record.marked_by || 'staff',
        subject: record.subject || '',
    }));
    caMarks = marksResponse.data.map(mark => ({ id: String(mark.id), studentId: String(mark.student_id || mark.studentId || ''), subject: String(mark.subject || ''), ca1: Number(mark.internal1 || 0), ca2: Number(mark.internal2 || 0), ca3: Number(mark.ca3 || 0), assignment: Number(mark.assignment || 0), total: Number(mark.total || Number(mark.internal1 || 0) + Number(mark.internal2 || 0) + Number(mark.ca3 || 0) + Number(mark.assignment || 0)), maxMarks: Number(mark.max_marks || 100), uploadedBy: '', uploadedAt: '' }));
    results = resultsResponse.data.map(result => ({ id: String(result.id), studentId: String(result.student_id), subject: String(result.subject), semester: String(result.semester), internal: Number(result.internal || 0), external: Number(result.external || 0), total: Number(result.total || 0), grade: String(result.grade || 'F'), uploadedBy: '', uploadedAt: String(result.uploaded_at || '') }));
    fees = feesResponse.data.map(fee => ({ id: String(fee.id), studentId: String(fee.student_id), studentName: String(fee.student__name), rollNo: String(fee.student__register_no), semester: Number(fee.semester), amountDue: Number(fee.amount_due), amountPaid: Number(fee.amount_paid), dueDate: fee.due_date || undefined, fineAmount: Number(fee.fine_amount || 0), fineReason: fee.fine_reason || undefined }));
    
    if (sessionsResponse.data && sessionsResponse.data.length) {
        const raw: any = sessionsResponse.data[0];
        const isOp = raw.isOpen !== undefined ? Boolean(raw.isOpen) : (raw.is_open !== undefined ? Boolean(raw.is_open) : true);
        const exp = raw.expiresAt || raw.expires_at || '';
        const opAt = raw.openedAt || raw.opened_at || '';
        const opBy = raw.openedBy || raw.opened_by || 'Faculty';
        attendanceWindow = {
            ...raw,
            id: raw.id,
            isOpen: isOp,
            is_open: isOp,
            subject: raw.subject || 'General Lecture',
            openedBy: String(opBy),
            opened_by: String(opBy),
            openedAt: opAt,
            opened_at: opAt,
            expiresAt: exp,
            expires_at: exp,
            department: raw.department || '',
            year: raw.year || 1,
            semester: raw.semester || 1,
            section: raw.section || 'A',
            latitude: raw.latitude !== null && raw.latitude !== undefined ? Number(raw.latitude) : null,
            longitude: raw.longitude !== null && raw.longitude !== undefined ? Number(raw.longitude) : null,
            radius: raw.radius ? Number(raw.radius) : 100,
            qr_token: raw.qr_token || '',
        };
    } else {
        attendanceWindow = null;
    }
    
    notifications = notificationsResponse.data.map(item => ({
        id: String(item.id),
        title: String(item.title || ''),
        message: String(item.message || ''),
        type: String(item.type || 'general') as Notification['type'],
        createdBy: String(item.createdBy || ''),
        createdByRole: String(item.createdByRole || 'admin') as Notification['createdByRole'],
        createdAt: String(item.createdAt || ''),
        targetRole: String(item.targetRole || 'all') as Notification['targetRole'],
        department: item.department ? String(item.department) : undefined,
    }));
    notifyDataChanged();
}

void refreshData().catch(error => console.error('Failed to load data from backend:', error));

export function getAllUsers(): User[] { return users; }
export function getUsersByRole(role: string): User[] { return users.filter(user => user.role === role); }
export function getStudentsForUser(user: User): User[] {
    const department = user.department?.trim();
    if (user.role === 'admin' || !department) {
        return getUsersByRole('student');
    }
    return getUsersByRole('student').filter(student => student.department === department);
}
export function getUserById(id: string): User | undefined { return users.find(user => String(user.id) === String(id)); }
export function addUser(user: Omit<User, 'id' | 'createdAt'>): User { const item = { ...user, id: `pending-${Date.now()}`, createdAt: new Date().toISOString() }; users = [...users, item]; void API.post(user.role === 'staff' ? 'staffs/add/' : 'students/add/', user).then(() => refreshData()); notifyDataChanged(); return item; }
export function updateUser(id: string, updates: Partial<User>): User | null { const index = users.findIndex(user => String(user.id) === String(id)); if (index < 0) return null; users[index] = { ...users[index], ...updates }; const endpoint = users[index].role === 'staff' ? `staffs/edit/${id}/` : `students/edit/${id}/`; void API.put(endpoint, updates).then(() => refreshData()); notifyDataChanged(); return users[index]; }
export function deleteUser(id: string): boolean { const user = getUserById(id); if (!user) return false; users = users.filter(item => String(item.id) !== String(id)); const resource = user.role === 'staff' ? 'staffs' : 'students'; void API.delete(`${resource}/delete/${id}/`).then(() => refreshData()); notifyDataChanged(); return true; }

export function loginUser(_email: string, _password: string): User | null { return null; }
export function setCurrentUser(user: User | null): void {
    currentUser = user;
    if (typeof window === 'undefined') return;
    if (user) {
        window.localStorage.setItem(STORAGE_KEY, JSON.stringify(user));
    } else {
        window.localStorage.removeItem(STORAGE_KEY);
    }
}
export function getCurrentUser(): User | null {
    if (currentUser) return currentUser;
    if (typeof window === 'undefined') return null;

    const stored = window.localStorage.getItem(STORAGE_KEY);
    if (!stored) return null;

    try {
        currentUser = JSON.parse(stored) as User;
        return currentUser;
    } catch {
        window.localStorage.removeItem(STORAGE_KEY);
        return null;
    }
}
export function logoutUser(): void { currentUser = null; if (typeof window !== 'undefined') window.localStorage.removeItem(STORAGE_KEY); }

export function getAllAttendance(): AttendanceRecord[] { return attendance; }
export function getStudentAttendance(studentId: string): AttendanceRecord[] { return attendance.filter(item => String(item.studentId) === String(studentId)); }
export function markAttendance(record: Omit<AttendanceRecord, 'id'> & { staff?: string }): AttendanceRecord {
    const item = { ...record, id: `pending-${Date.now()}` };
    attendance = [...attendance, item];
    void markAttendanceOnBackend(record);
    notifyDataChanged();
    return item;
}

export async function markAttendanceOnBackend(record: Omit<AttendanceRecord, 'id'> & { staff?: string }): Promise<AttendanceRecord> {
    await API.post('attendance/mark/', {
        student: record.studentId,
        subject: record.subject || '',
        date: record.date,
        hour: Number(record.time) || 1,
        status: record.status,
        staff: record.staff,
    }).then(() => refreshData());
    const saved = getStudentAttendance(record.studentId).find(item => item.date === record.date && item.subject === record.subject);
    if (!saved) {
        throw new Error('Attendance was not returned by the server');
    }
    return saved;
}
export function getAttendancePercentage(studentId: string): number { const records = getStudentAttendance(studentId); return records.length ? Math.round(records.filter(item => item.status !== 'absent').length / records.length * 100) : 0; }

export function getAttendanceWindow(): AttendanceWindow | null { return attendanceWindow; }
export function openAttendanceWindow(value: AttendanceWindow): void {
    const expDate = value.expiresAt || value.expires_at || new Date(Date.now() + 15 * 60 * 1000).toISOString();
    const durationMins = Math.max(1, Math.round((new Date(expDate).getTime() - Date.now()) / 60000)) || 15;
    
    attendanceWindow = {
        ...value,
        isOpen: true,
        is_open: true,
        expiresAt: expDate,
        expires_at: expDate,
    };
    
    void API.post('attendance/sessions/', {
        ...value,
        duration: durationMins,
        opened_by: value.openedBy || value.opened_by || 'Faculty',
        role: 'staff',
    }).then((res: any) => {
        // Update local state with real qr_token and session id from server
        const session = res.data?.session;
        if (session && attendanceWindow) {
            attendanceWindow = {
                ...attendanceWindow,
                id: session.id,
                qr_token: session.qr_token || session.qr_token || '',
                expiresAt: session.expiresAt || session.expires_at || expDate,
                expires_at: session.expiresAt || session.expires_at || expDate,
            };
        }
        notifyDataChanged();
        return refreshData();
    });
    notifyDataChanged();
}
export function closeAttendanceWindow(): void { attendanceWindow = null; void API.delete('attendance/sessions/').then(() => refreshData()); notifyDataChanged(); }
export function isAttendanceWindowOpen(): boolean {
    if (!attendanceWindow) return false;
    const isOp = attendanceWindow.isOpen !== undefined ? attendanceWindow.isOpen : attendanceWindow.is_open;
    const expStr = attendanceWindow.expiresAt || attendanceWindow.expires_at;
    if (!isOp || !expStr) return false;
    const expDate = new Date(expStr);
    return !isNaN(expDate.getTime()) && new Date() < expDate;
}

export function getAllCAMarks(): CAMark[] { return caMarks; }
export function getStudentCAMarks(studentId: string): CAMark[] { return caMarks.filter(mark => String(mark.studentId) === String(studentId)); }
export function addCAMark(mark: Omit<CAMark, 'id' | 'uploadedAt'>): CAMark {
    const item = { ...mark, id: `pending-${Date.now()}`, uploadedAt: new Date().toISOString() };
    caMarks = [...caMarks, item];
    void API.post('marks/add/', { student: mark.studentId, subject: mark.subject, internal1: mark.ca1 || 0, internal2: mark.ca2 || 0, ca3: mark.ca3 || 0, assignment: mark.assignment || 0, max_marks: mark.maxMarks }).then(() => refreshData());
    notifyDataChanged();
    return item;
}
export function updateCAMark(id: string, updates: Partial<CAMark>): CAMark | null { const index = caMarks.findIndex(mark => mark.id === id); if (index < 0) return null; caMarks[index] = { ...caMarks[index], ...updates }; notifyDataChanged(); return caMarks[index]; }

export function getAllResults(): Result[] { return results; }
export function getStudentResults(studentId: string): Result[] { return results.filter(result => String(result.studentId) === String(studentId)); }
export function getAllFees(): Fee[] { return fees; }
export function getStudentFees(studentId: string): Fee[] { return fees.filter(fee => String(fee.studentId) === String(studentId)); }
export function addResult(result: Omit<Result, 'id' | 'uploadedAt'>): Result { const item = { ...result, id: `pending-${Date.now()}`, uploadedAt: new Date().toISOString() }; results = [...results, item]; void API.post('results/', { student: result.studentId, subject: result.subject, semester: result.semester, internal: result.internal || 0, external: result.external || 0, total: result.total || 0, grade: result.grade, uploaded_by: result.uploadedBy }).then(() => refreshData()); notifyDataChanged(); return item; }

export function getClassRankings(): StudentRanking[] {
    const totals = new Map<string, number>();
    results.forEach(result => totals.set(result.studentId, (totals.get(result.studentId) || 0) + (result.total || 0)));
    return [...totals.entries()].map(([studentId, score]) => ({ studentId, score, name: getUserById(studentId)?.name || 'Unknown', rollNo: getUserById(studentId)?.rollNo })).sort((a, b) => b.score - a.score).map((item, index) => ({ ...item, rank: index + 1 }));
}

export function getAllNotifications(): Notification[] { return notifications; }
export function getNotificationsForRole(role: string): Notification[] { return notifications.filter(item => item.targetRole === 'all' || item.targetRole === `${role}s` || role === 'admin'); }
export function getUserNotifications(user: User): Notification[] { return getNotificationsForRole(user.role); }
export function addNotification(item: Omit<Notification, 'id' | 'createdAt'>): Notification {
    const notification = { ...item, id: `pending-${Date.now()}`, createdAt: new Date().toISOString() };
    notifications = [notification, ...notifications];
    void API.post('notifications/', {
        title: item.title,
        message: item.message,
        type: item.type,
        created_by: item.createdBy,
        created_by_role: item.createdByRole,
        target_role: item.targetRole,
        department: item.department || '',
    }).then(() => refreshData()).catch(error => console.error('Failed to create notification:', error));
    notifyDataChanged();
    return notification;
}
export function deleteNotification(id: string): boolean {
    const oldLength = notifications.length;
    notifications = notifications.filter(item => item.id !== id);
    if (!String(id).startsWith('pending-')) {
        void API.delete(`notifications/delete/${id}/`).then(() => refreshData()).catch(error => console.error('Failed to delete notification:', error));
    }
    notifyDataChanged();
    return notifications.length !== oldLength;
}

/**
 * useStore() — React hook that re-renders the calling component every time
 * the store data changes (via sams-data-changed event from refreshData()).
 * Add this to any dashboard or page component to get live data updates.
 */
export function useStore(): void {
    const [, setTick] = useState(0);
    useEffect(() => {
        const handler = () => setTick(t => t + 1);
        window.addEventListener('sams-data-changed', handler);
        // Also trigger a refresh on mount so data is always fresh
        void refreshData().catch(() => {});
        return () => window.removeEventListener('sams-data-changed', handler);
    }, []);
}
