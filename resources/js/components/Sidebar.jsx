import React, { useState, useEffect } from 'react';
import {
    LayoutGrid,
    Calendar,
    CalendarDays,
    BookOpen,
    Users,
    ShieldCheck,
    BarChart3,
    FileText,
    Bell,
    X,
    HelpCircle,
    MoreHorizontal,
    School,
    Award,
    MessageSquare,
} from 'lucide-react';

export const PORTAL_META = {
    admin: {
        portalPill: 'Administrator portal',
        shortLabel: 'Administrator',
        breadcrumb: 'Workspace / Academic operations',
    },
    teacher: {
        portalPill: 'Faculty portal',
        shortLabel: 'Faculty',
        breadcrumb: 'Workspace / Teaching',
    },
    student: {
        portalPill: 'Student portal',
        shortLabel: 'Student',
        breadcrumb: 'Workspace / Learning',
    },
};

export const getNavSectionsForRole = (role) => {
    if (role === 'admin') {
        return [
            {
                title: 'WORKSPACE',
                items: [
                    { id: 'dashboard', label: 'Overview', icon: LayoutGrid },
                ],
            },
            {
                title: 'ACADEMIC PLANNING',
                items: [
                    { id: 'students', label: 'Class sections', icon: Calendar },
                    { id: 'loads', label: 'Daily subject assignments', icon: BookOpen },
                ],
            },
            {
                title: 'FACULTY',
                items: [
                    { id: 'teachers', label: 'Faculty directory', icon: Users },
                    { id: 'teacher-rbac', label: 'Teaching permissions', icon: ShieldCheck },
                ],
            },
            {
                title: 'RECORDS & INSIGHTS',
                items: [
                    { id: 'assessment-tracking', label: 'Assessment analytics', icon: BarChart3 },
                    { id: 'reports', label: 'Forms & reports', icon: FileText },
                    { id: 'notifications', label: 'Notifications', icon: Bell },
                ],
            },
        ];
    }

    if (role === 'teacher') {
        return [
            {
                title: 'WORKSPACE',
                items: [
                    { id: 'dashboard', label: 'My overview', icon: LayoutGrid },
                ],
            },
            {
                title: 'TEACHING',
                items: [
                    { id: 'schedule', label: 'Weekly timetable', icon: Calendar },
                    { id: 'agenda', label: 'Daily agenda', icon: CalendarDays },
                    { id: 'loads', label: 'My teaching loads', icon: BookOpen },
                ],
            },
            {
                title: 'LEARNERS & EVALUATION',
                items: [
                    { id: 'assessments', label: 'Gradebook', icon: BarChart3 },
                    { id: 'students', label: 'Class masterlist', icon: Users },
                    { id: 'feedback', label: 'Student guidance', icon: ShieldCheck },
                ],
            },
        ];
    }

    return [
        {
            title: 'WORKSPACE',
            items: [
                { id: 'dashboard', label: 'Overview', icon: LayoutGrid },
            ],
        },
        {
            title: 'ACADEMICS',
            items: [
                { id: 'schedule', label: 'Weekly schedule', icon: Calendar },
                { id: 'agenda', label: 'Daily agenda', icon: CalendarDays },
                { id: 'subjects', label: 'Subjects', icon: BookOpen },
                { id: 'classroom', label: 'My classroom', icon: School },
            ],
        },
        {
            title: 'PERFORMANCE',
            items: [
                { id: 'assessments', label: 'Grades & report card', icon: Award },
                { id: 'feedback', label: 'Teacher guidance', icon: MessageSquare },
            ],
        },
    ];
};

export default function Sidebar({
    currentUser,
    activeTab,
    onNavigateTab,
    isOpenMobile = false,
    onCloseMobile,
    onOpenShortcuts,
}) {
    const role = currentUser?.role || 'admin';
    const meta = PORTAL_META[role] || PORTAL_META.admin;
    const sections = getNavSectionsForRole(role);

    useEffect(() => {
        if (!isOpenMobile) return;
        const handleKey = (e) => {
            if (e.key === 'Escape' && onCloseMobile) onCloseMobile();
        };
        window.addEventListener('keydown', handleKey);
        return () => window.removeEventListener('keydown', handleKey);
    }, [isOpenMobile, onCloseMobile]);

    const handleSelect = (tabId) => {
        if (onNavigateTab) onNavigateTab(tabId);
        if (onCloseMobile) onCloseMobile();
    };

    const isItemActive = (itemId) => {
        if (activeTab === itemId) return true;
        if (role === 'admin' && itemId === 'loads' && activeTab === 'workload') return true;
        if (role === 'admin' && itemId === 'students' && activeTab?.startsWith('schedules')) return false;
        return false;
    };

    const sidebarInner = (
        <div className="flex flex-col h-full bg-white dark:bg-[#0F172A] text-slate-900 dark:text-slate-100 select-none">
            {/* Brand Header */}
            <div className="px-5 pt-5 pb-4">
                <div className="flex items-start justify-between gap-2">
                    <div>
                        <div className="text-[15px] font-black tracking-tight text-blue-600 dark:text-blue-400 leading-tight">
                            AYALA
                        </div>
                        <div className="text-[13px] font-bold text-slate-900 dark:text-white leading-snug mt-0.5">
                            National High School
                        </div>
                        <div className="text-[11px] font-medium text-slate-400 dark:text-slate-500 mt-0.5">
                            Academic Operations Suite
                        </div>
                    </div>
                    {isOpenMobile && (
                        <button
                            type="button"
                            onClick={onCloseMobile}
                            aria-label="Close navigation"
                            className="lg:hidden p-1.5 rounded-lg text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800"
                        >
                            <X size={18} />
                        </button>
                    )}
                </div>

                {/* Portal Pill */}
                <div className="mt-4 px-3 py-2 rounded-xl bg-slate-50 dark:bg-[#131C31] border border-slate-200/60 dark:border-slate-800 text-xs font-medium text-slate-600 dark:text-slate-300">
                    {meta.portalPill}
                </div>
            </div>

            {/* Grouped Navigation */}
            <nav className="flex-1 overflow-y-auto custom-scrollbar-minimal px-3 py-2 space-y-5">
                {sections.map((section) => (
                    <div key={section.title}>
                        <div className="px-3 mb-1.5 text-[10px] font-bold tracking-wider uppercase text-slate-400 dark:text-slate-500">
                            {section.title}
                        </div>
                        <div className="space-y-0.5">
                            {section.items.map((item) => {
                                const Icon = item.icon;
                                const active = isItemActive(item.id);
                                return (
                                    <button
                                        key={item.id}
                                        type="button"
                                        onClick={() => handleSelect(item.id)}
                                        className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-[13px] transition-all cursor-pointer border-0 text-left ${
                                            active
                                                ? 'bg-blue-50 dark:bg-blue-950/60 text-blue-600 dark:text-blue-400 font-semibold'
                                                : 'bg-transparent text-slate-600 dark:text-slate-400 hover:bg-slate-50 dark:hover:bg-slate-800/50 hover:text-slate-900 dark:hover:text-slate-100 font-medium'
                                        }`}
                                    >
                                        <Icon
                                            size={16}
                                            strokeWidth={active ? 2.2 : 1.8}
                                            className={active ? 'text-blue-600 dark:text-blue-400 shrink-0' : 'text-slate-400 dark:text-slate-500 shrink-0'}
                                        />
                                        <span className="truncate">{item.label}</span>
                                    </button>
                                );
                            })}
                        </div>
                    </div>
                ))}
            </nav>

            {/* Footer */}
            <div className="px-5 py-4 border-t border-slate-200/80 dark:border-slate-800/80 space-y-2.5">
                <div>
                    <div className="text-xs font-bold text-slate-800 dark:text-slate-200">
                        S.Y. 2026–2027
                    </div>
                    <div className="text-[11px] text-slate-400 dark:text-slate-500">
                        DepEd Region IX · Quarter 1
                    </div>
                </div>
                <button
                    type="button"
                    onClick={() => {
                        if (onCloseMobile) onCloseMobile();
                        if (onOpenShortcuts) onOpenShortcuts();
                    }}
                    className="flex items-center gap-1.5 text-[11px] font-medium text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 bg-transparent border-0 p-0 cursor-pointer transition-colors"
                >
                    <HelpCircle size={13} />
                    <span>Help &amp; keyboard shortcuts</span>
                </button>
            </div>
        </div>
    );

    // Mobile Bottom Navigation items (matching mobile Figma frames)
    const mobileBottomItems = role === 'teacher'
        ? [
            { id: 'dashboard', label: 'Overview', icon: LayoutGrid },
            { id: 'agenda', label: 'Agenda', icon: CalendarDays },
            { id: 'assessments', label: 'Gradebook', icon: BarChart3 },
        ]
        : role === 'admin'
            ? [
                { id: 'dashboard', label: 'Overview', icon: LayoutGrid },
                { id: 'students', label: 'Sections', icon: Calendar },
                { id: 'loads', label: 'Loads', icon: BookOpen },
            ]
            : [
                { id: 'dashboard', label: 'Overview', icon: LayoutGrid },
                { id: 'agenda', label: 'Agenda', icon: CalendarDays },
                { id: 'assessments', label: 'Grades', icon: Award },
            ];

    return (
        <>
            {/* Desktop Sticky Sidebar */}
            <aside className="hidden lg:flex sidebar no-print">
                {sidebarInner}
            </aside>

            {/* Mobile Drawer */}
            {isOpenMobile && (
                <div className="fixed inset-0 z-50 lg:hidden flex">
                    <div
                        className="fixed inset-0 bg-slate-950/50 backdrop-blur-xs"
                        onClick={onCloseMobile}
                    />
                    <div className="relative w-[260px] max-w-[82vw] h-full shadow-2xl z-10">
                        {sidebarInner}
                    </div>
                </div>
            )}

            {/* Mobile Bottom Navigation Bar */}
            <nav className="lg:hidden fixed bottom-0 inset-x-0 z-30 bg-white/95 dark:bg-[#0F172A]/95 backdrop-blur-md border-t border-slate-200/80 dark:border-slate-800 px-2 py-1.5 flex items-center justify-around no-print">
                {mobileBottomItems.map((item) => {
                    const Icon = item.icon;
                    const active = isItemActive(item.id);
                    return (
                        <button
                            key={item.id}
                            type="button"
                            onClick={() => handleSelect(item.id)}
                            className={`flex flex-col items-center justify-center gap-0.5 px-3.5 py-1.5 rounded-xl text-[11px] font-medium border-0 cursor-pointer transition-colors ${
                                active
                                    ? 'bg-blue-50 dark:bg-blue-950/60 text-blue-600 dark:text-blue-400 font-semibold'
                                    : 'bg-transparent text-slate-500 dark:text-slate-400'
                            }`}
                        >
                            <Icon size={18} strokeWidth={active ? 2.2 : 1.8} />
                            <span>{item.label}</span>
                        </button>
                    );
                })}
                <button
                    type="button"
                    onClick={() => onCloseMobile ? onCloseMobile(true) : null}
                    className="flex flex-col items-center justify-center gap-0.5 px-3.5 py-1.5 rounded-xl text-[11px] font-medium bg-transparent text-slate-500 dark:text-slate-400 border-0 cursor-pointer"
                >
                    <MoreHorizontal size={18} />
                    <span>More</span>
                </button>
            </nav>
        </>
    );
}
