import React, { useState, useMemo } from 'react';
import { Search } from 'lucide-react';

export default function NotificationLogsPage({ notifications = [], loading = false }) {
    const [search, setSearch] = useState('');
    const [recipientRole, setRecipientRole] = useState('all');
    const [statusFilter, setStatusFilter] = useState('all');
    const [dateRange, setDateRange] = useState('all');

    const filteredNotifications = useMemo(() => {
        const now = new Date();
        return notifications.filter((n) => {
            if (recipientRole !== 'all' && n.recipient_role !== recipientRole) return false;
            if (statusFilter !== 'all' && (n.status || 'sent') !== statusFilter) return false;

            if (dateRange !== 'all' && (n.sent_at || n.created_at)) {
                const dt = new Date(n.sent_at || n.created_at);
                const diffDays = (now - dt) / (1000 * 60 * 60 * 24);
                if (dateRange === '7d' && diffDays > 7) return false;
                if (dateRange === '30d' && diffDays > 30) return false;
            }

            if (search.trim()) {
                const q = search.toLowerCase();
                const hay = [
                    n.recipient_name,
                    n.recipient_email,
                    n.subject,
                    n.message_body,
                ]
                    .filter(Boolean)
                    .join(' ')
                    .toLowerCase();
                if (!hay.includes(q)) return false;
            }

            return true;
        });
    }, [notifications, search, recipientRole, statusFilter, dateRange]);

    const formatTimestamp = (ts) => {
        if (!ts) return '—';
        const d = new Date(ts);
        if (Number.isNaN(d.getTime())) return String(ts);
        return d.toLocaleString('en-US', {
            month: 'short',
            day: 'numeric',
            year: 'numeric',
            hour: 'numeric',
            minute: '2-digit',
        });
    };

    return (
        <div className="space-y-7">
            {/* Page Header */}
            <div>
                <div className="text-xs font-medium text-slate-400 dark:text-slate-500 mb-1.5">
                    Workspace / Academic operations
                </div>
                <h1 className="text-2xl sm:text-[28px] font-bold text-slate-900 dark:text-white tracking-tight m-0 leading-tight">
                    Notification history
                </h1>
                <p className="text-sm text-slate-500 dark:text-slate-400 mt-1 mb-0">
                    Review submitted emails and their recorded delivery status.
                </p>
            </div>

            {/* Single-Row Filter Bar */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-12 gap-3">
                <div className="relative lg:col-span-5">
                    <Search size={15} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
                    <input
                        type="text"
                        value={search}
                        onChange={(e) => setSearch(e.target.value)}
                        placeholder="Search recipient or subject..."
                        className="w-full h-10 pl-10 pr-3.5 rounded-xl bg-white dark:bg-[#131C31] border border-slate-200/80 dark:border-slate-800 text-sm text-slate-900 dark:text-white placeholder-slate-400 outline-none focus:border-blue-500"
                    />
                </div>

                <select
                    value={recipientRole}
                    onChange={(e) => setRecipientRole(e.target.value)}
                    className="lg:col-span-2 h-10 px-3.5 rounded-xl bg-white dark:bg-[#131C31] border border-slate-200/80 dark:border-slate-800 text-sm text-slate-700 dark:text-slate-200 outline-none focus:border-blue-500"
                >
                    <option value="all">All recipients</option>
                    <option value="teacher">Faculty</option>
                    <option value="student">Students</option>
                </select>

                <select
                    value={statusFilter}
                    onChange={(e) => setStatusFilter(e.target.value)}
                    className="lg:col-span-3 h-10 px-3.5 rounded-xl bg-white dark:bg-[#131C31] border border-slate-200/80 dark:border-slate-800 text-sm text-slate-700 dark:text-slate-200 outline-none focus:border-blue-500"
                >
                    <option value="all">All recorded statuses</option>
                    <option value="sent">Submitted / Sent</option>
                    <option value="failed">Failed</option>
                </select>

                <select
                    value={dateRange}
                    onChange={(e) => setDateRange(e.target.value)}
                    className="lg:col-span-2 h-10 px-3.5 rounded-xl bg-white dark:bg-[#131C31] border border-slate-200/80 dark:border-slate-800 text-sm text-slate-700 dark:text-slate-200 outline-none focus:border-blue-500"
                >
                    <option value="all">Date range</option>
                    <option value="7d">Last 7 days</option>
                    <option value="30d">Last 30 days</option>
                </select>
            </div>

            {/* Records Section */}
            <div className="space-y-3">
                <div className="flex items-center justify-between">
                    <h2 className="text-sm font-bold text-slate-900 dark:text-white m-0">
                        Notification records
                    </h2>
                    <span className="text-xs text-slate-500 dark:text-slate-400">
                        {filteredNotifications.length} {filteredNotifications.length === 1 ? 'message' : 'messages'}
                    </span>
                </div>

                <div className="bg-white dark:bg-[#131C31] rounded-2xl border border-slate-200/80 dark:border-slate-800 overflow-hidden">
                    <div className="overflow-x-auto">
                        <table className="w-full text-left border-collapse">
                            <thead>
                                <tr className="bg-slate-50/80 dark:bg-[#0F172A] border-b border-slate-200/80 dark:border-slate-800">
                                    <th className="py-3.5 px-5 text-xs font-semibold text-slate-500 dark:text-slate-400">
                                        Recipient
                                    </th>
                                    <th className="py-3.5 px-5 text-xs font-semibold text-slate-500 dark:text-slate-400">
                                        Subject
                                    </th>
                                    <th className="py-3.5 px-5 text-xs font-semibold text-slate-500 dark:text-slate-400">
                                        Submitted at
                                    </th>
                                    <th className="py-3.5 px-5 text-xs font-semibold text-slate-500 dark:text-slate-400 text-right">
                                        Recorded status
                                    </th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-slate-100 dark:divide-slate-800/80">
                                {loading ? (
                                    <tr>
                                        <td colSpan={4} className="py-12 text-center text-sm text-slate-400">
                                            Loading notification records...
                                        </td>
                                    </tr>
                                ) : filteredNotifications.length === 0 ? (
                                    <tr>
                                        <td colSpan={4} className="py-16 px-6 text-center">
                                            <div className="text-base font-bold text-slate-900 dark:text-white">
                                                No notifications sent yet
                                            </div>
                                            <p className="text-xs text-slate-500 dark:text-slate-400 mt-1.5 mb-0">
                                                Timetable and advisory emails will appear here once submitted.
                                            </p>
                                            <p className="text-xs text-slate-400 dark:text-slate-500 mt-1 mb-0">
                                                Only statuses returned by the email service will be shown.
                                            </p>
                                        </td>
                                    </tr>
                                ) : (
                                    filteredNotifications.map((item) => (
                                        <tr
                                            key={item.id}
                                            className="hover:bg-slate-50/60 dark:hover:bg-slate-800/30 transition-colors"
                                        >
                                            <td className="py-4 px-5">
                                                <div className="text-sm font-semibold text-slate-900 dark:text-white">
                                                    {item.recipient_name || 'Recipient'}
                                                </div>
                                                <div className="text-xs text-slate-500 dark:text-slate-400">
                                                    {item.recipient_email}
                                                </div>
                                            </td>
                                            <td className="py-4 px-5">
                                                <div className="text-sm font-medium text-slate-800 dark:text-slate-200">
                                                    {item.subject}
                                                </div>
                                                {item.type && (
                                                    <div className="text-xs text-slate-400 capitalize mt-0.5">
                                                        {item.type}
                                                    </div>
                                                )}
                                            </td>
                                            <td className="py-4 px-5 text-xs text-slate-500 dark:text-slate-400 whitespace-nowrap">
                                                {formatTimestamp(item.sent_at || item.created_at)}
                                            </td>
                                            <td className="py-4 px-5 text-right">
                                                <span
                                                    className={`inline-flex items-center px-2.5 py-1 rounded-lg text-xs font-semibold capitalize ${
                                                        item.status === 'failed'
                                                            ? 'bg-rose-50 dark:bg-rose-950/60 text-rose-700 dark:text-rose-400'
                                                            : 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200'
                                                    }`}
                                                >
                                                    {item.status || 'Submitted'}
                                                </span>
                                            </td>
                                        </tr>
                                    ))
                                )}
                            </tbody>
                        </table>
                    </div>

                    <div className="px-5 py-3 border-t border-slate-100 dark:border-slate-800/80 text-xs text-slate-400 dark:text-slate-500">
                        {filteredNotifications.length === 0
                            ? 'No records to display'
                            : `Showing ${filteredNotifications.length} of ${notifications.length} records`}
                    </div>
                </div>
            </div>

            {/* Info Callout */}
            <div className="rounded-2xl bg-blue-50/70 dark:bg-blue-950/35 border border-blue-100 dark:border-blue-900/50 p-5">
                <div className="text-xs font-bold text-blue-900 dark:text-blue-300">
                    Submitted does not mean delivered
                </div>
                <p className="text-xs text-slate-600 dark:text-slate-400 mt-1 mb-0">
                    Delivery confirmation is shown only when the email service provides it. Recipient details remain limited to authorized records.
                </p>
            </div>
        </div>
    );
}
