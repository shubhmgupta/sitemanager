import { useState, useEffect, Fragment } from 'react';
import { Loader2, Search, Check, X, Calendar as CalendarIcon, MapPin, ListChecks } from 'lucide-react';
import api from '../api/axios';
import { cn } from '../utils/cn';
import { toast } from 'react-hot-toast';
import { useAuth } from '../context/AuthContext';

const Attendances = () => {
    const { user, siteChangeCounter } = useAuth();
    const [sites, setSites] = useState([]);
    const [selectedSite, setSelectedSite] = useState('');
    const [date, setDate] = useState(new Date().toISOString().split('T')[0]);
    const [users, setUsers] = useState([]);
    const [loading, setLoading] = useState(false);
    const [submitting, setSubmitting] = useState(false);
    const [search, setSearch] = useState('');

    useEffect(() => {
        fetchSites();
    }, []);

    useEffect(() => {
        if (selectedSite && date) {
            fetchUsersForSite();
        }
    }, [selectedSite, date, siteChangeCounter]);

    const fetchSites = async () => {
        try {
            const res = await api.post('/sites/site.php', new URLSearchParams({ action: 'fetch' }));
            if (res.data.status) {
                setSites(res.data.data);
                if (user?.role === 'admin' && user?.site_id) {
                    setSelectedSite(user.site_id);
                } else {
                    setSelectedSite('all');
                }
            }
        } catch (err) {
            console.error(err);
            toast.error("Failed to load sites");
        }
    };

    const fetchUsersForSite = async () => {
        setLoading(true);
        try {
            const res = await api.post('/attendences/attendences.php', new URLSearchParams({
                action: 'fetch',
                site_id: selectedSite,
                date: date
            }));

            if (res.data.status) {
                // Map the response to have a default status if none is present
                const loadedUsers = res.data.data.map(u => ({
                    ...u,
                    status: u.status || 'absent'
                }));
                setUsers(loadedUsers);
            } else {
                setUsers([]);
                if (res.data.message) toast.error(res.data.message);
            }
        } catch (err) {
            console.error(err);
            toast.error("Failed to load attendance data");
        } finally {
            setLoading(false);
        }
    };

    const handleStatusChange = (userId, newStatus) => {
        setUsers(users.map(u => u.user_id === userId ? { ...u, status: newStatus } : u));
    };

    const markAllAs = (status) => {
        setUsers(users.map(u => ({ ...u, status })));
    };

    const saveAttendance = async () => {
        if (users.length === 0) return;
        setSubmitting(true);
        try {
            const attendances = users.map(u => ({
                user_id: u.user_id,
                user_site_id: u.user_site_id,
                status: u.status
            }));

            const params = new URLSearchParams({
                action: 'mark',
                site_id: selectedSite,
                date: date,
                attendances: JSON.stringify(attendances)
            });

            const res = await api.post('/attendences/attendences.php', params);
            if (res.data.status) {
                toast.success(res.data.message || 'Attendance saved successfully');
                fetchUsersForSite();
            } else {
                toast.error(res.data.message || 'Failed to save attendance');
            }
        } catch (err) {
            console.error(err);
            toast.error("An error occurred while saving attendance");
        } finally {
            setSubmitting(false);
        }
    };

    const filteredUsers = users.filter(u => u.name.toLowerCase().includes(search.toLowerCase()));

    const groupedUsers = filteredUsers.reduce((acc, current_user) => {
        const siteName = current_user.site_name || 'No Site Assigned';
        if (!acc[siteName]) acc[siteName] = [];
        acc[siteName].push(current_user);
        return acc;
    }, {});

    if (!['super_admin', 'admin'].includes(user?.role)) {
        return (
            <div className="flex flex-col items-center justify-center min-h-[50vh] text-slate-400">
                <ListChecks className="w-12 h-12 mb-4 text-rose-500 opacity-20" />
                <h2 className="text-lg font-bold text-slate-900">Access Denied</h2>
                <p className="text-sm">You do not have permission to mark attendance.</p>
            </div>
        );
    }

    return (
        <div className="space-y-6">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div>
                    <h1 className="text-2xl font-bold text-slate-900 leading-tight">Daily Attendance</h1>
                    <p className="text-sm text-slate-500">Record staff presence and absences</p>
                </div>
                {users.length > 0 && (
                    <button
                        onClick={saveAttendance}
                        disabled={submitting}
                        className="flex items-center justify-center h-10 px-5 bg-slate-900 text-white rounded text-sm font-bold uppercase tracking-widest hover:bg-black transition-colors disabled:opacity-50"
                    >
                        {submitting ? <Loader2 className="w-4 h-4 mr-2 animate-spin" /> : <ListChecks className="w-4 h-4 mr-2" />}
                        Save Attendance
                    </button>
                )}
            </div>

            <div className="bg-white rounded border border-slate-200 shadow-sm p-4 flex flex-wrap gap-4 items-end">
                <div className="space-y-1.5 flex-1 min-w-[200px]">
                    <label className="text-xs font-bold text-slate-500 uppercase tracking-wider ml-0.5 flex items-center gap-1.5">
                        <MapPin className="w-3.5 h-3.5" />
                        Select Site
                    </label>
                    <select
                        value={selectedSite}
                        onChange={e => setSelectedSite(e.target.value)}
                        className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded text-sm outline-none focus:border-slate-900 font-medium"
                    >
                        <option value="all">All Sites (Global)</option>
                        {sites.map(s => <option key={s.id} value={s.id}>{s.site_name}</option>)}
                    </select>
                </div>

                <div className="space-y-1.5 flex-1 min-w-[200px]">
                    <label className="text-xs font-bold text-slate-500 uppercase tracking-wider ml-0.5 flex items-center gap-1.5">
                        <CalendarIcon className="w-3.5 h-3.5" />
                        Date
                    </label>
                    <input
                        type="date"
                        value={date}
                        onChange={e => setDate(e.target.value)}
                        className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded text-sm outline-none focus:border-slate-900 font-medium"
                    />
                </div>
            </div>

            {selectedSite && date && (
                <div className="bg-white rounded border border-slate-200 shadow-sm overflow-hidden">
                    <div className="p-4 border-b border-slate-100 flex flex-col md:flex-row md:items-center justify-between gap-4 bg-slate-50/50">
                        <div className="flex items-center gap-4">
                            <div className="text-sm font-bold text-slate-700 whitespace-nowrap">
                                {filteredUsers.length} Employees found
                            </div>
                            <div className="relative w-full max-w-xs">
                                <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                                <input
                                    type="text"
                                    placeholder="Search employee..."
                                    value={search}
                                    onChange={e => setSearch(e.target.value)}
                                    className="w-full pl-8 pr-3 py-1.5 bg-white border border-slate-200 rounded text-sm outline-none focus:border-slate-400 transition-colors"
                                />
                            </div>
                        </div>
                        <div className="flex gap-2">
                            <button onClick={() => markAllAs('present')} className="px-3 py-1.5 bg-emerald-50 text-emerald-700 hover:bg-emerald-100 border border-emerald-200 rounded text-xs font-bold uppercase tracking-wider transition-colors">
                                Mark All Present
                            </button>
                            <button onClick={() => markAllAs('absent')} className="px-3 py-1.5 bg-rose-50 text-rose-700 hover:bg-rose-100 border border-rose-200 rounded text-xs font-bold uppercase tracking-wider transition-colors">
                                Mark All Absent
                            </button>
                            <button onClick={() => markAllAs('leave')} className="px-3 py-1.5 bg-amber-50 text-amber-700 hover:bg-amber-100 border border-amber-200 rounded text-xs font-bold uppercase tracking-wider transition-colors">
                                Mark All Leave
                            </button>
                        </div>
                    </div>

                    <div className="overflow-x-auto">
                        <table className="w-full text-left border-collapse">
                            <thead>
                                <tr className="border-b border-slate-100 bg-slate-50/30">
                                    <th className="px-5 py-3 text-xs font-bold text-slate-400 uppercase tracking-widest w-16">#</th>
                                    <th className="px-5 py-3 text-xs font-bold text-slate-400 uppercase tracking-widest">Employee Name</th>
                                    <th className="px-5 py-3 text-xs font-bold text-slate-400 uppercase tracking-widest text-right">Status</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-slate-50">
                                {loading ? (
                                    <tr>
                                        <td colSpan={3} className="px-5 py-10 text-center text-slate-400">
                                            <Loader2 className="w-6 h-6 animate-spin mx-auto mb-2 text-slate-900" />
                                            <span className="text-xs font-medium uppercase tracking-tighter">Loading staff...</span>
                                        </td>
                                    </tr>
                                ) : users.length === 0 ? (
                                    <tr>
                                        <td colSpan={3} className="px-5 py-8 text-center text-slate-400 text-sm">
                                            No users assigned to this site.
                                        </td>
                                    </tr>
                                ) : filteredUsers.length === 0 ? (
                                    <tr>
                                        <td colSpan={3} className="px-5 py-8 text-center text-slate-400 text-sm">
                                            No employees found matching "{search}".
                                        </td>
                                    </tr>
                                ) : (
                                    Object.entries(groupedUsers).map(([siteName, siteUsers]) => (
                                        <Fragment key={siteName}>
                                            {selectedSite === 'all' && (
                                                <tr className="bg-slate-100/50 border-t border-slate-200">
                                                    <td colSpan={3} className="px-5 py-2.5 text-xs font-bold text-slate-700 uppercase tracking-widest border-b border-slate-100">
                                                        <div className="flex items-center gap-2">
                                                            <MapPin className="w-3.5 h-3.5 text-slate-400" />
                                                            {siteName}
                                                        </div>
                                                    </td>
                                                </tr>
                                            )}
                                            {siteUsers.map((u, i) => (
                                                <tr key={u.user_id} className="hover:bg-slate-50/50 transition-colors group">
                                                    <td className="px-5 py-3 text-sm text-slate-400 font-medium">{i + 1}</td>
                                                    <td className="px-5 py-3">
                                                        <p className="font-bold text-slate-800 text-sm">
                                                            {u.name} <span className="text-slate-400 font-normal text-xs ml-1">(@{u.username})</span>
                                                        </p>
                                                    </td>
                                                    <td className="px-5 py-3 text-right">
                                                        <div className="inline-flex rounded border border-slate-200 overflow-hidden shadow-sm">
                                                            <button
                                                                onClick={() => handleStatusChange(u.user_id, 'present')}
                                                                className={cn(
                                                                    "px-3 py-1.5 text-xs font-bold uppercase tracking-wider transition-colors border-r border-slate-200",
                                                                    u.status === 'present' ? "bg-emerald-500 text-white" : "bg-white text-slate-500 hover:bg-slate-50"
                                                                )}
                                                            >
                                                                Present
                                                            </button>
                                                            <button
                                                                onClick={() => handleStatusChange(u.user_id, 'leave')}
                                                                className={cn(
                                                                    "px-3 py-1.5 text-xs font-bold uppercase tracking-wider transition-colors border-r border-slate-200",
                                                                    u.status === 'leave' ? "bg-amber-500 text-white" : "bg-white text-slate-500 hover:bg-slate-50"
                                                                )}
                                                            >
                                                                Leave
                                                            </button>
                                                            <button
                                                                onClick={() => handleStatusChange(u.user_id, 'absent')}
                                                                className={cn(
                                                                    "px-3 py-1.5 text-xs font-bold uppercase tracking-wider transition-colors",
                                                                    u.status === 'absent' ? "bg-rose-500 text-white" : "bg-white text-slate-500 hover:bg-slate-50"
                                                                )}
                                                            >
                                                                Absent
                                                            </button>
                                                        </div>
                                                    </td>
                                                </tr>
                                            ))}
                                        </Fragment>
                                    ))
                                )}
                            </tbody>
                        </table>
                    </div>
                </div>
            )}
        </div>
    );
};

export default Attendances;