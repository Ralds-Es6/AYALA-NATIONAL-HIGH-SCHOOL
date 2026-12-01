import React, { useState, useMemo } from 'react';
import {
    Plus,
    Search,
    Trash2,
    ChevronDown,
    ChevronRight,
    BookOpen,
} from 'lucide-react';
import GuidedLoadWizard from '../../components/schedules/GuidedLoadWizard';
import LoadingSpinner from '../../components/LoadingSpinner';

const WEEKDAYS = [
    { key: 'Monday', short: 'Mon' },
    { key: 'Tuesday', short: 'Tue' },
    { key: 'Wednesday', short: 'Wed' },
    { key: 'Thursday', short: 'Thu' },
    { key: 'Friday', short: 'Fri' },
];

export default function TeachingLoadsPage({
    loads = [],
    teachers = [],
    classes = [],
    subjects = [],
    schedules = [],
    loading = false,
    onAssignLoad,
    onDeleteLoad,
    onRefresh,
}) {
    const [searchTerm, setSearchTerm] = useState('');
    const [selectedDay, setSelectedDay] = useState('All');
    const [departmentFilter, setDepartmentFilter] = useState('All');
    const [expandedTeacherId, setExpandedTeacherId] = useState(null);
    const [isWizardOpen, setIsWizardOpen] = useState(false);

    // Build a clean per-teacher overview combining teachers, assigned subjects (loads), and daily counts (schedules)
    const teacherRows = useMemo(() => {
        const teacherMap = new Map();

        // Seed with all registered teachers
        teachers.forEach((t) => {
            teacherMap.set(Number(t.id), {
                id: Number(t.id),
                name: t.name || 'Faculty Member',
                specialization: t.specialization || 'General Education',
                department: (t.department || 'JHS').toUpperCase(),
                loads: [],
                subjectNames: new Set(),
                dailySubjectSets: {
                    Monday: new Set(),
                    Tuesday: new Set(),
                    Wednesday: new Set(),
                    Thursday: new Set(),
                    Friday: new Set(),
                },
            });
        });

        // Attach assigned subjects from teaching loads
        loads.forEach((load) => {
            const tid = Number(load.teacher?.id || load.teacher_id);
            if (!tid) return;
            if (!teacherMap.has(tid)) {
                teacherMap.set(tid, {
                    id: tid,
                    name: load.teacher?.name || 'Faculty Member',
                    specialization: load.teacher?.specialization || 'General Education',
                    department: (load.teacher?.department || 'JHS').toUpperCase(),
                    loads: [],
                    subjectNames: new Set(),
                    dailySubjectSets: {
                        Monday: new Set(),
                        Tuesday: new Set(),
                        Wednesday: new Set(),
                        Thursday: new Set(),
                        Friday: new Set(),
                    },
                });
            }
            const entry = teacherMap.get(tid);
            entry.loads.push(load);
            if (load.subject?.name) {
                entry.subjectNames.add(load.subject.name);
            }
        });

        // Count distinct subjects handled per day from schedules
        schedules.forEach((sch) => {
            const tid = Number(sch.teacher_id || sch.teacher?.id);
            const day = sch.day_of_week;
            if (!tid || !teacherMap.has(tid)) return;
            const entry = teacherMap.get(tid);
            if (entry.dailySubjectSets[day]) {
                const subjectKey = sch.subject_id || sch.subject?.name || sch.id;
                entry.dailySubjectSets[day].add(subjectKey);
            }
            if (sch.subject?.name) {
                entry.subjectNames.add(sch.subject.name);
            }
        });

        return Array.from(teacherMap.values())
            .map((entry) => {
                const dailyCounts = {
                    Monday: entry.dailySubjectSets.Monday.size,
                    Tuesday: entry.dailySubjectSets.Tuesday.size,
                    Wednesday: entry.dailySubjectSets.Wednesday.size,
                    Thursday: entry.dailySubjectSets.Thursday.size,
                    Friday: entry.dailySubjectSets.Friday.size,
                };
                return {
                    ...entry,
                    subjectList: Array.from(entry.subjectNames),
                    dailyCounts,
                };
            })
            .sort((a, b) => a.name.localeCompare(b.name));
    }, [teachers, loads, schedules]);

    const filteredRows = useMemo(() => {
        return teacherRows.filter((row) => {
            if (departmentFilter !== 'All' && row.department !== departmentFilter) {
                return false;
            }
            if (selectedDay !== 'All' && (row.dailyCounts[selectedDay] || 0) === 0) {
                return false;
            }
            if (searchTerm.trim()) {
                const q = searchTerm.toLowerCase();
                const matchesTeacher =
                    row.name.toLowerCase().includes(q) ||
                    row.specialization.toLowerCase().includes(q);
                const matchesSubject = row.subjectList.some((s) => s.toLowerCase().includes(q));
                const matchesSection = row.loads.some((l) =>
                    (l.school_class?.name || l.schoolClass?.name || '').toLowerCase().includes(q)
                );
                if (!matchesTeacher && !matchesSubject && !matchesSection) return false;
            }
            return true;
        });
    }, [teacherRows, searchTerm, selectedDay, departmentFilter]);

    const visibleDays = selectedDay === 'All'
        ? WEEKDAYS
        : WEEKDAYS.filter((d) => d.key === selectedDay);

    if (loading && teachers.length === 0 && loads.length === 0) {
        return <LoadingSpinner text="Loading daily subject assignments..." />;
    }

    return (
        <div className="space-y-7">
            {/* Page Header */}
            <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
                <div>
                    <div className="text-xs font-medium text-slate-400 dark:text-slate-500 mb-1.5">
                        Workspace / Academic planning
                    </div>
                    <h1 className="text-2xl sm:text-[28px] font-bold text-slate-900 dark:text-white tracking-tight m-0 leading-tight">
                        Daily subject assignments
                    </h1>
                    <p className="text-sm text-slate-500 dark:text-slate-400 mt-1 mb-0">
                        Monitor how many subjects each teacher handles per day and manage subject assignments.
                    </p>
                </div>

                <button
                    type="button"
                    onClick={() => setIsWizardOpen(true)}
                    className="inline-flex items-center justify-center gap-2 px-4 py-2.5 bg-blue-600 hover:bg-blue-700 text-white rounded-xl text-sm font-semibold transition-colors shadow-xs cursor-pointer border-0 shrink-0"
                >
                    <Plus size={16} />
                    <span>Assign subject</span>
                </button>
            </div>

            {/* Clean Single-Row Filter Bar */}
            <div className="flex flex-wrap items-center gap-3">
                <div className="relative flex-1 min-w-[240px]">
                    <Search size={15} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
                    <input
                        type="text"
                        value={searchTerm}
                        onChange={(e) => setSearchTerm(e.target.value)}
                        placeholder="Search teacher, subject, or section..."
                        className="w-full h-10 pl-10 pr-4 rounded-xl bg-white dark:bg-[#131C31] border border-slate-200/80 dark:border-slate-800 text-sm text-slate-900 dark:text-white placeholder:text-slate-400 outline-none focus:border-blue-500"
                    />
                </div>

                <select
                    value={selectedDay}
                    onChange={(e) => setSelectedDay(e.target.value)}
                    className="h-10 px-3.5 rounded-xl bg-white dark:bg-[#131C31] border border-slate-200/80 dark:border-slate-800 text-sm text-slate-700 dark:text-slate-200 outline-none focus:border-blue-500"
                >
                    <option value="All">All weekdays</option>
                    {WEEKDAYS.map((d) => (
                        <option key={d.key} value={d.key}>{d.key}</option>
                    ))}
                </select>

                <select
                    value={departmentFilter}
                    onChange={(e) => setDepartmentFilter(e.target.value)}
                    className="h-10 px-3.5 rounded-xl bg-white dark:bg-[#131C31] border border-slate-200/80 dark:border-slate-800 text-sm text-slate-700 dark:text-slate-200 outline-none focus:border-blue-500"
                >
                    <option value="All">All departments</option>
                    <option value="JHS">Junior High (JHS)</option>
                    <option value="SHS">Senior High (SHS)</option>
                </select>

                {(searchTerm || selectedDay !== 'All' || departmentFilter !== 'All') && (
                    <button
                        type="button"
                        onClick={() => {
                            setSearchTerm('');
                            setSelectedDay('All');
                            setDepartmentFilter('All');
                        }}
                        className="h-10 px-3.5 rounded-xl text-xs font-semibold text-slate-600 dark:text-slate-300 bg-white dark:bg-[#131C31] hover:bg-slate-50 dark:hover:bg-slate-800 border border-slate-200/80 dark:border-slate-800 cursor-pointer"
                    >
                        Reset
                    </button>
                )}
            </div>

            {/* Spacious Daily Subject Count Table */}
            <div className="bg-white dark:bg-[#131C31] rounded-2xl border border-slate-200/80 dark:border-slate-800 overflow-hidden">
                <div className="overflow-x-auto">
                    <table className="w-full text-left border-collapse">
                        <thead>
                            <tr className="bg-slate-50/80 dark:bg-[#0F172A] border-b border-slate-200/80 dark:border-slate-800">
                                <th className="py-4 px-5 text-xs font-semibold text-slate-500 dark:text-slate-400">
                                    Teacher
                                </th>
                                <th className="py-4 px-5 text-xs font-semibold text-slate-500 dark:text-slate-400">
                                    Assigned subjects
                                </th>
                                {visibleDays.map((d) => (
                                    <th
                                        key={d.key}
                                        className="py-4 px-4 text-xs font-semibold text-slate-500 dark:text-slate-400 text-center w-20"
                                    >
                                        {d.short}
                                    </th>
                                ))}
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100 dark:divide-slate-800/80">
                            {filteredRows.length === 0 ? (
                                <tr>
                                    <td colSpan={2 + visibleDays.length} className="py-16 px-6 text-center">
                                        <BookOpen size={30} className="mx-auto text-slate-300 dark:text-slate-600 mb-3" />
                                        <div className="text-sm font-semibold text-slate-800 dark:text-slate-200">
                                            No daily subject assignments found
                                        </div>
                                        <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 mb-0">
                                            Assign a subject to a teacher or clear your current filters.
                                        </p>
                                    </td>
                                </tr>
                            ) : (
                                filteredRows.map((row) => {
                                    const isExpanded = expandedTeacherId === row.id;
                                    return (
                                        <React.Fragment key={row.id}>
                                            <tr
                                                onClick={() => setExpandedTeacherId(isExpanded ? null : row.id)}
                                                className="hover:bg-slate-50/70 dark:hover:bg-slate-800/30 transition-colors cursor-pointer"
                                            >
                                                <td className="py-4 px-5 align-middle">
                                                    <div className="flex items-center gap-2.5">
                                                        <span className="text-slate-400">
                                                            {isExpanded ? <ChevronDown size={15} /> : <ChevronRight size={15} />}
                                                        </span>
                                                        <div>
                                                            <div className="text-sm font-semibold text-slate-900 dark:text-white">
                                                                {row.name}
                                                            </div>
                                                            <div className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                                                                {row.specialization} · {row.department}
                                                            </div>
                                                        </div>
                                                    </div>
                                                </td>

                                                <td className="py-4 px-5 align-middle">
                                                    {row.subjectList.length > 0 ? (
                                                        <div className="text-sm text-slate-700 dark:text-slate-300 leading-relaxed">
                                                            {row.subjectList.join(', ')}
                                                        </div>
                                                    ) : (
                                                        <span className="text-xs text-slate-400 dark:text-slate-500">
                                                            No subjects assigned
                                                        </span>
                                                    )}
                                                </td>

                                                {visibleDays.map((d) => {
                                                    const count = row.dailyCounts[d.key] || 0;
                                                    return (
                                                        <td key={d.key} className="py-4 px-4 text-center align-middle">
                                                            <span
                                                                className={`inline-flex items-center justify-center min-w-[32px] h-8 px-2.5 rounded-lg text-sm font-semibold tabular-nums ${
                                                                    count > 0
                                                                        ? 'bg-blue-50 dark:bg-blue-950/60 text-blue-700 dark:text-blue-400'
                                                                        : 'text-slate-400 dark:text-slate-600'
                                                                }`}
                                                            >
                                                                {count}
                                                            </span>
                                                        </td>
                                                    );
                                                })}
                                            </tr>

                                            {/* Expanded clean assignment list for managing individual subject assignments */}
                                            {isExpanded && (
                                                <tr className="bg-slate-50/50 dark:bg-[#0F172A]/60">
                                                    <td colSpan={2 + visibleDays.length} className="px-6 py-4">
                                                        {row.loads.length === 0 ? (
                                                            <div className="text-xs text-slate-500 dark:text-slate-400 py-2">
                                                                No subject assignments recorded for {row.name} yet.
                                                            </div>
                                                        ) : (
                                                            <div className="space-y-2">
                                                                <div className="text-xs font-semibold text-slate-500 dark:text-slate-400 mb-2">
                                                                    Assigned subjects &amp; sections ({row.loads.length})
                                                                </div>
                                                                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                                                                    {row.loads.map((load) => (
                                                                        <div
                                                                            key={load.id}
                                                                            className="flex items-center justify-between gap-3 px-4 py-3 rounded-xl bg-white dark:bg-[#131C31] border border-slate-200/80 dark:border-slate-800"
                                                                        >
                                                                            <div className="min-w-0">
                                                                                <div className="text-sm font-semibold text-slate-900 dark:text-white truncate">
                                                                                    {load.subject?.name || 'Subject'}
                                                                                </div>
                                                                                <div className="text-xs text-slate-500 dark:text-slate-400 truncate mt-0.5">
                                                                                    {load.school_class?.name || load.schoolClass?.name || 'Section'}
                                                                                </div>
                                                                            </div>
                                                                            {onDeleteLoad && (
                                                                                <button
                                                                                    type="button"
                                                                                    onClick={(e) => {
                                                                                        e.stopPropagation();
                                                                                        onDeleteLoad(load.id);
                                                                                    }}
                                                                                    title="Remove assignment"
                                                                                    className="p-2 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/40 bg-transparent border-0 cursor-pointer shrink-0 transition-colors"
                                                                                >
                                                                                    <Trash2 size={15} />
                                                                                </button>
                                                                            )}
                                                                        </div>
                                                                    ))}
                                                                </div>
                                                            </div>
                                                        )}
                                                    </td>
                                                </tr>
                                            )}
                                        </React.Fragment>
                                    );
                                })
                            )}
                        </tbody>
                    </table>
                </div>

                <div className="px-5 py-3.5 border-t border-slate-100 dark:border-slate-800/80 text-xs text-slate-500 dark:text-slate-400">
                    Showing {filteredRows.length} of {teacherRows.length} teachers · Numbers show distinct subjects handled per day.
                </div>
            </div>

            {/* Subject Assignment & Scheduling Wizard */}
            <GuidedLoadWizard
                isOpen={isWizardOpen}
                onClose={() => setIsWizardOpen(false)}
                teachers={teachers}
                classes={classes}
                subjects={subjects}
                loads={loads}
                schedules={schedules}
                onAssignLoad={onAssignLoad}
                onRefresh={onRefresh}
            />
        </div>
    );
}
