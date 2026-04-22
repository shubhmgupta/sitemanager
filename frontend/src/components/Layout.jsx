import { useState } from 'react';
import { NavLink } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import {
    LayoutDashboard,
    MapPin,
    Users,
    CreditCard,
    ArrowRightLeft,
    Wallet,
    LogOut,
    Menu,
    X,
    ListChecks,
    CalendarDays,
    History as HistoryIcon // Renamed History import to HistoryIcon
} from 'lucide-react';
import { useEffect } from 'react';
import { toast } from 'react-hot-toast';
import api from '../api/axios';
import { cn } from '../utils/cn';

const Layout = ({ children }) => {
    const { user, logout, switchSite } = useAuth();
    const [isSidebarOpen, setIsSidebarOpen] = useState(false);
    const [sites, setSites] = useState([]);

    useEffect(() => {
        const fetchSites = async () => {
            try {
                const fd = new FormData();
                fd.append('action', 'fetch');
                const res = await api.post('/sites/site.php', fd);
                if (res.data.status) {
                    setSites(res.data.data);
                }
            } catch (err) {
                console.error("Failed to fetch sites", err);
            }
        };
        fetchSites();
    }, []);

    const handleSiteChange = async (e) => {
        const siteId = e.target.value;
        if (!siteId) {
            // If "All Sites" is selected, switch to null site_id
            const res = await switchSite(null);
            if (res.success) {
                toast.success(`Switched to All Sites`);
            } else {
                toast.error(res.message || "Failed to switch site");
            }
            return;
        }

        const res = await switchSite(siteId);
        if (res.success) {
            const selectedSite = sites.find(site => String(site.id) === String(siteId));
            toast.success(`Switched to ${selectedSite?.site_name || 'site'}`);
        } else {
            toast.error(res.message || "Failed to switch site");
        }
    };

    const toggleSidebar = () => setIsSidebarOpen(!isSidebarOpen);
    const closeSidebar = () => setIsSidebarOpen(false);

    const navItems = [
        { name: 'Dashboard', icon: LayoutDashboard, path: '/', roles: ['super_admin', 'admin'] },
        { name: 'Sites', icon: MapPin, path: '/sites', roles: ['super_admin', 'admin'] },
        { name: 'Users', icon: Users, path: '/users', roles: ['super_admin', 'admin'] },
        { name: 'Transactions', icon: ArrowRightLeft, path: '/transactions' },
        { name: 'Accounts', icon: Wallet, path: '/accounts'},
        { name: 'Modes', icon: CreditCard, path: '/payment-modes', roles: ['super_admin', 'admin'] },
        { name: 'Attendances', icon: ListChecks, path: '/attendances', roles: ['super_admin', 'admin'] },
        { name: 'Register', icon: CalendarDays, path: '/attendance-register', roles: ['super_admin', 'admin'] },
    ];

    const filteredNavItems = navItems.filter(item => !item.roles || item.roles.includes(user?.role));

    return (
        <div className="flex h-screen bg-slate-50 font-sans antialiased text-slate-900 overflow-hidden">
            {/* Mobile Backdrop */}
            {isSidebarOpen && (
                <div
                    className="fixed inset-0 bg-slate-900/50 backdrop-blur-sm z-40 md:hidden transition-opacity duration-300"
                    onClick={closeSidebar}
                />
            )}

            {/* Sidebar */}
            <aside className={cn(
                "fixed inset-y-0 left-0 w-64 bg-white border-r border-slate-200 flex flex-col shrink-0 z-50 transition-transform duration-300 ease-in-out md:static md:w-60 md:translate-x-0",
                isSidebarOpen ? "translate-x-0" : "-translate-x-full"
            )}>
                <div className="p-4 border-b border-slate-100 flex items-center justify-between">
                    <div className="flex items-center space-x-2">
                        <span className="font-bold text-base tracking-tight">SiteManager</span>
                    </div>
                    {/* Close button for mobile */}
                    <button onClick={closeSidebar} className="p-1 hover:bg-slate-100 rounded md:hidden">
                        <X className="w-5 h-5 text-slate-400" />
                    </button>
                </div>

                <nav className="flex-1 p-3 space-y-1 overflow-y-auto">
                    {filteredNavItems.map((item) => (
                        <NavLink
                            key={item.name}
                            to={item.path}
                            onClick={closeSidebar}
                            className={({ isActive }) => cn(
                                "flex items-center space-x-3 px-3 py-2 rounded text-sm font-medium transition-colors",
                                isActive
                                    ? "bg-slate-900 text-white shadow-sm"
                                    : "text-slate-500 hover:bg-slate-50 hover:text-slate-900"
                            )}
                        >
                            <item.icon className="w-4 h-4" />
                            <span>{item.name}</span>
                        </NavLink>
                    ))}
                </nav>

                <div className="p-3 border-t border-slate-100">
                    <button
                        onClick={() => {
                            closeSidebar();
                            logout();
                        }}
                        className="flex items-center space-x-3 w-full px-3 py-2 rounded text-sm font-medium text-rose-500 hover:bg-rose-50 transition-colors"
                    >
                        <LogOut className="w-4 h-4" />
                        <span>Sign Out</span>
                    </button>
                </div>
            </aside>

            {/* Main Content */}
            <main className="flex-1 flex flex-col min-w-0 overflow-hidden relative">
                {/* Navbar */}
                <header className="h-14 bg-white border-b border-slate-200 flex items-center justify-between px-4 md:px-6 shrink-0 z-30">
                    <div className="flex items-center space-x-3">
                        {/* Mobile Menu Toggle */}
                        <button
                            onClick={toggleSidebar}
                            className="p-1.5 -ml-1.5 hover:bg-slate-100 rounded-md md:hidden transition-colors"
                        >
                            <Menu className="w-5 h-5 text-slate-600" />
                        </button>

                        {['super_admin', 'admin'].includes(user?.role) ? (
                            <div className="relative">
                                <select
                                    value={user?.site_id || ''}
                                    onChange={handleSiteChange}
                                    className="appearance-none bg-slate-100 border border-slate-200 rounded pl-3 pr-8 py-1.5 text-xs font-bold text-slate-600 uppercase outline-none focus:border-slate-900 transition-all cursor-pointer hover:bg-slate-200"
                                >
                                    <option value="">All Sites</option>
                                    {sites.map(site => (
                                        <option key={site.id} value={site.id}>
                                            {site.site_name}
                                        </option>
                                    ))}
                                </select>
                                <div className="absolute right-2 top-1/2 -translate-y-1/2 pointer-events-none">
                                    <MapPin className="w-3.5 h-3.5 text-slate-400" />
                                </div>
                            </div>
                        ) : (
                            <div className="flex items-center space-x-2 bg-slate-100 border border-slate-200 rounded px-3 py-1.5">
                                <MapPin className="w-3.5 h-3.5 text-slate-400" />
                                <span className="text-xs font-bold text-slate-600 uppercase">
                                    {['super_admin', 'admin'].includes(user?.role) ? 'All Sites' : (user?.site_name || 'Assigned Site')}
                                </span>
                            </div>
                        )}
                    </div>

                    <div className="flex items-center space-x-2 md:space-x-4">
                        <div className="flex items-center space-x-2 text-right">
                            <div className="hidden sm:block">
                                <p className="text-sm font-bold text-slate-900 leading-none">{user?.name}</p>
                                <p className="text-xs text-slate-500 mt-0.5">{user?.username}</p>
                            </div>
                            <div className="w-8 h-8 rounded bg-slate-100 flex items-center justify-center text-slate-600 border border-slate-200">
                                <span className="text-xs font-bold">{user?.name?.charAt(0)}</span>
                            </div>
                        </div>
                        <button
                            onClick={logout}
                            className="p-2 hover:bg-slate-100 rounded text-slate-400 hover:text-rose-500 transition-colors hidden md:block"
                        >
                            <LogOut className="w-4 h-4" />
                        </button>
                    </div>
                </header>

                {/* Content Area */}
                <div className="flex-1 overflow-y-auto p-4 md:p-6 bg-slate-50/50">
                    <div className="max-w-6xl mx-auto">
                        {children}
                    </div>
                </div>
            </main>
        </div>
    );
};

export default Layout;
