import { useState, useEffect } from 'react';
import { Plus, Pencil, Trash2, Loader2, X, CreditCard } from 'lucide-react';
import api from '../api/axios';
import { cn } from '../utils/cn';
import { toast } from 'react-hot-toast';
import { useAuth } from '../context/AuthContext';

const PaymentModes = () => {
    const { user } = useAuth();
    const [modes, setModes] = useState([]);
    const [loading, setLoading] = useState(true);
    const [isModalOpen, setIsModalOpen] = useState(false);
    const [submitting, setSubmitting] = useState(false);
    const [editingMode, setEditingMode] = useState(null);
    const [formName, setFormName] = useState('');

    useEffect(() => {
        fetchModes();
    }, []);

    const fetchModes = async () => {
        setLoading(true);
        try {
            const res = await api.post('/payment_modes/payment_mode.php', new URLSearchParams({ action: 'fetch' }));
            if (res.data.status) {
                setModes(res.data.data);
            } else {
                toast.error(res.data.message || 'Failed to fetch payment modes');
            }
        } catch (err) {
            console.error(err);
            toast.error('Failed to fetch payment modes');
        } finally {
            setLoading(false);
        }
    };

    const openCreateModal = () => {
        setEditingMode(null);
        setFormName('');
        setIsModalOpen(true);
    };

    const openEditModal = (mode) => {
        setEditingMode(mode);
        setFormName(mode.name);
        setIsModalOpen(true);
    };

    const closeModal = () => {
        setIsModalOpen(false);
        setEditingMode(null);
        setFormName('');
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        if (!formName.trim()) {
            toast.error('Payment mode name is required');
            return;
        }
        setSubmitting(true);
        try {
            const params = new URLSearchParams({
                action: editingMode ? 'update' : 'create',
                name: formName.trim()
            });
            if (editingMode) {
                params.append('id', editingMode.id);
            }

            const res = await api.post('/payment_modes/payment_mode.php', params);
            if (res.data.status) {
                toast.success(res.data.message || (editingMode ? 'Updated' : 'Created'));
                fetchModes();
                closeModal();
            } else {
                toast.error(res.data.message || 'Operation failed');
            }
        } catch (err) {
            console.error(err);
            toast.error('An error occurred');
        } finally {
            setSubmitting(false);
        }
    };

    const handleDelete = async (mode) => {
        if (!confirm(`Delete payment mode "${mode.name}"?`)) return;
        try {
            const res = await api.post('/payment_modes/payment_mode.php', new URLSearchParams({ action: 'delete', id: mode.id }));
            if (res.data.status) {
                toast.success(res.data.message || 'Deleted');
                fetchModes();
            } else {
                toast.error(res.data.message || 'Failed to delete');
            }
        } catch (err) {
            console.error(err);
            toast.error('An error occurred');
        }
    };

    return (
        <div className="space-y-6">
            <div className="flex items-center justify-between">
                <div>
                    <h1 className="text-2xl font-bold text-slate-900 leading-tight">Payment Modes</h1>
                    <p className="text-sm text-slate-500">Manage payment methods used in transactions</p>
                </div>
                <button
                    onClick={openCreateModal}
                    className="flex items-center space-x-2 bg-slate-900 hover:bg-black text-white px-4 py-2 rounded text-sm transition-colors"
                >
                    <Plus className="w-4 h-4" />
                    <span className="font-bold uppercase tracking-wider">Add Mode</span>
                </button>
            </div>

            <div className="bg-white rounded border border-slate-200 shadow-sm overflow-hidden text-slate-900">
                <div className="p-4 border-b border-slate-100 bg-slate-50/50 flex items-center justify-between">
                    <div className="flex items-center space-x-2 text-xs text-slate-400 font-bold uppercase tracking-tighter">
                        <CreditCard className="w-4 h-4" />
                        <span>{modes.length} Payment Mode{modes.length !== 1 ? 's' : ''}</span>
                    </div>
                </div>

                <div className="overflow-x-auto">
                    <table className="w-full text-left border-collapse">
                        <thead>
                            <tr className="border-b border-slate-100 bg-slate-50/30">
                                <th className="px-5 py-3 text-xs font-bold text-slate-400 uppercase tracking-widest w-16">#</th>
                                <th className="px-5 py-3 text-xs font-bold text-slate-400 uppercase tracking-widest">Name</th>
                                {user?.role === 'super_admin' && (
                                    <th className="px-5 py-3 text-xs font-bold text-slate-400 uppercase tracking-widest text-right w-32">Actions</th>
                                )}
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-50">
                            {loading ? (
                                <tr>
                                    <td colSpan={user?.role === 'super_admin' ? 3 : 2} className="px-5 py-10 text-center text-slate-400">
                                        <Loader2 className="w-6 h-6 animate-spin mx-auto mb-2 text-slate-900" />
                                        <span className="text-xs font-medium uppercase tracking-tighter">Loading...</span>
                                    </td>
                                </tr>
                            ) : modes.length === 0 ? (
                                <tr>
                                    <td colSpan={user?.role === 'super_admin' ? 3 : 2} className="px-5 py-10 text-center text-slate-400 text-sm">
                                        No payment modes found. Add one to get started.
                                    </td>
                                </tr>
                            ) : (
                                modes.map((mode, index) => (
                                    <tr key={mode.id} className="hover:bg-slate-50/50 transition-colors">
                                        <td className="px-5 py-3 text-xs font-bold text-slate-400">{index + 1}</td>
                                        <td className="px-5 py-3">
                                            <span className="text-sm font-bold text-slate-700">{mode.name}</span>
                                        </td>
                                        {user?.role === 'super_admin' && (
                                            <td className="px-5 py-3 text-right">
                                                <div className="flex items-center justify-end space-x-1">
                                                    <button
                                                        onClick={() => openEditModal(mode)}
                                                        className="p-1.5 hover:bg-slate-100 rounded transition-colors text-slate-400 hover:text-slate-700"
                                                        title="Edit"
                                                    >
                                                        <Pencil className="w-3.5 h-3.5" />
                                                    </button>
                                                    <button
                                                        onClick={() => handleDelete(mode)}
                                                        className="p-1.5 hover:bg-rose-50 rounded transition-colors text-slate-400 hover:text-rose-600"
                                                        title="Delete"
                                                    >
                                                        <Trash2 className="w-3.5 h-3.5" />
                                                    </button>
                                                </div>
                                            </td>
                                        )}
                                    </tr>
                                ))
                            )}
                        </tbody>
                    </table>
                </div>
            </div>

            {/* Add / Edit Modal */}
            {isModalOpen && (
                <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
                    <div className="absolute inset-0 bg-slate-900/10 backdrop-blur-[1px]" onClick={closeModal} />
                    <div className="relative bg-white rounded border border-slate-200 shadow-xl w-full max-w-sm overflow-hidden animate-in fade-in zoom-in duration-150">
                        <div className="px-5 py-4 bg-slate-50 border-b border-slate-100 flex items-center justify-between">
                            <h3 className="text-sm font-bold text-slate-900 uppercase tracking-widest">
                                {editingMode ? 'Edit Payment Mode' : 'New Payment Mode'}
                            </h3>
                            <button onClick={closeModal} className="p-1 hover:bg-slate-200 rounded transition-colors">
                                <X className="w-5 h-5 text-slate-400" />
                            </button>
                        </div>

                        <form onSubmit={handleSubmit} className="p-5 space-y-5">
                            <div className="space-y-1.5">
                                <label className="text-xs font-bold text-slate-500 uppercase tracking-wider ml-0.5">Mode Name</label>
                                <input
                                    type="text"
                                    required
                                    value={formName}
                                    onChange={(e) => setFormName(e.target.value)}
                                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded text-sm outline-none focus:border-slate-900 transition-all font-bold"
                                    placeholder="e.g. Cash, UPI, Bank Transfer"
                                    autoFocus
                                />
                            </div>

                            <div className="flex gap-3 pt-3">
                                <button type="button" onClick={closeModal} className="flex-1 px-4 py-2.5 border border-slate-200 text-slate-500 font-bold rounded text-xs uppercase hover:bg-slate-50 transition-all">
                                    Cancel
                                </button>
                                <button
                                    type="submit"
                                    disabled={submitting}
                                    className="flex-1 px-4 py-2.5 bg-slate-900 text-white font-bold rounded text-xs uppercase hover:bg-black transition-all disabled:opacity-50 flex items-center justify-center space-x-2"
                                >
                                    {submitting ? <Loader2 className="w-4 h-4 animate-spin" /> : (
                                        <>
                                            <CreditCard className="w-4 h-4" />
                                            <span>{editingMode ? 'Update' : 'Create'}</span>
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

export default PaymentModes;
