import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { LayoutDashboard, Users, Wallet, ArrowRightLeft, Loader2, IndianRupee, History as HistoryIcon, User } from 'lucide-react';
import api from '../api/axios';
import { cn } from '../utils/cn';
import { useAuth } from '../context/AuthContext';

const Dashboard = () => {
    const { siteChangeCounter } = useAuth();
    const [data, setData] = useState(null);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        fetchDashboard();
    }, [siteChangeCounter]);

    const fetchDashboard = async () => {
        try {
            const res = await api.post('/reports/dashboard.php');
            if (res.data.status) {
                // Filter out Total Vehicles from UI
                const filteredStats = res.data.data.stats.filter(stat => stat.label !== 'Total Vehicles');
                setData({ ...res.data.data, stats: filteredStats });
            }
        } catch (err) {
            console.error(err);
        } finally {
            setLoading(false);
        }
    };

    const icons = [Users, Wallet, HistoryIcon];

    if (loading) {
        return (
            <div className="flex flex-col items-center justify-center min-h-[40vh] text-slate-400">
                <Loader2 className="w-8 h-8 animate-spin mb-2 text-slate-900" />
                <p className="text-sm font-medium">Loading Dashboard...</p>
            </div>
        );
    }

    return (
        <div className="space-y-6">
            <div className="flex items-center justify-between">
                <div>
                    <h1 className="text-2xl font-bold text-slate-900">Dashboard</h1>
                    <p className="text-sm text-slate-500">Overview of site operations</p>
                </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
                {data?.stats.map((stat, i) => {
                    const Icon = icons[i] || User;
                    return (
                        <div key={i} className="bg-white p-5 rounded border border-slate-200 shadow-sm hover:border-slate-400 transition-colors">
                            <div className="flex justify-between items-start mb-3">
                                <div className={`w-10 h-10 rounded ${stat.color} flex items-center justify-center text-black`}>
                                    <Icon className="w-5 h-5" />
                                </div>
                                <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-slate-50 text-slate-400 border border-slate-100 uppercase tracking-tighter">
                                    {stat.trend}
                                </span>
                            </div>
                            <p className="text-slate-500 text-xs font-bold uppercase tracking-wider">{stat.label}</p>
                            <h3 className="text-2xl font-bold text-slate-900">{stat.value}</h3>
                        </div>
                    );
                })}
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                <div className="lg:col-span-2 bg-white p-6 rounded border border-slate-200">
                    <h3 className="text-base font-bold text-slate-900 mb-4 flex items-center">
                        <div className="w-1 h-5 bg-slate-900 rounded-full mr-2" />
                        Recent Transactions
                    </h3>
                    <div className="space-y-3">
                        {data?.recent_transactions.length === 0 ? (
                            <div className="py-10 text-center text-slate-400 text-sm italic">
                                No recent transactions.
                            </div>
                        ) : (
                            data?.recent_transactions.map((t, i) => (
                                <div key={i} className="flex items-center justify-between p-3 rounded bg-slate-50 border border-slate-100 hover:border-slate-200 transition-colors">
                                    <div className="flex items-center space-x-3">
                                        <div className="w-8 h-8 rounded bg-white border border-slate-200 flex items-center justify-center text-slate-400">
                                            <ArrowRightLeft className="w-4 h-4" />
                                        </div>
                                        <div>
                                            <p className="font-bold text-slate-900 text-sm truncate max-w-[200px]">{t.narration || 'Transaction'}</p>
                                            <p className="text-[10px] text-slate-400 uppercase font-medium">
                                                {t.from_account} &rarr; {t.to_account}
                                            </p>
                                        </div>
                                    </div>
                                    <div className="text-right">
                                        <p className={cn(
                                            "font-bold text-base flex items-center justify-end",
                                            t.to_account_type === 'income' ? "text-emerald-600" :
                                                t.from_account_type === 'expense' ? "text-rose-600" :
                                                    "text-slate-900"
                                        )}>
                                            {t.to_account_type === 'income' && <span className="mr-1">+</span>}
                                            {t.from_account_type === 'expense' && <span className="mr-1">-</span>}
                                            <IndianRupee className="w-3.5 h-3.5 mr-0.5" />
                                            {parseFloat(t.amount).toLocaleString()}
                                        </p>
                                        <p className="text-[10px] text-slate-400 font-medium">{new Date(t.created_at).toLocaleDateString()}</p>
                                    </div>
                                </div>
                            ))
                        )}
                    </div>
                </div>

                <div className="bg-white p-6 rounded border border-slate-200">
                    <h3 className="text-base font-bold text-slate-900 mb-4 flex items-center">
                        <div className="w-1 h-5 bg-emerald-600 rounded-full mr-2" />
                        Quick Access
                    </h3>
                    <div className="grid grid-cols-1 gap-3">
                        {[
                            { label: 'Transfers', desc: 'Move funds', icon: ArrowRightLeft, color: 'text-blue-600', bg: 'bg-blue-50', path: '/transactions' },
                            { label: 'Accounts', desc: 'Balances', icon: Wallet, color: 'text-amber-600', bg: 'bg-amber-50', path: '/accounts' },
                            { label: 'Users', desc: 'Manage users', icon: Users, color: 'text-rose-600', bg: 'bg-rose-50', path: '/users' },
                        ].map((action, i) => (
                            <Link key={i} to={action.path} className="flex items-center space-x-3 p-3 rounded border border-transparent hover:border-slate-100 hover:bg-slate-50 transition-colors group">
                                <div className={`w-10 h-10 rounded ${action.bg} ${action.color} flex items-center justify-center shrink-0`}>
                                    <action.icon className="w-5 h-5" />
                                </div>
                                <div>
                                    <h4 className="text-xs font-bold text-slate-900 leading-tight">{action.label}</h4>
                                    <p className="text-[10px] text-slate-500">{action.desc}</p>
                                </div>
                            </Link>
                        ))}
                    </div>
                </div>
            </div>
        </div>
    );
};

export default Dashboard;
