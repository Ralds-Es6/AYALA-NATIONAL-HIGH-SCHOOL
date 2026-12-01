import React, { useState, useEffect } from 'react';
import {
    X,
    Eye,
    EyeOff,
    Search,
    AlertTriangle,
} from 'lucide-react';

const TABS = [
    { id: 'profile', label: 'Profile' },
    { id: 'academic', label: 'Academic' },
    { id: 'subjects', label: 'Subjects' },
    { id: 'permissions', label: 'Permissions' },
    { id: 'security', label: 'Security' },
];

const getInitials = (name) => {
    if (!name) return 'FT';
    const parts = String(name).trim().split(/\s+/);
    if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
    return `${parts[0][0] || ''}${parts[parts.length - 1][0] || ''}`.toUpperCase();
};

export default function EditFacultyModal({
    isOpen,
    onClose,
    editingTeacher = null,
    formData,
    setFormData,
    formError = '',
    saving = false,
    onSubmit,
    positions = [],
    specializations = [],
    modalAllowedSubjects = [],
    subjectSearch = '',
    setSubjectSearch,
    onToggleSubject,
    onToggleGradeSubjects,
    onDepartmentChange,
}) {
    const [activeTab, setActiveTab] = useState('profile');
    const [showPassword, setShowPassword] = useState(false);

    useEffect(() => {
        if (isOpen) {
            setActiveTab('profile');
            setShowPassword(false);
        }
    }, [isOpen, editingTeacher?.id]);

    useEffect(() => {
        if (!isOpen) return;
        const onKey = (e) => {
            if (e.key === 'Escape' && onClose) onClose();
        };
        window.addEventListener('keydown', onKey);
        return () => window.removeEventListener('keydown', onKey);
    }, [isOpen, onClose]);

    if (!isOpen) return null;

    const deptLabel = formData.is_dual_department
        ? 'JHS & SHS'
        : formData.department === 'SHS'
          ? 'Senior High'
          : 'Junior High';

    const gradeOptions = formData.is_dual_department
        ? [7, 8, 9, 10, 11, 12]
        : formData.department === 'SHS'
          ? [11, 12]
          : [7, 8, 9, 10];

    const initials = getInitials(formData.name || editingTeacher?.name);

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
                className="w-full max-w-2xl max-h-[88vh] bg-white dark:bg-[#131C31] rounded-2xl border border-slate-200/80 dark:border-slate-800 shadow-2xl flex flex-col overflow-hidden"
            >
                {/* Clean Light/Dark Header */}
                <div className="px-6 sm:px-7 pt-6 pb-5 border-b border-slate-100 dark:border-slate-800 shrink-0">
                    <div className="flex items-start justify-between gap-4">
                        <div>
                            <div className="text-xs font-medium text-slate-400 dark:text-slate-500">
                                Faculty Directory / Configuration
                            </div>
                            <h2 className="text-xl font-bold text-slate-900 dark:text-white tracking-tight mt-0.5 m-0">
                                {editingTeacher ? 'Edit faculty profile' : 'Add faculty profile'}
                            </h2>
                        </div>
                        <button
                            type="button"
                            onClick={onClose}
                            aria-label="Close modal"
                            className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 bg-transparent border-0 cursor-pointer transition-colors"
                        >
                            <X size={18} />
                        </button>
                    </div>

                    {/* Faculty Identity Summary Row */}
                    <div className="mt-5 flex items-center justify-between gap-4">
                        <div className="flex items-center gap-3.5 min-w-0">
                            <div className="w-12 h-12 rounded-2xl bg-blue-50 dark:bg-blue-950/70 text-blue-600 dark:text-blue-400 font-bold text-base flex items-center justify-center shrink-0">
                                {initials}
                            </div>
                            <div className="min-w-0">
                                <div className="text-base font-bold text-slate-900 dark:text-white truncate">
                                    {formData.name || editingTeacher?.name || 'New Faculty Member'}
                                </div>
                                <div className="text-xs text-slate-500 dark:text-slate-400 truncate mt-0.5">
                                    {formData.position || 'Teacher I'} · {formData.specialization || 'General Education'}
                                </div>
                                <div className="text-xs text-slate-400 dark:text-slate-500 font-mono mt-0.5">
                                    {formData.employee_id || 'ID pending'}
                                </div>
                            </div>
                        </div>

                        <span className="px-3 py-1 rounded-full text-xs font-semibold bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200 shrink-0">
                            {deptLabel}
                        </span>
                    </div>

                    {/* Segmented 5-Tab Bar */}
                    <div className="mt-5 grid grid-cols-5 bg-slate-100/80 dark:bg-[#0F172A] p-1 rounded-xl gap-1">
                        {TABS.map((tab) => {
                            const active = activeTab === tab.id;
                            return (
                                <button
                                    key={tab.id}
                                    type="button"
                                    onClick={() => setActiveTab(tab.id)}
                                    className={`py-2 px-2 rounded-lg text-xs font-semibold transition-all cursor-pointer border-0 truncate ${
                                        active
                                            ? 'bg-white dark:bg-[#131C31] text-blue-600 dark:text-blue-400 shadow-2xs'
                                            : 'bg-transparent text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-200'
                                    }`}
                                >
                                    {tab.label}
                                </button>
                            );
                        })}
                    </div>
                </div>

                {/* Form & Scrollable Active Tab Body */}
                <form onSubmit={onSubmit} className="flex flex-col flex-1 min-h-0">
                    <div className="flex-1 overflow-y-auto px-6 sm:px-7 py-6 space-y-5">
                        {formError && (
                            <div className="p-3.5 rounded-xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-900 text-rose-700 dark:text-rose-300 text-xs font-medium flex items-start gap-2">
                                <AlertTriangle size={15} className="shrink-0 mt-0.5" />
                                <span>{formError}</span>
                            </div>
                        )}

                        {/* TAB 1: Profile */}
                        {activeTab === 'profile' && (
                            <div className="space-y-5">
                                <div>
                                    <h3 className="text-base font-bold text-slate-900 dark:text-white m-0">
                                        Personal information
                                    </h3>
                                    <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 mb-0">
                                        Manage the teacher&apos;s identity and professional information.
                                    </p>
                                </div>

                                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                                    <div>
                                        <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                                            Full name
                                        </label>
                                        <input
                                            type="text"
                                            required
                                            value={formData.name}
                                            onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                                            placeholder="e.g. Maria Santos"
                                            className="w-full h-10 px-3.5 rounded-xl bg-white dark:bg-[#0F172A] border border-slate-200 dark:border-slate-700 text-sm text-slate-900 dark:text-white outline-none focus:border-blue-500"
                                        />
                                    </div>

                                    <div>
                                        <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                                            Employee ID
                                        </label>
                                        <input
                                            type="text"
                                            required
                                            value={formData.employee_id}
                                            onChange={(e) => setFormData({ ...formData, employee_id: e.target.value })}
                                            placeholder="ANHS-T-2026-001"
                                            className="w-full h-10 px-3.5 rounded-xl bg-white dark:bg-[#0F172A] border border-slate-200 dark:border-slate-700 text-sm text-slate-900 dark:text-white outline-none focus:border-blue-500"
                                        />
                                    </div>

                                    <div>
                                        <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                                            Faculty rank
                                        </label>
                                        <select
                                            value={formData.position}
                                            onChange={(e) => setFormData({ ...formData, position: e.target.value })}
                                            className="w-full h-10 px-3.5 rounded-xl bg-white dark:bg-[#0F172A] border border-slate-200 dark:border-slate-700 text-sm text-slate-900 dark:text-white outline-none focus:border-blue-500"
                                        >
                                            {positions.map((pos) => (
                                                <option key={pos} value={pos}>{pos}</option>
                                            ))}
                                        </select>
                                    </div>

                                    <div>
                                        <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                                            Specialization
                                        </label>
                                        <select
                                            value={formData.specialization}
                                            onChange={(e) => setFormData({ ...formData, specialization: e.target.value })}
                                            className="w-full h-10 px-3.5 rounded-xl bg-white dark:bg-[#0F172A] border border-slate-200 dark:border-slate-700 text-sm text-slate-900 dark:text-white outline-none focus:border-blue-500"
                                        >
                                            {specializations.map((spec) => (
                                                <option key={spec} value={spec}>{spec}</option>
                                            ))}
                                        </select>
                                    </div>
                                </div>

                                <div>
                                    <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                                        Official email address
                                    </label>
                                    <input
                                        type="email"
                                        required
                                        value={formData.email}
                                        onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                                        placeholder="teacher@school.edu.ph"
                                        className="w-full h-10 px-3.5 rounded-xl bg-white dark:bg-[#0F172A] border border-slate-200 dark:border-slate-700 text-sm text-slate-900 dark:text-white outline-none focus:border-blue-500"
                                    />
                                    <p className="text-xs text-slate-400 dark:text-slate-500 mt-1.5 mb-0">
                                        Used for portal access and academic notifications.
                                    </p>
                                </div>
                            </div>
                        )}

                        {/* TAB 2: Academic */}
                        {activeTab === 'academic' && (
                            <div className="space-y-5">
                                <div>
                                    <h3 className="text-base font-bold text-slate-900 dark:text-white m-0">
                                        Academic assignment
                                    </h3>
                                    <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 mb-0">
                                        Select the department scope and primary grade level.
                                    </p>
                                </div>

                                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                                    {[
                                        { key: 'JHS', title: 'Junior High', sub: 'Grades 7–10', active: !formData.is_dual_department && formData.department === 'JHS' },
                                        { key: 'SHS', title: 'Senior High', sub: 'Grades 11–12', active: !formData.is_dual_department && formData.department === 'SHS' },
                                        { key: 'DUAL', title: 'Dual Department', sub: 'Grades 7–12', active: Boolean(formData.is_dual_department) },
                                    ].map((opt) => (
                                        <button
                                            key={opt.key}
                                            type="button"
                                            onClick={() => onDepartmentChange && onDepartmentChange(opt.key)}
                                            className={`p-4 rounded-xl text-left transition-all cursor-pointer border ${
                                                opt.active
                                                    ? 'border-blue-600 bg-blue-50/60 dark:bg-blue-950/40'
                                                    : 'border-slate-200 dark:border-slate-700 bg-white dark:bg-[#0F172A] hover:border-slate-300'
                                            }`}
                                        >
                                            <div className={`text-sm font-bold ${opt.active ? 'text-blue-600 dark:text-blue-400' : 'text-slate-900 dark:text-white'}`}>
                                                {opt.title}
                                            </div>
                                            <div className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                                                {opt.sub}
                                            </div>
                                        </button>
                                    ))}
                                </div>

                                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                                    <div>
                                        <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                                            Primary grade level
                                        </label>
                                        <select
                                            value={formData.assigned_grade_level}
                                            onChange={(e) =>
                                                setFormData({ ...formData, assigned_grade_level: Number(e.target.value) })
                                            }
                                            className="w-full h-10 px-3.5 rounded-xl bg-white dark:bg-[#0F172A] border border-slate-200 dark:border-slate-700 text-sm text-slate-900 dark:text-white outline-none focus:border-blue-500"
                                        >
                                            {gradeOptions.map((g) => (
                                                <option key={g} value={g}>
                                                    Grade {g} ({g >= 11 ? 'SHS' : 'JHS'})
                                                </option>
                                            ))}
                                        </select>
                                    </div>

                                    <div>
                                        <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                                            Max subjects / classes per day
                                        </label>
                                        <input
                                            type="number"
                                            min={1}
                                            max={9}
                                            value={formData.max_classes_per_day}
                                            onChange={(e) =>
                                                setFormData({
                                                    ...formData,
                                                    max_classes_per_day: Math.min(9, Math.max(1, Number(e.target.value) || 1)),
                                                })
                                            }
                                            className="w-full h-10 px-3.5 rounded-xl bg-white dark:bg-[#0F172A] border border-slate-200 dark:border-slate-700 text-sm text-slate-900 dark:text-white outline-none focus:border-blue-500"
                                        />
                                    </div>
                                </div>
                            </div>
                        )}

                        {/* TAB 3: Subjects */}
                        {activeTab === 'subjects' && (
                            <div className="space-y-4">
                                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                                    <div>
                                        <h3 className="text-base font-bold text-slate-900 dark:text-white m-0">
                                            Authorized subjects ({(formData.qualified_subject_ids || []).length} selected)
                                        </h3>
                                        <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5 mb-0">
                                            Only selected subjects appear when scheduling this teacher.
                                        </p>
                                    </div>

                                    <div className="relative w-full sm:w-56">
                                        <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
                                        <input
                                            type="text"
                                            value={subjectSearch}
                                            onChange={(e) => setSubjectSearch && setSubjectSearch(e.target.value)}
                                            placeholder="Filter subjects..."
                                            className="w-full h-9 pl-8 pr-3 rounded-xl bg-white dark:bg-[#0F172A] border border-slate-200 dark:border-slate-700 text-xs text-slate-900 dark:text-white outline-none focus:border-blue-500"
                                        />
                                    </div>
                                </div>

                                {onToggleGradeSubjects && (
                                    <div className="flex items-center gap-1.5 flex-wrap">
                                        {gradeOptions.map((g) => (
                                            <button
                                                key={g}
                                                type="button"
                                                onClick={() => onToggleGradeSubjects(g)}
                                                className="px-2.5 py-1 rounded-lg text-xs font-medium bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 border-0 cursor-pointer"
                                            >
                                                Toggle Grade {g}
                                            </button>
                                        ))}
                                    </div>
                                )}

                                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                                    {modalAllowedSubjects.map((subj) => {
                                        const checked = (formData.qualified_subject_ids || []).includes(Number(subj.id));
                                        return (
                                            <label
                                                key={subj.id}
                                                className={`flex items-start gap-3 p-3 rounded-xl border cursor-pointer transition-colors ${
                                                    checked
                                                        ? 'border-blue-500 bg-blue-50/50 dark:bg-blue-950/40'
                                                        : 'border-slate-200/80 dark:border-slate-800 bg-white dark:bg-[#0F172A] hover:border-slate-300'
                                                }`}
                                            >
                                                <input
                                                    type="checkbox"
                                                    checked={checked}
                                                    onChange={() => onToggleSubject && onToggleSubject(Number(subj.id))}
                                                    className="mt-0.5 w-4 h-4 accent-blue-600 rounded"
                                                />
                                                <div className="min-w-0">
                                                    <div className="text-xs font-semibold text-slate-900 dark:text-white truncate">
                                                        {subj.name}
                                                    </div>
                                                    <div className="text-[11px] text-slate-400 mt-0.5">
                                                        {subj.code} · Grade {subj.grade_level}
                                                    </div>
                                                </div>
                                            </label>
                                        );
                                    })}
                                </div>
                            </div>
                        )}

                        {/* TAB 4: Permissions */}
                        {activeTab === 'permissions' && (
                            <div className="space-y-4">
                                <div>
                                    <h3 className="text-base font-bold text-slate-900 dark:text-white m-0">
                                        System permissions
                                    </h3>
                                    <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 mb-0">
                                        Configure grading, advisory, and department responsibilities.
                                    </p>
                                </div>

                                <div className="space-y-3">
                                    {[
                                        {
                                            key: 'can_encode_grades',
                                            label: 'Encode grades & assessments',
                                            desc: 'Allow creating assessments and recording quarterly learner grades.',
                                        },
                                        {
                                            key: 'is_adviser_eligible',
                                            label: 'Classroom adviser eligible',
                                            desc: 'Allow assigning this teacher as a homeroom class adviser.',
                                        },
                                        {
                                            key: 'is_department_head',
                                            label: 'Department coordinator',
                                            desc: 'Recognize as a department coordinator for academic planning.',
                                        },
                                    ].map((perm) => {
                                        const checked = Boolean(formData.permissions?.[perm.key]);
                                        return (
                                            <label
                                                key={perm.key}
                                                className="flex items-start justify-between gap-4 p-4 rounded-xl border border-slate-200/80 dark:border-slate-800 bg-white dark:bg-[#0F172A] cursor-pointer"
                                            >
                                                <div>
                                                    <div className="text-sm font-semibold text-slate-900 dark:text-white">
                                                        {perm.label}
                                                    </div>
                                                    <div className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                                                        {perm.desc}
                                                    </div>
                                                </div>
                                                <input
                                                    type="checkbox"
                                                    checked={checked}
                                                    onChange={(e) =>
                                                        setFormData((prev) => ({
                                                            ...prev,
                                                            permissions: {
                                                                ...prev.permissions,
                                                                [perm.key]: e.target.checked,
                                                            },
                                                        }))
                                                    }
                                                    className="mt-1 w-4 h-4 accent-blue-600 shrink-0"
                                                />
                                            </label>
                                        );
                                    })}
                                </div>
                            </div>
                        )}

                        {/* TAB 5: Security */}
                        {activeTab === 'security' && (
                            <div className="space-y-5">
                                <div>
                                    <h3 className="text-base font-bold text-slate-900 dark:text-white m-0">
                                        Portal credentials
                                    </h3>
                                    <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 mb-0">
                                        {editingTeacher
                                            ? 'Leave blank to keep the teacher’s current password unchanged.'
                                            : 'Set the initial portal login password for this teacher.'}
                                    </p>
                                </div>

                                <div>
                                    <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                                        {editingTeacher ? 'Reset login password (optional)' : 'Initial portal password'}
                                    </label>
                                    <div className="relative">
                                        <input
                                            type={showPassword ? 'text' : 'password'}
                                            value={formData.password}
                                            onChange={(e) => setFormData({ ...formData, password: e.target.value })}
                                            placeholder={editingTeacher ? 'Enter new password to reset...' : 'password123'}
                                            className="w-full h-10 pl-3.5 pr-10 rounded-xl bg-white dark:bg-[#0F172A] border border-slate-200 dark:border-slate-700 text-sm text-slate-900 dark:text-white outline-none focus:border-blue-500"
                                        />
                                        <button
                                            type="button"
                                            onClick={() => setShowPassword((prev) => !prev)}
                                            aria-label="Toggle password visibility"
                                            className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 bg-transparent border-0 cursor-pointer"
                                        >
                                            {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                                        </button>
                                    </div>
                                </div>
                            </div>
                        )}
                    </div>

                    {/* Clean Footer */}
                    <div className="px-6 sm:px-7 py-4 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between gap-4 shrink-0">
                        <span className="text-xs text-slate-400 dark:text-slate-500">
                            Faculty configuration
                        </span>
                        <div className="flex items-center gap-2.5">
                            <button
                                type="button"
                                onClick={onClose}
                                className="px-4 py-2 rounded-xl text-sm font-medium text-slate-700 dark:text-slate-200 bg-white dark:bg-[#0F172A] hover:bg-slate-50 dark:hover:bg-slate-800 border border-slate-200 dark:border-slate-700 cursor-pointer transition-colors"
                            >
                                Cancel
                            </button>
                            <button
                                type="submit"
                                disabled={saving}
                                className="px-5 py-2 rounded-xl text-sm font-semibold bg-blue-600 hover:bg-blue-700 text-white border-0 cursor-pointer disabled:opacity-50 transition-colors"
                            >
                                {saving ? 'Saving...' : editingTeacher ? 'Save changes' : 'Create teacher'}
                            </button>
                        </div>
                    </div>
                </form>
            </div>
        </div>
    );
}

