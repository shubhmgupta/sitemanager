import { useState, useEffect } from 'react';
import { Plus, History, ArrowRightLeft, Search, Wallet, Landmark, CreditCard, Loader2, X, Calendar, MessageSquare, IndianRupee, Filter, RotateCcw } from 'lucide-react';
import api from '../api/axios';
import { cn } from '../utils/cn';
import { toast } from 'react-hot-toast';

const Transactions = () => {
    const [transactions, setTransactions] = useState([]);
    const [accounts, setAccounts] = useState([]);
    const [paymentModes, setPaymentModes] = useState([]);
    const [loading, setLoading] = useState(true);
    const [search, setSearch] = useState('');
    const [isModalOpen, setIsModalOpen] = useState(false);
    const [submitting, setSubmitting] = useState(false);

    // Filters
    const [fromDate, setFromDate] = useState('');
    const [toDate, setToDate] = useState('');

    const [formData, setFormData] = useState({
        from_account_id: '',
        to_account_id: '',
        amount: '',
        payment_mode_id: '',
        narration: ''
    });

    useEffect(() => {
        fetchInitialData();
    }, []);

    const fetchInitialData = async (fDate = fromDate, tDate = toDate) => {
        setLoading(true);
        try {
            const transParams = new URLSearchParams({ action: 'fetch' });
            if (fDate) transParams.append('from_date', fDate);
            if (tDate) transParams.append('to_date', tDate);

            const [transRes, accRes, modesRes] = await Promise.all([
                api.post('/transactions/transaction.php', transParams),
                api.post('/accounts/accounts.php', new URLSearchParams({ action: 'fetch' })),
                api.post('/transactions/transaction.php', new URLSearchParams({ action: 'fetch_modes' }))
            ]);

            if (transRes.data.status) setTransactions(transRes.data.data);
            if (accRes.data.status) setAccounts(accRes.data.data);
            if (modesRes.data.status) setPaymentModes(modesRes.data.data);
        } catch (err) {
            console.error(err);
            toast.error("Failed to load initial data");
        } finally {
            setLoading(false);
        }
    };

    const handleApplyFilters = () => {
        fetchInitialData();
    };

    const handleResetFilters = () => {
        setFromDate('');
        setToDate('');
        fetchInitialData('', '');
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        if (formData.from_account_id === formData.to_account_id) {
            toast.error("Source and destination accounts cannot be the same");
            return;
        }
        setSubmitting(true);
        try {
            const params = new URLSearchParams({
                action: 'create',
                ...formData
            });

            const res = await api.post('/transactions/transaction.php', params);
            if (res.data.status) {
                toast.success(res.data.message || 'Transaction posted successfully');
                fetchInitialData();
                closeModal();
            } else {
                toast.error(res.data.message || 'Failed to post transaction');
            }
        } catch (err) {
            console.error(err);
            toast.error("An error occurred while posting transaction");
        } finally {
            setSubmitting(false);
        }
    };

    const openModal = () => {
        setFormData({
            from_account_id: '',
            to_account_id: '',
            amount: '',
            payment_mode_id: '',
            narration: ''
        });
        setIsModalOpen(true);
    };

    const closeModal = () => {
        setIsModalOpen(false);
    };

    const filteredTransactions = transactions.filter(t =>
        (t.narration || '').toLowerCase().includes(search.toLowerCase()) ||
        t.from_account.toLowerCase().includes(search.toLowerCase()) ||
        t.to_account.toLowerCase().includes(search.toLowerCase())
    );

    const totalAmount = filteredTransactions.reduce((sum, t) => sum + parseFloat(t.amount || 0), 0);

    return (
        <div className="space-y-4">
            <div className="flex items-center justify-between">
                <div>
                    <h1 className="text-lg font-bold text-slate-900 leading-tight">Transactions</h1>
                    <p className="text-[11px] text-slate-500">Track and Transactions financial movements</p>
                </div>
                <button
                    onClick={openModal}
                    className="flex items-center space-x-1.5 bg-slate-900 hover:bg-black text-white px-3 py-1.5 rounded text-xs transition-colors"
                >
                    <Plus className="w-3.5 h-3.5" />
                    <span className="font-bold uppercase tracking-wider">New Transaction</span>
                </button>
            </div>

            <div className="bg-white rounded border border-slate-200 shadow-sm overflow-hidden text-slate-900">
                <div className="p-3 border-b border-slate-100 bg-slate-50/50 flex flex-col md:flex-row md:items-center justify-between gap-4">
                    <div className="flex flex-col md:flex-row items-start md:items-center gap-3">
                        <div className="relative max-w-xs w-full">
                            <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-slate-400" />
                            <input
                                type="text"
                                placeholder="Find record..."
                                value={search}
                                onChange={(e) => setSearch(e.target.value)}
                                className="w-full pl-8 pr-3 py-1.5 bg-white border border-slate-200 rounded text-xs outline-none focus:border-slate-400 transition-colors"
                            />
                        </div>

                        <div className="flex items-center space-x-2">
                            <div className="flex items-center space-x-1">
                                <span className="text-[10px] font-bold text-slate-400 uppercase">From</span>
                                <input
                                    type="date"
                                    value={fromDate}
                                    onChange={(e) => setFromDate(e.target.value)}
                                    className="px-2 py-1.5 bg-white border border-slate-200 rounded text-[10px] outline-none focus:border-slate-400"
                                />
                            </div>
                            <div className="flex items-center space-x-1">
                                <span className="text-[10px] font-bold text-slate-400 uppercase">To</span>
                                <input
                                    type="date"
                                    value={toDate}
                                    onChange={(e) => setToDate(e.target.value)}
                                    className="px-2 py-1.5 bg-white border border-slate-200 rounded text-[10px] outline-none focus:border-slate-400"
                                />
                            </div>
                            <button
                                onClick={handleApplyFilters}
                                className="p-1.5 bg-slate-900 text-white rounded hover:bg-black transition-colors"
                                title="Apply filters"
                            >
                                <Filter className="w-3.5 h-3.5" />
                            </button>
                            <button
                                onClick={handleResetFilters}
                                className="p-1.5 bg-slate-100 text-slate-500 border border-slate-200 rounded hover:bg-slate-200 transition-colors"
                                title="Reset filters"
                            >
                                <RotateCcw className="w-3.5 h-3.5" />
                            </button>
                        </div>
                    </div>

                    <div className="flex items-center space-x-1.5 text-[10px] text-slate-400 font-bold uppercase tracking-tighter">
                        <History className="w-3 h-3" />
                        <span>{filteredTransactions.length} Transactions</span>
                    </div>
                </div>

                <div className="overflow-x-auto">
                    <table className="w-full text-left border-collapse">
                        <thead>
                            <tr className="border-b border-slate-100 bg-slate-50/30">
                                <th className="px-4 py-2.5 text-[10px] font-bold text-slate-400 uppercase tracking-widest whitespace-nowrap">Date & Time</th>
                                <th className="px-4 py-2.5 text-[10px] font-bold text-slate-400 uppercase tracking-widest">Movement</th>
                                <th className="px-4 py-2.5 text-[10px] font-bold text-slate-400 uppercase tracking-widest hidden md:table-cell">Mode</th>
                                <th className="px-4 py-2.5 text-[10px] font-bold text-slate-400 uppercase tracking-widest text-right">Amount</th>
                                <th className="px-4 py-2.5 text-[10px] font-bold text-slate-400 uppercase tracking-widest">Narration</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-50">
                            {loading ? (
                                <tr>
                                    <td colSpan="5" className="px-4 py-8 text-center text-slate-400">
                                        <Loader2 className="w-5 h-5 animate-spin mx-auto mb-1 text-slate-900" />
                                        <span className="text-[10px] font-medium uppercase tracking-tighter">Syncing Transactions...</span>
                                    </td>
                                </tr>
                            ) : filteredTransactions.length === 0 ? (
                                <tr>
                                    <td colSpan="5" className="px-4 py-8 text-center text-slate-400 text-[11px]">
                                        No transaction Transactions found.
                                    </td>
                                </tr>
                            ) : (
                                filteredTransactions.map((t) => (
                                    <tr key={t.id} className="hover:bg-slate-50/50 transition-colors">
                                        <td className="px-4 py-2.5">
                                            <div className="flex flex-col">
                                                <span className="font-bold text-slate-700 text-[11px] leading-tight">{new Date(t.created_at).toLocaleDateString()}</span>
                                                <span className="text-[9px] text-slate-400 font-bold uppercase tracking-tighter">{new Date(t.created_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</span>
                                            </div>
                                        </td>
                                        <td className="px-4 py-2.5">
                                            <div className="flex items-center space-x-2">
                                                <span className="text-[10px] font-bold px-1.5 py-0.5 rounded border border-rose-100 bg-rose-50 text-rose-600 uppercase tracking-tighter shrink-0">{t.from_account}</span>
                                                <ArrowRightLeft className="w-2.5 h-2.5 text-slate-300 shrink-0" />
                                                <span className="text-[10px] font-bold px-1.5 py-0.5 rounded border border-emerald-100 bg-emerald-50 text-emerald-600 uppercase tracking-tighter shrink-0">{t.to_account}</span>
                                            </div>
                                        </td>
                                        <td className="px-4 py-2.5 hidden md:table-cell">
                                            <span className="text-[9px] font-bold bg-slate-100 text-slate-600 px-1.5 py-0.5 rounded border border-slate-200 uppercase tracking-tight">
                                                {t.payment_mode}
                                            </span>
                                        </td>
                                        <td className="px-4 py-2.5 text-right">
                                            <span className={cn(
                                                "font-black text-xs inline-flex items-center",
                                                t.to_account_type === 'income' ? "text-emerald-600" :
                                                    t.from_account_type === 'expense' ? "text-rose-600" :
                                                        "text-indigo-600" // Standard transfer color
                                            )}>
                                                <IndianRupee className="w-2.5 h-2.5 mr-0.5" />
                                                {parseFloat(t.amount).toLocaleString()}
                                            </span>
                                        </td>
                                        <td className="px-4 py-2.5">
                                            <div className="flex items-center text-slate-500 text-[11px] font-medium italic truncate max-w-[120px]">
                                                {t.narration || '-'}
                                            </div>
                                        </td>
                                    </tr>
                                ))
                            )}
                        </tbody>
                        <tfoot className="bg-slate-900 text-white">
                            <tr>
                                <td colSpan="3" className="px-4 py-2.5 text-[10px] font-bold uppercase tracking-widest text-right">Total Aggregate:</td>
                                <td className="px-4 py-2.5 text-right">
                                    <span className="font-black text-white text-xs inline-flex items-center">
                                        <IndianRupee className="w-2.5 h-2.5 mr-0.5" />
                                        {totalAmount.toLocaleString()}
                                    </span>
                                </td>
                                <td className="px-4 py-2.5"></td>
                            </tr>
                        </tfoot>
                    </table>
                </div>
            </div>

            {isModalOpen && (
                <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
                    <div className="absolute inset-0 bg-slate-900/10 backdrop-blur-[1px]" onClick={closeModal} />
                    <div className="relative bg-white rounded border border-slate-200 shadow-xl w-full max-w-md overflow-hidden animate-in fade-in zoom-in duration-150">
                        <div className="px-4 py-3 bg-slate-50 border-b border-slate-100 flex items-center justify-between">
                            <h3 className="text-xs font-bold text-slate-900 uppercase tracking-widest">New Movement Log</h3>
                            <button onClick={closeModal} className="p-1 hover:bg-slate-200 rounded transition-colors">
                                <X className="w-4 h-4 text-slate-400" />
                            </button>
                        </div>

                        <form onSubmit={handleSubmit} className="p-4 space-y-4">
                            <div className="grid grid-cols-2 gap-3">
                                <div className="space-y-1">
                                    <label className="text-[9px] font-bold text-rose-500 uppercase tracking-widest ml-0.5">Debit (From)</label>
                                    <select
                                        required
                                        value={formData.from_account_id}
                                        onChange={(e) => setFormData({ ...formData, from_account_id: e.target.value })}
                                        className="w-full px-2 py-1.5 bg-rose-50/30 border border-rose-100 rounded text-[11px] outline-none focus:border-rose-400 transition-all font-bold"
                                    >
                                        <option value="">Source</option>
                                        {accounts.map(acc => (
                                            <option key={acc.id} value={acc.id}>{acc.name}</option>
                                        ))}
                                    </select>
                                </div>

                                <div className="space-y-1">
                                    <label className="text-[9px] font-bold text-emerald-500 uppercase tracking-widest ml-0.5">Credit (To)</label>
                                    <select
                                        required
                                        value={formData.to_account_id}
                                        onChange={(e) => setFormData({ ...formData, to_account_id: e.target.value })}
                                        className="w-full px-2 py-1.5 bg-emerald-50/30 border border-emerald-100 rounded text-[11px] outline-none focus:border-emerald-400 transition-all font-bold"
                                    >
                                        <option value="">Target</option>
                                        {accounts.map(acc => (
                                            <option key={acc.id} value={acc.id}>{acc.name}</option>
                                        ))}
                                    </select>
                                </div>
                            </div>

                            <div className="grid grid-cols-2 gap-3">
                                <div className="space-y-1">
                                    <label className="text-[10px] font-bold text-slate-500 uppercase tracking-wider ml-0.5">Amount (₹)</label>
                                    <input
                                        type="number"
                                        required
                                        step="0.01"
                                        value={formData.amount}
                                        onChange={(e) => setFormData({ ...formData, amount: e.target.value })}
                                        className="w-full px-3 py-1.5 bg-slate-50 border border-slate-200 rounded text-sm outline-none focus:border-slate-900 transition-all font-black"
                                        placeholder="0"
                                    />
                                </div>

                                <div className="space-y-1">
                                    <label className="text-[10px] font-bold text-slate-500 uppercase tracking-wider ml-0.5">Mode</label>
                                    <select
                                        required
                                        value={formData.payment_mode_id}
                                        onChange={(e) => setFormData({ ...formData, payment_mode_id: e.target.value })}
                                        className="w-full px-3 py-1.5 bg-slate-50 border border-slate-200 rounded text-[11px] outline-none focus:border-slate-900 transition-all font-bold uppercase"
                                    >
                                        <option value="">Select</option>
                                        {paymentModes.map(mode => (
                                            <option key={mode.id} value={mode.id}>{mode.name}</option>
                                        ))}
                                    </select>
                                </div>
                            </div>

                            <div className="space-y-1">
                                <label className="text-[10px] font-bold text-slate-500 uppercase tracking-wider ml-0.5">Narration</label>
                                <textarea
                                    value={formData.narration}
                                    onChange={(e) => setFormData({ ...formData, narration: e.target.value })}
                                    className="w-full px-3 py-1.5 bg-slate-50 border border-slate-200 rounded text-[11px] outline-none focus:border-slate-900 transition-all min-h-[60px] resize-none"
                                    placeholder="Purpose of transfer..."
                                />
                            </div>

                            <div className="flex gap-2 pt-2">
                                <button type="button" onClick={closeModal} className="flex-1 px-4 py-2 border border-slate-200 text-slate-500 font-bold rounded text-[10px] uppercase hover:bg-slate-50 transition-all">
                                    Discard
                                </button>
                                <button
                                    type="submit"
                                    disabled={submitting}
                                    className="flex-1 px-4 py-2 bg-slate-900 text-white font-bold rounded text-[10px] uppercase hover:bg-black transition-all disabled:opacity-50 flex items-center justify-center space-x-1.5"
                                >
                                    {submitting ? <Loader2 className="w-4 h-4 animate-spin" /> : (
                                        <>
                                            <ArrowRightLeft className="w-3.5 h-3.5" />
                                            <span>Post Entry</span>
                                        </>
                                    )}
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            )}
        </div>
    );
};

export default Transactions;
