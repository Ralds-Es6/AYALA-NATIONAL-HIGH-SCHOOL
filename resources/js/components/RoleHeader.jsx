import React, { useState, useRef, useEffect, useMemo } from 'react';
import {
    Search,
    Sun,
    Moon,
    Bell,
    ChevronDown,
    Menu,
    RefreshCw,
    LogOut,
    CornerDownLeft,
    X,
} from 'lucide-react';
import { getNavSectionsForRole, PORTAL_META } from './Sidebar';

export default function RoleHeader({
    currentUser,
    onRefresh,
    isRefreshing,
    onLogout,
    onNavigateTab,
    onToggleMobileSidebar,
    isDarkMode = false,
    onToggleDarkMode,
    notificationCount = 0,
}) {
    const role = currentUser?.role || 'admin';
    const meta = PORTAL_META[role] || PORTAL_META.admin;

    const [menuOpen, setMenuOpen] = useState(false);
    const [paletteOpen, setPaletteOpen] = useState(false);
    const [paletteQuery, setPaletteQuery] = useState('');
    const menuRef = useRef(null);
    const searchInputRef = useRef(null);

    const allNavItems = useMemo(() => {
        const sections = getNavSectionsForRole(role);
        return sections.flatMap((sec) =>
            sec.items.map((item) => ({ ...item, section: sec.title }))
        );
    }, [role]);

    const filteredItems = useMemo(() => {
        const q = paletteQuery.trim().toLowerCase();
        if (!q) return allNavItems;
        return allNavItems.filter(
            (i) =>
                i.label.toLowerCase().includes(q) ||
                i.section.toLowerCase().includes(q)
        );
    }, [allNavItems, paletteQuery]);

    // Close dropdown on outside click
    useEffect(() => {
        const handleClickOutside = (e) => {
            if (menuRef.current && !menuRef.current.contains(e.target)) {
                setMenuOpen(false);
            }
        };
        document.addEventListener('mousedown', handleClickOutside);
        return () => document.removeEventListener('mousedown', handleClickOutside);
    }, []);

    // Ctrl+K / Cmd+K shortcut to open page finder
    useEffect(() => {
        const handleKeyDown = (e) => {
            if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
                e.preventDefault();
                setPaletteOpen((prev) => !prev);
                setPaletteQuery('');
            } else if (e.key === 'Escape') {
                setPaletteOpen(false);
                setMenuOpen(false);
            }
        };
        window.addEventListener('keydown', handleKeyDown);
        return () => window.removeEventListener('keydown', handleKeyDown);
    }, []);

    useEffect(() => {
        if (paletteOpen) {
            setTimeout(() => searchInputRef.current?.focus(), 40);
        }
    }, [paletteOpen]);

    const handleJump = (tabId) => {
        setPaletteOpen(false);
        setPaletteQuery('');
        if (onNavigateTab) onNavigateTab(tabId);
    };

    return (
        <>
            <header className="h-14 bg-white dark:bg-[#0F172A] border-b border-slate-200/80 dark:border-slate-800/80 flex items-center justify-between px-4 sm:px-6 lg:px-8 sticky top-0 z-20 gap-3 transition-colors duration-200 no-print">
                {/* Left: Hamburger (mobile) + School Name */}
                <div className="flex items-center gap-3 min-w-0">
                    {onToggleMobileSidebar && (
                        <button
                            type="button"
                            onClick={onToggleMobileSidebar}
                            aria-label="Open navigation menu"
                            className="lg:hidden p-1.5 rounded-lg text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 bg-transparent border-0 cursor-pointer"
                        >
                            <Menu size={19} />
                        </button>
                    )}

                    {/* Mobile compact brand */}
                    <div className="lg:hidden leading-tight">
                        <div className="text-xs font-black text-blue-600 dark:text-blue-400 tracking-tight">
                            AYALA
                        </div>
                        <div className="text-[10px] font-medium text-slate-400 dark:text-slate-500">
                            {meta.portalPill}
                        </div>
                    </div>

                    {/* Desktop title */}
                    <span className="hidden lg:inline text-[13px] font-semibold text-slate-600 dark:text-slate-300 truncate">
                        Ayala National High School
                    </span>
                </div>

                {/* Center: Find a page... (Ctrl K) */}
                <div className="hidden md:flex flex-1 max-w-sm mx-4">
                    <button
                        type="button"
                        onClick={() => {
                            setPaletteOpen(true);
                            setPaletteQuery('');
                        }}
                        className="w-full h-9 px-3.5 rounded-xl bg-slate-50 dark:bg-[#131C31] hover:bg-slate-100 dark:hover:bg-slate-800/80 border border-slate-200/80 dark:border-slate-800 flex items-center justify-between gap-2 text-xs text-slate-400 dark:text-slate-500 cursor-pointer transition-colors"
                    >
                        <span className="flex items-center gap-2 truncate">
                            <Search size={14} className="shrink-0" />
                            <span>Find a page...</span>
                        </span>
                        <kbd className="px-1.5 py-0.5 rounded-md bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-[10px] font-semibold text-slate-400 dark:text-slate-400">
                            Ctrl K
                        </kbd>
                    </button>
                </div>

                {/* Right: Term Pill + Theme Toggle + Bell + Role Account Menu */}
                <div className="flex items-center gap-2 sm:gap-3 shrink-0">
                    <span className="hidden sm:inline-flex items-center px-2.5 py-1 rounded-lg text-xs font-medium text-slate-500 dark:text-slate-400 bg-slate-50 dark:bg-[#131C31] border border-slate-200/60 dark:border-slate-800">
                        2026–2027 / Q1
                    </span>
                    <span className="sm:hidden inline-flex items-center px-2.5 py-1 rounded-lg text-xs font-semibold text-slate-700 dark:text-slate-200 bg-slate-50 dark:bg-[#131C31] border border-slate-200/80 dark:border-slate-800">
                        Q1
                    </span>

                    {/* Light/Dark Mode Toggle */}
                    {onToggleDarkMode && (
                        <button
                            type="button"
                            onClick={onToggleDarkMode}
                            title={isDarkMode ? 'Switch to light mode' : 'Switch to dark mode'}
                            aria-label="Toggle theme"
                            className="w-8 h-8 rounded-lg flex items-center justify-center text-slate-500 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 bg-transparent border-0 cursor-pointer transition-colors"
                        >
                            {isDarkMode ? <Sun size={16} className="text-amber-400" /> : <Moon size={16} />}
                        </button>
                    )}

                    {/* Notifications Bell */}
                    <button
                        type="button"
                        onClick={() => {
                            if (role === 'admin' && onNavigateTab) {
                                onNavigateTab('notifications');
                            } else if (onRefresh) {
                                onRefresh();
                            }
                        }}
                        title={role === 'admin' ? 'Notification history' : 'Refresh updates'}
                        className="relative w-8 h-8 rounded-lg flex items-center justify-center text-slate-500 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 bg-transparent border-0 cursor-pointer transition-colors"
                    >
                        <Bell size={16} />
                        {notificationCount > 0 && (
                            <span className="absolute top-1.5 right-1.5 w-1.5 h-1.5 rounded-full bg-blue-600" />
                        )}
                    </button>

                    {/* Account & Portal Switcher Dropdown */}
                    <div ref={menuRef} className="relative">
                        <button
                            type="button"
                            onClick={() => setMenuOpen((prev) => !prev)}
                            className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-[13px] font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 bg-transparent border-0 cursor-pointer transition-colors"
                        >
                            <span className="hidden sm:inline">{meta.shortLabel}</span>
                            <ChevronDown size={14} className="text-slate-400" />
                        </button>

                        {menuOpen && (
                            <div className="absolute right-0 top-[calc(100%+8px)] w-64 bg-white dark:bg-[#131C31] border border-slate-200 dark:border-slate-800 rounded-2xl shadow-xl p-2 z-50">
                                {currentUser && (
                                    <div className="px-3 py-2.5 border-b border-slate-100 dark:border-slate-800 mb-1.5">
                                        <div className="text-xs font-bold text-slate-900 dark:text-white truncate">
                                            {currentUser.name}
                                        </div>
                                        <div className="text-[11px] text-slate-500 dark:text-slate-400 truncate mt-0.5">
                                            {currentUser.email || meta.portalPill}
                                        </div>
                                    </div>
                                )}

                                {onRefresh && (
                                    <button
                                        type="button"
                                        onClick={() => {
                                            setMenuOpen(false);
                                            onRefresh();
                                        }}
                                        disabled={isRefreshing}
                                        className="flex items-center gap-2.5 w-full px-3 py-2 text-xs font-medium text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800/70 rounded-xl cursor-pointer text-left bg-transparent border-0 transition-colors"
                                    >
                                        <RefreshCw size={14} className={isRefreshing ? 'animate-spin text-blue-600' : 'text-slate-400'} />
                                        <span>Sync live data</span>
                                    </button>
                                )}

                                {onLogout && (
                                    <button
                                        type="button"
                                        onClick={() => {
                                            setMenuOpen(false);
                                            onLogout();
                                        }}
                                        className="flex items-center gap-2.5 w-full px-3 py-2 mt-0.5 text-xs font-semibold text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/40 rounded-xl cursor-pointer text-left bg-transparent border-0 transition-colors"
                                    >
                                        <LogOut size={14} />
                                        <span>Sign out</span>
                                    </button>
                                )}
                            </div>
                        )}
                    </div>
                </div>
            </header>

            {/* Ctrl+K Quick Page Finder Modal */}
            {paletteOpen && (
                <div
                    className="fixed inset-0 z-50 bg-slate-950/50 backdrop-blur-xs flex items-start justify-center pt-[14vh] px-4"
                    onClick={(e) => {
                        if (e.target === e.currentTarget) setPaletteOpen(false);
                    }}
                >
                    <div className="w-full max-w-md bg-white dark:bg-[#131C31] border border-slate-200 dark:border-slate-800 rounded-2xl shadow-2xl overflow-hidden">
                        <div className="flex items-center gap-2.5 px-4 py-3 border-b border-slate-200/80 dark:border-slate-800">
                            <Search size={16} className="text-slate-400 shrink-0" />
                            <input
                                ref={searchInputRef}
                                type="text"
                                value={paletteQuery}
                                onChange={(e) => setPaletteQuery(e.target.value)}
                                onKeyDown={(e) => {
                                    if (e.key === 'Enter' && filteredItems[0]) {
                                        handleJump(filteredItems[0].id);
                                    }
                                }}
                                placeholder="Jump to a page..."
                                className="flex-1 bg-transparent border-0 outline-none text-sm text-slate-900 dark:text-white placeholder-slate-400"
                            />
                            <button
                                type="button"
                                onClick={() => setPaletteOpen(false)}
                                className="p-1 rounded-lg text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 bg-transparent border-0 cursor-pointer"
                            >
                                <X size={15} />
                            </button>
                        </div>

                        <div className="max-h-72 overflow-y-auto p-2 space-y-0.5">
                            {filteredItems.length === 0 ? (
                                <div className="py-8 text-center text-xs text-slate-400">
                                    No matching pages found.
                                </div>
                            ) : (
                                filteredItems.map((item) => {
                                    const Icon = item.icon;
                                    return (
                                        <button
                                            key={item.id}
                                            type="button"
                                            onClick={() => handleJump(item.id)}
                                            className="w-full flex items-center justify-between px-3 py-2.5 rounded-xl text-left text-sm text-slate-700 dark:text-slate-200 hover:bg-blue-50 dark:hover:bg-blue-950/50 hover:text-blue-600 dark:hover:text-blue-400 bg-transparent border-0 cursor-pointer transition-colors"
                                        >
                                            <span className="flex items-center gap-2.5">
                                                <Icon size={15} className="text-slate-400" />
                                                <span className="font-medium">{item.label}</span>
                                            </span>
                                            <span className="text-[11px] text-slate-400 flex items-center gap-1">
                                                {item.section}
                                                <CornerDownLeft size={11} />
                                            </span>
                                        </button>
                                    );
                                })
                            )}
                        </div>
                    </div>
                </div>
            )}
        </>
    );
}
