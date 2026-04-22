import { useState, useEffect } from 'react';
import { Plus, Edit2, Trash2, Search, Wallet, Landmark, CreditCard, TrendingUp, TrendingDown, User, Loader2, X, AlertCircle, IndianRupee, History as HistoryIcon, ArrowDownLeft, ArrowUpRight, Filter, RotateCcw, FileText, Download } from 'lucide-react';
import api from '../api/axios';
import { cn } from '../utils/cn';
import { useAuth } from '../context/AuthContext';

const accountTypes = [
    { value: 'expense', label: 'Expense', icon: TrendingDown, color: 'text-rose-600', bg: 'bg-rose-50' },
    { value: 'income', label: 'Income', icon: TrendingUp, color: 'text-emerald-600', bg: 'bg-emerald-50' },
    { value: 'user', label: 'User Wallet', icon: User, color: 'text-slate-600', bg: 'bg-slate-50' },
    { value: 'other', label: 'Other', icon: Wallet, color: 'text-amber-600', bg: 'bg-amber-50' },
];

import { toast } from 'react-hot-toast';

const Accounts = () => {
    const { user, siteChangeCounter } = useAuth();
    const [accounts, setAccounts] = useState([]);
    const [users, setUsers] = useState([]);
    const [loading, setLoading] = useState(true);
    const [search, setSearch] = useState('');
    const [isModalOpen, setIsModalOpen] = useState(false);
    const [editingAccount, setEditingAccount] = useState(null);
    const [formData, setFormData] = useState({ name: '', type: 'expense', user_id: '' });
    const [submitting, setSubmitting] = useState(false);

    // Ledger State
    const [selectedAccount, setSelectedAccount] = useState(null);
    const [ledgerItems, setLedgerItems] = useState([]);
    const [openingBalance, setOpeningBalance] = useState(0);
    const [loadingLedger, setLoadingLedger] = useState(false);
    const [isLedgerModalOpen, setIsLedgerModalOpen] = useState(false);
    const [ledgerFromDate, setLedgerFromDate] = useState('');
    const [ledgerToDate, setLedgerToDate] = useState('');
    const [lightboxImage, setLightboxImage] = useState(null);

    useEffect(() => {
        fetchInitialData();
    }, [siteChangeCounter]);

    const fetchInitialData = async () => {
        try {
            const accountsRes = await api.post('/accounts/accounts.php', new URLSearchParams({ action: 'fetch' }));
            const usersRes = await api.post('/users/users.php', new URLSearchParams({ action: 'fetch' }));

            if (accountsRes.data.status) setAccounts(accountsRes.data.data);
            if (usersRes.data.status) setUsers(usersRes.data.data);
        } catch (err) {
            console.error(err);
            toast.error("Failed to load accounts");
        } finally {
            setLoading(false);
        }
    };

    const fetchLedger = async (account, fDate = ledgerFromDate, tDate = ledgerToDate) => {
        if (!account && !selectedAccount) return;
        const targetAccount = account || selectedAccount;

        setSelectedAccount(targetAccount);
        setIsLedgerModalOpen(true);
        setLoadingLedger(true);
        try {
            const params = new URLSearchParams({
                action: 'ledger',
                account_id: targetAccount.id
            });
            if (fDate) params.append('from_date', fDate);
            if (tDate) params.append('to_date', tDate);

            const res = await api.post('/transactions/transaction.php', params);
            if (res.data.status) {
                setLedgerItems(res.data.data);
                setOpeningBalance(res.data.opening_balance || 0);
            }
        } catch (err) {
            console.error(err);
            toast.error("Failed to load ledger");
        } finally {
            setLoadingLedger(false);
        }
    };

    const handleResetLedgerFilters = () => {
        setLedgerFromDate('');
        setLedgerToDate('');
        fetchLedger(selectedAccount, '', '');
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        setSubmitting(true);
        try {
            const action = editingAccount ? 'update' : 'create';
            const params = new URLSearchParams({
                action,
                name: formData.name,
                type: formData.type,
            });
            if (formData.user_id) params.append('user_id', formData.user_id);
            if (editingAccount) params.append('id', editingAccount.id);

            const res = await api.post('/accounts/accounts.php', params);
            if (res.data.status) {
                toast.success(res.data.message || 'Account saved successfully');
                fetchInitialData();
                closeModal();
            } else {
                toast.error(res.data.message || 'Failed to save account');
            }
        } catch (err) {
            console.error(err);
            toast.error("An error occurred while saving account");
        } finally {
            setSubmitting(false);
        }
    };

    const handleDelete = async (id) => {
        if (!window.confirm('Are you sure you want to delete this account?')) return;
        try {
            const res = await api.post('/accounts/accounts.php', new URLSearchParams({ action: 'delete', id }));
            if (res.data.status) {
                toast.success(res.data.message || 'Account deleted successfully');
                fetchInitialData();
            } else {
                toast.error(res.data.message || 'Failed to delete account');
            }
        } catch (err) {
            console.error(err);
            toast.error("An error occurred while deleting account");
        }
    };

    const openModal = (account = null) => {
        if (account) {
            setEditingAccount(account);
            setFormData({
                name: account.name,
                type: account.type,
                user_id: account.user_id || ''
            });
        } else {
            setEditingAccount(null);
            setFormData({ name: '', type: 'expense', user_id: '' });
        }
        setIsModalOpen(true);
    };

    const closeModal = () => {
        setIsModalOpen(false);
        setEditingAccount(null);
        setFormData({ name: '', type: 'expense', user_id: '' });
    };

    const filteredAccounts = accounts.filter(a =>
        a.name.toLowerCase().includes(search.toLowerCase()) ||
        a.type.toLowerCase().includes(search.toLowerCase())
    );

    // Calculate running balance for ledger
    let currentBalance = parseFloat(openingBalance);
    const itemsWithBalance = ledgerItems.map(item => {
        if (item.entry_type === 'credit') {
            currentBalance += parseFloat(item.amount);
        } else {
            currentBalance -= parseFloat(item.amount);
        }
        return { ...item, running_balance: currentBalance };
    });

    // Create a display-friendly reversed array for the table
    const displayItems = [...itemsWithBalance].reverse();

    return (
        <div className="space-y-6">
            <div className="flex items-center justify-between">
                <div>
                    <h1 className="text-2xl font-bold text-slate-900 leading-tight">Accounts</h1>
                    <p className="text-sm text-slate-500">Manage site finances and ledgers</p>
                </div>
                {user && (
                    <button
                        onClick={() => openModal()}
                        className="flex items-center space-x-2 bg-slate-900 hover:bg-black text-white px-4 py-2 rounded text-sm transition-colors"
                    >
                        <Plus className="w-4 h-4" />
                        <span className="font-bold uppercase tracking-wider">Add Account</span>
                    </button>
                )}
            </div>

            <div className="bg-white p-4 rounded border border-slate-200 shadow-sm">
                <div className="relative max-w-sm">
                    <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                    <input
                        type="text"
                        placeholder="Search accounts..."
                        value={search}
                        onChange={(e) => setSearch(e.target.value)}
                        className="w-full pl-9 pr-4 py-2 bg-slate-50 border border-slate-200 rounded text-sm outline-none focus:border-slate-400 transition-colors"
                    />
                </div>
            </div>

            <div className="flex flex-col gap-3">
                {loading ? (
                    <div className="col-span-full py-12 text-center text-slate-400">
                        <Loader2 className="w-8 h-8 animate-spin mx-auto mb-2 text-slate-900" />
                        <p className="text-xs font-bold uppercase tracking-tighter">Syncing Fin-Data...</p>
                    </div>
                ) : filteredAccounts.length === 0 ? (
                    <div className="col-span-full py-12 bg-white rounded border border-dashed border-slate-200 text-center">
                        <p className="text-sm text-slate-400">No account ledgers found.</p>
                    </div>
                ) : (
                    filteredAccounts.map((account) => {
                        const typeInfo = accountTypes.find(t => t.value === account.type) || accountTypes[0];
                        return (
                            <div key={account.id} className="bg-white p-4 rounded border border-slate-200 shadow-sm hover:border-slate-400 transition-colors group flex flex-col md:flex-row md:items-center justify-between gap-4">
                                <div className="flex items-center gap-4 flex-1">
                                    <div className={`w-10 h-10 rounded flex-shrink-0 ${typeInfo.bg} flex items-center justify-center ${typeInfo.color} border border-slate-100`}>
                                        <typeInfo.icon className="w-5 h-5" />
                                    </div>
                                    <div className="flex-1 min-w-[150px]">
                                        <h3 className="text-sm font-bold text-slate-900 truncate" title={account.name}>{account.name}</h3>
                                        <div className="flex gap-2 items-center mt-1">
                                            <span className={cn("text-[10px] font-bold px-1.5 py-0.5 rounded border uppercase tracking-tighter", typeInfo.bg, typeInfo.color, "border-slate-100")}>
                                                {typeInfo.label}
                                            </span>
                                            {account.user_name && (
                                                <span className="text-[10px] text-slate-500 font-bold uppercase px-1.5 py-0.5 rounded bg-slate-50 border border-slate-100">
                                                    {account.user_name}
                                                </span>
                                            )}
                                        </div>
                                    </div>
                                    <div className="hidden sm:block flex-1 max-w-[150px] text-right md:text-left">
                                        <p className="text-slate-400 text-[10px] font-bold uppercase tracking-widest">Balance</p>
                                        <p className={cn(
                                            "text-sm font-black flex items-center justify-end md:justify-start",
                                            parseFloat(account.balance || 0) >= 0 ? "text-emerald-600" : "text-rose-600"
                                        )}>
                                            <IndianRupee className="w-3 h-3 mr-0.5" />
                                            {parseFloat(account.balance || 0).toLocaleString()}
                                        </p>
                                    </div>
                                </div>

                                <div className="flex items-center justify-between md:justify-end gap-3 pt-3 md:pt-0 border-t border-slate-100 md:border-0">
                                    <div className="sm:hidden">
                                        <p className={cn(
                                            "text-sm font-black flex items-center",
                                            parseFloat(account.balance || 0) >= 0 ? "text-emerald-600" : "text-rose-600"
                                        )}>
                                            <IndianRupee className="w-3 h-3 mr-0.5" />
                                            {parseFloat(account.balance || 0).toLocaleString()}
                                        </p>
                                    </div>
                                    <div className="flex items-center gap-2">
                                        {user?.role === 'super_admin' && (
                                            <div className="flex items-center border border-slate-100 rounded">
                                                <button onClick={() => openModal(account)} className="p-1.5 hover:bg-slate-100 text-slate-400 hover:text-slate-900 transition-colors" title="Edit">
                                                    <Edit2 className="w-4 h-4" />
                                                </button>
                                                <div className="w-[1px] h-4 bg-slate-100"></div>
                                                <button onClick={() => handleDelete(account.id)} className="p-1.5 hover:bg-rose-50 text-slate-400 hover:text-rose-600 transition-colors" title="Delete">
                                                    <Trash2 className="w-4 h-4" />
                                                </button>
                                            </div>
                                        )}
                                        <button
                                            onClick={() => fetchLedger(account)}
                                            className="flex items-center space-x-1.5 text-xs font-bold text-slate-900 bg-slate-100 hover:bg-slate-900 hover:text-white px-3 py-1.5 rounded uppercase tracking-tighter transition-all"
                                        >
                                            <HistoryIcon className="w-4 h-4" />
                                            <span>Ledger</span>
                                        </button>
                                    </div>
                                </div>
                            </div>
                        );
                    })
                )}
            </div>

            {/* Account Form Modal */}
            {isModalOpen && (
                <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
                    <div className="absolute inset-0 bg-slate-900/10 backdrop-blur-[1px]" onClick={closeModal} />
                    <div className="relative bg-white rounded border border-slate-200 shadow-xl w-full max-w-sm overflow-hidden animate-in fade-in zoom-in duration-150">
                        <div className="px-5 py-4 bg-slate-50 border-b border-slate-100 flex items-center justify-between">
                            <h3 className="text-sm font-bold text-slate-900 uppercase tracking-widest">
                                {editingAccount ? 'Modify Account' : 'New Financial Ledger'}
                            </h3>
                            <button onClick={closeModal} className="p-1 hover:bg-slate-200 rounded transition-colors">
                                <X className="w-5 h-5 text-slate-400" />
                            </button>
                        </div>

                        <form onSubmit={handleSubmit} className="p-5 space-y-5">
                            <div className="space-y-1.5">
                                <label className="text-xs font-bold text-slate-500 uppercase tracking-wider ml-0.5">Account Name</label>
                                <input
                                    type="text"
                                    required
                                    value={formData.name}
                                    onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded text-sm outline-none focus:border-slate-900 transition-all font-medium"
                                    placeholder="e.g. Site Petty Cash"
                                />
                            </div>

                            <div className="space-y-2">
                                <label className="text-xs font-bold text-slate-500 uppercase tracking-wider ml-0.5">Account Type</label>
                                <div className="grid grid-cols-3 gap-2">
                                    {accountTypes.map((type) => (
                                        <button
                                            key={type.value}
                                            type="button"
                                            onClick={() => setFormData({ ...formData, type: type.value })}
                                            className={cn(
                                                "flex flex-col items-center justify-center p-2.5 rounded border transition-all",
                                                formData.type === type.value
                                                    ? `bg-white border-slate-900 shadow-sm ${type.color}`
                                                    : "bg-slate-50 border-slate-100 text-slate-400 hover:border-slate-200"
                                            )}
                                        >
                                            <type.icon className="w-5 h-5 mb-1.5" />
                                            <span className="text-xs font-bold uppercase tracking-tighter">{type.label}</span>
                                        </button>
                                    ))}
                                </div>
                            </div>

                            {formData.type === 'user' && (
                                <div className="space-y-1.5 animate-in slide-in-from-top-1 duration-200">
                                    <label className="text-xs font-bold text-amber-600 uppercase tracking-wider ml-0.5 flex items-center">
                                        <AlertCircle className="w-4 h-4 mr-1.5" />
                                        Owner Identity
                                    </label>
                                    <select
                                        required
                                        value={formData.user_id}
                                        onChange={(e) => setFormData({ ...formData, user_id: e.target.value })}
                                        className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded text-sm outline-none focus:border-slate-900 transition-all"
                                    >
                                        <option value="">Select a user</option>
                                        {users.map(user => (
                                            <option key={user.id} value={user.id}>{user.name}</option>
                                        ))}
                                    </select>
                                </div>
                            )}

                            <div className="flex gap-3 pt-3">
                                <button type="button" onClick={closeModal} className="flex-1 px-4 py-2.5 border border-slate-200 text-slate-500 font-bold rounded text-xs uppercase hover:bg-slate-50 transition-all">
                                    Cancel
                                </button>
                                <button
                                    type="submit"
                                    disabled={submitting}
                                    className="flex-1 px-4 py-2.5 bg-slate-900 text-white font-bold rounded text-xs uppercase hover:bg-black transition-all disabled:opacity-50 flex items-center justify-center"
                                >
                                    {submitting ? <Loader2 className="w-4 h-4 animate-spin" /> : editingAccount ? 'Update Ledger' : 'Create Ledger'}
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            )}

            {/* Ledger View Modal */}
            {isLedgerModalOpen && (
                <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
                    <div className="absolute inset-0 bg-slate-900/20 backdrop-blur-sm" onClick={() => setIsLedgerModalOpen(false)} />
                    <div className="relative bg-white rounded border border-slate-200 shadow-2xl w-full max-w-4xl overflow-hidden animate-in fade-in zoom-in duration-200 flex flex-col max-h-[90vh]">
                        <div className="px-5 py-4 border-b border-slate-100 flex flex-col md:flex-row md:items-center justify-between bg-slate-50 gap-4">
                            <div className="flex items-center space-x-3">
                                <div className="w-10 h-10 rounded bg-slate-900 text-white flex items-center justify-center">
                                    <HistoryIcon className="w-5 h-5" />
                                </div>
                                <div>
                                    <h3 className="text-sm font-bold text-slate-900 uppercase tracking-widest leading-none mb-1">Passbook: {selectedAccount?.name}</h3>
                                    <p className="text-xs text-slate-500 font-bold uppercase tracking-tight">Financial movement history</p>
                                </div>
                            </div>

                            <div className="flex items-center space-x-2">
                                <div className="flex items-center space-x-1.5">
                                    <span className="text-xs font-bold text-slate-400 uppercase">From</span>
                                    <input
                                        type="date"
                                        value={ledgerFromDate}
                                        onChange={(e) => setLedgerFromDate(e.target.value)}
                                        className="px-3 py-1.5 bg-white border border-slate-200 rounded text-xs outline-none"
                                    />
                                </div>
                                <div className="flex items-center space-x-1.5">
                                    <span className="text-xs font-bold text-slate-400 uppercase">To</span>
                                    <input
                                        type="date"
                                        value={ledgerToDate}
                                        onChange={(e) => setLedgerToDate(e.target.value)}
                                        className="px-3 py-1.5 bg-white border border-slate-200 rounded text-xs outline-none"
                                    />
                                </div>
                                <button
                                    onClick={() => fetchLedger()}
                                    className="p-2 bg-slate-900 text-white rounded hover:bg-black"
                                >
                                    <Filter className="w-4 h-4" />
                                </button>
                                <button
                                    onClick={handleResetLedgerFilters}
                                    className="p-2 bg-white border border-slate-200 text-slate-400 rounded hover:bg-slate-50"
                                >
                                    <RotateCcw className="w-4 h-4" />
                                </button>
                                <button
                                    onClick={() => {
                                        if (itemsWithBalance.length === 0) {
                                            toast.error("No ledger items to export");
                                            return;
                                        }
                                        const headers = ['Date', 'Narration', 'Debit', 'Credit', 'Balance'];
                                        let csvContent = headers.join(',') + '\n';
                                        
                                        displayItems.forEach(item => {
                                            const dt = new Date(item.created_at).toLocaleString();
                                            const narration = item.narration ? item.narration.replace(/"/g, '""') : '';
                                            const d= item.entry_type === 'debit' ? parseFloat(item.amount).toFixed(2) : '0.00';
                                            const c= item.entry_type === 'credit' ? parseFloat(item.amount).toFixed(2) : '0.00';
                                            const b= item.running_balance.toFixed(2);
                                            
                                            const row = [`"${dt}"`, `"${narration}"`, d, c, b];
                                            csvContent += row.join(',') + '\n';
                                        });
                                        const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
                                        const link = document.createElement('a');
                                        const url = URL.createObjectURL(blob);
                                        link.setAttribute('href', url);
                                        link.setAttribute('download', `Ledger_${selectedAccount?.name.replace(/\s+/g, '_')}.csv`);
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
                                <div className="w-px h-5 bg-slate-200 mx-1 hidden md:block" />
                                <button onClick={() => setIsLedgerModalOpen(false)} className="p-1 hover:bg-slate-200 rounded transition-colors text-slate-400">
                                    <X className="w-5 h-5" />
                                </button>
                            </div>
                        </div>

                        <div className="flex-1 overflow-x-auto">
                            <table className="w-full text-left border-collapse min-w-[600px]">
                                <thead className="sticky top-0 bg-slate-50 z-10">
                                    <tr className="border-b border-slate-100">
                                        <th className="px-5 py-4 text-xs font-bold text-slate-400 uppercase tracking-widest whitespace-nowrap">Date & Time</th>
                                        <th className="px-5 py-4 text-xs font-bold text-slate-400 uppercase tracking-widest">Narration</th>
                                        <th className="px-5 py-4 text-xs font-bold text-slate-400 uppercase tracking-widest text-center">Bill</th>
                                        <th className="px-5 py-4 text-xs font-bold text-slate-400 uppercase tracking-widest text-right">Debit (-)</th>
                                        <th className="px-5 py-4 text-xs font-bold text-slate-400 uppercase tracking-widest text-right">Credit (+)</th>
                                        <th className="px-5 py-4 text-xs font-bold text-slate-400 uppercase tracking-widest text-right">Balance</th>
                                    </tr>
                                </thead>
                                <tbody className="divide-y divide-slate-50">
                                    {loadingLedger ? (
                                        <tr>
                                            <td colSpan="5" className="px-5 py-12 text-center text-slate-400">
                                                <Loader2 className="w-6 h-6 animate-spin mx-auto mb-2 text-slate-900" />
                                                <span className="text-xs font-bold uppercase tracking-tighter">Fetching Transactions...</span>
                                            </td>
                                        </tr>
                                    ) : itemsWithBalance.length === 0 ? (
                                        <tr>
                                            <td colSpan="5" className="px-5 py-12 text-center text-slate-400 text-sm italic">
                                                No historical movements found for this account.
                                            </td>
                                        </tr>
                                    ) : (
                                        <>
                                            {displayItems.map((item, idx) => (
                                                <tr key={item.id} className="hover:bg-slate-50/50 transition-colors">
                                                    <td className="px-5 py-4">
                                                        <div className="flex flex-col">
                                                            <span className="font-bold text-slate-800 text-sm leading-tight">{new Date(item.created_at).toLocaleDateString()}</span>
                                                            <span className="text-xs text-slate-400 font-bold uppercase tracking-tight">{new Date(item.created_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', hour12: true })}</span>
                                                        </div>
                                                    </td>
                                                    <td className="px-5 py-4">
                                                        <div className="text-slate-600 text-sm font-medium whitespace-normal" title={item.narration}>
                                                            {item.narration || 'Regular transfer'}
                                                        </div>
                                                    </td>
                                                    <td className="px-5 py-4 text-center">
                                                        {item.bill_url ? (
                                                            <button
                                                                onClick={() => setLightboxImage(`${import.meta.env.VITE_API_URL.replace('/api', '')}/${item.bill_url}`)}
                                                                className="p-1.5 bg-slate-100 hover:bg-slate-200 text-slate-600 rounded-full transition-colors"
                                                                title="View Bill"
                                                            >
                                                                <FileText className="w-3.5 h-3.5" />
                                                            </button>
                                                        ) : (
                                                            <span className="text-slate-300">-</span>
                                                        )}
                                                    </td>
                                                    <td className="px-5 py-4 text-right">
                                                        {item.entry_type === 'debit' ? (
                                                            <span className="inline-flex items-center text-rose-600 font-black text-sm">
                                                                <span className="mr-0.5">-</span>
                                                                <ArrowUpRight className="w-3.5 h-3.5 mr-0.5" />
                                                                {parseFloat(item.amount).toLocaleString()}
                                                            </span>
                                                        ) : '-'}
                                                    </td>
                                                    <td className="px-5 py-4 text-right">
                                                        {item.entry_type === 'credit' ? (
                                                            <span className="inline-flex items-center text-emerald-600 font-black text-sm">
                                                                <span className="mr-0.5">+</span>
                                                                <ArrowDownLeft className="w-3.5 h-3.5 mr-0.5" />
                                                                {parseFloat(item.amount).toLocaleString()}
                                                            </span>
                                                        ) : '-'}
                                                    </td>
                                                    <td className="px-5 py-4 text-right">
                                                        <div className="bg-slate-100/50 px-2.5 py-1 rounded inline-block">
                                                            <span className="font-black text-slate-900 text-sm">
                                                                {item.running_balance.toLocaleString()}
                                                            </span>
                                                        </div>
                                                    </td>
                                                </tr>
                                            ))}
                                            {ledgerFromDate && (
                                                <tr className="bg-slate-50/50 border-t-2 border-slate-100">
                                                    <td className="px-5 py-4 text-xs font-bold text-slate-400 uppercase">Opening</td>
                                                    <td className="px-5 py-4 text-xs text-slate-400 italic">Balance as of {new Date(ledgerFromDate).toLocaleDateString()}</td>
                                                    <td colSpan="2"></td>
                                                    <td className="px-5 py-4 text-right">
                                                        <span className="font-bold text-slate-500 text-sm">
                                                            {openingBalance.toLocaleString()}
                                                        </span>
                                                    </td>
                                                </tr>
                                            )}
                                        </>
                                    )}
                                </tbody>
                            </table>
                        </div>

                        <div className="px-5 py-4 bg-slate-900 border-t border-slate-200 flex items-center justify-between">
                            <span className="text-xs font-bold text-slate-400 uppercase tracking-widest">Final Closing Aggregate</span>
                            <div className="flex items-center space-x-2 text-white">
                                <IndianRupee className="w-4 h-4 text-amber-400" />
                                <span className="text-xl font-black tracking-tight">
                                    {parseFloat(selectedAccount?.balance || 0).toLocaleString()}
                                </span>
                            </div>
                        </div>
                    </div>
                </div>
            )}

            {/* Lightbox Modal */}
            {lightboxImage && (
                <div
                    className="fixed inset-0 bg-black/99 z-[60] flex items-center justify-center p-4 animate-in fade-in duration-200"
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

export default Accounts;
