import React, { useState, useEffect, useMemo } from 'react';
import {
    X,
    Calendar,
    Users,
    UserCheck,
    School,
    Mail,
    Award,
    Building2,
    Briefcase,
    Phone,
} from 'lucide-react';
import { srnhsApi } from '../../api/endpoints';

const DAY_ORDER = {
    Monday: 1,
    Tuesday: 2,
    Wednesday: 3,
    Thursday: 4,
    Friday: 5,
    Saturday: 6,
};

const formatTime12h = (timeStr) => {
    if (!timeStr) return '—';
    const [hStr, mStr] = String(timeStr).split(':');
    const h = parseInt(hStr, 10);
    const m = mStr || '00';
    if (Number.isNaN(h)) return timeStr;
    const suffix = h >= 12 ? 'PM' : 'AM';
    const hour12 = h % 12 || 12;
    return `${hour12}:${m} ${suffix}`;
};

export default function ClassroomDetailsModal({
    isOpen,
    classroom,
    fallbackSchedules = [],
    onClose,
}) {
    const [activeTab, setActiveTab] = useState('schedules'); // 'schedules' | 'students' | 'adviser'
    const [detail, setDetail] = useState(null);
    const [loading, setLoading] = useState(false);

    // Reset tab & fetch full classroom details whenever a classroom is opened
    useEffect(() => {
        if (!isOpen || !classroom?.id) return;
        setActiveTab('schedules');
        setDetail(null);

        let cancelled = false;
        const loadDetail = async () => {
            setLoading(true);
            try {
                const res = await srnhsApi.getClassDetails(classroom.id);
                if (!cancelled && res) {
                    setDetail(res);
                }
            } catch (err) {
                console.error('Failed to load classroom details:', err);
            } finally {
                if (!cancelled) setLoading(false);
            }
        };

        loadDetail();
        return () => {
            cancelled = true;
        };
    }, [isOpen, classroom?.id]);

    // Close on Escape key
    useEffect(() => {
        if (!isOpen) return;
        const onKey = (e) => {
            if (e.key === 'Escape' && onClose) onClose();
        };
        window.addEventListener('keydown', onKey);
        return () => window.removeEventListener('keydown', onKey);
    }, [isOpen, onClose]);

    const activeClassroom = detail || classroom;

    const schedulesList = useMemo(() => {
        const raw =
            detail?.schedules ??
            fallbackSchedules.filter((s) => Number(s.school_class_id) === Number(classroom?.id));
        return [...(raw || [])].sort((a, b) => {
            const dA = DAY_ORDER[a.day_of_week] || 99;
            const dB = DAY_ORDER[b.day_of_week] || 99;
            if (dA !== dB) return dA - dB;
            return String(a.start_time || '').localeCompare(String(b.start_time || ''));
        });
    }, [detail, fallbackSchedules, classroom?.id]);

    const studentsList = useMemo(() => {
        const raw = detail?.students ?? classroom?.students ?? [];
        return [...raw].sort((a, b) => String(a.name || '').localeCompare(String(b.name || '')));
    }, [detail, classroom]);

    const adviser = detail?.adviser ?? classroom?.adviser ?? null;

    if (!isOpen || !classroom) return null;

    const enrolledCount =
        detail?.students_count ??
        studentsList.length ??
        classroom.students_count ??
        0;

    return (
        <div
            className="fixed inset-0 z-[9995] bg-slate-950/55 backdrop-blur-xs flex items-center justify-center p-4 sm:p-6"
            onClick={(e) => {
                if (e.target === e.currentTarget && onClose) onClose();
            }}
        >
            <div
                role="dialog"
                aria-modal="true"
                aria-labelledby="classroom-details-modal-title"
                className="w-full max-w-4xl h-[82vh] max-h-[760px] bg-white dark:bg-[#131C31] rounded-2xl border border-slate-200/80 dark:border-slate-800 shadow-2xl flex flex-col overflow-hidden"
            >
                {/* Fixed Modal Header */}
                <div className="px-6 sm:px-8 pt-6 pb-4 border-b border-slate-200/80 dark:border-slate-800 shrink-0">
                    <div className="flex items-start justify-between gap-4">
                        <div className="flex items-start gap-3.5 min-w-0">
                            <div className="w-11 h-11 rounded-xl bg-blue-50 dark:bg-blue-950/60 text-blue-600 dark:text-blue-400 flex items-center justify-center shrink-0">
                                <School size={20} />
                            </div>
                            <div className="min-w-0">
                                <h2
                                    id="classroom-details-modal-title"
                                    className="text-xl font-bold text-slate-900 dark:text-white tracking-tight m-0 truncate"
                                >
                                    {activeClassroom?.name}
                                </h2>
                                <p className="text-sm text-slate-500 dark:text-slate-400 mt-1 mb-0">
                                    Grade {activeClassroom?.grade_level}
                                    {activeClassroom?.strand ? ` · ${activeClassroom.strand}` : ''}
                                    {activeClassroom?.room ? ` · ${activeClassroom.room}` : ''}
                                    {` · ${enrolledCount} enrolled ${enrolledCount === 1 ? 'student' : 'students'}`}
                                </p>
                            </div>
                        </div>

                        <button
                            type="button"
                            onClick={onClose}
                            aria-label="Close modal"
                            className="w-9 h-9 rounded-xl flex items-center justify-center text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 border border-slate-200/80 dark:border-slate-700 bg-transparent cursor-pointer shrink-0 transition-colors"
                        >
                            <X size={16} />
                        </button>
                    </div>

                    {/* Internal Tab Navigation */}
                    <div className="flex items-center gap-6 mt-5 -mb-4 overflow-x-auto">
                        {[
                            { id: 'schedules', label: 'Schedules & Subjects', count: schedulesList.length, icon: Calendar },
                            { id: 'students', label: 'Students List', count: enrolledCount, icon: Users },
                            { id: 'adviser', label: 'Class Adviser', count: null, icon: UserCheck },
                        ].map((tab) => {
                            const Icon = tab.icon;
                            const active = activeTab === tab.id;
                            return (
                                <button
                                    key={tab.id}
                                    type="button"
                                    onClick={() => setActiveTab(tab.id)}
                                    className={`inline-flex items-center gap-2 pb-3.5 text-sm font-semibold whitespace-nowrap border-b-2 transition-colors cursor-pointer bg-transparent border-x-0 border-t-0 ${
                                        active
                                            ? 'border-blue-600 text-blue-600 dark:text-blue-400'
                                            : 'border-transparent text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-200'
                                    }`}
                                >
                                    <Icon size={15} />
                                    <span>{tab.label}</span>
                                    {tab.count !== null && (
                                        <span
                                            className={`px-2 py-0.5 rounded-md text-xs font-semibold tabular-nums ${
                                                active
                                                    ? 'bg-blue-50 dark:bg-blue-950/60 text-blue-600 dark:text-blue-400'
                                                    : 'bg-slate-100 dark:bg-slate-800 text-slate-500 dark:text-slate-400'
                                            }`}
                                        >
                                            {tab.count}
                                        </span>
                                    )}
                                </button>
                            );
                        })}
                    </div>
                </div>

                {/* Independently Scrollable Tab Content Area */}
                <div className="flex-1 overflow-y-auto px-6 sm:px-8 py-6">
                    {loading && !detail ? (
                        <div className="py-16 text-center text-sm text-slate-400 dark:text-slate-500">
                            Loading classroom records...
                        </div>
                    ) : (
                        <>
                            {/* TAB 1: Schedules & Subjects */}
                            {activeTab === 'schedules' && (
                                <div className="space-y-4">
                                    {schedulesList.length === 0 ? (
                                        <div className="py-16 text-center rounded-2xl border border-dashed border-slate-200 dark:border-slate-700">
                                            <Calendar size={30} className="mx-auto text-slate-300 dark:text-slate-600 mb-3" />
                                            <div className="text-sm font-semibold text-slate-800 dark:text-slate-200">
                                                No schedules or subjects assigned yet
                                            </div>
                                            <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 mb-0">
                                                Assigned subjects and class periods for this classroom will appear here.
                                            </p>
                                        </div>
                                    ) : (
                                        <div className="rounded-xl border border-slate-200/80 dark:border-slate-800 overflow-hidden">
                                            <div className="overflow-x-auto">
                                                <table className="w-full text-left border-collapse">
                                                    <thead>
                                                        <tr className="bg-slate-50/80 dark:bg-[#0F172A] border-b border-slate-200/80 dark:border-slate-800">
                                                            <th className="py-3.5 px-4 text-xs font-semibold text-slate-500 dark:text-slate-400">Day</th>
                                                            <th className="py-3.5 px-4 text-xs font-semibold text-slate-500 dark:text-slate-400">Time</th>
                                                            <th className="py-3.5 px-4 text-xs font-semibold text-slate-500 dark:text-slate-400">Subject</th>
                                                            <th className="py-3.5 px-4 text-xs font-semibold text-slate-500 dark:text-slate-400">Teacher</th>
                                                            <th className="py-3.5 px-4 text-xs font-semibold text-slate-500 dark:text-slate-400">Room</th>
                                                        </tr>
                                                    </thead>
                                                    <tbody className="divide-y divide-slate-100 dark:divide-slate-800/80">
                                                        {schedulesList.map((sch) => (
                                                            <tr key={sch.id} className="hover:bg-slate-50/60 dark:hover:bg-slate-800/30">
                                                                <td className="py-3.5 px-4 text-sm font-semibold text-slate-900 dark:text-white whitespace-nowrap">
                                                                    {sch.day_of_week}
                                                                </td>
                                                                <td className="py-3.5 px-4 text-sm text-slate-600 dark:text-slate-300 whitespace-nowrap tabular-nums">
                                                                    {formatTime12h(sch.start_time)} – {formatTime12h(sch.end_time)}
                                                                </td>
                                                                <td className="py-3.5 px-4">
                                                                    <div className="text-sm font-medium text-slate-900 dark:text-white">
                                                                        {sch.subject?.name || 'Subject'}
                                                                    </div>
                                                                    {sch.subject?.code && (
                                                                        <div className="text-xs text-slate-400">{sch.subject.code}</div>
                                                                    )}
                                                                </td>
                                                                <td className="py-3.5 px-4 text-sm text-slate-700 dark:text-slate-300">
                                                                    {sch.teacher?.name || 'Unassigned'}
                                                                </td>
                                                                <td className="py-3.5 px-4 text-sm text-slate-500 dark:text-slate-400">
                                                                    {sch.room || activeClassroom?.room || 'TBA'}
                                                                </td>
                                                            </tr>
                                                        ))}
                                                    </tbody>
                                                </table>
                                            </div>
                                        </div>
                                    )}
                                </div>
                            )}

                            {/* TAB 2: Students List */}
                            {activeTab === 'students' && (
                                <div className="space-y-4">
                                    {studentsList.length === 0 ? (
                                        <div className="py-16 text-center rounded-2xl border border-dashed border-slate-200 dark:border-slate-700">
                                            <Users size={30} className="mx-auto text-slate-300 dark:text-slate-600 mb-3" />
                                            <div className="text-sm font-semibold text-slate-800 dark:text-slate-200">
                                                No students enrolled in this classroom
                                            </div>
                                            <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 mb-0">
                                                Enrolled learners for {activeClassroom?.name} will appear here.
                                            </p>
                                        </div>
                                    ) : (
                                        <div className="rounded-xl border border-slate-200/80 dark:border-slate-800 overflow-hidden">
                                            <div className="overflow-x-auto">
                                                <table className="w-full text-left border-collapse">
                                                    <thead>
                                                        <tr className="bg-slate-50/80 dark:bg-[#0F172A] border-b border-slate-200/80 dark:border-slate-800">
                                                            <th className="py-3.5 px-4 text-xs font-semibold text-slate-500 dark:text-slate-400">LRN</th>
                                                            <th className="py-3.5 px-4 text-xs font-semibold text-slate-500 dark:text-slate-400">Student name</th>
                                                            <th className="py-3.5 px-4 text-xs font-semibold text-slate-500 dark:text-slate-400">Email</th>
                                                            <th className="py-3.5 px-4 text-xs font-semibold text-slate-500 dark:text-slate-400 text-right">Status</th>
                                                        </tr>
                                                    </thead>
                                                    <tbody className="divide-y divide-slate-100 dark:divide-slate-800/80">
                                                        {studentsList.map((stu) => {
                                                            const status = stu.user?.account_status || stu.account_status || 'active';
                                                            return (
                                                                <tr key={stu.id} className="hover:bg-slate-50/60 dark:hover:bg-slate-800/30">
                                                                    <td className="py-3.5 px-4 text-xs font-mono text-slate-500 dark:text-slate-400 whitespace-nowrap">
                                                                        {stu.lrn || '—'}
                                                                    </td>
                                                                    <td className="py-3.5 px-4 text-sm font-semibold text-slate-900 dark:text-white">
                                                                        {stu.name}
                                                                    </td>
                                                                    <td className="py-3.5 px-4 text-sm text-slate-600 dark:text-slate-300">
                                                                        {stu.email || stu.user?.email || '—'}
                                                                    </td>
                                                                    <td className="py-3.5 px-4 text-right">
                                                                        <span
                                                                            className={`inline-flex items-center px-2.5 py-1 rounded-lg text-xs font-semibold capitalize ${
                                                                                status === 'active'
                                                                                    ? 'bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-400'
                                                                                    : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300'
                                                                            }`}
                                                                        >
                                                                            {status}
                                                                        </span>
                                                                    </td>
                                                                </tr>
                                                            );
                                                        })}
                                                    </tbody>
                                                </table>
                                            </div>
                                        </div>
                                    )}
                                </div>
                            )}

                            {/* TAB 3: Class Adviser */}
                            {activeTab === 'adviser' && (
                                <div>
                                    {!adviser ? (
                                        <div className="py-16 text-center rounded-2xl border border-dashed border-slate-200 dark:border-slate-700">
                                            <UserCheck size={30} className="mx-auto text-slate-300 dark:text-slate-600 mb-3" />
                                            <div className="text-sm font-semibold text-slate-800 dark:text-slate-200">
                                                No class adviser assigned yet
                                            </div>
                                            <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 mb-0">
                                                Assign a faculty adviser to this section from Class sections settings.
                                            </p>
                                        </div>
                                    ) : (
                                        <div className="rounded-2xl border border-slate-200/80 dark:border-slate-800 bg-slate-50/50 dark:bg-[#0F172A] p-6 sm:p-8 space-y-6">
                                            <div className="flex items-center gap-4">
                                                <div className="w-14 h-14 rounded-2xl bg-blue-600 text-white font-bold text-lg flex items-center justify-center shrink-0">
                                                    {String(adviser.name || 'A')
                                                        .split(' ')
                                                        .map((n) => n[0])
                                                        .slice(0, 2)
                                                        .join('')
                                                        .toUpperCase()}
                                                </div>
                                                <div>
                                                    <h3 className="text-lg font-bold text-slate-900 dark:text-white m-0">
                                                        {adviser.name}
                                                    </h3>
                                                    <p className="text-sm text-slate-500 dark:text-slate-400 mt-0.5 mb-0">
                                                        {adviser.position || 'Class Adviser'}
                                                        {adviser.employee_id ? ` · ${adviser.employee_id}` : ''}
                                                    </p>
                                                </div>
                                            </div>

                                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-4 border-t border-slate-200/80 dark:border-slate-800">
                                                <div className="p-4 rounded-xl bg-white dark:bg-[#131C31] border border-slate-200/70 dark:border-slate-800">
                                                    <div className="flex items-center gap-2 text-xs text-slate-400 mb-1">
                                                        <Award size={14} />
                                                        <span>Specialization</span>
                                                    </div>
                                                    <div className="text-sm font-semibold text-slate-900 dark:text-white">
                                                        {adviser.specialization || 'General Education'}
                                                    </div>
                                                </div>

                                                <div className="p-4 rounded-xl bg-white dark:bg-[#131C31] border border-slate-200/70 dark:border-slate-800">
                                                    <div className="flex items-center gap-2 text-xs text-slate-400 mb-1">
                                                        <Building2 size={14} />
                                                        <span>Department</span>
                                                    </div>
                                                    <div className="text-sm font-semibold text-slate-900 dark:text-white">
                                                        {adviser.department || (activeClassroom?.grade_level >= 11 ? 'SHS' : 'JHS')}
                                                    </div>
                                                </div>

                                                <div className="p-4 rounded-xl bg-white dark:bg-[#131C31] border border-slate-200/70 dark:border-slate-800">
                                                    <div className="flex items-center gap-2 text-xs text-slate-400 mb-1">
                                                        <Mail size={14} />
                                                        <span>Email address</span>
                                                    </div>
                                                    <div className="text-sm font-semibold text-slate-900 dark:text-white break-all">
                                                        {adviser.email || '—'}
                                                    </div>
                                                </div>

                                                <div className="p-4 rounded-xl bg-white dark:bg-[#131C31] border border-slate-200/70 dark:border-slate-800">
                                                    <div className="flex items-center gap-2 text-xs text-slate-400 mb-1">
                                                        <Phone size={14} />
                                                        <span>Contact number</span>
                                                    </div>
                                                    <div className="text-sm font-semibold text-slate-900 dark:text-white">
                                                        {adviser.contact_number || 'Not provided'}
                                                    </div>
                                                </div>
                                            </div>
                                        </div>
                                    )}
                                </div>
                            )}
                        </>
                    )}
                </div>

                {/* Clean Modal Footer */}
                <div className="px-6 sm:px-8 py-4 border-t border-slate-200/80 dark:border-slate-800 flex items-center justify-end shrink-0">
                    <button
                        type="button"
                        onClick={onClose}
                        className="px-4 py-2 rounded-xl text-xs font-semibold text-slate-700 dark:text-slate-200 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 border-0 cursor-pointer transition-colors"
                    >
                        Close
                    </button>
                </div>
            </div>
        </div>
    );
}

