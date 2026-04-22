import { useState, useEffect, useRef } from 'react';
import { Plus, History as HistoryIcon, ArrowRightLeft, Search, Wallet, Landmark, CreditCard, Loader2, X, Calendar, MessageSquare, IndianRupee, Filter, RotateCcw, FileText, Camera, ImageIcon, Image as ImageIcon2, Trash2, Edit, Download, Columns } from 'lucide-react';
import api from '../api/axios';
import { cn } from '../utils/cn';
import { toast } from 'react-hot-toast';
import { useAuth } from '../context/AuthContext';
import Combobox from '../components/Combobox';

const Transactions = () => {
    const { siteChangeCounter, user } = useAuth();
    const [transactions, setTransactions] = useState([]);
    const [allAccounts, setAllAccounts] = useState([]);
    const [userAccounts, setUserAccounts] = useState([]);
    const [paymentModes, setPaymentModes] = useState([]);
    const [sites, setSites] = useState([]);
    const [loading, setLoading] = useState(true);
    const [search, setSearch] = useState('');
    const [isModalOpen, setIsModalOpen] = useState(false);
    const [submitting, setSubmitting] = useState(false);
    const [isEditing, setIsEditing] = useState(false);
    const [editingId, setEditingId] = useState(null);

    // Filters
    const [selectedSite, setSelectedSite] = useState('all');
    const [fromDate, setFromDate] = useState('');
    const [toDate, setToDate] = useState('');
    const [selectedAccount, setSelectedAccount] = useState('');
    const [filterFromAccount, setFilterFromAccount] = useState('');
    const [filterToAccount, setFilterToAccount] = useState('');

    const [formData, setFormData] = useState({
        site_id: '',
        from_account_id: '',
        to_account_id: '',
        amount: '',
        payment_mode_id: '',
        narration: '',
        transaction_date: '',
        bill: null
    });
    // Columns visibility state
    const [showColumnsMenu, setShowColumnsMenu] = useState(false);
    const [visibleColumns, setVisibleColumns] = useState({
        datetime: true,
        site: true,
        movement: true,
        mode: false,
        debit: true,
        credit: true,
        bill: false,
        narration: true,
        action: true
    });
    const columnsMenuRef = useRef(null);
    const columnOptions = [
        { key: 'datetime', label: 'Date & Time' },
        { key: 'site', label: 'Site (Admin)' },
        { key: 'movement', label: 'Movement' },
        { key: 'mode', label: 'Mode' },
        { key: 'debit', label: 'Debit (-)' },
        { key: 'credit', label: 'Credit (+)' },
        { key: 'bill', label: 'Bill' },
        { key: 'narration', label: 'Narration' },
        { key: 'action', label: 'Action' }
    ];
    
    const toggleColumn = (col) => {
        setVisibleColumns(prev => ({ ...prev, [col]: !prev[col] }));
    };

    const [lightboxImage, setLightboxImage] = useState(null);

    useEffect(() => {
        if (!showColumnsMenu) return;

        const handleOutsideClick = (event) => {
            if (columnsMenuRef.current && !columnsMenuRef.current.contains(event.target)) {
                setShowColumnsMenu(false);
            }
        };

        document.addEventListener('mousedown', handleOutsideClick);
        document.addEventListener('touchstart', handleOutsideClick);

        return () => {
            document.removeEventListener('mousedown', handleOutsideClick);
            document.removeEventListener('touchstart', handleOutsideClick);
        };
    }, [showColumnsMenu]);

    // Prevent flickering/double fetch
    const lastFetchParams = useRef({ siteId: null, selectedSite: 'all', accId: null, fDate: '', tDate: '', filterFrom: '', filterTo: '' });

    useEffect(() => {
        const loadSites = async () => {
            if (user?.role === 'admin' || user?.role === 'super_admin') {
                try {
                    const fd = new FormData();
                    fd.append('action', 'fetch');
                    const res = await api.post('/sites/site.php', fd);
                    if (res.data.status) {
                        setSites(res.data.data);
                    }
                } catch (err) {
                    console.error(err);
                }
            }
        };
        loadSites();
    }, [user?.role]);

    useEffect(() => {
        // Only run if params actually changed from what we last FETCHED
        const currentParams = JSON.stringify({
            siteId: siteChangeCounter,
            selectedSite,
            accId: selectedAccount,
            fDate: fromDate,
            tDate: toDate,
            filterFrom: filterFromAccount,
            filterTo: filterToAccount
        });
        const lastParams = JSON.stringify(lastFetchParams.current);

        if (currentParams !== lastParams) {
            fetchInitialData();
        }
    }, [siteChangeCounter, selectedSite, fromDate, toDate, selectedAccount, filterFromAccount, filterToAccount]);

    const fetchInitialData = async (fDate = fromDate, tDate = toDate, accId = selectedAccount, fAcc = filterFromAccount, tAcc = filterToAccount, sSite = selectedSite) => {
        // Update ref immediately to "lock" this fetch
        lastFetchParams.current = {
            siteId: siteChangeCounter,
            selectedSite: sSite,
            accId,
            fDate,
            tDate,
            filterFrom: fAcc,
            filterTo: tAcc
        };

        setLoading(true);
        try {
            const transParams = new URLSearchParams({ action: 'fetch' });
            if (fDate) transParams.append('from_date', fDate);
            if (tDate) transParams.append('to_date', tDate);
            if (accId) transParams.append('account_id', accId);
            if (fAcc) transParams.append('from_account_filter', fAcc);
            if (tAcc) transParams.append('to_account_filter', tAcc);
            if (sSite && sSite !== 'all') transParams.append('site_id', sSite);

            const accParams = new URLSearchParams({ action: 'fetch' });
            accParams.append('site_id', sSite || 'all');

            const allAccParams = new URLSearchParams({ action: 'fetch_list' });
            allAccParams.append('site_id', sSite || 'all');

            const promises = [
                api.post('/transactions/transaction.php', transParams),
                api.post('/accounts/accounts.php', accParams),
                api.post('/accounts/accounts.php', allAccParams),
                api.post('/transactions/transaction.php', new URLSearchParams({ action: 'fetch_modes' }))
            ];
            
            // We no longer need separate user fetch because we want to display ALL accounts in the FROM dropdown
            // regardless of user role, as per requirement "display all the accounts in the from in the transaction of that site"

            const results = await Promise.all(promises);
            const transRes = results[0];
            const accRes = results[1];
            const allAccRes = results[2];
            const modesRes = results[3];
            
            if (transRes.data && transRes.data.status) setTransactions(transRes.data.data);
            
            if (allAccRes.data && allAccRes.data.status) {
                const accounts = allAccRes.data.data;
                setAllAccounts(accounts);
                
                let visibleAccounts = [];
                // Filter accounts for the logged-in user (if not admin)
                if (['super_admin', 'admin'].includes(user?.role)) {
                    visibleAccounts = accounts;
                } else {
                    visibleAccounts = accounts.filter(acc => String(acc.user_id) === String(user?.id));
                }
                setUserAccounts(visibleAccounts);
            }
            if (modesRes.data && modesRes.data.status) setPaymentModes(modesRes.data.data);

        } catch (err) {
            console.error(err);
            toast.error("Failed to load initial data");
        } finally {
            setLoading(false);
        }
    };

    const handleApplyFilters = () => {
        fetchInitialData(fromDate, toDate, selectedAccount, filterFromAccount, filterToAccount, selectedSite);
    };

    const handleResetFilters = () => {
        setFromDate('');
        setToDate('');
        setSelectedAccount('');
        setFilterFromAccount('');
        setFilterToAccount('');
        setSelectedSite('all');
        fetchInitialData('', '', '', '', '', 'all');
    };

    const handleDelete = async (id) => {
        if (!window.confirm("Are you sure you want to delete this transaction? This action cannot be undone.")) {
            return;
        }

        try {
            const formData = new FormData();
            formData.append('action', 'delete');
            formData.append('id', id);
            
            const res = await api.post('/transactions/transaction.php', formData);
            if (res.data.status) {
                toast.success(res.data.message || "Transaction deleted");
                fetchInitialData(fromDate, toDate, selectedAccount, filterFromAccount, filterToAccount, selectedSite);
            } else {
                toast.error(res.data.message || "Failed to delete");
            }
        } catch (err) {
            console.error(err);
            toast.error("An error occurred while deleting");
        }
    };
            
    const handleSubmit = async (e) => {
        e.preventDefault();
        if (formData.from_account_id === formData.to_account_id) {
            toast.error("Source and destination accounts cannot be the same");
            return;
        }
        setSubmitting(true);
        try {
            const fd = new FormData();
            fd.append('action', isEditing ? 'update' : 'create');
            if (isEditing) {
                fd.append('id', editingId);
            }
            if (formData.site_id) {
                fd.append('site_id', formData.site_id);
            }
            fd.append('from_account_id', formData.from_account_id);
            fd.append('to_account_id', formData.to_account_id);
            fd.append('amount', formData.amount);
            fd.append('payment_mode_id', formData.payment_mode_id);
            fd.append('narration', formData.narration);
            if (formData.transaction_date) {
                fd.append('transaction_date', formData.transaction_date);
            }
            if (formData.bill) {
                fd.append('bill', formData.bill);
            }

            const res = await api.post('/transactions/transaction.php', fd, {
                headers: { 'Content-Type': 'multipart/form-data' }
            });
            if (res.data.status) {
                toast.success(res.data.message || `Transaction ${isEditing ? 'updated' : 'posted'} successfully`);
                fetchInitialData();
                closeModal();
            } else {
                toast.error(res.data.message || `Failed to ${isEditing ? 'update' : 'post'} transaction`);
            }
        } catch (err) {
            console.error(err);
            toast.error(`An error occurred while ${isEditing ? 'updating' : 'posting'} transaction`);
        } finally {
            setSubmitting(false);
        }
    };

    const openEditModal = (t) => {
        setIsEditing(true);
        setEditingId(t.id);
        const [datePart] = t.created_at.split(' ');
        setFormData({
            site_id: t.site_id || '',
            from_account_id: t.from_account_id || '',
            to_account_id: t.to_account_id || '',
            amount: t.amount || '',
            payment_mode_id: t.payment_mode_id || '',
            narration: t.narration || '',
            transaction_date: datePart,
            bill: null
        });
        setIsModalOpen(true);
    };

    const openModal = () => {
        setIsEditing(false);
        setEditingId(null);
        setFormData({
            from_account_id: userAccounts.length === 1 ? userAccounts[0].id : '',
            to_account_id: '',
            amount: '',
            payment_mode_id: '',
            narration: '',
            transaction_date: new Date().toISOString().split('T')[0],
            bill: null
        });
        setIsModalOpen(true);
    };

    const closeModal = () => {
        setIsModalOpen(false);
        setIsEditing(false);
        setEditingId(null);
    };

    const filteredTransactions = transactions.filter(t =>
        (t.narration || '').toLowerCase().includes(search.toLowerCase()) ||
        (t.from_account || '').toLowerCase().includes(search.toLowerCase()) ||
        (t.to_account || '').toLowerCase().includes(search.toLowerCase()) ||
        (t.site_name || '').toLowerCase().includes(search.toLowerCase())
    );

    const { totalIncome, totalExpense, netTotal } = filteredTransactions.reduce((acc, t) => {
        const amt = parseFloat(t.amount || 0);
        let contribution = 0;

        // 0. Ledger View (Specific Account Perspective)
        if (selectedAccount) {
            if (String(t.to_account_id) === String(selectedAccount)) {
                contribution = amt;
            } else if (String(t.from_account_id) === String(selectedAccount)) {
                contribution = -amt;
            }
        }
        // 1. From Logic (Outflows)
        else if (filterFromAccount && !filterToAccount) {
            contribution = -amt;
        }
        // 2. To Logic (Inflows)
        else if (filterToAccount && !filterFromAccount) {
            contribution = amt;
        }
        // 3. Default / Mixed View
        else if (filterFromAccount && filterToAccount) {
             contribution = amt; // Volume
        } else {
            // Overview Logic
            if (t.to_account_type === 'income') contribution = amt;
            else if (t.from_account_type === 'expense') contribution = -amt;
        }
        
        if (contribution > 0) acc.totalIncome += contribution;
        if (contribution < 0) acc.totalExpense += Math.abs(contribution);
        acc.netTotal += contribution;
        
        return acc;
    }, { totalIncome: 0, totalExpense: 0, netTotal: 0 });

    return (
        <div className="space-y-6">
            <div className="flex items-center justify-between">
                <div>
                    <h1 className="text-2xl font-bold text-slate-900 leading-tight">Transactions</h1>
                    <p className="text-sm text-slate-500">Track and Transactions financial movements</p>
                </div>
                <button
                    onClick={openModal}
                    className="flex items-center space-x-2 bg-slate-900 hover:bg-black text-white px-4 py-2 rounded text-sm transition-colors"
                >
                    <Plus className="w-4 h-4" />
                    <span className="font-bold uppercase tracking-wider">New Transaction</span>
                </button>
            </div>

            <div className="bg-white rounded border border-slate-200 shadow-sm overflow-hidden text-slate-900">
                <div className="p-4 border-b border-slate-100 bg-slate-50/50 flex flex-col gap-4">
                    <div className="relative w-full md:w-64">
                            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                            <input
                                type="text"
                                placeholder="Find record..."
                                value={search}
                                onChange={(e) => setSearch(e.target.value)}
                                className="w-full pl-9 pr-4 py-2 bg-white border border-slate-200 rounded text-sm outline-none focus:border-slate-400 transition-colors"
                            />
                        </div>

                        <div className="flex flex-wrap items-end gap-2 w-full">
                            {(user?.role === 'admin' || user?.role === 'super_admin') && (
                                <div className="flex flex-col gap-1">
                                    <span className="text-xs font-bold text-slate-400 uppercase">Site</span>
                                    <select
                                        value={selectedSite}
                                        onChange={(e) => setSelectedSite(e.target.value)}
                                        className="px-3 py-2 bg-white border border-slate-200 rounded text-xs outline-none focus:border-slate-400 font-bold text-slate-700"
                                    >
                                        <option value="all">All Sites</option>
                                        {sites.map(site => (
                                            <option key={site.id} value={site.id}>
                                                {site.site_name || site.name}
                                            </option>
                                        ))}
                                    </select>
                                </div>
                            )}
                            <div className="flex flex-col gap-1">
                                <span className="text-xs font-bold text-slate-400 uppercase">Account</span>
                                <select
                                    value={selectedAccount}
                                    onChange={(e) => setSelectedAccount(e.target.value)}
                                    className="px-3 py-2 bg-white border border-slate-200 rounded text-xs outline-none focus:border-slate-400 font-bold text-slate-700"
                                >
                                    <option value="">Select Account</option>
                                    {userAccounts.map(account => (
                                        <option key={account.id} value={account.id}>
                                            {account.name}
                                        </option>
                                    ))}
                                </select>
                            </div>
                            <div className="flex flex-col gap-1">
                                <span className="text-xs font-bold text-slate-400 uppercase">From</span>
                                <select
                                    value={filterFromAccount}
                                    onChange={(e) => setFilterFromAccount(e.target.value)}
                                    className="px-3 py-2 bg-white border border-slate-200 rounded text-xs outline-none focus:border-slate-400 font-bold text-slate-700"
                                >
                                    <option value="">Select Account</option>
                                    {userAccounts.map(account => (
                                        <option key={account.id} value={account.id}>
                                            {account.name}
                                        </option>
                                    ))}
                                </select>
                            </div>
                            <div className="flex flex-col gap-1">
                                <span className="text-xs font-bold text-slate-400 uppercase">To</span>
                                <select
                                    value={filterToAccount}
                                    onChange={(e) => setFilterToAccount(e.target.value)}
                                    className="px-3 py-2 bg-white border border-slate-200 rounded text-xs outline-none focus:border-slate-400 font-bold text-slate-700"
                                >
                                    <option value="">Select Account</option>
                                    {allAccounts.map(account => (
                                        <option key={account.id} value={account.id}>
                                            {account.name}
                                        </option>
                                    ))}
                                </select>
                            </div>
                            <div className="flex flex-col gap-1">
                                <span className="text-xs font-bold text-slate-400 uppercase">From</span>
                                <input
                                    type="date"
                                    value={fromDate}
                                    onChange={(e) => setFromDate(e.target.value)}
                                    className="px-3 py-2 bg-white border border-slate-200 rounded text-xs outline-none focus:border-slate-400"
                                />
                            </div>
                            <div className="flex flex-col gap-1">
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
                                className="p-2 bg-slate-900 text-white border-t-2 border-slate-700 rounded hover:bg-black transition-colors"
                                title="Apply filters"
                            >
                                <Filter className="w-4 h-4" />
                            </button>
                            <button
                                onClick={handleResetFilters}
                                className="p-2 bg-slate-100 text-slate-500 border border-slate-200 rounded hover:bg-slate-200 transition-colors"
                                title="Reset filters"
                            >
                                <RotateCcw className="w-4 h-4" />
                            </button>

                            <div ref={columnsMenuRef} className="relative ml-auto">
                                <button
                                    onClick={() => setShowColumnsMenu(!showColumnsMenu)}
                                    className="p-2 bg-white border border-slate-200 text-slate-500 rounded hover:bg-slate-50 transition-colors flex items-center gap-2 text-xs font-bold"
                                    title="Toggle Columns"
                                >
                                    <Columns className="w-4 h-4" />
                                    <span className="hidden sm:inline">Columns</span>
                                </button>
                                {showColumnsMenu && (
                                    <>
                                        <div className="hidden sm:block absolute right-0 mt-2 w-56 max-h-80 overflow-y-auto overscroll-contain bg-white rounded border border-slate-200 shadow-xl z-30 py-2 animate-in fade-in slide-in-from-top-2">
                                            <div className="px-3 py-1.5 text-xs font-bold text-slate-400 uppercase tracking-wider border-b border-slate-100 mb-1">
                                                Visible Columns
                                            </div>
                                            {columnOptions.map(({ key, label }) => (
                                                <label key={key} className="flex items-center px-4 py-2 hover:bg-slate-50 cursor-pointer text-sm font-medium text-slate-700">
                                                    <input 
                                                        type="checkbox" 
                                                        checked={visibleColumns[key]}
                                                        onChange={() => toggleColumn(key)}
                                                        className="mr-3 w-4 h-4 rounded border-slate-300 text-slate-900 focus:ring-slate-900"
                                                    />
                                                    {label}
                                                </label>
                                            ))}
                                        </div>

                                        <div className="sm:hidden fixed inset-0 z-40">
                                            <div className="absolute inset-0 bg-black/25" onClick={() => setShowColumnsMenu(false)}></div>
                                            <div className="absolute inset-x-3 top-16 bottom-3 bg-white rounded-xl border border-slate-200 shadow-xl overflow-hidden flex flex-col">
                                                <div className="px-4 py-3 border-b border-slate-100 flex items-center justify-between">
                                                    <span className="text-xs font-bold text-slate-500 uppercase tracking-wider">Visible Columns</span>
                                                    <button
                                                        onClick={() => setShowColumnsMenu(false)}
                                                        className="p-1.5 rounded hover:bg-slate-100 text-slate-500"
                                                        aria-label="Close columns menu"
                                                    >
                                                        <X className="w-4 h-4" />
                                                    </button>
                                                </div>
                                                <div className="flex-1 overflow-y-auto overscroll-contain py-1">
                                                    {columnOptions.map(({ key, label }) => (
                                                        <label key={key} className="flex items-center px-4 py-3 border-b border-slate-100 last:border-b-0 cursor-pointer text-sm font-medium text-slate-700">
                                                            <input
                                                                type="checkbox"
                                                                checked={visibleColumns[key]}
                                                                onChange={() => toggleColumn(key)}
                                                                className="mr-3 w-4 h-4 rounded border-slate-300 text-slate-900 focus:ring-slate-900"
                                                            />
                                                            {label}
                                                        </label>
                                                    ))}
                                                </div>
                                            </div>
                                        </div>
                                    </>
                                )}
                            </div>

                            <button
                                onClick={() => {
                                    if (filteredTransactions.length === 0) {
                                        toast.error("No transactions to export");
                                        return;
                                    }
                                    
                                    const headers = ['ID', 'Date', 'Amount', 'Site', 'From Account', 'To Account', 'Payment Mode', 'Narration'];
                                    
                                    let csvContent = headers.join(',') + '\n';
                                    
                                    filteredTransactions.forEach(t => {
                                        const siteName = t.site_name ? t.site_name.replace(/"/g, '""') : '';
                                        const fromAcc = t.from_account ? t.from_account.replace(/"/g, '""') : '';
                                        const toAcc = t.to_account ? t.to_account.replace(/"/g, '""') : '';
                                        const paymentMode = t.payment_mode ? t.payment_mode.replace(/"/g, '""') : '';
                                        const narration = t.narration ? t.narration.replace(/"/g, '""') : '';
                                        const amt = t.amount || '0.00';
                                        const dt = t.created_at ? new Date(t.created_at).toLocaleString() : '';
                                        
                                        const row = [
                                            t.id,
                                            `"${dt}"`,
                                            amt,
                                            `"${siteName}"`,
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
                                    link.setAttribute('download', `Transactions_Export.csv`);
                                    link.style.visibility = 'hidden';
                                    document.body.appendChild(link);
                                    link.click();
                                    document.body.removeChild(link);
                                }}
                                className="px-3 py-2 bg-emerald-600 text-white rounded hover:bg-emerald-700 transition-colors flex items-center gap-2 text-xs font-bold uppercase ml-auto"
                                title="Export to Excel (CSV)"
                            >
                                <Download className="w-4 h-4" />
                                Export CSV
                            </button>
                        </div>
                </div>

                <div className="overflow-x-auto">
                    <table className="w-full text-left border-collapse border border-slate-200">
                        <thead>
                            <tr className="border-b border-slate-100 bg-slate-50/30">
                                {visibleColumns.datetime && <th className="px-2 py-1.5 border border-slate-200 text-xs font-bold text-slate-400 uppercase tracking-widest whitespace-nowrap">Date & Time</th>}
                                {visibleColumns.site && (user?.role === 'admin' || user?.role === 'super_admin') && (
                                    <th className="px-2 py-1.5 border border-slate-200 text-xs font-bold text-slate-400 uppercase tracking-widest whitespace-nowrap">Site</th>
                                )}
                                {visibleColumns.movement && <th className="px-2 py-1.5 border border-slate-200 text-xs font-bold text-slate-400 uppercase tracking-widest whitespace-nowrap">Movement</th>}
                                {visibleColumns.mode && <th className="px-2 py-1.5 border border-slate-200 text-xs font-bold text-slate-400 uppercase tracking-widest hidden md:table-cell whitespace-nowrap">Mode</th>}
                                {visibleColumns.debit && <th className="px-2 py-1.5 border border-slate-200 text-xs font-bold text-rose-400 uppercase tracking-widest text-right whitespace-nowrap bg-rose-50/10">Debit (-)</th>}
                                {visibleColumns.credit && <th className="px-2 py-1.5 border border-slate-200 text-xs font-bold text-emerald-400 uppercase tracking-widest text-right whitespace-nowrap bg-emerald-50/10">Credit (+)</th>}
                                {visibleColumns.bill && <th className="px-2 py-1.5 border border-slate-200 text-xs font-bold text-slate-400 uppercase tracking-widest text-center whitespace-nowrap">Bill</th>}
                                {visibleColumns.narration && <th className="px-2 py-1.5 border border-slate-200 text-xs font-bold text-slate-400 uppercase tracking-widest">Narration</th>}
                                {visibleColumns.action && user?.role === 'super_admin' && (
                                    <th className="px-2 py-1.5 border border-slate-200 text-xs font-bold text-slate-400 uppercase tracking-widest text-center">Action</th>
                                )}
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-50">
                            {loading ? (
                                <tr>
                                    <td colSpan={user?.role === 'super_admin' ? 9 : (user?.role === 'admin' ? 8 : 7)} className="px-5 py-10 text-center text-slate-400">
                                        <Loader2 className="w-6 h-6 animate-spin mx-auto mb-2 text-slate-900" />
                                        <span className="text-xs font-medium uppercase tracking-tighter">Syncing Transactions...</span>
                                    </td>
                                </tr>
                            ) : filteredTransactions.length === 0 ? (
                                <tr>
                                    <td colSpan={user?.role === 'super_admin' ? 9 : (user?.role === 'admin' ? 8 : 7)} className="px-5 py-10 text-center text-slate-400 text-sm">
                                        No transaction Transactions found.
                                    </td>
                                </tr>
                            ) : (
                                filteredTransactions.map((t) => {
                                    const amt = parseFloat(t.amount || 0);
                                    let contribution = 0;
                                    if (selectedAccount) {
                                        if (String(t.to_account_id) === String(selectedAccount)) contribution = amt;
                                        else if (String(t.from_account_id) === String(selectedAccount)) contribution = -amt;
                                    } else if (filterFromAccount && !filterToAccount) {
                                        contribution = -amt;
                                    } else if (filterToAccount && !filterFromAccount) {
                                        contribution = amt;
                                    } else if (filterFromAccount && filterToAccount) {
                                        contribution = amt;
                                    } else {
                                        if (t.to_account_type === 'income') contribution = amt;
                                        else if (t.from_account_type === 'expense') contribution = -amt;
                                    }
                                    
                                    const isNeutral = contribution === 0;
                                    const showDebit = contribution < 0 || isNeutral;
                                    const showCredit = contribution > 0 || isNeutral;

                                    return (
                                    <tr key={t.id} className="hover:bg-slate-100 even:bg-gray-200 transition-colors">
                                        {visibleColumns.datetime && <td className="px-2 py-1.5 border border-slate-200 whitespace-nowrap">
                                            <div className="flex flex-col">
                                                <span className="font-bold text-slate-700 text-sm leading-tight">{new Date(t.created_at).toLocaleDateString('en-GB')}</span>
                                                <span className="text-xs text-slate-400 font-bold uppercase tracking-tighter">{new Date(t.created_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', hour12: true })}</span>
                                            </div>
                                        </td>}
                                        {visibleColumns.site && (user?.role === 'admin' || user?.role === 'super_admin') && (
                                            <td className="px-2 py-1.5 border border-slate-200 whitespace-nowrap">
                                                <span className="font-bold text-indigo-600 text-xs uppercase tracking-tight flex items-center">
                                                    {t.site_name || 'ALL SITE'}
                                                </span>
                                            </td>
                                        )}
                                        {visibleColumns.movement && <td className="px-2 py-1.5 border border-slate-200 whitespace-nowrap">
                                            <div className="flex items-center space-x-2.5">
                                                    <div className="flex flex-col items-end">
                                                        <span className="text-[9px] font-bold text-slate-400 uppercase tracking-wider mb-0.5">Debit (-)</span>
                                                        <span className="text-xs font-bold px-2 py-0.5 rounded border border-rose-100 bg-rose-50 text-rose-600 uppercase tracking-tighter shrink-0">{t.from_account}</span>
                                                    </div>
                                                    <ArrowRightLeft className="w-3.5 h-3.5 text-slate-300 shrink-0 mt-3" />
                                                    <div className="flex flex-col items-start">
                                                        <span className="text-[9px] font-bold text-slate-400 uppercase tracking-wider mb-0.5">Credit (+)</span>
                                                        <span className="text-xs font-bold px-2 py-0.5 rounded border border-emerald-100 bg-emerald-50 text-emerald-600 uppercase tracking-tighter shrink-0">{t.to_account}</span>
                                                    </div>
                                            </div>
                                        </td>}
                                        {visibleColumns.mode && <td className="px-2 py-1.5 border border-slate-200 hidden md:table-cell whitespace-nowrap">
                                            <span className="text-xs font-bold bg-slate-100 text-slate-600 px-2 py-0.5 rounded border border-slate-200 uppercase tracking-tight">
                                                {t.payment_mode}
                                            </span>
                                        </td>}
                                        {visibleColumns.debit && <td className="px-2 py-1.5 border border-slate-200 text-right  whitespace-nowrap">
                                            {showDebit ? (
                                                <span className={cn(
                                                    "font-black text-sm inline-flex items-center text-rose-600",
                                                    isNeutral && "text-slate-400"
                                                )}>
                                                    {!isNeutral && <span className="mr-0.5">-</span>}
                                                    <IndianRupee className="w-3 h-3 mr-0.5" />
                                                    {parseFloat(t.amount).toLocaleString()}
                                                </span>
                                            ) : (
                                                <span className="text-slate-300">-</span>
                                            )}
                                        </td>}
                                        {visibleColumns.credit && <td className="px-2 py-1.5 border border-slate-200 text-right whitespace-nowrap">
                                            {showCredit ? (
                                                <span className={cn(
                                                    "font-black text-sm inline-flex items-center text-emerald-600",
                                                    isNeutral && "text-slate-400"
                                                )}>
                                                    {!isNeutral && <span className="mr-0.5">+</span>}
                                                    <IndianRupee className="w-3 h-3 mr-0.5" />
                                                    {parseFloat(t.amount).toLocaleString()}
                                                </span>
                                            ) : (
                                                <span className="text-slate-300">-</span>
                                            )}
                                        </td>}
                                        {visibleColumns.bill && <td className="px-2 py-1.5 border border-slate-200 text-center whitespace-nowrap">
                                            {t.bill_url ? (
                                                <button
                                                    onClick={() => setLightboxImage(`${import.meta.env.VITE_API_URL.replace('/api', '')}/${t.bill_url}`)}
                                                    className="p-1.5 bg-slate-100 hover:bg-slate-200 text-slate-600 rounded-full transition-colors"
                                                    title="View Bill"
                                                >
                                                    <FileText className="w-4 h-4" />
                                                </button>
                                            ) : (
                                                <span className="text-slate-300">-</span>
                                            )}
                                        </td>}
                                        {visibleColumns.narration && <td className="px-2 py-1.5 border border-slate-200">
                                            <div className="text-slate-500 text-sm font-medium italic whitespace-pre-wrap break-words max-w-xs md:max-w-md">
                                                {t.narration || '-'}
                                            </div>
                                        </td>}
                                        {visibleColumns.action && user?.role === 'super_admin' && (
                                            <td className="px-2 py-1.5 border border-slate-200 text-center whitespace-nowrap space-x-1">
                                                <button
                                                    onClick={() => openEditModal(t)}
                                                    className="p-1.5 hover:bg-blue-50 rounded text-slate-400 hover:text-blue-600 transition-colors"
                                                    title="Edit Transaction"
                                                >
                                                    <Edit className="w-4 h-4" />
                                                </button>
                                                <button
                                                    onClick={() => handleDelete(t.id)}
                                                    className="p-1.5 hover:bg-rose-50 rounded text-slate-400 hover:text-rose-600 transition-colors"
                                                    title="Delete Transaction"
                                                >
                                                    <Trash2 className="w-4 h-4" />
                                                </button>
                                            </td>
                                        )}
                                    </tr>
                                )})
                            )}
                        </tbody>
                        <tfoot className="bg-slate-900 text-white border-t-2 border-slate-700">
                            <tr>
                                <td colSpan={
                                    (visibleColumns.datetime ? 1 : 0) + 
                                    (visibleColumns.site && (user?.role === 'admin' || user?.role === 'super_admin') ? 1 : 0) + 
                                    (visibleColumns.movement ? 1 : 0) + 
                                    (visibleColumns.mode ? 1 : 0)
                                } className="px-2 py-1.5 border border-slate-200 text-xs font-bold uppercase tracking-widest text-right">
                                    Total:
                                </td>
                                {visibleColumns.debit && <td className="px-2 py-1.5 border border-slate-200 text-right bg-rose-500/10 border-x border-slate-700/50">
                                    {totalExpense > 0 ? (
                                    <span className="font-black text-sm text-rose-400 inline-flex items-center">
                                        <span className="mr-0.5">-</span>
                                        <IndianRupee className="w-3 h-3 mr-0.5" />
                                        {totalExpense.toLocaleString()}
                                    </span>
                                    ) : <span className="text-slate-600">-</span>}
                                </td>}
                                {visibleColumns.credit && <td className="px-2 py-1.5 border border-slate-200 text-right bg-emerald-500/10 border-r border-slate-700/50">
                                    {totalIncome > 0 ? (
                                    <span className="font-black text-sm text-emerald-400 inline-flex items-center">
                                        <span className="mr-0.5">+</span>
                                        <IndianRupee className="w-3 h-3 mr-0.5" />
                                        {totalIncome.toLocaleString()}
                                    </span>
                                    ) : <span className="text-slate-600">-</span>}
                                </td>}
                                <td colSpan={
                                    (visibleColumns.bill ? 1 : 0) + 
                                    (visibleColumns.narration ? 1 : 0) + 
                                    (visibleColumns.action && user?.role === 'super_admin' ? 1 : 0)
                                } className="px-2 py-1.5 border border-slate-200">
                                    <div className="flex items-center justify-start space-x-2 ml-4">
                                        <span className="text-xs font-bold uppercase tracking-widest text-slate-400">Net:</span>
                                        <span className={cn("font-black text-sm inline-flex items-center", netTotal < 0 ? "text-rose-400" : netTotal > 0 ? "text-emerald-400" : "text-white")}>
                                            {netTotal > 0 ? '+' : (netTotal < 0 ? '-' : '')}
                                            {netTotal !== 0 && <IndianRupee className="w-3 h-3 mr-0.5" />}
                                            {netTotal === 0 ? "0" : Math.abs(netTotal).toLocaleString()}
                                        </span>
                                    </div>
                                </td>
                            </tr>
                        </tfoot>
                    </table>
                </div>
            </div>

            {isModalOpen && (
                <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
                    <div className="absolute inset-0 bg-slate-900/10 backdrop-blur-[1px]" onClick={closeModal} />
                    <div className="relative bg-white rounded border border-slate-200 shadow-xl w-full max-w-md overflow-hidden animate-in fade-in zoom-in duration-150">
                        <div className="px-5 py-4 bg-slate-50 border-b border-slate-100 flex items-center justify-between">
                            <h3 className="text-sm font-bold text-slate-900 uppercase tracking-widest">
                                {isEditing ? 'Edit Movement Log' : 'New Movement Log'}
                            </h3>
                            <button onClick={closeModal} className="p-1 hover:bg-slate-200 rounded transition-colors">
                                <X className="w-5 h-5 text-slate-400" />
                            </button>
                        </div>

                        <form onSubmit={handleSubmit} className="p-5 space-y-5">
                            {(user?.role === 'admin' || user?.role === 'super_admin') && (
                                <div className="space-y-1.5">
                                    <label className="text-xs font-bold text-slate-500 uppercase tracking-widest ml-0.5">Select Origin Site</label>
                                    <Combobox
                                        value={formData.site_id}
                                        onChange={(val) => setFormData({ ...formData, site_id: val })}
                                        options={[{ value: '', label: '-- All Sites --' }, ...sites.map(s => ({ value: s.id, label: s.site_name }))]}
                                        placeholder="-- Choose Site --"
                                        className="w-full bg-slate-50/50"
                                    />
                                </div>
                            )}
                            <div className="grid grid-cols-2 gap-4">
                                <div className="space-y-1.5">
                                    <label className="text-xs font-bold text-rose-500 uppercase tracking-widest ml-0.5">Debit (From)</label>
                                    <Combobox
                                        required
                                        value={formData.from_account_id}
                                        onChange={(val) => setFormData({ ...formData, from_account_id: val })}
                                        options={userAccounts.map(acc => ({ value: acc.id, label: acc.name }))}
                                        placeholder="Source"
                                        className="w-full bg-rose-50/30"
                                    />
                                </div>

                                <div className="space-y-1">
                                    <label className="text-[9px] font-bold text-emerald-500 uppercase tracking-widest ml-0.5">Credit (To)</label>
                                    <Combobox
                                        required
                                        value={formData.to_account_id}
                                        onChange={(val) => setFormData({ ...formData, to_account_id: val })}
                                        options={allAccounts.map(acc => ({ value: acc.id, label: acc.name }))}
                                        placeholder="Target"
                                        className="w-full bg-emerald-50/30"
                                    />
                                </div>
                            </div>

                            <div className="grid grid-cols-2 gap-4">
                                <div className="space-y-1.5">
                                    <label className="text-xs font-bold text-slate-500 uppercase tracking-wider ml-0.5">Amount (₹)</label>
                                    <input
                                        type="number"
                                        required
                                        step="0.01"
                                        value={formData.amount}
                                        onChange={(e) => setFormData({ ...formData, amount: e.target.value })}
                                        className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded text-sm outline-none focus:border-slate-900 transition-all font-black"
                                        placeholder="0"
                                    />
                                </div>

                                <div className="space-y-1.5">
                                    <label className="text-xs font-bold text-slate-500 uppercase tracking-wider ml-0.5">Mode</label>
                                    <Combobox
                                        required
                                        value={formData.payment_mode_id}
                                        onChange={(val) => setFormData({ ...formData, payment_mode_id: val })}
                                        options={paymentModes.map(pm => ({ value: pm.id, label: pm.name }))}
                                        placeholder="Select"
                                    />
                                </div>
                            </div>

                            <div className="space-y-1.5">
                                <label className="text-xs font-bold text-slate-500 uppercase tracking-wider ml-0.5">Narration</label>
                                <textarea
                                    value={formData.narration}
                                    onChange={(e) => setFormData({ ...formData, narration: e.target.value })}
                                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded text-sm outline-none focus:border-slate-900 transition-all min-h-[60px] resize-none"
                                    placeholder="Purpose of transfer..."
                                />
                            </div>

                            <div className="grid grid-cols-2 gap-4">
                                <div className="space-y-1.5">
                                    <label className="text-xs font-bold text-slate-500 uppercase tracking-wider ml-0.5">Date</label>
                                    <input
                                        type="date"
                                        required
                                        value={formData.transaction_date}
                                        onChange={(e) => setFormData({ ...formData, transaction_date: e.target.value })}
                                        className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded text-sm outline-none focus:border-slate-900 transition-all font-bold"
                                    />
                                </div>
                                <div className="space-y-1.5">
                                    <label className="text-xs font-bold text-slate-500 uppercase tracking-wider ml-0.5">Attach Bill (Optional)</label>
                                    <div className="relative group/file">
                                    <input
                                        type="file"
                                        accept="image/*"
                                        onChange={(e) => setFormData({ ...formData, bill: e.target.files[0] })}
                                        className="hidden"
                                        id="bill-upload"
                                    />
                                    <label
                                        htmlFor="bill-upload"
                                        className="flex items-center justify-between px-3 py-2 bg-slate-50 border-2 border-dashed border-slate-200 rounded cursor-pointer hover:border-slate-400 hover:bg-slate-100 transition-all"
                                    >
                                        {formData.bill ? (
                                            <div className="flex items-center text-xs font-bold text-emerald-600">
                                                <ImageIcon className="w-4 h-4 mr-2" />
                                                <span className="truncate max-w-[200px]">{formData.bill.name}</span>
                                            </div>
                                        ) : (
                                            <div className="flex items-center text-xs font-bold text-slate-400">
                                                <Camera className="w-4 h-4 mr-2" />
                                                <span>Click to upload image</span>
                                            </div>
                                        )}
                                        {formData.bill && (
                                            <button
                                                type="button"
                                                onClick={(e) => {
                                                    e.preventDefault();
                                                    setFormData({ ...formData, bill: null });
                                                }}
                                                className="p-1 hover:bg-rose-100 rounded text-rose-500"
                                            >
                                                <X className="w-3 h-3" />
                                            </button>
                                        )}
                                    </label>
                                </div>
                            </div>
                            </div>

                            <div className="flex gap-3 pt-3">
                                <button type="button" onClick={closeModal} className="flex-1 px-4 py-2.5 border border-slate-200 text-slate-500 font-bold rounded text-xs uppercase hover:bg-slate-50 transition-all">
                                    Discard
                                </button>
                                <button
                                    type="submit"
                                    disabled={submitting}
                                    className="flex-1 px-4 py-2.5 bg-slate-900 text-white border-t-2 border-slate-700 font-bold rounded text-xs uppercase hover:bg-black transition-all disabled:opacity-50 flex items-center justify-center space-x-2"
                                >
                                    {submitting ? <Loader2 className="w-4 h-4 animate-spin" /> : (
                                        <>
                                            <ArrowRightLeft className="w-4 h-4" />
                                            <span>{isEditing ? 'Save Changes' : 'Post Entry'}</span>
                                        </>
                                    )}
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            )}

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

export default Transactions;
