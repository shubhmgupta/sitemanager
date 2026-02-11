import { useState, useEffect } from 'react';
import { Plus, Edit2, Trash2, Search, MapPin, Globe, Loader2, X } from 'lucide-react';
import api from '../api/axios';
import { cn } from '../utils/cn';
import { toast } from 'react-hot-toast';

const Sites = () => {
    const [sites, setSites] = useState([]);
    const [loading, setLoading] = useState(true);
    const [search, setSearch] = useState('');
    const [isModalOpen, setIsModalOpen] = useState(false);
    const [editingSite, setEditingSite] = useState(null);
    const [formData, setFormData] = useState({ name: '', url: '' });
    const [submitting, setSubmitting] = useState(false);

    useEffect(() => {
        fetchSites();
    }, []);

    const fetchSites = async () => {
        try {
            const fd = new FormData();
            fd.append('action', 'fetch');
            const res = await api.post('/sites/site.php', fd);
            if (res.data.status) {
                setSites(res.data.data);
            }
        } catch (err) {
            console.error(err);
            toast.error("Failed to load sites");
        } finally {
            setLoading(false);
        }
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        setSubmitting(true);
        try {
            const fd = new FormData();
            fd.append('action', editingSite ? 'update' : 'create');
            if (editingSite) fd.append('id', editingSite.id);
            fd.append('site_name', formData.name);
            fd.append('site_url', formData.url);

            const res = await api.post('/sites/site.php', fd);
            if (res.data.status) {
                toast.success(res.data.message || 'Site saved successfully');
                fetchSites();
                closeModal();
            } else {
                toast.error(res.data.message || 'Failed to save site');
            }
        } catch (err) {
            console.error(err);
            toast.error('An error occurred while saving the site');
        } finally {
            setSubmitting(false);
        }
    };

    const handleDelete = async (id) => {
        if (!window.confirm('Are you sure you want to delete this site?')) return;
        try {
            const fd = new FormData();
            fd.append('action', 'delete');
            fd.append('id', id);
            const res = await api.post('/sites/site.php', fd);
            if (res.data.status) {
                toast.success(res.data.message || 'Site deleted successfully');
                fetchSites();
            } else {
                toast.error(res.data.message || 'Failed to delete site');
            }
        } catch (err) {
            console.error(err);
            toast.error('An error occurred while deleting the site');
        }
    };

    const openModal = (site = null) => {
        if (site) {
            setEditingSite(site);
            setFormData({ name: site.site_name || site.name, url: site.site_url || '' });
        } else {
            setEditingSite(null);
            setFormData({ name: '', url: '' });
        }
        setIsModalOpen(true);
    };

    const closeModal = () => {
        setIsModalOpen(false);
        setEditingSite(null);
        setFormData({ name: '', url: '' });
    };

    const filteredSites = sites.filter(s =>
        (s.site_name || s.name || '').toLowerCase().includes(search.toLowerCase())
    );

    return (
        <div className="space-y-4">
            <div className="flex items-center justify-between">
                <div>
                    <h1 className="text-lg font-bold text-slate-900 leading-tight">Sites</h1>
                    <p className="text-[11px] text-slate-500">Manage site locations</p>
                </div>
                <button
                    onClick={() => openModal()}
                    className="flex items-center space-x-1.5 bg-slate-900 hover:bg-black text-white px-3 py-1.5 rounded text-xs transition-colors"
                >
                    <Plus className="w-3.5 h-3.5" />
                    <span className="font-bold uppercase tracking-wider">Add Site</span>
                </button>
            </div>

            <div className="bg-white rounded border border-slate-200 shadow-sm overflow-hidden">
                <div className="p-3 border-b border-slate-100 bg-slate-50/50">
                    <div className="relative max-w-xs">
                        <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-slate-400" />
                        <input
                            type="text"
                            placeholder="Find site..."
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
                                <th className="px-4 py-2.5 text-[10px] font-bold text-slate-400 uppercase tracking-widest">Site Detail</th>
                                <th className="px-4 py-2.5 text-[10px] font-bold text-slate-400 uppercase tracking-widest">URL / Info</th>
                                <th className="px-4 py-2.5 text-[10px] font-bold text-slate-400 uppercase tracking-widest text-right">Actions</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-50">
                            {loading ? (
                                <tr>
                                    <td colSpan="3" className="px-4 py-8 text-center text-slate-400">
                                        <Loader2 className="w-5 h-5 animate-spin mx-auto mb-1 text-slate-900" />
                                        <span className="text-[10px] font-medium uppercase tracking-tighter">Loading...</span>
                                    </td>
                                </tr>
                            ) : filteredSites.length === 0 ? (
                                <tr>
                                    <td colSpan="3" className="px-4 py-8 text-center text-slate-400 text-[11px]">
                                        No sites records found.
                                    </td>
                                </tr>
                            ) : (
                                filteredSites.map((site) => (
                                    <tr key={site.id} className="hover:bg-slate-50/50 transition-colors group">
                                        <td className="px-4 py-2.5">
                                            <div className="flex items-center space-x-2.5">
                                                <div className="w-6 h-6 rounded bg-slate-100 flex items-center justify-center text-slate-500 group-hover:bg-slate-900 group-hover:text-white transition-colors shrink-0">
                                                    <MapPin className="w-3.5 h-3.5" />
                                                </div>
                                                <span className="font-bold text-slate-800 text-xs truncate max-w-[150px]">{site.site_name || site.name}</span>
                                            </div>
                                        </td>
                                        <td className="px-4 py-2.5">
                                            <div className="flex items-center space-x-1.5 text-slate-500">
                                                <Globe className="w-3 h-3" />
                                                <span className="text-[11px] truncate max-w-[200px]">{site.site_url || 'No URL'}</span>
                                            </div>
                                        </td>
                                        <td className="px-4 py-2.5 text-right">
                                            <div className="flex items-center justify-end space-x-1">
                                                <button onClick={() => openModal(site)} className="p-1.5 hover:bg-slate-100 rounded text-slate-400 hover:text-slate-900 transition-colors">
                                                    <Edit2 className="w-3.5 h-3.5" />
                                                </button>
                                                <button onClick={() => handleDelete(site.id)} className="p-1.5 hover:bg-rose-50 rounded text-slate-400 hover:text-rose-600 transition-colors">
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
                                {editingSite ? 'Edit Site' : 'New Site Entry'}
                            </h3>
                            <button onClick={closeModal} className="p-1 hover:bg-slate-100 rounded transition-colors">
                                <X className="w-4 h-4 text-slate-400" />
                            </button>
                        </div>

                        <form onSubmit={handleSubmit} className="p-4 space-y-4">
                            <div className="space-y-1">
                                <label className="text-[10px] font-bold text-slate-500 uppercase tracking-wider ml-0.5">Site Name</label>
                                <input
                                    type="text"
                                    required
                                    value={formData.name}
                                    onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                                    className="w-full px-3 py-1.5 bg-slate-50 border border-slate-200 rounded text-xs outline-none focus:border-slate-900 transition-all font-medium"
                                    placeholder="Site name"
                                />
                            </div>

                            <div className="space-y-1">
                                <label className="text-[10px] font-bold text-slate-500 uppercase tracking-wider ml-0.5">URL / Note</label>
                                <input
                                    type="text"
                                    value={formData.url}
                                    onChange={(e) => setFormData({ ...formData, url: e.target.value })}
                                    className="w-full px-3 py-1.5 bg-slate-50 border border-slate-200 rounded text-xs outline-none focus:border-slate-900 transition-all"
                                    placeholder="Enter info"
                                />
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
                                    {submitting ? <Loader2 className="w-4 h-4 animate-spin" /> : editingSite ? 'Save Changes' : 'Create Site'}
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            )}
        </div>
    );
};

export default Sites;
