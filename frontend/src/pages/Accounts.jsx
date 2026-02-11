import { useState, useEffect } from 'react';
import { Plus, Edit2, Trash2, Search, Wallet, Landmark, CreditCard, TrendingUp, TrendingDown, User, Loader2, X, AlertCircle, IndianRupee, History, ArrowDownLeft, ArrowUpRight, Filter, RotateCcw } from 'lucide-react';
import api from '../api/axios';
import { cn } from '../utils/cn';

const accountTypes = [
    { value: 'cash', label: 'Cash', icon: Wallet, color: 'text-amber-600', bg: 'bg-amber-50' },
    { value: 'bank', label: 'Bank', icon: Landmark, color: 'text-blue-600', bg: 'bg-blue-50' },
    { value: 'upi', label: 'UPI', icon: CreditCard, color: 'text-indigo-600', bg: 'bg-indigo-50' },
    { value: 'expense', label: 'Expense', icon: TrendingDown, color: 'text-rose-600', bg: 'bg-rose-50' },
    { value: 'income', label: 'Income', icon: TrendingUp, color: 'text-emerald-600', bg: 'bg-emerald-50' },
    { value: 'user', label: 'User Wallet', icon: User, color: 'text-slate-600', bg: 'bg-slate-50' },
];

import { toast } from 'react-hot-toast';

const Accounts = () => {
    const [accounts, setAccounts] = useState([]);
    const [users, setUsers] = useState([]);
    const [loading, setLoading] = useState(true);
    const [search, setSearch] = useState('');
    const [isModalOpen, setIsModalOpen] = useState(false);
    const [editingAccount, setEditingAccount] = useState(null);
    const [formData, setFormData] = useState({ name: '', type: 'cash', user_id: '' });
    const [submitting, setSubmitting] = useState(false);

    // Ledger State
    const [selectedAccount, setSelectedAccount] = useState(null);
    const [ledgerItems, setLedgerItems] = useState([]);
    const [openingBalance, setOpeningBalance] = useState(0);
    const [loadingLedger, setLoadingLedger] = useState(false);
    const [isLedgerModalOpen, setIsLedgerModalOpen] = useState(false);
    const [ledgerFromDate, setLedgerFromDate] = useState('');
    const [ledgerToDate, setLedgerToDate] = useState('');

    useEffect(() => {
        fetchInitialData();
    }, []);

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
            setFormData({ name: '', type: 'cash', user_id: '' });
        }
        setIsModalOpen(true);
    };

    const closeModal = () => {
        setIsModalOpen(false);
        setEditingAccount(null);
        setFormData({ name: '', type: 'cash', user_id: '' });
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
        <div className="space-y-4">
            <div className="flex items-center justify-between">
                <div>
                    <h1 className="text-lg font-bold text-slate-900 leading-tight">Accounts</h1>
                    <p className="text-[11px] text-slate-500">Manage site finances and ledgers</p>
                </div>
                <button
                    onClick={() => openModal()}
                    className="flex items-center space-x-1.5 bg-slate-900 hover:bg-black text-white px-3 py-1.5 rounded text-xs transition-colors"
                >
                    <Plus className="w-3.5 h-3.5" />
                    <span className="font-bold uppercase tracking-wider">Add Account</span>
                </button>
            </div>

            <div className="bg-white p-3 rounded border border-slate-200 shadow-sm">
                <div className="relative max-w-xs">
                    <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-slate-400" />
                    <input
                        type="text"
                        placeholder="Search accounts..."
                        value={search}
                        onChange={(e) => setSearch(e.target.value)}
                        className="w-full pl-8 pr-3 py-1.5 bg-slate-50 border border-slate-200 rounded text-xs outline-none focus:border-slate-400 transition-colors"
                    />
                </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
                {loading ? (
                    <div className="col-span-full py-12 text-center text-slate-400">
                        <Loader2 className="w-6 h-6 animate-spin mx-auto mb-2 text-slate-900" />
                        <p className="text-[10px] font-bold uppercase tracking-tighter">Syncing Fin-Data...</p>
                    </div>
                ) : filteredAccounts.length === 0 ? (
                    <div className="col-span-full py-12 bg-white rounded border border-dashed border-slate-200 text-center">
                        <p className="text-xs text-slate-400">No account ledgers found.</p>
                    </div>
                ) : (
                    filteredAccounts.map((account) => {
                        const typeInfo = accountTypes.find(t => t.value === account.type) || accountTypes[0];
                        return (
                            <div key={account.id} className="bg-white p-4 rounded border border-slate-200 shadow-sm hover:border-slate-400 transition-colors group">
                                <div className="flex justify-between items-start mb-4">
                                    <div className={`w-8 h-8 rounded ${typeInfo.bg} flex items-center justify-center ${typeInfo.color} border border-slate-100`}>
                                        <typeInfo.icon className="w-4 h-4" />
                                    </div>
                                    <div className="flex items-center space-x-1">
                                        <button onClick={() => openModal(account)} className="p-1.5 hover:bg-slate-100 rounded text-slate-400 hover:text-slate-900 transition-colors">
                                            <Edit2 className="w-3.5 h-3.5" />
                                        </button>
                                        <button onClick={() => handleDelete(account.id)} className="p-1.5 hover:bg-rose-50 rounded text-slate-400 hover:text-rose-600 transition-colors">
                                            <Trash2 className="w-3.5 h-3.5" />
                                        </button>
                                    </div>
                                </div>

                                <div>
                                    <h3 className="text-sm font-bold text-slate-900 mb-1 truncate">{account.name}</h3>
                                    <div className="flex flex-wrap gap-1.5">
                                        <span className={cn("text-[9px] font-bold px-1.5 py-0.5 rounded border uppercase tracking-tighter", typeInfo.bg, typeInfo.color, "border-slate-100")}>
                                            {typeInfo.label}
                                        </span>
                                        {account.user_name && (
                                            <span className="text-[9px] text-slate-500 font-bold uppercase px-1.5 py-0.5 rounded bg-slate-50 border border-slate-100">
                                                {account.user_name}
                                            </span>
                                        )}
                                    </div>
                                </div>

                                <div className="mt-4 pt-4 border-t border-slate-100 flex justify-between items-end">
                                    <div>
                                        <p className="text-slate-400 text-[9px] font-bold uppercase tracking-widest">Balance</p>
                                        <p className={cn(
                                            "text-base font-black flex items-center",
                                            parseFloat(account.balance || 0) >= 0 ? "text-emerald-600" : "text-rose-600"
                                        )}>
                                            <IndianRupee className="w-3 h-3 mr-0.5" />
                                            {parseFloat(account.balance || 0).toLocaleString()}
                                        </p>
                                    </div>
                                    <button
                                        onClick={() => fetchLedger(account)}
                                        className="flex items-center space-x-1.5 text-[10px] font-bold text-slate-900 bg-slate-100 hover:bg-slate-900 hover:text-white px-2.5 py-1.5 rounded uppercase tracking-tighter transition-all"
                                    >
                                        <History className="w-3 h-3" />
                                        <span>Ledger</span>
                                    </button>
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
                        <div className="px-4 py-3 bg-slate-50 border-b border-slate-100 flex items-center justify-between">
                            <h3 className="text-xs font-bold text-slate-900 uppercase tracking-widest">
                                {editingAccount ? 'Modify Account' : 'New Financial Ledger'}
                            </h3>
                            <button onClick={closeModal} className="p-1 hover:bg-slate-200 rounded transition-colors">
                                <X className="w-4 h-4 text-slate-400" />
                            </button>
                        </div>

                        <form onSubmit={handleSubmit} className="p-4 space-y-4">
                            <div className="space-y-1">
                                <label className="text-[10px] font-bold text-slate-500 uppercase tracking-wider ml-0.5">Account Name</label>
                                <input
                                    type="text"
                                    required
                                    value={formData.name}
                                    onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                                    className="w-full px-3 py-1.5 bg-slate-50 border border-slate-200 rounded text-xs outline-none focus:border-slate-900 transition-all font-medium"
                                    placeholder="e.g. Site Petty Cash"
                                />
                            </div>

                            <div className="space-y-2">
                                <label className="text-[10px] font-bold text-slate-500 uppercase tracking-wider ml-0.5">Account Type</label>
                                <div className="grid grid-cols-3 gap-2">
                                    {accountTypes.map((type) => (
                                        <button
                                            key={type.value}
                                            type="button"
                                            onClick={() => setFormData({ ...formData, type: type.value })}
                                            className={cn(
                                                "flex flex-col items-center justify-center p-2 rounded border transition-all",
                                                formData.type === type.value
                                                    ? `bg-white border-slate-900 shadow-sm ${type.color}`
                                                    : "bg-slate-50 border-slate-100 text-slate-400 hover:border-slate-200"
                                            )}
                                        >
                                            <type.icon className="w-4 h-4 mb-1" />
                                            <span className="text-[9px] font-bold uppercase tracking-tighter">{type.label}</span>
                                        </button>
                                    ))}
                                </div>
                            </div>

                            {formData.type === 'user' && (
                                <div className="space-y-1 animate-in slide-in-from-top-1 duration-200">
                                    <label className="text-[10px] font-bold text-amber-600 uppercase tracking-wider ml-0.5 flex items-center">
                                        <AlertCircle className="w-3 h-3 mr-1" />
                                        Owner Identity
                                    </label>
                                    <select
                                        required
                                        value={formData.user_id}
                                        onChange={(e) => setFormData({ ...formData, user_id: e.target.value })}
                                        className="w-full px-3 py-1.5 bg-slate-50 border border-slate-200 rounded text-xs outline-none focus:border-slate-900 transition-all"
                                    >
                                        <option value="">Select a user</option>
                                        {users.map(user => (
                                            <option key={user.id} value={user.id}>{user.name}</option>
                                        ))}
                                    </select>
                                </div>
                            )}

                            <div className="flex gap-2 pt-2">
                                <button type="button" onClick={closeModal} className="flex-1 px-4 py-2 border border-slate-200 text-slate-500 font-bold rounded text-[10px] uppercase hover:bg-slate-50 transition-all">
                                    Cancel
                                </button>
                                <button
                                    type="submit"
                                    disabled={submitting}
                                    className="flex-1 px-4 py-2 bg-slate-900 text-white font-bold rounded text-[10px] uppercase hover:bg-black transition-all disabled:opacity-50 flex items-center justify-center"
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
                        <div className="px-4 py-3 border-b border-slate-100 flex flex-col md:flex-row md:items-center justify-between bg-slate-50 gap-4">
                            <div className="flex items-center space-x-3">
                                <div className="w-8 h-8 rounded bg-slate-900 text-white flex items-center justify-center">
                                    <History className="w-4 h-4" />
                                </div>
                                <div>
                                    <h3 className="text-xs font-bold text-slate-900 uppercase tracking-widest leading-none mb-1">Passbook: {selectedAccount?.name}</h3>
                                    <p className="text-[9px] text-slate-500 font-bold uppercase tracking-tight">Financial movement history</p>
                                </div>
                            </div>

                            <div className="flex items-center space-x-2">
                                <div className="flex items-center space-x-1">
                                    <span className="text-[9px] font-bold text-slate-400 uppercase">From</span>
                                    <input
                                        type="date"
                                        value={ledgerFromDate}
                                        onChange={(e) => setLedgerFromDate(e.target.value)}
                                        className="px-2 py-1 bg-white border border-slate-200 rounded text-[10px] outline-none"
                                    />
                                </div>
                                <div className="flex items-center space-x-1">
                                    <span className="text-[9px] font-bold text-slate-400 uppercase">To</span>
                                    <input
                                        type="date"
                                        value={ledgerToDate}
                                        onChange={(e) => setLedgerToDate(e.target.value)}
                                        className="px-2 py-1 bg-white border border-slate-200 rounded text-[10px] outline-none"
                                    />
                                </div>
                                <button
                                    onClick={() => fetchLedger()}
                                    className="p-1.5 bg-slate-900 text-white rounded hover:bg-black"
                                >
                                    <Filter className="w-3.5 h-3.5" />
                                </button>
                                <button
                                    onClick={handleResetLedgerFilters}
                                    className="p-1.5 bg-white border border-slate-200 text-slate-400 rounded hover:bg-slate-50"
                                >
                                    <RotateCcw className="w-3.5 h-3.5" />
                                </button>
                                <div className="w-px h-4 bg-slate-200 mx-1 hidden md:block" />
                                <button onClick={() => setIsLedgerModalOpen(false)} className="p-1 hover:bg-slate-200 rounded transition-colors text-slate-400">
                                    <X className="w-4 h-4" />
                                </button>
                            </div>
                        </div>

                        <div className="flex-1 overflow-x-auto">
                            <table className="w-full text-left border-collapse min-w-[600px]">
                                <thead className="sticky top-0 bg-slate-50 z-10">
                                    <tr className="border-b border-slate-100">
                                        <th className="px-4 py-3 text-[10px] font-bold text-slate-400 uppercase tracking-widest whitespace-nowrap">Date & Time</th>
                                        <th className="px-4 py-3 text-[10px] font-bold text-slate-400 uppercase tracking-widest">Narration</th>
                                        <th className="px-4 py-3 text-[10px] font-bold text-slate-400 uppercase tracking-widest text-right">Debit (-)</th>
                                        <th className="px-4 py-3 text-[10px] font-bold text-slate-400 uppercase tracking-widest text-right">Credit (+)</th>
                                        <th className="px-4 py-3 text-[10px] font-bold text-slate-400 uppercase tracking-widest text-right">Balance</th>
                                    </tr>
                                </thead>
                                <tbody className="divide-y divide-slate-50">
                                    {loadingLedger ? (
                                        <tr>
                                            <td colSpan="5" className="px-4 py-12 text-center text-slate-400">
                                                <Loader2 className="w-5 h-5 animate-spin mx-auto mb-2 text-slate-900" />
                                                <span className="text-[10px] font-bold uppercase tracking-tighter">Fetching Transactions...</span>
                                            </td>
                                        </tr>
                                    ) : itemsWithBalance.length === 0 ? (
                                        <tr>
                                            <td colSpan="5" className="px-4 py-12 text-center text-slate-400 text-xs italic">
                                                No historical movements found for this account.
                                            </td>
                                        </tr>
                                    ) : (
                                        <>
                                            {displayItems.map((item, idx) => (
                                                <tr key={item.id} className="hover:bg-slate-50/50 transition-colors">
                                                    <td className="px-4 py-3">
                                                        <div className="flex flex-col">
                                                            <span className="font-bold text-slate-800 text-[11px] leading-tight">{new Date(item.created_at).toLocaleDateString()}</span>
                                                            <span className="text-[9px] text-slate-400 font-bold uppercase tracking-tight">{new Date(item.created_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</span>
                                                        </div>
                                                    </td>
                                                    <td className="px-4 py-3">
                                                        <div className="flex items-center text-slate-600 text-[11px] font-medium max-w-[200px] truncate" title={item.narration}>
                                                            {item.narration || 'Regular transfer'}
                                                        </div>
                                                    </td>
                                                    <td className="px-4 py-3 text-right">
                                                        {item.entry_type === 'debit' ? (
                                                            <span className="inline-flex items-center text-rose-600 font-black text-xs">
                                                                <ArrowUpRight className="w-2.5 h-2.5 mr-0.5" />
                                                                {parseFloat(item.amount).toLocaleString()}
                                                            </span>
                                                        ) : '-'}
                                                    </td>
                                                    <td className="px-4 py-3 text-right">
                                                        {item.entry_type === 'credit' ? (
                                                            <span className="inline-flex items-center text-emerald-600 font-black text-xs">
                                                                <ArrowDownLeft className="w-2.5 h-2.5 mr-0.5" />
                                                                {parseFloat(item.amount).toLocaleString()}
                                                            </span>
                                                        ) : '-'}
                                                    </td>
                                                    <td className="px-4 py-3 text-right">
                                                        <div className="bg-slate-100/50 px-2 py-1 rounded inline-block">
                                                            <span className="font-black text-slate-900 text-xs">
                                                                {item.running_balance.toLocaleString()}
                                                            </span>
                                                        </div>
                                                    </td>
                                                </tr>
                                            ))}
                                            {ledgerFromDate && (
                                                <tr className="bg-slate-50/50 border-t-2 border-slate-100">
                                                    <td className="px-4 py-3 text-[10px] font-bold text-slate-400 uppercase">Opening</td>
                                                    <td className="px-4 py-3 text-[10px] text-slate-400 italic">Balance as of {new Date(ledgerFromDate).toLocaleDateString()}</td>
                                                    <td colSpan="2"></td>
                                                    <td className="px-4 py-3 text-right">
                                                        <span className="font-bold text-slate-500 text-xs">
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

                        <div className="px-4 py-3 bg-slate-900 border-t border-slate-200 flex items-center justify-between">
                            <span className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">Final Closing Aggregate</span>
                            <div className="flex items-center space-x-1.5 text-white">
                                <IndianRupee className="w-3.5 h-3.5 text-amber-400" />
                                <span className="text-sm font-black tracking-tight">
                                    {parseFloat(selectedAccount?.balance || 0).toLocaleString()}
                                </span>
                            </div>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
};

export default Accounts;
