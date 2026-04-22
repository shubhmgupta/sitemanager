import { useState, useEffect, Fragment } from 'react';
import { Loader2, Search, CalendarDays, MapPin, Download } from 'lucide-react';
import api from '../api/axios';
import { cn } from '../utils/cn';
import { toast } from 'react-hot-toast';
import { useAuth } from '../context/AuthContext';

const AttendanceRegister = () => {
    const { user, siteChangeCounter } = useAuth();
    const [sites, setSites] = useState([]);
    const [selectedSite, setSelectedSite] = useState('all');
    const [monthYear, setMonthYear] = useState(() => {
        const d = new Date();
        return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
    });
    
    const [search, setSearch] = useState('');
    const [loading, setLoading] = useState(false);
    const [registerData, setRegisterData] = useState({});
    
    // Derived values directly from the selected month/year
    const year = parseInt(monthYear.split('-')[0], 10);
    const month = parseInt(monthYear.split('-')[1], 10);
    const daysInMonth = new Date(year, month, 0).getDate();
    const daysArray = Array.from({ length: daysInMonth }, (_, i) => i + 1);

    useEffect(() => {
        const fetchSites = async () => {
            try {
                const res = await api.post('/sites/site.php', new URLSearchParams({ action: 'fetch' }));
                if (res.data.status) {
                    setSites(res.data.data);
                    if (user?.role === 'admin' && user?.site_id) {
                        setSelectedSite(user.site_id);
                    }
                }
            } catch (err) {
                console.error(err);
                toast.error("Failed to load sites");
            }
        };
        fetchSites();
    }, [user]);

    useEffect(() => {
        if (selectedSite && monthYear) {
            fetchRegister();
        }
    }, [selectedSite, monthYear, siteChangeCounter]);

    const fetchRegister = async () => {
        setLoading(true);
        try {
            const formData = new URLSearchParams({
                action: 'register',
                site_id: selectedSite,
                month: month,
                year: year
            });

            const res = await api.post('/attendences/attendences.php', formData);
            if (res.data.status) {
                // Group the flat response into specific user maps
                const usersMap = {};
                res.data.data.forEach(row => {
                    if (!usersMap[row.user_id]) {
                        usersMap[row.user_id] = {
                            id: row.user_id,
                            name: row.name,
                            username: row.username,
                            site_name: row.site_name,
                            attendance: {}
                        };
                    }
                    if (row.date && row.status) {
                        const day = parseInt(row.date.split('-')[2], 10);
                        usersMap[row.user_id].attendance[day] = row.status;
                    }
                });
                setRegisterData(usersMap);
            } else {
                setRegisterData({});
                if (res.data.message) toast.error(res.data.message);
            }
        } catch (err) {
            console.error(err);
            toast.error("Failed to load attendance register");
            setRegisterData({});
        } finally {
            setLoading(false);
        }
    };

    if (!['super_admin', 'admin'].includes(user?.role)) {
        return (
            <div className="flex flex-col items-center justify-center min-h-[50vh] text-slate-400">
                <CalendarDays className="w-12 h-12 mb-4 text-rose-500 opacity-20" />
                <h2 className="text-lg font-bold text-slate-900">Access Denied</h2>
                <p className="text-sm">You do not have permission to view the register.</p>
            </div>
        );
    }

    // Process data for rendering filter
    const userList = Object.values(registerData);
    const filteredUsers = userList.filter(u => 
        u.name.toLowerCase().includes(search.toLowerCase()) || 
        u.username.toLowerCase().includes(search.toLowerCase())
    );

    // Grouping by Site to keep register organized
    const groupedUsers = filteredUsers.reduce((acc, current_user) => {
        const siteName = current_user.site_name || 'No Site Assigned';
        if (!acc[siteName]) acc[siteName] = [];
        acc[siteName].push(current_user);
        return acc;
    }, {});

    const getAttendanceCount = (attendance) => {
        return Object.values(attendance || {}).filter(status => status === 'present').length;
    };
    
    const exportToCSV = () => {
        if (filteredUsers.length === 0) {
            toast.error("No data to export");
            return;
        }

        // Prepare CSV Header
        const headers = ['Employee Name', 'Username', 'Site'];
        daysArray.forEach(day => headers.push(day.toString()));
        
        let csvContent = headers.join(',') + '\n';
        
        // Prepare CSV Rows
        Object.entries(groupedUsers).forEach(([siteName, siteUsers]) => {
            siteUsers.forEach(u => {
                const row = [
                    `"${u.name}"`, 
                    `"${u.username}"`, 
                    `"${siteName}"`
                ];
                
                daysArray.forEach(day => {
                    const st = u.attendance[day];
                    let val = '-';
                    if (st === 'present') val = 'P';
                    if (st === 'absent') val = 'A';
                    if (st === 'leave') val = 'L';
                    row.push(val);
                });
                
                csvContent += row.join(',') + '\n';
            });
        });
        
        const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
        const link = document.createElement('a');
        const url = URL.createObjectURL(blob);
        link.setAttribute('href', url);
        link.setAttribute('download', `Attendance_Register_${monthYear}.csv`);
        link.style.visibility = 'hidden';
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
    };

    // Status visual map
    const VisualStatus = ({ status }) => {
        if (!status) return <span className="text-slate-300">-</span>;
        if (status === 'present') return <span className="text-emerald-600 font-bold bg-emerald-50 w-full h-full flex items-center justify-center">P</span>;
        if (status === 'absent') return <span className="text-rose-600 font-bold bg-rose-50 w-full h-full flex items-center justify-center">A</span>;
        if (status === 'leave') return <span className="text-amber-600 font-bold bg-amber-50 w-full h-full flex items-center justify-center">L</span>;
        return null;
    };

    return (
        <div className="space-y-6">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div>
                    <h1 className="text-2xl font-bold text-slate-900 leading-tight">Monthly Register</h1>
                    <p className="text-sm text-slate-500">View traditional attendance register across all dates</p>
                </div>
                <button
                    onClick={exportToCSV}
                    disabled={loading || filteredUsers.length === 0}
                    className="flex items-center gap-2 px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white text-sm font-bold uppercase tracking-wider rounded-lg shadow-sm transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                >
                    <Download className="w-4 h-4" />
                    Export CSV
                </button>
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
                        <CalendarDays className="w-3.5 h-3.5" />
                        Select Month
                    </label>
                    <input
                        type="month"
                        value={monthYear}
                        onChange={e => setMonthYear(e.target.value)}
                        className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded text-sm outline-none focus:border-slate-900 font-medium cursor-pointer"
                    />
                </div>
                
                <div className="space-y-1.5 flex-1 min-w-[200px]">
                    <label className="text-xs font-bold text-slate-500 uppercase tracking-wider ml-0.5 flex items-center gap-1.5">
                        <Search className="w-3.5 h-3.5" />
                        Filter Employees
                    </label>
                    <input
                        type="text"
                        placeholder="Search name or username..."
                        value={search}
                        onChange={e => setSearch(e.target.value)}
                        className="w-full px-3 py-2 bg-white border border-slate-200 rounded text-sm outline-none focus:border-slate-400 transition-colors"
                    />
                </div>
            </div>

            <div className="bg-white rounded border border-slate-200 shadow-sm overflow-hidden flex flex-col relative w-full">
                {/* The Legend for better UX */}
                <div className="p-4 border-b border-slate-100 flex items-center justify-between bg-slate-50/50">
                    <div className="text-sm font-bold text-slate-700">
                        {filteredUsers.length} Employees Monitored
                    </div>
                    <div className="flex gap-4 text-xs font-bold uppercase tracking-wider">
                        <div className="flex items-center gap-1.5 text-emerald-700"><span className="w-5 h-5 rounded bg-emerald-50 flex items-center justify-center border border-emerald-100 text-[10px]">P</span> Present</div>
                        <div className="flex items-center gap-1.5 text-rose-700"><span className="w-5 h-5 rounded bg-rose-50 flex items-center justify-center border border-rose-100 text-[10px]">A</span> Absent</div>
                        <div className="flex items-center gap-1.5 text-amber-700"><span className="w-5 h-5 rounded bg-amber-50 flex items-center justify-center border border-amber-100 text-[10px]">L</span> Leave</div>
                    </div>
                </div>

                <div className="overflow-auto max-h-[65vh] border-b border-slate-200">
                    <table className="w-full text-left border-collapse whitespace-nowrap min-w-max">
                        <thead className="sticky top-0 z-40 bg-slate-50 shadow-sm">
                            <tr>
                                <th className="sticky top-0 left-0 z-50 bg-slate-100 px-4 py-3 text-xs font-bold text-slate-500 uppercase tracking-widest border-b border-r border-slate-200 min-w-[220px] max-w-[280px]">
                                    Employee Profile
                                </th>
                                {daysArray.map(day => (
                                    <th key={day} className="sticky top-0 z-40 bg-slate-50 px-0 w-10 min-w-[40px] text-center border-b border-slate-200 border-r border-slate-100">
                                        <div className="flex flex-col items-center justify-center py-2">
                                            <span className="text-[10px] text-slate-400 font-bold leading-none mb-1">
                                                {new Date(year, month - 1, day).toLocaleDateString('en-US', { weekday: 'short' }).charAt(0)}
                                            </span>
                                            <span className="text-xs font-bold text-slate-700 leading-none">{day}</span>
                                        </div>
                                    </th>
                                ))}
                                <th className="sticky top-0 z-40 bg-slate-100 px-3 py-3 min-w-[72px] text-center border-b border-l border-slate-200">
                                    <span className="text-xs font-bold text-slate-700 uppercase tracking-widest">Total</span>
                                </th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100 relative z-0">
                            {loading ? (
                                <tr>
                                    <td colSpan={daysInMonth + 2} className="px-5 py-20 text-center text-slate-400">
                                        <Loader2 className="w-6 h-6 animate-spin mx-auto mb-2 text-slate-900" />
                                        <span className="text-xs font-medium uppercase tracking-tighter">Loading register...</span>
                                    </td>
                                </tr>
                            ) : filteredUsers.length === 0 ? (
                                <tr>
                                    <td colSpan={daysInMonth + 2} className="px-5 py-12 text-center text-slate-400 text-sm">
                                        No employee attendance logs found.
                                    </td>
                                </tr>
                            ) : (
                                Object.entries(groupedUsers).map(([siteName, siteUsers]) => (
                                    <Fragment key={siteName}>
                                        {selectedSite === 'all' && (
                                            <tr className="bg-slate-100/40">
                                                <td className="sticky left-0 px-4 py-2 text-xs font-bold text-slate-600 uppercase tracking-widest bg-slate-100/90 border-r border-slate-200 z-10 w-max">
                                                    <div className="flex items-center gap-2">
                                                        <MapPin className="w-3.5 h-3.5 text-slate-400" />
                                                        {siteName}
                                                        <span className="ml-auto text-slate-400 text-[10px] font-medium hidden sm:inline-block">({siteUsers.length} logs)</span>
                                                    </div>
                                                </td>
                                                <td colSpan={daysInMonth + 1} className="bg-slate-100/40"></td>
                                            </tr>
                                        )}
                                        {siteUsers.map((u) => (
                                            <tr key={u.id} className="hover:bg-slate-50/50 transition-colors group">
                                                <td className="sticky left-0 bg-white group-hover:bg-slate-50 transition-colors px-4 py-2 border-r border-slate-200 z-10">
                                                    <div className="flex items-center overflow-hidden">
                                                        <div className="flex-1 min-w-0">
                                                            <p className="font-bold text-slate-800 text-sm truncate">{u.name}</p>
                                                            <p className="text-xs text-slate-500 font-medium truncate">@{u.username}</p>
                                                        </div>
                                                    </div>
                                                </td>
                                                {daysArray.map(day => (
                                                    <td key={day} className="px-0 py-0 border-r border-slate-100 h-12 w-10 text-center align-middle hover:bg-slate-100/50 transition-colors">
                                                        <VisualStatus status={u.attendance[day]} />
                                                    </td>
                                                ))}
                                                <td className="px-3 py-2 text-center border-l border-slate-200 bg-slate-50/70">
                                                    <span className="inline-flex items-center justify-center min-w-8 h-7 px-2 rounded-md bg-slate-900 text-white text-xs font-bold">
                                                        {getAttendanceCount(u.attendance)}
                                                    </span>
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
        </div>
    );
};

export default AttendanceRegister;