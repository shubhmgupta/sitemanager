import { useState, useEffect } from 'react';
import { Plus, Edit2, Trash2, Search, User, Mail, Shield, Loader2, X, MapPin, IndianRupee } from 'lucide-react';
import api from '../api/axios';
import { cn } from '../utils/cn';
import { toast } from 'react-hot-toast';

const Users = () => {
    const [users, setUsers] = useState([]);
    const [sites, setSites] = useState([]);
    const [loading, setLoading] = useState(true);
    const [search, setSearch] = useState('');
    const [isModalOpen, setIsModalOpen] = useState(false);
    const [editingUser, setEditingUser] = useState(null);
    const [formData, setFormData] = useState({ name: '', username: '', password: '', site_id: '' });
    const [submitting, setSubmitting] = useState(false);

    useEffect(() => {
        fetchInitialData();
    }, []);

    const fetchInitialData = async () => {
        try {
            const usersRes = await api.post('/users/users.php', new URLSearchParams({ action: 'fetch' }));
            const sitesRes = await api.post('/sites/site.php', new URLSearchParams({ action: 'fetch' }));

            if (usersRes.data.status) setUsers(usersRes.data.data);
            if (sitesRes.data.status) setSites(sitesRes.data.data);
        } catch (err) {
            console.error(err);
            toast.error("Failed to load initial data");
        } finally {
            setLoading(false);
        }
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        setSubmitting(true);
        try {
            const action = editingUser ? 'update' : 'create';
            const params = new URLSearchParams({
                action,
                name: formData.name,
                username: formData.username,
                site_id: formData.site_id
            });
            if (editingUser) params.append('id', editingUser.id);
            else params.append('password', formData.password);

            const res = await api.post('/users/users.php', params);
            if (res.data.status) {
                toast.success(res.data.message || 'User saved successfully');
                fetchInitialData();
                closeModal();
            } else {
                toast.error(res.data.message || 'Failed to save user');
            }
        } catch (err) {
            console.error(err);
            toast.error("An error occurred while saving user");
        } finally {
            setSubmitting(false);
        }
    };

    const handleDelete = async (id) => {
        if (!window.confirm('Are you sure you want to delete this user?')) return;
        try {
            const res = await api.post('/users/users.php', new URLSearchParams({ action: 'delete', id }));
            if (res.data.status) {
                toast.success(res.data.message || 'User deleted successfully');
                fetchInitialData();
            } else {
                toast.error(res.data.message || 'Failed to delete user');
            }
        } catch (err) {
            console.error(err);
            toast.error("An error occurred while deleting user");
        }
    };

    const openModal = (user = null) => {
        if (user) {
            setEditingUser(user);
            setFormData({
                name: user.name,
                username: user.username,
                password: '',
                site_id: users.find(u => u.id === user.id)?.site_id || ''
            });
        } else {
            setEditingUser(null);
            setFormData({ name: '', username: '', password: '', site_id: '' });
        }
        setIsModalOpen(true);
    };

    const closeModal = () => {
        setIsModalOpen(false);
        setEditingUser(null);
        setFormData({ name: '', username: '', password: '', site_id: '' });
    };

    const filteredUsers = users.filter(u =>
        u.name.toLowerCase().includes(search.toLowerCase()) ||
        u.username.toLowerCase().includes(search.toLowerCase())
    );

    return (
        <div className="space-y-4">
            <div className="flex items-center justify-between">
                <div>
                    <h1 className="text-lg font-bold text-slate-900 leading-tight">Users</h1>
                    <p className="text-[11px] text-slate-500">Manage site staff and admins</p>
                </div>
                <button
                    onClick={() => openModal()}
                    className="flex items-center space-x-1.5 bg-slate-900 hover:bg-black text-white px-3 py-1.5 rounded text-xs transition-colors"
                >
                    <Plus className="w-3.5 h-3.5" />
                    <span className="font-bold uppercase tracking-wider">Add User</span>
                </button>
            </div>

            <div className="bg-white rounded border border-slate-200 shadow-sm overflow-hidden">
                <div className="p-3 border-b border-slate-100 bg-slate-50/50">
                    <div className="relative max-w-xs">
                        <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-slate-400" />
                        <input
                            type="text"
                            placeholder="Find user..."
                            value={search}
                            onChange={(e) => setSearch(e.target.value)}
                            className="w-full pl-8 pr-3 py-1.5 bg-white border border-slate-200 rounded text-xs outline-none focus:border-slate-400 transition-colors"
                        />
                    </div>
                </div>

                <div className="overflow-x-auto">
                    <table className="w-full text-left border-collapse">
                        <thead>
                            <tr className="border-b border-slate-100 bg-slate-50/30">
                                <th className="px-4 py-2.5 text-[10px] font-bold text-slate-400 uppercase tracking-widest">User Profile</th>
                                <th className="px-4 py-2.5 text-[10px] font-bold text-slate-400 uppercase tracking-widest">Site Access</th>
                                <th className="px-4 py-2.5 text-[10px] font-bold text-slate-400 uppercase tracking-widest">Balance</th>
                                <th className="px-4 py-2.5 text-[10px] font-bold text-slate-400 uppercase tracking-widest text-right">Actions</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-50">
                            {loading ? (
                                <tr>
                                    <td colSpan="4" className="px-4 py-8 text-center text-slate-400">
                                        <Loader2 className="w-5 h-5 animate-spin mx-auto mb-1 text-slate-900" />
                                        <span className="text-[10px] font-medium uppercase tracking-tighter">Loading...</span>
                                    </td>
                                </tr>
                            ) : filteredUsers.length === 0 ? (
                                <tr>
                                    <td colSpan="4" className="px-4 py-8 text-center text-slate-400 text-[11px]">
                                        No user accounts found.
                                    </td>
                                </tr>
                            ) : (
                                filteredUsers.map((user) => (
                                    <tr key={user.id} className="hover:bg-slate-50/50 transition-colors group">
                                        <td className="px-4 py-2.5">
                                            <div className="flex items-center space-x-2.5">
                                                <div className="w-7 h-7 rounded bg-slate-100 flex items-center justify-center text-slate-500 font-bold text-[10px] group-hover:bg-slate-900 group-hover:text-white transition-colors shrink-0">
                                                    {user.name.charAt(0)}
                                                </div>
                                                <div>
                                                    <p className="font-bold text-slate-800 text-xs">{user.name}</p>
                                                    <p className="text-[10px] text-slate-400 font-medium tracking-tight">@{user.username}</p>
                                                </div>
                                            </div>
                                        </td>
                                        <td className="px-4 py-2.5">
                                            <div className="flex items-center space-x-1.5 text-slate-500">
                                                <MapPin className="w-3 h-3" />
                                                <span className="text-[11px] font-medium">{user.site_name}</span>
                                            </div>
                                        </td>
                                        <td className="px-4 py-2.5">
                                            <div className={cn(
                                                "inline-flex items-center px-2 py-0.5 rounded text-[10px] font-bold uppercase border",
                                                parseFloat(user.balance) >= 0
                                                    ? "bg-emerald-50 text-emerald-600 border-emerald-100"
                                                    : "bg-rose-50 text-rose-600 border-rose-100"
                                            )}>
                                                <IndianRupee className="w-2.5 h-2.5 mr-0.5" />
                                                {parseFloat(user.balance).toLocaleString()}
                                            </div>
                                        </td>
                                        <td className="px-4 py-2.5 text-right">
                                            <div className="flex items-center justify-end space-x-1">
                                                <button onClick={() => openModal(user)} className="p-1.5 hover:bg-slate-100 rounded text-slate-400 hover:text-slate-900 transition-colors">
                                                    <Edit2 className="w-3.5 h-3.5" />
                                                </button>
                                                <button onClick={() => handleDelete(user.id)} className="p-1.5 hover:bg-rose-50 rounded text-slate-400 hover:text-rose-600 transition-colors">
                                                    <Trash2 className="w-3.5 h-3.5" />
                                                </button>
                                            </div>
                                        </td>
                                    </tr>
                                ))
                            )}
                        </tbody>
                    </table>
                </div>
            </div>

            {isModalOpen && (
                <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
                    <div className="absolute inset-0 bg-slate-900/10 backdrop-blur-[1px]" onClick={closeModal} />
                    <div className="relative bg-white rounded border border-slate-200 shadow-xl w-full max-w-sm overflow-hidden animate-in fade-in zoom-in duration-150">
                        <div className="px-4 py-3 border-b border-slate-100 flex items-center justify-between">
                            <h3 className="text-xs font-bold text-slate-900 uppercase tracking-widest">
                                {editingUser ? 'Modify User' : 'New User Account'}
                            </h3>
                            <button onClick={closeModal} className="p-1 hover:bg-slate-100 rounded transition-colors">
                                <X className="w-4 h-4 text-slate-400" />
                            </button>
                        </div>

                        <form onSubmit={handleSubmit} className="p-4 space-y-4">
                            <div className="space-y-1">
                                <label className="text-[10px] font-bold text-slate-500 uppercase tracking-wider ml-0.5">Full Name</label>
                                <input
                                    type="text"
                                    required
                                    value={formData.name}
                                    onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                                    className="w-full px-3 py-1.5 bg-slate-50 border border-slate-200 rounded text-xs outline-none focus:border-slate-900 transition-all font-medium"
                                    placeholder="Enter full name"
                                />
                            </div>

                            <div className="grid grid-cols-2 gap-3">
                                <div className="space-y-1">
                                    <label className="text-[10px] font-bold text-slate-500 uppercase tracking-wider ml-0.5">Username</label>
                                    <input
                                        type="text"
                                        required
                                        value={formData.username}
                                        onChange={(e) => setFormData({ ...formData, username: e.target.value })}
                                        className="w-full px-3 py-1.5 bg-slate-50 border border-slate-200 rounded text-xs outline-none focus:border-slate-900 transition-all"
                                        placeholder="username"
                                    />
                                </div>
                                {!editingUser && (
                                    <div className="space-y-1">
                                        <label className="text-[10px] font-bold text-slate-500 uppercase tracking-wider ml-0.5">Password</label>
                                        <input
                                            type="password"
                                            required
                                            value={formData.password}
                                            onChange={(e) => setFormData({ ...formData, password: e.target.value })}
                                            className="w-full px-3 py-1.5 bg-slate-50 border border-slate-200 rounded text-xs outline-none focus:border-slate-900 transition-all"
                                            placeholder="••••••••"
                                        />
                                    </div>
                                )}
                            </div>

                            <div className="space-y-1">
                                <label className="text-[10px] font-bold text-slate-500 uppercase tracking-wider ml-0.5">Assign Site</label>
                                <select
                                    required
                                    value={formData.site_id}
                                    onChange={(e) => setFormData({ ...formData, site_id: e.target.value })}
                                    className="w-full px-3 py-1.5 bg-slate-50 border border-slate-200 rounded text-xs outline-none focus:border-slate-900 transition-all"
                                >
                                    <option value="">Select a site</option>
                                    {sites.map(site => (
                                        <option key={site.id} value={site.id}>{site.site_name || site.name}</option>
                                    ))}
                                </select>
                            </div>

                            <div className="flex gap-2 pt-2">
                                <button type="button" onClick={closeModal} className="flex-1 px-4 py-2 border border-slate-200 text-slate-500 font-bold rounded text-[10px] uppercase hover:bg-slate-50 transition-all">
                                    Cancel
                                </button>
                                <button
                                    type="submit"
                                    disabled={submitting}
                                    className="flex-1 px-4 py-2 bg-slate-900 text-white font-bold rounded text-[10px] uppercase hover:bg-black transition-all disabled:opacity-50 flex items-center justify-center"
                                >
                                    {submitting ? <Loader2 className="w-4 h-4 animate-spin" /> : editingUser ? 'Save Profile' : 'Create User'}
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            )}
        </div>
    );
};

export default Users;
