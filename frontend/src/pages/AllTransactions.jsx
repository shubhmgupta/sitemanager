import { useState, useEffect } from 'react';
import { History as HistoryIcon, ArrowRightLeft, Search, Loader2, Calendar, IndianRupee, Filter, RotateCcw, MapPin, ShieldCheck, FileText, X, ImageIcon, Trash2, Download } from 'lucide-react';
import api from '../api/axios';
import { cn } from '../utils/cn';
import { toast } from 'react-hot-toast';
import { useAuth } from '../context/AuthContext';

const AllTransactions = () => {
    const { user, siteChangeCounter } = useAuth();
    const [transactions, setTransactions] = useState([]);
    const [accounts, setAccounts] = useState([]);
    const [sites, setSites] = useState([]);
    const [loading, setLoading] = useState(true);
    const [search, setSearch] = useState('');
    const [selectedSite, setSelectedSite] = useState('');
    const [lightboxImage, setLightboxImage] = useState(null);

    // Filters
    const [fromDate, setFromDate] = useState('');
    const [toDate, setToDate] = useState('');

    useEffect(() => {
        const fetchInitialMeta = async () => {
            try {
                const fd = new FormData();
                fd.append('action', 'fetch');
                const siteRes = await api.post('/sites/site.php', fd);
                if (siteRes.data.status) {
                    setSites(siteRes.data.data);
                }
            } catch(e) {
                console.error(e);
            }
        };
        fetchInitialMeta();
    }, []);

    useEffect(() => {
        fetchInitialData();
    }, [siteChangeCounter, fromDate, toDate, selectedSite]);

    const fetchInitialData = async (fDate = fromDate, tDate = toDate, sSite = selectedSite) => {
        setLoading(true);
        try {
            const transParams = new URLSearchParams({ action: 'fetch_global_admin' });
            if (fDate) transParams.append('from_date', fDate);
            if (tDate) transParams.append('to_date', tDate);
            if (sSite && sSite !== 'all') transParams.append('site_id', sSite);

            const transRes = await api.post('/transactions/transaction.php', transParams);
            console.log("DEBUG: AllTransactions Response:", transRes.data);

            if (transRes.data.status) {
                const data = transRes.data.data || [];
                setTransactions(data);
                toast.success(`Loaded ${data.length} transactions`, { id: 'fetch-global' });
            } else {
                toast.error(transRes.data.message || "Failed to fetch transactions");
            }
        } catch (err) {
            console.error("DEBUG: Fetch Error:", err);
            toast.error("Failed to load global data: " + (err.response?.data?.message || err.message));
        } finally {
            setLoading(false);
        }
    };

    const handleApplyFilters = () => {
        fetchInitialData(fromDate, toDate, selectedSite);
    };

    const handleResetFilters = () => {
        setFromDate('');
        setToDate('');
        setSelectedSite('');
        fetchInitialData('', '', '');
    };

    const handleDelete = async (id) => {
        if (!window.confirm("Are you sure you want to delete this global transaction record?")) {
            return;
        }
        try {
            const formData = new FormData();
            formData.append('action', 'delete');
            formData.append('id', id);
            
            const res = await api.post('/transactions/transaction.php', formData);
            if (res.data.status) {
                toast.success("Transaction deleted from global registry");
                fetchInitialData(fromDate, toDate, selectedSite);
            } else {
                toast.error(res.data.message || "Failed to delete");
            }
        } catch (err) {
            console.error(err);
            toast.error("An error occurred while deleting");
        }
    };

    const filteredTransactions = transactions.filter(t =>
        (t.narration || t.site_name || '').toLowerCase().includes(search.toLowerCase()) ||
        (t.from_account || '').toLowerCase().includes(search.toLowerCase()) ||
        (t.to_account || '').toLowerCase().includes(search.toLowerCase()) ||
        (t.created_by_name || '').toLowerCase().includes(search.toLowerCase())
    );

    const totalVolume = filteredTransactions.reduce((sum, t) => sum + parseFloat(t.amount || 0), 0);

    return (
        <div className="space-y-6">
            <div className="flex items-center justify-between">
                <div>
                    <h1 className="text-2xl font-bold text-slate-900 leading-tight flex items-center">
                        All Transactions
                        <ShieldCheck className="w-5 h-5 ml-2 text-indigo-500" />
                    </h1>
                    <p className="text-sm text-slate-500 italic">Global administrator activity across all sites</p>
                </div>
            </div>

            <div className="bg-white rounded border border-slate-200 shadow-sm overflow-hidden text-slate-900">
                <div className="p-4 border-b border-slate-100 bg-slate-50/50 flex flex-col md:flex-row md:items-center justify-between gap-4">
                    <div className="flex flex-col md:flex-row items-start md:items-center gap-3">
                        <div className="relative max-w-xs w-full">
                            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                            <input
                                type="text"
                                placeholder="Global search..."
                                value={search}
                                onChange={(e) => setSearch(e.target.value)}
                                className="w-full pl-9 pr-4 py-2 bg-white border border-slate-200 rounded text-sm outline-none focus:border-slate-400 transition-colors"
                            />
                        </div>

                        <div className="flex items-center space-x-2">
                            <div className="flex items-center space-x-1.5">
                                <span className="text-xs font-bold text-slate-400 uppercase">Site</span>
                                <select
                                    value={selectedSite}
                                    onChange={(e) => setSelectedSite(e.target.value)}
                                    className="px-3 py-2 bg-white border border-slate-200 rounded text-xs outline-none focus:border-slate-400 font-bold text-slate-700"
                                >
                                    <option value="">All Sites</option>
                                    {sites.map(site => (
                                        <option key={site.id} value={site.id}>
                                            {site.site_name || site.name}
                                        </option>
                                    ))}
                                </select>
                            </div>
                            <div className="flex items-center space-x-1.5">
                                <span className="text-xs font-bold text-slate-400 uppercase">From</span>
                                <input
                                    type="date"
                                    value={fromDate}
                                    onChange={(e) => setFromDate(e.target.value)}
                                    className="px-3 py-2 bg-white border border-slate-200 rounded text-xs outline-none focus:border-slate-400"
                                />
                            </div>
                            <div className="flex items-center space-x-1.5">
                                <span className="text-xs font-bold text-slate-400 uppercase">To</span>
                                <input
                                    type="date"
                                    value={toDate}
                                    onChange={(e) => setToDate(e.target.value)}
                                    className="px-3 py-2 bg-white border border-slate-200 rounded text-xs outline-none focus:border-slate-400"
                                />
                            </div>
                            <button
                                onClick={handleApplyFilters}
                                className="p-2 bg-slate-900 text-white rounded hover:bg-black transition-colors"
                            >
                                <Filter className="w-4 h-4" />
                            </button>
                            <button
                                onClick={handleResetFilters}
                                className="p-2 bg-slate-100 text-slate-500 border border-slate-200 rounded hover:bg-slate-200 transition-colors"
                            >
                                <RotateCcw className="w-4 h-4" />
                            </button>
                            <button
                                onClick={() => {
                                    if (filteredTransactions.length === 0) {
                                        toast.error("No global transactions to export");
                                        return;
                                    }
                                    
                                    const headers = ['ID', 'Date', 'Amount', 'Site', 'Admin', 'From Account', 'To Account', 'Payment Mode', 'Narration'];
                                    
                                    let csvContent = headers.join(',') + '\n';
                                    
                                    filteredTransactions.forEach(t => {
                                        const siteName = t.site_name ? t.site_name.replace(/"/g, '""') : '';
                                        const fromAcc = t.from_account ? t.from_account.replace(/"/g, '""') : '';
                                        const toAcc = t.to_account ? t.to_account.replace(/"/g, '""') : '';
                                        const paymentMode = t.payment_mode ? t.payment_mode.replace(/"/g, '""') : '';
                                        const narration = t.narration ? t.narration.replace(/"/g, '""') : '';
                                        const createdBy = t.created_by_name ? t.created_by_name.replace(/"/g, '""') : '';
                                        const amt = t.amount || '0.00';
                                        const dt = t.created_at ? new Date(t.created_at).toLocaleString() : '';
                                        
                                        const row = [
                                            t.id,
                                            `"${dt}"`,
                                            amt,
                                            `"${siteName}"`,
                                            `"${createdBy}"`,
                                            `"${fromAcc}"`,
                                            `"${toAcc}"`,
                                            `"${paymentMode}"`,
                                            `"${narration}"`
                                        ];
                                        csvContent += row.join(',') + '\n';
                                    });
                                    
                                    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
                                    const link = document.createElement('a');
                                    const url = URL.createObjectURL(blob);
                                    link.setAttribute('href', url);
                                    link.setAttribute('download', `All_Transactions_Global_Export.csv`);
                                    link.style.visibility = 'hidden';
                                    document.body.appendChild(link);
                                    link.click();
                                    document.body.removeChild(link);
                                }}
                                className="px-3 py-2 bg-emerald-600 text-white rounded hover:bg-emerald-700 transition-colors flex items-center gap-2 text-xs font-bold uppercase"
                                title="Export to Excel (CSV)"
                            >
                                <Download className="w-4 h-4" />
                                CSV
                            </button>
                        </div>
                    </div>

                    <div className="flex items-center space-x-2 text-xs text-slate-400 font-bold uppercase tracking-tighter">
                        <HistoryIcon className="w-4 h-4" />
                        <span>{filteredTransactions.length} Global Entries</span>
                    </div>
                </div>

                <div className="overflow-x-auto">
                    <table className="w-full text-left border-collapse">
                        <thead>
                            <tr className="border-b border-slate-100 bg-slate-50/30">
                                <th className="px-5 py-1.5 text-xs font-bold text-slate-400 uppercase tracking-widest">Site & Admin</th>
                                <th className="px-5 py-1.5 text-xs font-bold text-slate-400 uppercase tracking-widest">Date</th>
                                <th className="px-5 py-1.5 text-xs font-bold text-slate-400 uppercase tracking-widest text-center whitespace-nowrap">Movement</th>
                                <th className="px-5 py-1.5 text-xs font-bold text-slate-400 uppercase tracking-widest text-right">Amount</th>
                                <th className="px-5 py-1.5 text-xs font-bold text-slate-400 uppercase tracking-widest text-center">Bill</th>
                                <th className="px-5 py-1.5 text-xs font-bold text-slate-400 uppercase tracking-widest">Narration</th>
                                <th className="px-5 py-1.5 text-xs font-bold text-slate-400 uppercase tracking-widest text-center">Action</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-50">
                            {loading ? (
                                <tr>
                                    <td colSpan="7" className="px-5 py-10 text-center text-slate-400">
                                        <Loader2 className="w-6 h-6 animate-spin mx-auto mb-2 text-slate-900" />
                                        <span className="text-xs font-medium uppercase tracking-tighter">Loading Global Repository...</span>
                                    </td>
                                </tr>
                            ) : filteredTransactions.length === 0 ? (
                                <tr>
                                    <td colSpan="7" className="px-5 py-10 text-center text-slate-400 text-sm">
                                        No global admin entries found.
                                    </td>
                                </tr>
                            ) : (
                                filteredTransactions.map((t) => (
                                    <tr key={t.id} className="hover:bg-slate-50/50 transition-colors">
                                        <td className="px-5 py-1.5">
                                            <div className="flex items-center space-x-2">
                                                <div className="flex flex-col">
                                                    <span className="font-bold text-indigo-600 text-xs uppercase tracking-tight flex items-center">
                                                        <MapPin className="w-3 h-3 mr-1" />
                                                        {t.site_name || "N/A"}
                                                    </span>
                                                    <span className="text-[10px] text-slate-400 font-bold uppercase">By: {t.created_by_name}</span>
                                                </div>
                                            </div>
                                        </td>
                                        <td className="px-5 py-1.5">
                                            <div className="flex flex-col">
                                                <span className="font-bold text-slate-700 text-xs">{new Date(t.created_at).toLocaleDateString()}</span>
                                                <span className="text-[10px] text-slate-400 font-bold uppercase">{new Date(t.created_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', hour12: true })}</span>
                                            </div>
                                        </td>
                                        <td className="px-5 py-1.5">
                                            <div className="flex items-center justify-center space-x-2.5 text-[10px] font-bold">
                                                <div className="flex flex-col items-end">
                                                    <span className="text-[8px] text-slate-400 uppercase tracking-widest mb-0.5">Debit (-)</span>
                                                    <span className="px-1.5 py-0.5 rounded border border-rose-100 bg-rose-50 text-rose-600 uppercase tracking-tighter max-w-[120px] truncate" title={t.from_account}>{t.from_account}</span>
                                                </div>
                                                <ArrowRightLeft className="w-3 h-3 text-slate-300 mt-2.5" />
                                                <div className="flex flex-col items-start">
                                                    <span className="text-[8px] text-slate-400 uppercase tracking-widest mb-0.5">Credit (+)</span>
                                                    <span className="px-1.5 py-0.5 rounded border border-emerald-100 bg-emerald-50 text-emerald-600 uppercase tracking-tighter max-w-[120px] truncate" title={t.to_account}>{t.to_account}</span>
                                                </div>
                                            </div>
                                        </td>
                                        <td className="px-5 py-1.5 text-right">
                                            <span className={cn(
                                                "font-black text-sm inline-flex items-center",
                                                t.to_account_type === 'income' ? "text-emerald-600" :
                                                    t.from_account_type === 'expense' ? "text-rose-600" :
                                                        "text-indigo-600"
                                            )}>
                                                <IndianRupee className="w-3 h-3 mr-0.5" />
                                                {parseFloat(t.amount).toLocaleString()}
                                            </span>
                                        </td>
                                        <td className="px-5 py-1.5 text-center">
                                            {t.bill_url ? (
                                                <button
                                                    onClick={() => setLightboxImage(`${import.meta.env.VITE_API_URL.replace('/api', '')}/${t.bill_url}`)}
                                                    className="p-1.5 bg-slate-100 hover:bg-slate-200 text-slate-600 rounded-full transition-colors"
                                                    title="View Bill"
                                                >
                                                    <FileText className="w-3.5 h-3.5" />
                                                </button>
                                            ) : (
                                                <span className="text-slate-300">-</span>
                                            )}
                                        </td>
                                        <td className="px-5 py-1.5">
                                            <div className="text-slate-500 text-xs italic whitespace-pre-wrap break-words max-w-xs md:max-w-md">
                                                {t.narration || '-'}
                                            </div>
                                        </td>
                                        <td className="px-5 py-1.5 text-center">
                                            <button
                                                onClick={() => handleDelete(t.id)}
                                                className="p-1.5 hover:bg-rose-50 rounded text-slate-400 hover:text-rose-600 transition-colors"
                                                title="Delete Permanently"
                                            >
                                                <Trash2 className="w-4 h-4" />
                                            </button>
                                        </td>
                                    </tr>
                                ))
                            )}
                        </tbody>
                        <tfoot className="bg-slate-900 text-white">
                            <tr>
                                <td colSpan="3" className="px-5 py-1.5 text-xs font-bold uppercase tracking-widest text-right">Total Aggregate Volume:</td>
                                <td className="px-5 py-1.5 text-right">
                                    <span className="font-black text-white text-sm inline-flex items-center">
                                        <IndianRupee className="w-3 h-3 mr-0.5" />
                                        {totalVolume.toLocaleString()}
                                    </span>
                                </td>
                                <td colSpan="3" className="px-5 py-1.5 text-center text-xs font-bold uppercase opacity-50">Global Audit</td>
                            </tr>
                        </tfoot>
                    </table>
                </div>
            </div>

            {/* Lightbox Modal */}
            {lightboxImage && (
                <div
                    className="fixed inset-0 bg-black/90 z-[60] flex items-center justify-center p-4 animate-in fade-in duration-200"
                    onClick={() => setLightboxImage(null)}
                >
                    <button
                        onClick={() => setLightboxImage(null)}
                        className="absolute top-6 right-6 p-2 bg-white/10 hover:bg-white/20 text-white rounded-full transition-colors"
                    >
                        <X className="w-6 h-6" />
                    </button>
                    <img
                        src={lightboxImage}
                        alt="Bill"
                        className="max-w-full max-h-full object-contain shadow-2xl rounded-lg"
                        onClick={(e) => e.stopPropagation()}
                    />
                </div>
            )}
        </div>
    );
};

export default AllTransactions;
