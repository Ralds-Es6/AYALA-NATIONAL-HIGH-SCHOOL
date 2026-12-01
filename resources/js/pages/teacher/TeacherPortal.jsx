import React, { useState, useEffect } from 'react';
import { 
    LayoutDashboard,
    GraduationCap, 
    CalendarCheck, 
    Clock, 
    Layers, 
    BookOpen, 
    Mail, 
    Phone, 
    Award, 
    MapPin, 
    ArrowRight,
    Plus,
    CheckCircle,
    FileText,
    TrendingUp,
    Send,
    Edit3,
    AlertCircle,
    UserCheck,
    Save,
    Printer,
    Calendar,
    Users,
    Search
} from 'lucide-react';
import { srnhsApi } from '../../api/endpoints';
import DynamicKanbanTimetable from '../../components/schedules/DynamicKanbanTimetable';
import LoadingSpinner from '../../components/LoadingSpinner';
import Badge from '../../components/Badge';
import StatCard from '../../components/StatCard';
import Pagination from '../../components/ui/Pagination';
import { notify } from '../../components/notifications/notify';
import InteractiveQuarterlyGradebook from '../../components/grades/InteractiveQuarterlyGradebook';

export default function TeacherPortal({ activeTab = 'dashboard', onNavigateTab }) {
    const [localTab, setLocalTab] = useState(activeTab);
    const currentTab = activeTab || localTab;
    const [loadsCurrentPage, setLoadsCurrentPage] = useState(1);
    const [loadsData, setLoadsData] = useState(null);
    const [scheduleData, setScheduleData] = useState(null);
    const [loading, setLoading] = useState(true);
    const [agendaDay, setAgendaDay] = useState('Monday');
    const [dashboardDay, setDashboardDay] = useState('Monday');

    // Assessment State
    const [assessments, setAssessments] = useState([]);
    const [loadingAssessments, setLoadingAssessments] = useState(false);
    const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);
    const [newAssessment, setNewAssessment] = useState({
        title: '',
        type: 'Written Work',
        quarter: '1st Quarter',
        subject_id: '',
        school_class_id: '',
        max_score: 50,
        passing_score: 37.5,
        assessment_date: new Date().toISOString().split('T')[0],
        description: '',
    });

    // Active Gradebook Sheet State
    const [activeSheetAssessment, setActiveSheetAssessment] = useState(null);
    const [sheetStudents, setSheetStudents] = useState([]);
    const [sheetGrades, setSheetGrades] = useState({});
    const [savingGrades, setSavingGrades] = useState(false);

    // Student Feedback State
    const [feedbackForm, setFeedbackForm] = useState({
        student_id: '',
        subject_id: '',
        category: 'Academic Performance',
        message: '',
    });
    const [submittingFeedback, setSubmittingFeedback] = useState(false);

    // Grading System Mode & Class Roster State
    const [gradingMode, setGradingMode] = useState('quarterly'); // 'quarterly' | 'tasks'
    const [selectedRosterClassId, setSelectedRosterClassId] = useState('');
    const [rosterStudents, setRosterStudents] = useState([]);
    const [loadingRoster, setLoadingRoster] = useState(false);
    const [rosterSearch, setRosterSearch] = useState('');

    // Load initial portal data
    const fetchTeacherData = async () => {
        setLoading(true);
        try {
            const [loadsSettled, scheduleSettled] = await Promise.allSettled([
                srnhsApi.getTeacherLoads(),
                srnhsApi.getTeacherSchedule(),
            ]);

            const loadsRes = loadsSettled.status === 'fulfilled' && loadsSettled.value
                ? loadsSettled.value
                : {
                    teacher: {
                        name: 'Faculty Member',
                        position: 'Teacher',
                        specialization: 'General Education',
                        max_weekly_hours: 30,
                        total_assigned_hours: 0,
                    },
                    data: [],
                };

            const scheduleRes = scheduleSettled.status === 'fulfilled' && scheduleSettled.value
                ? scheduleSettled.value
                : { teacher: loadsRes.teacher, data: [] };

            setLoadsData(loadsRes);
            setScheduleData(scheduleRes);

            // Pre-select first load's subject and class for assessment creation
            if (loadsRes.data && loadsRes.data.length > 0) {
                setNewAssessment((prev) => ({
                    ...prev,
                    subject_id: loadsRes.data[0].subject_id,
                    school_class_id: loadsRes.data[0].school_class_id,
                }));
                setFeedbackForm((prev) => ({
                    ...prev,
                    subject_id: loadsRes.data[0].subject_id,
                }));
            }
        } catch (err) {
            console.error(err);
        } finally {
            setLoading(false);
        }
    };

    // Load teacher assessments
    const fetchAssessments = async () => {
        setLoadingAssessments(true);
        try {
            const res = await srnhsApi.getAssessments();
            setAssessments(res || []);
        } catch (err) {
            console.error('Error loading assessments:', err);
        } finally {
            setLoadingAssessments(false);
        }
    };

    const todayName = new Date().toLocaleDateString('en-US', { weekday: 'long' });
    const activeDay = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday'].includes(todayName) 
        ? todayName 
        : 'Monday';

    useEffect(() => {
        fetchTeacherData();
        fetchAssessments();
    }, []);

    useEffect(() => {
        setAgendaDay(activeDay);
        setDashboardDay(activeDay);
    }, [activeDay]);

    useEffect(() => {
        if (activeTab && activeTab !== 'assessments') {
            setActiveSheetAssessment(null);
        }
    }, [activeTab]);

    // Unique assigned classes from loads and schedules for Class Roster & Grading
    const uniqueAssignedClasses = React.useMemo(() => {
        const list = [];
        const seen = new Set();
        (loadsData?.data || []).forEach((l) => {
            if (l.school_class && !seen.has(l.school_class_id)) {
                seen.add(l.school_class_id);
                list.push(l.school_class);
            }
        });
        (scheduleData?.data || []).forEach((s) => {
            if (s.school_class && !seen.has(s.school_class_id)) {
                seen.add(s.school_class_id);
                list.push(s.school_class);
            }
        });
        return list;
    }, [loadsData, scheduleData]);

    useEffect(() => {
        if (!selectedRosterClassId && uniqueAssignedClasses.length > 0) {
            setSelectedRosterClassId(String(uniqueAssignedClasses[0].id));
        }
    }, [uniqueAssignedClasses, selectedRosterClassId]);

    const fetchRoster = async (classId) => {
        if (!classId) return;
        setLoadingRoster(true);
        try {
            const res = await srnhsApi.getStudents({ school_class_id: classId, per_page: 100 });
            const list = Array.isArray(res?.data) ? res.data : (Array.isArray(res) ? res : []);
            setRosterStudents(list);
        } catch (err) {
            console.error('Failed to load roster:', err);
        } finally {
            setLoadingRoster(false);
        }
    };

    useEffect(() => {
        if (currentTab === 'students' && selectedRosterClassId) {
            fetchRoster(selectedRosterClassId);
        }
    }, [currentTab, selectedRosterClassId]);

    // Open Gradebook Sheet for an assessment
    const handleOpenGradebook = async (assessment) => {
        setActiveSheetAssessment(assessment);
        try {
            const res = await srnhsApi.getAssessmentGradingSheet(assessment.id);
            setSheetStudents(res.students || []);

            // Map existing scores to local state
            const initialScores = {};
            (res.students || []).forEach((s) => {
                initialScores[s.student_id] = {
                    score: s.score !== '' ? s.score : '',
                    remarks: s.remarks || '',
                };
            });
            setSheetGrades(initialScores);
        } catch (err) {
            notify.error('Gradebook Error', 'Failed to load grading sheet for this assessment.');
        }
    };

    // Save grades
    const handleSaveGrades = async () => {
        if (!activeSheetAssessment) return;
        setSavingGrades(true);
        try {
            const gradesPayload = Object.entries(sheetGrades).map(([studentId, data]) => ({
                student_id: parseInt(studentId, 10),
                score: data.score !== '' ? parseFloat(data.score) : null,
                remarks: data.remarks,
            }));

            await srnhsApi.saveAssessmentGrades(activeSheetAssessment.id, gradesPayload);
            notify.success(
                'Grades Saved', 
                `Scores for "${activeSheetAssessment.title}" have been successfully updated and published to students!`,
                { mascot: 'success' }
            );
            await fetchAssessments();
            // Refresh current sheet
            const res = await srnhsApi.getAssessmentGradingSheet(activeSheetAssessment.id);
            setSheetStudents(res.students || []);
        } catch (err) {
            notify.error('Save Failed', err.message || 'Unable to record student scores.');
        } finally {
            setSavingGrades(false);
        }
    };

    // Create New Assessment
    const handleCreateAssessment = async (e) => {
        e.preventDefault();
        try {
            await srnhsApi.createAssessment(newAssessment);
            notify.success(
                'Assessment Created', 
                `"${newAssessment.title}" has been scheduled. You can now record student scores.`,
                { mascot: 'success' }
            );
            setIsCreateModalOpen(false);
            setNewAssessment((prev) => ({
                ...prev,
                title: '',
                description: '',
            }));
            await fetchAssessments();
        } catch (err) {
            notify.error('Creation Failed', err.message || 'Unable to create assessment.');
        }
    };

    // Submit Student Feedback
    const handleSubmitFeedback = async (e) => {
        e.preventDefault();
        if (!feedbackForm.student_id || !feedbackForm.message) {
            notify.error('Incomplete Feedback', 'Please select a student and enter feedback notes.');
            return;
        }

        setSubmittingFeedback(true);
        try {
            await srnhsApi.submitStudentFeedback(feedbackForm);
            notify.email(
                'Feedback Dispatched', 
                'Academic guidance note has been saved and made accessible on the student portal.',
                { mascot: 'email' }
            );
            setFeedbackForm((prev) => ({
                ...prev,
                student_id: '',
                message: '',
            }));
        } catch (err) {
            notify.error('Dispatch Failed', err.message || 'Unable to send student feedback.');
        } finally {
            setSubmittingFeedback(false);
        }
    };

    if (loading || !loadsData) {
        return <LoadingSpinner text="Loading Ayala NHS teacher portal and timetable..." />;
    }

    const teacher = loadsData.teacher;
    const loads = loadsData.data || [];
    const schedules = scheduleData?.data || [];

    // Distinct subjects and classes count
    const distinctSubjects = new Set(loads.map((l) => l.subject_id)).size;
    const distinctClasses = new Set(loads.map((l) => l.school_class_id)).size;

    const todaysSchedules = schedules
        .filter((s) => s.day_of_week === activeDay)
        .sort((a, b) => a.start_time.localeCompare(b.start_time));

    const firstName = teacher.name ? teacher.name.split(' ')[1] || teacher.name.split(' ')[0] : 'Teacher';

    // Unique enrolled students across teacher's classes for feedback form
    const allAssignedClasses = loads.map((l) => l.school_class).filter(Boolean);

    const daysOfWeek = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday'];
    const dashboardDaySchedules = schedules
        .filter((s) => s.day_of_week === dashboardDay)
        .sort((a, b) => (a.start_time || '').localeCompare(b.start_time || ''));

    const assignedHours = loadsData.teacher?.total_assigned_hours ?? loadsData.total_hours ?? 0;
    const maxWeeklyHours = teacher.max_weekly_hours || 30;
    const isUnderload = assignedHours < maxWeeklyHours;
    const isAtCapacity = assignedHours === maxWeeklyHours;
    const isOverload = assignedHours > maxWeeklyHours;
    const workloadPct = Math.min(100, Math.round((assignedHours / maxWeeklyHours) * 100));

    const upNextSession = todaysSchedules[0] || schedules[0] || null;
    const pendingGradingTasks = assessments.filter((a) => {
        const total = a.stats?.total_students ?? 0;
        const graded = a.stats?.graded_count ?? 0;
        return total === 0 || graded < total;
    });
    const todayPretty = new Date().toLocaleDateString('en-GB', {
        weekday: 'long',
        day: 'numeric',
        month: 'long',
    });

    const pageHeaderMeta = {
        dashboard: { title: 'My overview', subtitle: 'Your classes, grading tasks, and teaching day at a glance.' },
        schedule: { title: 'Weekly timetable', subtitle: 'An aligned view of your assigned teaching sessions.' },
        agenda: { title: 'Daily agenda', subtitle: todayPretty },
        loads: { title: 'My teaching loads', subtitle: 'Your assigned subjects, sections, and weekly contact hours.' },
        assessments: { title: 'Assessments & gradebook', subtitle: 'Tab / Enter to move · Blue = changed · — = ungraded · Calculated fields are read-only.' },
        students: { title: 'Class masterlist', subtitle: 'Learner records within your authorized sections.' },
        feedback: { title: 'Student guidance', subtitle: 'Share academic notes and advisories with learners.' },
    }[currentTab] || { title: 'My overview', subtitle: 'Your classes, grading tasks, and teaching day at a glance.' };

    const goToTab = (tab) => {
        setLocalTab(tab);
        if (onNavigateTab) onNavigateTab(tab);
    };

    return (
        <div className="space-y-6">
            {/* Clean Page Header */}
            <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 no-print">
                <div>
                    <div className="text-xs font-medium text-slate-400 dark:text-slate-500 mb-1.5">
                        Workspace / Teaching
                    </div>
                    <h1 className="text-2xl sm:text-[28px] font-bold text-slate-900 dark:text-white tracking-tight m-0 leading-tight">
                        {pageHeaderMeta.title}
                    </h1>
                    <p className="text-sm text-slate-500 dark:text-slate-400 mt-1 mb-0">
                        {pageHeaderMeta.subtitle}
                    </p>
                </div>

                <div className="flex items-center gap-2.5 shrink-0">
                    {currentTab === 'schedule' || currentTab === 'students' ? (
                        <button
                            type="button"
                            onClick={() => window.print()}
                            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-sm font-semibold text-slate-700 dark:text-slate-200 bg-white dark:bg-[#131C31] hover:bg-slate-50 dark:hover:bg-slate-800 border border-slate-200/80 dark:border-slate-800 cursor-pointer transition-colors"
                        >
                            <Printer size={15} />
                            <span>{currentTab === 'students' ? 'Print masterlist' : 'Print timetable'}</span>
                        </button>
                    ) : currentTab === 'assessments' ? (
                        <button
                            type="button"
                            onClick={() => setIsCreateModalOpen(true)}
                            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-sm font-semibold bg-blue-600 hover:bg-blue-700 text-white shadow-xs cursor-pointer border-0 transition-colors"
                        >
                            <Plus size={16} />
                            <span>New assessment</span>
                        </button>
                    ) : (
                        <button
                            type="button"
                            onClick={() => goToTab('assessments')}
                            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-sm font-semibold bg-blue-600 hover:bg-blue-700 text-white shadow-xs cursor-pointer border-0 transition-colors"
                        >
                            <span>Open gradebook</span>
                        </button>
                    )}
                </div>
            </div>

            {/* SUB TAB 1: My Overview (Matching Batch 1 #7) */}
            {currentTab === 'dashboard' && (
                <div className="space-y-6">
                    {/* Top Row: UP NEXT Hero Card (8 cols) + My Weekly Workload (4 cols) */}
                    <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
                        {/* Royal Blue UP NEXT Card */}
                        <div className="lg:col-span-8 rounded-2xl bg-[#1E3A8A] text-white p-6 sm:p-7 flex flex-col justify-between min-h-[168px] relative overflow-hidden">
                            <div>
                                <div className="text-[11px] font-bold uppercase tracking-wider text-blue-200">
                                    {upNextSession
                                        ? `UP NEXT · ${String(upNextSession.start_time || '').slice(0, 5)}–${String(upNextSession.end_time || '').slice(0, 5)}`
                                        : 'UP NEXT'}
                                </div>
                                <h2 className="text-2xl sm:text-[26px] font-bold text-white tracking-tight mt-2 mb-1">
                                    {upNextSession?.subject?.name || 'No upcoming session today'}
                                </h2>
                                <div className="text-sm text-blue-100/90">
                                    {upNextSession
                                        ? `${upNextSession.school_class?.name || upNextSession.schoolClass?.name || 'Section'}${upNextSession.room ? ` · ${upNextSession.room}` : ''}`
                                        : 'Your assigned classes will appear here once scheduled.'}
                                </div>
                            </div>

                            <div className="flex flex-wrap items-center justify-between gap-3 mt-6">
                                <span className="text-xs text-blue-200/90">{todayPretty}</span>
                                <button
                                    type="button"
                                    onClick={() => goToTab('assessments')}
                                    className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-semibold bg-white text-blue-700 hover:bg-blue-50 border-0 cursor-pointer transition-colors"
                                >
                                    <span>Open gradebook</span>
                                    <ArrowRight size={13} />
                                </button>
                            </div>
                        </div>

                        {/* My Weekly Workload Card */}
                        <div className="lg:col-span-4 bg-white dark:bg-[#131C31] rounded-2xl border border-slate-200/80 dark:border-slate-800 p-6 flex flex-col justify-between">
                            <div>
                                <div className="text-xs font-medium text-slate-500 dark:text-slate-400">
                                    My weekly workload
                                </div>
                                <div className="text-3xl font-bold text-slate-900 dark:text-white tracking-tight mt-2 tabular-nums">
                                    {assignedHours} / {maxWeeklyHours} hrs
                                </div>
                                <div className="w-full h-2 rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden mt-4">
                                    <div
                                        className={`h-full rounded-full transition-all ${
                                            isOverload ? 'bg-amber-500' : 'bg-blue-600'
                                        }`}
                                        style={{ width: `${workloadPct}%` }}
                                    />
                                </div>
                            </div>

                            <div className="mt-4 text-xs text-slate-500 dark:text-slate-400 flex items-center justify-between gap-2">
                                <span>
                                    {isUnderload
                                        ? `${Math.max(0, maxWeeklyHours - assignedHours)} hours below reference`
                                        : isAtCapacity
                                            ? 'At 30-hour reference'
                                            : `${assignedHours - maxWeeklyHours} hours above reference`}
                                </span>
                                <button
                                    type="button"
                                    onClick={() => goToTab('loads')}
                                    className="text-blue-600 dark:text-blue-400 font-semibold hover:underline bg-transparent border-0 p-0 cursor-pointer shrink-0"
                                >
                                    View details →
                                </button>
                            </div>
                        </div>
                    </div>

                    {/* Middle Row: Today's Agenda (8 cols) + Grading Tasks (4 cols) */}
                    <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
                        {/* Today's Agenda */}
                        <section className="lg:col-span-8 bg-white dark:bg-[#131C31] rounded-2xl border border-slate-200/80 dark:border-slate-800 p-6">
                            <div className="flex items-center justify-between mb-4">
                                <h2 className="text-base font-bold text-slate-900 dark:text-white m-0">
                                    Today&apos;s agenda
                                </h2>
                                <span className="text-xs text-slate-400 dark:text-slate-500">
                                    {dashboardDaySchedules.length} {dashboardDaySchedules.length === 1 ? 'session' : 'sessions'}
                                </span>
                            </div>

                            {dashboardDaySchedules.length === 0 ? (
                                <div className="py-10 text-center text-sm text-slate-400 dark:text-slate-500">
                                    No sessions scheduled for {dashboardDay}.
                                </div>
                            ) : (
                                <div className="divide-y divide-slate-100 dark:divide-slate-800/80">
                                    {dashboardDaySchedules.map((item) => (
                                        <div key={item.id} className="py-4 first:pt-1 flex items-center justify-between gap-4">
                                            <div className="flex items-center gap-5 min-w-0">
                                                <div className="text-xs font-semibold text-slate-700 dark:text-slate-300 tabular-nums w-24 shrink-0">
                                                    {String(item.start_time || '').slice(0, 5)}–{String(item.end_time || '').slice(0, 5)}
                                                </div>
                                                <div className="min-w-0">
                                                    <div className="text-sm font-semibold text-slate-900 dark:text-white truncate">
                                                        {item.subject?.name || 'Subject'}
                                                    </div>
                                                    <div className="text-xs text-slate-500 dark:text-slate-400 truncate mt-0.5">
                                                        {item.school_class?.name || item.schoolClass?.name || 'Section'}
                                                        {item.room ? ` · ${item.room}` : ''}
                                                    </div>
                                                </div>
                                            </div>
                                            <button
                                                type="button"
                                                onClick={() => goToTab('students')}
                                                className="text-xs font-semibold text-blue-600 dark:text-blue-400 hover:underline bg-transparent border-0 cursor-pointer shrink-0"
                                            >
                                                View class →
                                            </button>
                                        </div>
                                    ))}
                                </div>
                            )}

                            <div className="pt-4 mt-2 border-t border-slate-100 dark:border-slate-800/80">
                                <button
                                    type="button"
                                    onClick={() => goToTab('schedule')}
                                    className="text-xs font-semibold text-blue-600 dark:text-blue-400 hover:underline bg-transparent border-0 p-0 cursor-pointer"
                                >
                                    Open weekly timetable →
                                </button>
                            </div>
                        </section>

                        {/* Grading Tasks */}
                        <section className="lg:col-span-4 bg-white dark:bg-[#131C31] rounded-2xl border border-slate-200/80 dark:border-slate-800 p-6">
                            <div className="flex items-center justify-between mb-4">
                                <h2 className="text-base font-bold text-slate-900 dark:text-white m-0">
                                    Grading tasks
                                </h2>
                                <span className={`px-2.5 py-1 rounded-lg text-xs font-semibold ${
                                    pendingGradingTasks.length > 0
                                        ? 'bg-amber-50 dark:bg-amber-950/60 text-amber-700 dark:text-amber-400'
                                        : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300'
                                }`}>
                                    {pendingGradingTasks.length} pending
                                </span>
                            </div>

                            {pendingGradingTasks.length === 0 ? (
                                <div className="py-8 text-center">
                                    <div className="text-sm font-semibold text-slate-700 dark:text-slate-200">
                                        All caught up
                                    </div>
                                    <p className="text-xs text-slate-400 mt-1 mb-4">
                                        Create an assessment task to begin recording scores.
                                    </p>
                                    <button
                                        type="button"
                                        onClick={() => setIsCreateModalOpen(true)}
                                        className="px-3.5 py-2 rounded-xl text-xs font-semibold bg-blue-50 dark:bg-blue-950/60 text-blue-600 dark:text-blue-400 border-0 cursor-pointer"
                                    >
                                        + New assessment
                                    </button>
                                </div>
                            ) : (
                                <div className="space-y-4">
                                    {pendingGradingTasks.slice(0, 4).map((task) => {
                                        const missing = Math.max(0, (task.stats?.total_students || 0) - (task.stats?.graded_count || 0));
                                        return (
                                            <div key={task.id} className="pb-3.5 border-b border-slate-100 dark:border-slate-800/80 last:border-0 last:pb-0">
                                                <div className="text-sm font-semibold text-slate-900 dark:text-white">
                                                    {task.title}
                                                </div>
                                                <div className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                                                    {task.subject?.name || 'Subject'} · {task.school_class?.name || task.schoolClass?.name || 'Section'}
                                                </div>
                                                <button
                                                    type="button"
                                                    onClick={() => {
                                                        goToTab('assessments');
                                                        setGradingMode('tasks');
                                                        handleOpenGradebook(task);
                                                    }}
                                                    className="mt-1.5 text-xs font-semibold text-blue-600 dark:text-blue-400 hover:underline bg-transparent border-0 p-0 cursor-pointer"
                                                >
                                                    {missing > 0 ? `${missing} scores missing · Continue →` : 'Open grading sheet →'}
                                                </button>
                                            </div>
                                        );
                                    })}
                                </div>
                            )}
                        </section>
                    </div>

                    {/* Bottom 3-Metric Summary Bar */}
                    <div className="bg-white dark:bg-[#131C31] rounded-2xl border border-slate-200/80 dark:border-slate-800 p-5 grid grid-cols-1 sm:grid-cols-3 divide-y sm:divide-y-0 sm:divide-x divide-slate-100 dark:divide-slate-800/80">
                        <div className="py-2 sm:py-0 sm:px-4 first:sm:pl-1">
                            <div className="text-xs font-medium text-slate-500 dark:text-slate-400">Assigned classes</div>
                            <div className="text-2xl font-bold text-slate-900 dark:text-white mt-1 tabular-nums">{distinctClasses}</div>
                        </div>
                        <div className="py-2 sm:py-0 sm:px-4">
                            <div className="text-xs font-medium text-slate-500 dark:text-slate-400">Weekly sessions</div>
                            <div className="text-2xl font-bold text-slate-900 dark:text-white mt-1 tabular-nums">{schedules.length}</div>
                        </div>
                        <div className="py-2 sm:py-0 sm:px-4">
                            <div className="text-xs font-medium text-slate-500 dark:text-slate-400">Assessment tasks</div>
                            <div className="text-2xl font-bold text-slate-900 dark:text-white mt-1 tabular-nums">{assessments.length}</div>
                        </div>
                    </div>
                </div>
            )}

            {/* SUB TAB 2: Full Weekly Timetable Grid */}
            {currentTab === 'schedule' && (
                <div style={{ marginTop: '0' }}>
                    <DynamicKanbanTimetable
                        schedules={schedules}
                        editable={false}
                        perspective="teacher"
                        title={`Faculty Schedule: ${scheduleData?.teacher?.name || teacher?.name || 'My Teaching Timetable'} (A.Y. 2026–2027)`}
                        subtitle="Your assigned teaching periods across all classroom sections, dynamically ordered from earliest morning class to latest session."
                    />
                </div>
            )}

            {/* SUB TAB 2.5: Daily Period Agenda */}
            {currentTab === 'agenda' && (
                <div className="panel">
                    <div className="panel-header" style={{ borderBottom: '1px solid var(--border-subtle)', paddingBottom: '1rem', marginBottom: '1.25rem' }}>
                        <div>
                            <h3 className="panel-title" style={{ margin: 0, fontSize: '1.15rem', fontWeight: 800 }}>
                                Daily Teaching Period Agenda
                            </h3>
                            <p className="panel-subtitle" style={{ margin: '3px 0 0 0' }}>
                                Interactive daily schedule breakdown with classroom assignments and time allocations
                            </p>
                        </div>
                    </div>

                    {/* Day selector pills */}
                    <div style={{ display: 'flex', gap: '0.5rem', marginBottom: '1.25rem', flexWrap: 'wrap' }}>
                        {['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday'].map((day) => {
                            const isCurrent = agendaDay === day;
                            const isToday = todayName === day;
                            return (
                                <button
                                    key={day}
                                    className={`btn btn-sm ${isCurrent ? 'btn-primary' : 'btn-secondary'}`}
                                    onClick={() => setAgendaDay(day)}
                                    style={{ 
                                        position: 'relative',
                                        fontWeight: isCurrent ? 700 : 500,
                                        background: isCurrent ? 'var(--royal-blue)' : undefined
                                    }}
                                >
                                    <span>{day}</span>
                                    {isToday && (
                                        <span style={{ fontSize: '0.65rem', marginLeft: '4px', opacity: 0.9 }}>
                                            (Today)
                                        </span>
                                    )}
                                </button>
                            );
                        })}
                    </div>

                    {schedules.filter((s) => s.day_of_week === agendaDay).length === 0 ? (
                        <div style={{ padding: '3.5rem', textAlign: 'center', color: 'var(--text-muted)' }}>
                            <Calendar size={36} style={{ margin: '0 auto 0.5rem auto', color: 'var(--text-muted)' }} />
                            <div style={{ fontWeight: 700, color: 'var(--text-primary)', fontSize: '1rem' }}>No Classes on {agendaDay}</div>
                            <div style={{ fontSize: '0.825rem', marginTop: '3px' }}>Use this period for grading, module preparation, or department meetings.</div>
                        </div>
                    ) : (
                        <div style={{ display: 'flex', flexDirection: 'column', gap: '0.85rem' }}>
                            {schedules
                                .filter((s) => s.day_of_week === agendaDay)
                                .sort((a, b) => (a.start_time || '').localeCompare(b.start_time || ''))
                                .map((s, idx) => (
                                    <div 
                                        key={s.id || idx}
                                        style={{
                                            display: 'flex',
                                            alignItems: 'center',
                                            justifyContent: 'space-between',
                                            padding: '1.1rem 1.35rem',
                                            background: 'var(--bg-elevated)',
                                            border: '1px solid var(--border-subtle)',
                                            borderLeft: `5px solid ${s.subject?.color || 'var(--royal-bright)'}`,
                                            borderRadius: 'var(--radius-md)',
                                            boxShadow: 'var(--shadow-sm)'
                                        }}
                                    >
                                        <div style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
                                            <div style={{ 
                                                width: '36px', 
                                                height: '36px', 
                                                borderRadius: '50%', 
                                                background: `${s.subject?.color || '#2563EB'}15`, 
                                                color: s.subject?.color || '#2563EB', 
                                                display: 'flex', 
                                                alignItems: 'center', 
                                                justifyContent: 'center',
                                                fontWeight: 800,
                                                fontSize: '0.85rem'
                                            }}>
                                                {idx + 1}
                                            </div>

                                            <div>
                                                <div style={{ fontWeight: 800, fontSize: '1rem', color: 'var(--text-primary)' }}>
                                                    {s.subject?.name}
                                                </div>
                                                <div style={{ fontSize: '0.825rem', color: 'var(--text-secondary)', marginTop: '0.2rem' }}>
                                                    Section: <strong>{s.school_class?.name || 'Class Section'}</strong> &bull; Venue: <strong>{s.room || 'TBA'}</strong>
                                                </div>
                                            </div>
                                        </div>

                                        <Badge variant="neutral">
                                            <Clock size={13} />
                                            <span style={{ fontFamily: 'monospace', fontWeight: 700, fontSize: '0.85rem' }}>
                                                {s.start_time?.slice(0, 5)} - {s.end_time?.slice(0, 5)}
                                            </span>
                                        </Badge>
                                    </div>
                                ))}
                        </div>
                    )}
                </div>
            )}

            {/* SUB TAB 3: Teaching Loads */}
            {currentTab === 'loads' && (
                <div className="panel">
                    <div className="panel-header">
                        <div>
                            <h3 className="panel-title">My Teaching Loads</h3>
                            <p className="panel-subtitle">Curriculum subjects, sections, and weekly teaching contact hours</p>
                        </div>
                    </div>

                    <div className="table-responsive">
                        <table className="data-table">
                            <thead>
                                <tr>
                                    <th>Subject Code</th>
                                    <th>Subject Name</th>
                                    <th>Class Section</th>
                                    <th>Weekly Hours</th>
                                    <th>Scheduled Sessions</th>
                                </tr>
                            </thead>
                            <tbody>
                                {loads.slice((loadsCurrentPage - 1) * 10, loadsCurrentPage * 10).map((load) => (
                                    <tr key={load.id}>
                                        <td>
                                            <span style={{ fontWeight: 800, color: 'var(--royal-bright)', fontFamily: 'monospace' }}>
                                                {load.subject?.code}
                                            </span>
                                        </td>
                                        <td>
                                            <div style={{ fontWeight: 600 }}>{load.subject?.name}</div>
                                            <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>
                                                Grade {load.subject?.grade_level}
                                            </div>
                                        </td>
                                        <td>
                                            <Badge variant="neutral">
                                                {load.school_class?.name}
                                            </Badge>
                                        </td>
                                        <td>
                                            <span style={{ fontWeight: 700, color: 'var(--text-primary)' }}>
                                                {load.teaching_hours} hrs/week
                                            </span>
                                        </td>
                                        <td>
                                            <span style={{ fontSize: '0.825rem', color: 'var(--text-secondary)' }}>
                                                {load.schedules?.length || 0} scheduled class(es)
                                            </span>
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                        <Pagination 
                            currentPage={loadsCurrentPage}
                            totalItems={loads.length}
                            pageSize={10}
                            onPageChange={setLoadsCurrentPage}
                        />
                    </div>
                </div>
            )}

            {/* SUB TAB 4: Assessments & Gradebook Entry */}
            {currentTab === 'assessments' && (
                <div className="space-y-5">
                    {/* View Switcher Bar */}
                    <div className="bg-white rounded-2xl border border-slate-200/90 p-2 shadow-xs flex items-center justify-between flex-wrap gap-2">
                        <div className="flex items-center gap-1.5">
                            <button
                                type="button"
                                onClick={() => setGradingMode('quarterly')}
                                className={`inline-flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-bold transition-all border-0 cursor-pointer ${
                                    gradingMode === 'quarterly'
                                        ? 'bg-blue-600 text-white shadow-xs'
                                        : 'bg-transparent text-slate-600 hover:bg-slate-100 hover:text-slate-900'
                                }`}
                            >
                                <Award size={15} />
                                <span>DepEd Quarterly Gradebook (E-Class Record)</span>
                            </button>
                            <button
                                type="button"
                                onClick={() => setGradingMode('tasks')}
                                className={`inline-flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-bold transition-all border-0 cursor-pointer ${
                                    gradingMode === 'tasks'
                                        ? 'bg-blue-600 text-white shadow-xs'
                                        : 'bg-transparent text-slate-600 hover:bg-slate-100 hover:text-slate-900'
                                }`}
                            >
                                <FileText size={15} />
                                <span>Activities &amp; Assessment Tasks ({assessments.length})</span>
                            </button>
                        </div>
                    </div>

                    {gradingMode === 'quarterly' ? (
                        <InteractiveQuarterlyGradebook role="teacher" />
                    ) : (
                        <div>
                            {!activeSheetAssessment ? (
                        /* Assessment List View */
                        <div className="panel">
                            <div className="panel-header">
                                <div>
                                    <h3 className="panel-title">Student Assessment & Grade Recording</h3>
                                    <p className="panel-subtitle">Manage written works, performance tasks, and quarterly examinations</p>
                                </div>
                                <button className="btn btn-gold btn-sm" onClick={() => setIsCreateModalOpen(true)}>
                                    <Plus size={16} />
                                    <span>New Assessment</span>
                                </button>
                            </div>

                            {loadingAssessments ? (
                                <LoadingSpinner text="Loading assessments..." />
                            ) : assessments.length === 0 ? (
                                <div style={{ padding: '3rem', textAlign: 'center' }}>
                                    <FileText size={40} style={{ color: 'var(--text-muted)', margin: '0 auto 1rem' }} />
                                    <div style={{ fontWeight: 700, fontSize: '1.1rem' }}>No Assessments Created Yet</div>
                                    <p style={{ color: 'var(--text-secondary)', fontSize: '0.875rem', marginTop: '0.25rem' }}>
                                        Create an assessment task to start recording student grades.
                                    </p>
                                    <button className="btn btn-gold btn-sm" style={{ marginTop: '1rem' }} onClick={() => setIsCreateModalOpen(true)}>
                                        <Plus size={16} /> Create First Assessment
                                    </button>
                                </div>
                            ) : (
                                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(320px, 1fr))', gap: '1.25rem', padding: '1.25rem' }}>
                                    {assessments.map((a) => (
                                        <div key={a.id} className="assessment-card">
                                            <div>
                                                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '0.5rem' }}>
                                                    <Badge variant={a.type === 'Quarterly Exam' ? 'danger' : (a.type === 'Performance Task' ? 'warning' : 'info')}>
                                                        {a.type}
                                                    </Badge>
                                                    <span style={{ fontSize: '0.75rem', fontWeight: 600, color: 'var(--text-muted)' }}>
                                                        {a.quarter}
                                                    </span>
                                                </div>

                                                <h4 style={{ fontWeight: 800, fontSize: '1rem', color: 'var(--text-primary)', marginBottom: '0.35rem' }}>
                                                    {a.title}
                                                </h4>

                                                <div style={{ fontSize: '0.825rem', color: 'var(--text-secondary)' }}>
                                                    <strong>{a.subject?.name}</strong> &bull; {a.school_class?.name}
                                                </div>

                                                {a.description && (
                                                    <p style={{ fontSize: '0.8rem', color: 'var(--text-muted)', marginTop: '0.4rem', lineClamp: 2 }}>
                                                        {a.description}
                                                    </p>
                                                )}
                                            </div>

                                            {/* Quick Stats */}
                                            <div style={{ background: 'var(--bg-elevated)', padding: '0.75rem', borderRadius: 'var(--radius-sm)', border: '1px solid var(--border-subtle)', display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: '0.5rem', textAlign: 'center' }}>
                                                <div>
                                                    <div style={{ fontSize: '0.7rem', color: 'var(--text-muted)' }}>Max / Pass</div>
                                                    <div style={{ fontWeight: 700, fontSize: '0.85rem' }}>{a.max_score} / {a.passing_score}</div>
                                                </div>
                                                <div>
                                                    <div style={{ fontSize: '0.7rem', color: 'var(--text-muted)' }}>Graded</div>
                                                    <div style={{ fontWeight: 700, fontSize: '0.85rem', color: 'var(--royal-bright)' }}>
                                                        {a.stats?.graded_count || 0} / {a.stats?.total_students || 0}
                                                    </div>
                                                </div>
                                                <div>
                                                    <div style={{ fontSize: '0.7rem', color: 'var(--text-muted)' }}>Pass Rate</div>
                                                    <div style={{ fontWeight: 700, fontSize: '0.85rem', color: (a.stats?.pass_rate || 0) >= 75 ? 'var(--success)' : 'var(--error)' }}>
                                                        {a.stats?.pass_rate || 0}%
                                                    </div>
                                                </div>
                                            </div>

                                            <button 
                                                className="btn btn-primary btn-sm" 
                                                style={{ width: '100%', justifyContent: 'center' }}
                                                onClick={() => handleOpenGradebook(a)}
                                            >
                                                <Edit3 size={15} />
                                                <span>Open Gradebook Sheet</span>
                                            </button>
                                        </div>
                                    ))}
                                </div>
                            )}
                        </div>
                    ) : (
                        /* Interactive Gradebook Sheet */
                        <div className="panel">
                            <div className="panel-header" style={{ borderBottom: '2px solid var(--primary-light)' }}>
                                <div>
                                    <button 
                                        className="btn btn-ghost btn-sm" 
                                        style={{ marginBottom: '0.5rem', paddingLeft: 0 }}
                                        onClick={() => setActiveSheetAssessment(null)}
                                    >
                                        &larr; Back to Assessments
                                    </button>
                                    <h3 className="panel-title">{activeSheetAssessment.title}</h3>
                                    <p className="panel-subtitle">
                                        {activeSheetAssessment.subject?.name} &bull; {activeSheetAssessment.school_class?.name} &bull; Max Score: {activeSheetAssessment.max_score} pts (Passing: {activeSheetAssessment.passing_score} pts)
                                    </p>
                                </div>

                                <button 
                                    className="btn btn-gold" 
                                    onClick={handleSaveGrades}
                                    disabled={savingGrades}
                                >
                                    <Save size={16} />
                                    <span>{savingGrades ? 'Saving Scores...' : 'Save & Publish Grades'}</span>
                                </button>
                            </div>

                            <div className="gradebook-table-container">
                                <table className="gradebook-table">
                                    <thead>
                                        <tr>
                                            <th style={{ width: '60px' }}>#</th>
                                            <th>Student Name</th>
                                            <th>LRN</th>
                                            <th style={{ width: '140px', textAlign: 'center' }}>Score (Max: {activeSheetAssessment.max_score})</th>
                                            <th style={{ width: '120px', textAlign: 'center' }}>Percentage</th>
                                            <th style={{ width: '120px', textAlign: 'center' }}>Status</th>
                                            <th>Remarks / Qualitative Feedback</th>
                                        </tr>
                                    </thead>
                                    <tbody>
                                        {sheetStudents.map((s, idx) => {
                                            const currentVal = sheetGrades[s.student_id]?.score ?? '';
                                            const numVal = parseFloat(currentVal);
                                            const percentage = !isNaN(numVal) 
                                                ? Math.round((numVal / activeSheetAssessment.max_score) * 100) 
                                                : null;
                                            const isPassed = !isNaN(numVal) && numVal >= activeSheetAssessment.passing_score;

                                            return (
                                                <tr key={s.student_id}>
                                                    <td style={{ color: 'var(--text-muted)', fontWeight: 600 }}>{idx + 1}</td>
                                                    <td style={{ fontWeight: 700, color: 'var(--text-primary)' }}>{s.name}</td>
                                                    <td style={{ fontFamily: 'monospace', color: 'var(--text-muted)' }}>{s.lrn}</td>
                                                    <td style={{ textAlign: 'center' }}>
                                                        <input 
                                                            type="number"
                                                            step="0.5"
                                                            min="0"
                                                            max={activeSheetAssessment.max_score}
                                                            className="gradebook-input"
                                                            placeholder="—"
                                                            value={currentVal}
                                                            onChange={(e) => {
                                                                const val = e.target.value;
                                                                setSheetGrades((prev) => ({
                                                                    ...prev,
                                                                    [s.student_id]: {
                                                                        ...prev[s.student_id],
                                                                        score: val,
                                                                    }
                                                                }));
                                                            }}
                                                        />
                                                    </td>
                                                    <td style={{ textAlign: 'center', fontWeight: 700 }}>
                                                        {percentage !== null ? `${percentage}%` : '—'}
                                                    </td>
                                                    <td style={{ textAlign: 'center' }}>
                                                        {percentage !== null ? (
                                                            <span className={isPassed ? 'academic-badge-passed' : 'academic-badge-failed'}>
                                                                {isPassed ? 'Passed' : 'Failed'}
                                                            </span>
                                                        ) : (
                                                            <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>Pending</span>
                                                        )}
                                                    </td>
                                                    <td>
                                                        <input 
                                                            type="text"
                                                            placeholder="Optional teacher remark..."
                                                            style={{
                                                                width: '100%',
                                                                padding: '0.4rem 0.6rem',
                                                                fontSize: '0.85rem',
                                                                border: '1px solid var(--border-subtle)',
                                                                borderRadius: 'var(--radius-sm)',
                                                                outline: 'none'
                                                            }}
                                                            value={sheetGrades[s.student_id]?.remarks ?? ''}
                                                            onChange={(e) => {
                                                                const val = e.target.value;
                                                                setSheetGrades((prev) => ({
                                                                    ...prev,
                                                                    [s.student_id]: {
                                                                        ...prev[s.student_id],
                                                                        remarks: val,
                                                                    }
                                                                }));
                                                            }}
                                                        />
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
                </div>
            )}

            {/* SUB TAB 5: Student Feedback Submission */}
            {currentTab === 'feedback' && (
                <div className="panel" style={{ maxWidth: '800px', margin: '0 auto' }}>
                    <div className="panel-header">
                        <div>
                            <h3 className="panel-title">Provide Student Academic Feedback</h3>
                            <p className="panel-subtitle">Send personalized commendations, intervention advice, or guidance notes to students</p>
                        </div>
                    </div>

                    <form onSubmit={handleSubmitFeedback} style={{ padding: '1.5rem', display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
                        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
                            <div className="form-group">
                                <label className="form-label">Subject Context</label>
                                <select 
                                    className="form-control"
                                    value={feedbackForm.subject_id}
                                    onChange={(e) => setFeedbackForm({ ...feedbackForm, subject_id: e.target.value })}
                                >
                                    <option value="">Select Subject</option>
                                    {loads.map((l) => (
                                        <option key={l.subject_id} value={l.subject_id}>
                                            {l.subject?.name} ({l.school_class?.name})
                                        </option>
                                    ))}
                                </select>
                            </div>

                            <div className="form-group">
                                <label className="form-label">Feedback Category</label>
                                <select 
                                    className="form-control"
                                    value={feedbackForm.category}
                                    onChange={(e) => setFeedbackForm({ ...feedbackForm, category: e.target.value })}
                                >
                                    <option value="Academic Performance">Academic Performance</option>
                                    <option value="Commendation">Commendation (Exemplary Work)</option>
                                    <option value="Improvement Needed">Improvement Needed (Remediation)</option>
                                    <option value="Attendance / Conduct">Attendance & Participation</option>
                                    <option value="General Advisory">General Academic Advisory</option>
                                </select>
                            </div>
                        </div>

                        <div className="form-group">
                            <label className="form-label">Target Student (LRN / Name)</label>
                            <select 
                                className="form-control"
                                value={feedbackForm.student_id}
                                onChange={(e) => setFeedbackForm({ ...feedbackForm, student_id: e.target.value })}
                                required
                            >
                                <option value="">Select Student</option>
                                {sheetStudents.length > 0 ? (
                                    sheetStudents.map((s) => (
                                        <option key={s.student_id} value={s.student_id}>
                                            {s.name} (LRN: {s.lrn})
                                        </option>
                                    ))
                                ) : (
                                    /* Fallback list */
                                    <>
                                        <option value="1">Andrea Alvarez (LRN: 120260700001)</option>
                                        <option value="2">Bea Beatrice Alonzo (LRN: 109823456790)</option>
                                        <option value="3">John Lloyd Cruz (LRN: 109823456791)</option>
                                        <option value="4">Kathryn Bernardo (LRN: 109823456792)</option>
                                        <option value="5">Daniel Padilla (LRN: 109823456793)</option>
                                    </>
                                )}
                            </select>
                            <small style={{ color: 'var(--text-muted)', fontSize: '0.75rem', marginTop: '0.25rem' }}>
                                Tip: You can also open an assessment gradebook above to load that section's masterlist.
                            </small>
                        </div>

                        <div className="form-group">
                            <label className="form-label">Feedback / Advisory Message</label>
                            <textarea 
                                className="form-control"
                                rows="4"
                                placeholder="Write clear, constructive feedback or commendation that will appear directly on the student's personal dashboard..."
                                value={feedbackForm.message}
                                onChange={(e) => setFeedbackForm({ ...feedbackForm, message: e.target.value })}
                                required
                            ></textarea>
                        </div>

                        <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.75rem' }}>
                            <button 
                                type="submit" 
                                className="btn btn-primary"
                                disabled={submittingFeedback}
                            >
                                <Send size={16} />
                                <span>{submittingFeedback ? 'Dispatching...' : 'Dispatch Feedback Note'}</span>
                            </button>
                        </div>
                    </form>
                </div>
            )}

            {/* SUB TAB 6: Assigned Class Advisory & Learners (Scoped strictly to teacher's classes) */}
            {currentTab === 'students' && (
                <div className="space-y-5">
                    {/* Header & Section Selector */}
                    <div className="bg-white rounded-2xl border border-slate-200/80 p-5 shadow-sm">
                        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 pb-4 border-b border-slate-100">
                            <div>
                                <div className="flex items-center gap-2 mb-1">
                                    <span className="w-2 h-2 rounded-full bg-blue-600"></span>
                                    <span className="text-[11px] font-extrabold text-blue-700 uppercase tracking-wider">
                                        Faculty Access Scope • Student Privacy Protection
                                    </span>
                                </div>
                                <h3 className="text-lg font-extrabold text-slate-900 m-0">
                                    Enrolled Learners &amp; Class Masterlist (DepEd SF-1)
                                </h3>
                                <p className="text-xs text-slate-500 mt-1 mb-0">
                                    You can exclusively view and manage learners in your assigned class sections.
                                </p>
                            </div>

                            {/* Search Box */}
                            <div className="relative min-w-[240px]">
                                <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
                                <input
                                    type="text"
                                    placeholder="Filter by student name, LRN..."
                                    value={rosterSearch}
                                    onChange={(e) => setRosterSearch(e.target.value)}
                                    className="w-full pl-8 pr-3 py-2 text-xs font-medium bg-slate-50 border border-slate-200 rounded-xl outline-none focus:bg-white focus:border-blue-600"
                                />
                            </div>
                        </div>

                        {/* Class Section Selection Pills */}
                        <div className="pt-3">
                            <label className="block text-[10px] font-extrabold uppercase text-slate-400 tracking-wider mb-2">
                                Select Section to View Masterlist:
                            </label>
                            {uniqueAssignedClasses.length === 0 ? (
                                <div className="text-xs text-amber-600 font-bold">
                                    No class sections assigned to your account yet.
                                </div>
                            ) : (
                                <div className="flex items-center gap-2 flex-wrap">
                                    {uniqueAssignedClasses.map((cls) => {
                                        const isSelected = String(selectedRosterClassId) === String(cls.id);
                                        return (
                                            <button
                                                key={cls.id}
                                                type="button"
                                                onClick={() => setSelectedRosterClassId(String(cls.id))}
                                                className={`px-3.5 py-2 rounded-xl text-xs font-bold transition-all border-0 cursor-pointer ${
                                                    isSelected
                                                        ? 'bg-blue-600 text-white shadow-xs'
                                                        : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                                                }`}
                                            >
                                                <span>{cls.name}</span>
                                                <span className={`ml-1.5 px-1.5 py-0.5 rounded text-[10px] ${
                                                    isSelected ? 'bg-white/20 text-white' : 'bg-slate-200 text-slate-600'
                                                }`}>
                                                    Grade {cls.grade_level}
                                                </span>
                                            </button>
                                        );
                                    })}
                                </div>
                            )}
                        </div>
                    </div>

                    {/* Masterlist Table */}
                    <div className="bg-white rounded-2xl border border-slate-200/80 shadow-card overflow-hidden">
                        <div className="p-4 border-b border-slate-100 bg-slate-50/70 flex items-center justify-between">
                            <span className="text-xs font-extrabold text-slate-800">
                                Enrolled Learners ({rosterStudents.length} Students)
                            </span>
                            <span className="text-[11px] text-slate-400">
                                Alphabetical Order (A–Z)
                            </span>
                        </div>

                        {loadingRoster ? (
                            <div className="p-12 text-center text-xs text-slate-400 font-bold">
                                Loading class masterlist...
                            </div>
                        ) : rosterStudents.length === 0 ? (
                            <div className="p-12 text-center text-xs text-slate-400">
                                No students enrolled in this section yet.
                            </div>
                        ) : (
                            <div className="overflow-x-auto">
                                <table className="w-full text-left border-collapse text-xs">
                                    <thead>
                                        <tr className="bg-slate-100/70 border-b border-slate-200 text-[11px] font-extrabold text-slate-600 uppercase tracking-wider">
                                            <th className="py-3 px-3.5 w-12 text-center">#</th>
                                            <th className="py-3 px-4">Learner Name</th>
                                            <th className="py-3 px-4">LRN</th>
                                            <th className="py-3 px-4">Portal Email</th>
                                            <th className="py-3 px-3.5 text-center">Status</th>
                                            <th className="py-3 px-4 text-right">Quick Actions</th>
                                        </tr>
                                    </thead>
                                    <tbody className="divide-y divide-slate-100">
                                        {rosterStudents
                                            .filter((s) => {
                                                if (!rosterSearch.trim()) return true;
                                                const q = rosterSearch.toLowerCase();
                                                return String(s.name || '').toLowerCase().includes(q) || String(s.lrn || '').includes(q);
                                            })
                                            .map((student, idx) => (
                                                <tr key={student.id} className="hover:bg-slate-50/80 transition-colors">
                                                    <td className="py-3 px-3.5 text-center text-slate-400 font-mono text-[11px]">
                                                        {idx + 1}
                                                    </td>
                                                    <td className="py-3 px-4 font-extrabold text-slate-900">
                                                        {student.name}
                                                    </td>
                                                    <td className="py-3 px-4 font-mono text-slate-600">
                                                        {student.lrn}
                                                    </td>
                                                    <td className="py-3 px-4 font-mono text-slate-500 text-[11px]">
                                                        {student.email}
                                                    </td>
                                                    <td className="py-3 px-3.5 text-center">
                                                        <span className="px-2 py-0.5 rounded-full text-[10px] font-extrabold bg-emerald-50 text-emerald-800 border border-emerald-200">
                                                            Enrolled
                                                        </span>
                                                    </td>
                                                    <td className="py-3 px-4 text-right">
                                                        <button
                                                            type="button"
                                                            onClick={() => {
                                                                setLocalTab('feedback');
                                                                if (onNavigateTab) onNavigateTab('feedback');
                                                                setFeedbackForm((prev) => ({
                                                                    ...prev,
                                                                    student_id: String(student.id),
                                                                }));
                                                            }}
                                                            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-[11px] font-bold bg-slate-100 hover:bg-slate-200 text-slate-700 transition-colors cursor-pointer border-0"
                                                        >
                                                            <Send size={12} />
                                                            <span>Send Note</span>
                                                        </button>
                                                    </td>
                                                </tr>
                                            ))}
                                    </tbody>
                                </table>
                            </div>
                        )}
                    </div>
                </div>
            )}

            {/* Create Assessment Modal */}
            {isCreateModalOpen && (
                <div className="srnhs-modal-overlay">
                    <div className="srnhs-modal-box" style={{ maxWidth: '540px' }}>
                        <div className="srnhs-modal-header">
                            <h3 className="srnhs-modal-title">Create New Assessment Task</h3>
                            <button className="srnhs-modal-close-btn" onClick={() => setIsCreateModalOpen(false)}>&times;</button>
                        </div>

                        <form onSubmit={handleCreateAssessment} style={{ padding: '1.25rem', display: 'flex', flexDirection: 'column', gap: '1rem' }}>
                            <div className="form-group">
                                <label className="form-label">Assessment Title</label>
                                <input 
                                    type="text" 
                                    className="form-control"
                                    placeholder="e.g. Written Work 2: Factoring Polynomials"
                                    value={newAssessment.title}
                                    onChange={(e) => setNewAssessment({ ...newAssessment, title: e.target.value })}
                                    required 
                                />
                            </div>

                            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
                                <div className="form-group">
                                    <label className="form-label">Assessment Type</label>
                                    <select 
                                        className="form-control"
                                        value={newAssessment.type}
                                        onChange={(e) => setNewAssessment({ ...newAssessment, type: e.target.value })}
                                    >
                                        <option value="Written Work">Written Work (Quiz / Seatwork)</option>
                                        <option value="Performance Task">Performance Task (Lab / Project)</option>
                                        <option value="Quarterly Exam">Quarterly Examination</option>
                                        <option value="Assignment">Assignment</option>
                                    </select>
                                </div>

                                <div className="form-group">
                                    <label className="form-label">Grading Period</label>
                                    <select 
                                        className="form-control"
                                        value={newAssessment.quarter}
                                        onChange={(e) => setNewAssessment({ ...newAssessment, quarter: e.target.value })}
                                    >
                                        <option value="1st Quarter">1st Quarter</option>
                                        <option value="2nd Quarter">2nd Quarter</option>
                                        <option value="3rd Quarter">3rd Quarter</option>
                                        <option value="4th Quarter">4th Quarter</option>
                                    </select>
                                </div>
                            </div>

                            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
                                <div className="form-group">
                                    <label className="form-label">Assigned Subject & Class</label>
                                    <select 
                                        className="form-control"
                                        value={`${newAssessment.subject_id}-${newAssessment.school_class_id}`}
                                        onChange={(e) => {
                                            const [subId, classId] = e.target.value.split('-');
                                            setNewAssessment({
                                                ...newAssessment,
                                                subject_id: subId,
                                                school_class_id: classId,
                                            });
                                        }}
                                        required
                                    >
                                        {loads.map((l) => (
                                            <option key={`${l.subject_id}-${l.school_class_id}`} value={`${l.subject_id}-${l.school_class_id}`}>
                                                {l.subject?.name} - {l.school_class?.name}
                                            </option>
                                        ))}
                                    </select>
                                </div>

                                <div className="form-group">
                                    <label className="form-label">Assessment Date</label>
                                    <input 
                                        type="date"
                                        className="form-control"
                                        value={newAssessment.assessment_date}
                                        onChange={(e) => setNewAssessment({ ...newAssessment, assessment_date: e.target.value })}
                                    />
                                </div>
                            </div>

                            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
                                <div className="form-group">
                                    <label className="form-label">Total Max Score</label>
                                    <input 
                                        type="number"
                                        min="1"
                                        className="form-control"
                                        value={newAssessment.max_score}
                                        onChange={(e) => {
                                            const max = parseFloat(e.target.value) || 0;
                                            setNewAssessment({
                                                ...newAssessment,
                                                max_score: max,
                                                passing_score: Math.round(max * 0.75 * 10) / 10,
                                            });
                                        }}
                                        required
                                    />
                                </div>

                                <div className="form-group">
                                    <label className="form-label">Passing Benchmark (75%)</label>
                                    <input 
                                        type="number"
                                        step="0.5"
                                        min="0"
                                        className="form-control"
                                        value={newAssessment.passing_score}
                                        onChange={(e) => setNewAssessment({ ...newAssessment, passing_score: parseFloat(e.target.value) || 0 })}
                                        required
                                    />
                                </div>
                            </div>

                            <div className="form-group">
                                <label className="form-label">Description / Instructions (Optional)</label>
                                <textarea 
                                    className="form-control"
                                    rows="2"
                                    placeholder="Brief criteria or topics covered..."
                                    value={newAssessment.description}
                                    onChange={(e) => setNewAssessment({ ...newAssessment, description: e.target.value })}
                                ></textarea>
                            </div>

                            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.75rem', marginTop: '0.5rem' }}>
                                <button type="button" className="btn btn-secondary" onClick={() => setIsCreateModalOpen(false)}>
                                    Cancel
                                </button>
                                <button type="submit" className="btn btn-gold">
                                    Save & Create Assessment
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            )}
        </div>
    );
}
