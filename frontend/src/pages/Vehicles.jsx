import { useState, useEffect } from 'react';
import { Plus, Edit2, Trash2, Search, Truck, Hash, Calendar, Loader2, X, ClipboardList, Camera, ArrowRight, IndianRupee, Image as ImageIcon } from 'lucide-react';
import api from '../api/axios';
import { cn } from '../utils/cn';
import { toast } from 'react-hot-toast';
import { useAuth } from '../context/AuthContext';

const Vehicles = () => {
    const { siteChangeCounter, user } = useAuth();
    const [vehicles, setVehicles] = useState([]);
    const [loading, setLoading] = useState(true);
    const [search, setSearch] = useState('');
    const [isModalOpen, setIsModalOpen] = useState(false);
    const [isRecordModalOpen, setIsRecordModalOpen] = useState(false);
    const [selectedVehicle, setSelectedVehicle] = useState(null);
    const [records, setRecords] = useState([]);
    const [loadingRecords, setLoadingRecords] = useState(false);
    const [editingVehicle, setEditingVehicle] = useState(null);
    const [formData, setFormData] = useState({ name: '', number: '' });
    const [recordFormData, setRecordFormData] = useState({
        opening_meter: '',
        closing_meter: '',
        record_date: new Date().toISOString().split('T')[0],
        opening_img: null,
        closing_img: null
    });
    const [submitting, setSubmitting] = useState(false);

    useEffect(() => {
        fetchVehicles();
    }, [siteChangeCounter]);

    const fetchVehicles = async () => {
        try {
            const res = await api.post('/vehicles/vehicle.php', new URLSearchParams({ action: 'fetch' }));
            if (res.data.status) {
                setVehicles(res.data.data);
            }
        } catch (err) {
            console.error(err);
            toast.error("Failed to load vehicles");
        } finally {
            setLoading(false);
        }
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        setSubmitting(true);
        try {
            const action = editingVehicle ? 'update' : 'create';
            const params = new URLSearchParams({
                action,
                name: formData.name,
                number: formData.number,
            });
            if (editingVehicle) params.append('id', editingVehicle.id);

            const res = await api.post('/vehicles/vehicle.php', params);
            if (res.data.status) {
                toast.success(res.data.message || 'Vehicle saved successfully');
                fetchVehicles();
                closeModal();
            } else {
                toast.error(res.data.message || 'Failed to save vehicle');
            }
        } catch (err) {
            console.error(err);
            toast.error("An error occurred while saving vehicle");
        } finally {
            setSubmitting(false);
        }
    };

    const handleRecordSubmit = async (e) => {
        e.preventDefault();
        setSubmitting(true);
        try {
            const fd = new FormData();
            fd.append('action', 'create');
            fd.append('vehicle_id', selectedVehicle.id);
            fd.append('opening_meter', recordFormData.opening_meter);
            fd.append('closing_meter', recordFormData.closing_meter);
            fd.append('record_date', recordFormData.record_date);
            if (recordFormData.opening_img) {
                fd.append('opening_img', recordFormData.opening_img);
            }
            if (recordFormData.closing_img) {
                fd.append('closing_img', recordFormData.closing_img);
            }

            const res = await api.post('/vehicles/records.php', fd, {
                headers: { 'Content-Type': 'multipart/form-data' }
            });

            if (res.data.status) {
                toast.success(res.data.message || 'Reading saved successfully');
                fetchRecords(selectedVehicle.id);
                setIsRecordModalOpen(false);
                setRecordFormData({
                    opening_meter: '',
                    closing_meter: '',
                    record_date: new Date().toISOString().split('T')[0],
                    opening_img: null,
                    closing_img: null
                });
            } else {
                toast.error(res.data.message || 'Failed to save reading');
            }
        } catch (err) {
            console.error(err);
            toast.error("An error occurred while saving reading");
        } finally {
            setSubmitting(false);
        }
    };

    const fetchRecords = async (vehicleId) => {
        setLoadingRecords(true);
        try {
            const res = await api.post('/vehicles/records.php', new URLSearchParams({
                action: 'fetch',
                vehicle_id: vehicleId
            }));
            if (res.data.status) {
                setRecords(res.data.data);
            }
        } catch (err) {
            console.error(err);
            toast.error("Failed to load records");
        } finally {
            setLoadingRecords(false);
        }
    };

    const handleDelete = async (id) => {
        if (!window.confirm('Are you sure you want to delete this vehicle?')) return;
        try {
            const res = await api.post('/vehicles/vehicle.php', new URLSearchParams({ action: 'delete', id }));
            if (res.data.status) {
                toast.success(res.data.message || 'Vehicle deleted successfully');
                fetchVehicles();
            } else {
                toast.error(res.data.message || 'Failed to delete vehicle');
            }
        } catch (err) {
            console.error(err);
            toast.error("An error occurred while deleting vehicle");
        }
    };

    const openModal = (vehicle = null) => {
        if (vehicle) {
            setEditingVehicle(vehicle);
            setFormData({ name: vehicle.name, number: vehicle.number });
        } else {
            setEditingVehicle(null);
            setFormData({ name: '', number: '' });
        }
        setIsModalOpen(true);
    };

    const openRecordModal = (vehicle) => {
        setSelectedVehicle(vehicle);
        fetchRecords(vehicle.id);
        setIsRecordModalOpen(true);
    };

    const closeModal = () => {
        setIsModalOpen(false);
        setEditingVehicle(null);
        setFormData({ name: '', number: '' });
    };

    const filteredVehicles = vehicles.filter(v =>
        v.name.toLowerCase().includes(search.toLowerCase()) ||
        v.number.toLowerCase().includes(search.toLowerCase())
    );

    return (
        <div className="space-y-6">
            <div className="flex items-center justify-between">
                <div>
                    <h1 className="text-2xl font-bold text-slate-900 leading-tight">Vehicles</h1>
                    <p className="text-sm text-slate-500">Track site machinery and fleet</p>
                </div>
                <button
                    onClick={() => openModal()}
                    className="flex items-center space-x-2 bg-slate-900 hover:bg-black text-white px-4 py-2 rounded text-sm transition-colors"
                >
                    <Plus className="w-4 h-4" />
                    <span className="font-bold uppercase tracking-wider">Add Vehicle</span>
                </button>
            </div>

            <div className="bg-white rounded border border-slate-200 shadow-sm overflow-hidden">
                <div className="p-4 border-b border-slate-100 bg-slate-50/50">
                    <div className="relative max-w-sm">
                        <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                        <input
                            type="text"
                            placeholder="Find vehicle..."
                            value={search}
                            onChange={(e) => setSearch(e.target.value)}
                            className="w-full pl-9 pr-4 py-2 bg-white border border-slate-200 rounded text-sm outline-none focus:border-slate-400 transition-colors"
                        />
                    </div>
                </div>

                <div className="overflow-x-auto">
                    <table className="w-full text-left border-collapse">
                        <thead>
                            <tr className="border-b border-slate-100 bg-slate-50/30">
                                <th className="px-5 py-3 text-xs font-bold text-slate-400 uppercase tracking-widest">Asset Details</th>
                                <th className="px-5 py-3 text-xs font-bold text-slate-400 uppercase tracking-widest">Reg Number</th>
                                <th className="px-5 py-3 text-xs font-bold text-slate-400 uppercase tracking-widest text-right">Actions</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-50">
                            {loading ? (
                                <tr>
                                    <td colSpan="3" className="px-5 py-10 text-center text-slate-400">
                                        <Loader2 className="w-6 h-6 animate-spin mx-auto mb-2 text-slate-900" />
                                        <span className="text-xs font-medium uppercase tracking-tighter">Loading...</span>
                                    </td>
                                </tr>
                            ) : filteredVehicles.length === 0 ? (
                                <tr>
                                    <td colSpan="3" className="px-5 py-10 text-center text-slate-400 text-sm">
                                        No vehicle records found.
                                    </td>
                                </tr>
                            ) : (
                                filteredVehicles.map((vehicle) => (
                                    <tr key={vehicle.id} className="hover:bg-slate-50/50 transition-colors group">
                                        <td className="px-5 py-3">
                                            <div className="flex items-center space-x-3">
                                                <div className="w-8 h-8 rounded bg-slate-100 flex items-center justify-center text-slate-500 group-hover:bg-slate-900 group-hover:text-white transition-colors shrink-0">
                                                    <Truck className="w-4 h-4" />
                                                </div>
                                                <div>
                                                    <span className="font-bold text-slate-800 text-sm">{vehicle.name}</span>
                                                    <p className="text-xs text-slate-400 uppercase font-bold tracking-tighter">
                                                        Added: {new Date(vehicle.created_at).toLocaleDateString()}
                                                    </p>
                                                </div>
                                            </div>
                                        </td>
                                        <td className="px-5 py-3">
                                            <div className="inline-block px-2.5 py-1 bg-slate-100 border border-slate-200 rounded text-xs font-mono font-bold text-slate-600 uppercase tracking-tight">
                                                {vehicle.number}
                                            </div>
                                        </td>
                                        <td className="px-5 py-3 text-right">
                                            <div className="flex items-center justify-end space-x-2">
                                                <button
                                                    onClick={() => openRecordModal(vehicle)}
                                                    className="p-2 hover:bg-slate-100 rounded text-slate-400 hover:text-blue-600 transition-colors"
                                                    title="Usage Records"
                                                >
                                                    <ClipboardList className="w-4 h-4" />
                                                </button>
                                                {user?.role === 'super_admin' && (
                                                    <>
                                                        <button onClick={() => openModal(vehicle)} className="p-2 hover:bg-slate-100 rounded text-slate-400 hover:text-slate-900 transition-colors">
                                                            <Edit2 className="w-4 h-4" />
                                                        </button>
                                                        <button onClick={() => handleDelete(vehicle.id)} className="p-2 hover:bg-rose-50 rounded text-slate-400 hover:text-rose-600 transition-colors">
                                                            <Trash2 className="w-4 h-4" />
                                                        </button>
                                                    </>
                                                )}
                                            </div>
                                        </td>
                                    </tr>
                                ))
                            )}
                        </tbody>
                    </table>
                </div>
            </div>

            {/* Vehicle Edit/Create Modal */}
            {isModalOpen && (
                <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
                    <div className="absolute inset-0 bg-slate-900/10 backdrop-blur-[1px]" onClick={closeModal} />
                    <div className="relative bg-white rounded border border-slate-200 shadow-xl w-full max-w-sm overflow-hidden animate-in fade-in zoom-in duration-150">
                        <div className="px-5 py-4 border-b border-slate-100 flex items-center justify-between">
                            <h3 className="text-sm font-bold text-slate-900 uppercase tracking-widest">
                                {editingVehicle ? 'Edit Vehicle' : 'New Vehicle Entry'}
                            </h3>
                            <button onClick={closeModal} className="p-1 hover:bg-slate-100 rounded transition-colors">
                                <X className="w-5 h-5 text-slate-400" />
                            </button>
                        </div>

                        <form onSubmit={handleSubmit} className="p-5 space-y-5">
                            <div className="space-y-1.5">
                                <label className="text-xs font-bold text-slate-500 uppercase tracking-wider ml-0.5">Asset Name / Model</label>
                                <input
                                    type="text"
                                    required
                                    value={formData.name}
                                    onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded text-sm outline-none focus:border-slate-900 transition-all font-medium"
                                    placeholder="e.g. TATA Tipper"
                                />
                            </div>

                            <div className="space-y-1.5">
                                <label className="text-xs font-bold text-slate-500 uppercase tracking-wider ml-0.5">Registration Num</label>
                                <input
                                    type="text"
                                    required
                                    value={formData.number}
                                    onChange={(e) => setFormData({ ...formData, number: e.target.value })}
                                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded text-sm outline-none focus:border-slate-900 transition-all font-mono"
                                    placeholder="MH 01 AB 1234"
                                />
                            </div>

                            <div className="flex gap-3 pt-2">
                                <button type="button" onClick={closeModal} className="flex-1 px-4 py-2.5 border border-slate-200 text-slate-500 font-bold rounded text-xs uppercase hover:bg-slate-50 transition-all">
                                    Cancel
                                </button>
                                <button
                                    type="submit"
                                    disabled={submitting}
                                    className="flex-1 px-4 py-2.5 bg-slate-900 text-white font-bold rounded text-xs uppercase hover:bg-black transition-all disabled:opacity-50 flex items-center justify-center"
                                >
                                    {submitting ? <Loader2 className="w-4 h-4 animate-spin" /> : editingVehicle ? 'Update Entry' : 'Create Entry'}
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            )}

            {/* Meter Records Modal */}
            {isRecordModalOpen && (
                <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
                    <div className="absolute inset-0 bg-slate-900/20 backdrop-blur-sm" onClick={() => setIsRecordModalOpen(false)} />
                    <div className="relative bg-white rounded border border-slate-200 shadow-2xl w-full max-w-2xl overflow-hidden animate-in fade-in zoom-in duration-200 flex flex-col max-h-[90vh]">
                        <div className="px-5 py-4 border-b border-slate-100 flex items-center justify-between bg-slate-50">
                            <div>
                                <h3 className="text-sm font-bold text-slate-900 uppercase tracking-widest">Vehicle Log: {selectedVehicle?.name}</h3>
                                <p className="text-xs text-slate-500 font-bold">{selectedVehicle?.number}</p>
                            </div>
                            <button onClick={() => setIsRecordModalOpen(false)} className="p-1 hover:bg-slate-200 rounded transition-colors">
                                <X className="w-5 h-5 text-slate-400" />
                            </button>
                        </div>

                        <div className="flex-1 overflow-y-auto p-5 flex flex-col md:flex-row gap-6">
                            {/* Record Form */}
                            <div className="w-full md:w-1/2 space-y-5">
                                <h4 className="text-xs font-black text-slate-900 uppercase tracking-tighter border-b border-slate-100 pb-2">New Reading Entry</h4>
                                <form onSubmit={handleRecordSubmit} className="space-y-4">
                                    <div className="space-y-1.5">
                                        <label className="text-xs font-bold text-slate-500 uppercase tracking-wider">Reading Date</label>
                                        <input
                                            type="date"
                                            required
                                            value={recordFormData.record_date}
                                            onChange={(e) => setRecordFormData({ ...recordFormData, record_date: e.target.value })}
                                            className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded text-sm outline-none focus:border-slate-900"
                                        />
                                    </div>
                                    <div className="grid grid-cols-2 gap-4">
                                        <div className="space-y-1.5">
                                            <label className="text-xs font-bold text-slate-500 uppercase tracking-wider">Opening Reading (Hrs)</label>
                                            <input
                                                type="number"
                                                required
                                                value={recordFormData.opening_meter}
                                                onChange={(e) => setRecordFormData({ ...recordFormData, opening_meter: e.target.value })}
                                                className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded text-sm outline-none focus:border-slate-900 font-bold"
                                                placeholder="0.0"
                                            />
                                        </div>
                                        <div className="space-y-1.5">
                                            <label className="text-xs font-bold text-slate-500 uppercase tracking-wider">Closing Reading (Hrs)</label>
                                            <input
                                                type="number"
                                                required
                                                value={recordFormData.closing_meter}
                                                onChange={(e) => setRecordFormData({ ...recordFormData, closing_meter: e.target.value })}
                                                className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded text-sm outline-none focus:border-slate-900 font-bold"
                                                placeholder="0.0"
                                            />
                                        </div>
                                    </div>
                                    <div className="grid grid-cols-2 gap-4">
                                        <div className="space-y-1.5">
                                            <label className="text-xs font-bold text-slate-500 uppercase tracking-wider">Opening Photo</label>
                                            <div className="relative group/file">
                                                <input
                                                    type="file"
                                                    accept="image/*"
                                                    onChange={(e) => setRecordFormData({ ...recordFormData, opening_img: e.target.files[0] })}
                                                    className="hidden"
                                                    id="opening-img-upload"
                                                />
                                                <label
                                                    htmlFor="opening-img-upload"
                                                    className="flex flex-col items-center justify-center p-3 border-2 border-dashed border-slate-200 rounded cursor-pointer hover:border-slate-400 hover:bg-slate-50 transition-all"
                                                >
                                                    {recordFormData.opening_img ? (
                                                        <div className="flex items-center text-xs font-bold text-emerald-600">
                                                            <ImageIcon className="w-4 h-4 mr-1" />
                                                            <span className="truncate max-w-[80px]">{recordFormData.opening_img.name}</span>
                                                        </div>
                                                    ) : (
                                                        <>
                                                            <Camera className="w-4 h-4 text-slate-400 mb-1" />
                                                            <span className="text-xs font-bold text-slate-500">Upload</span>
                                                        </>
                                                    )}
                                                </label>
                                            </div>
                                        </div>
                                        <div className="space-y-1.5">
                                            <label className="text-xs font-bold text-slate-500 uppercase tracking-wider">Closing Photo</label>
                                            <div className="relative group/file">
                                                <input
                                                    type="file"
                                                    accept="image/*"
                                                    onChange={(e) => setRecordFormData({ ...recordFormData, closing_img: e.target.files[0] })}
                                                    className="hidden"
                                                    id="closing-img-upload"
                                                />
                                                <label
                                                    htmlFor="closing-img-upload"
                                                    className="flex flex-col items-center justify-center p-3 border-2 border-dashed border-slate-200 rounded cursor-pointer hover:border-slate-400 hover:bg-slate-50 transition-all"
                                                >
                                                    {recordFormData.closing_img ? (
                                                        <div className="flex items-center text-xs font-bold text-emerald-600">
                                                            <ImageIcon className="w-4 h-4 mr-1" />
                                                            <span className="truncate max-w-[80px]">{recordFormData.closing_img.name}</span>
                                                        </div>
                                                    ) : (
                                                        <>
                                                            <Camera className="w-4 h-4 text-slate-400 mb-1" />
                                                            <span className="text-xs font-bold text-slate-500">Upload</span>
                                                        </>
                                                    )}
                                                </label>
                                            </div>
                                        </div>
                                    </div>
                                    <button
                                        type="submit"
                                        disabled={submitting}
                                        className="w-full py-2.5 bg-slate-900 text-white font-bold rounded text-xs uppercase hover:bg-black transition-all disabled:opacity-50 flex items-center justify-center"
                                    >
                                        {submitting ? <Loader2 className="w-4 h-4 animate-spin" /> : 'Save Reading'}
                                    </button>
                                </form>
                            </div>

                            {/* History List */}
                            <div className="w-full md:w-1/2 flex flex-col">
                                <h4 className="text-xs font-black text-slate-900 uppercase tracking-tighter border-b border-slate-100 pb-2 mb-3">Reading History</h4>
                                <div className="flex-1 space-y-2 overflow-y-auto pr-2">
                                    {loadingRecords ? (
                                        <div className="py-10 text-center">
                                            <Loader2 className="w-5 h-5 animate-spin mx-auto text-slate-400" />
                                        </div>
                                    ) : records.length === 0 ? (
                                        <div className="py-10 text-center text-xs text-slate-400 italic">
                                            No logs found.
                                        </div>
                                    ) : (
                                        records.map((record) => (
                                            <div key={record.id} className="p-3 rounded border border-slate-100 bg-slate-50 group/item hover:border-slate-300 transition-colors">
                                                <div className="flex justify-between items-start mb-2">
                                                    <span className="text-xs font-black text-slate-900">{new Date(record.record_date).toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' })}</span>
                                                    <div className="flex gap-2">
                                                        {record.meter_opening_img_url && (
                                                            <a
                                                                href={`${import.meta.env.VITE_API_URL.replace('/api', '')}/${record.meter_opening_img_url}`}
                                                                target="_blank"
                                                                rel="noreferrer"
                                                                className="text-blue-600 hover:text-blue-800 flex items-center gap-1"
                                                                title="Opening Meter"
                                                            >
                                                                <ImageIcon className="w-4 h-4" />
                                                                <span className="text-[9px] font-bold">O</span>
                                                            </a>
                                                        )}
                                                        {record.meter_closing_img_url && (
                                                            <a
                                                                href={`${import.meta.env.VITE_API_URL.replace('/api', '')}/${record.meter_closing_img_url}`}
                                                                target="_blank"
                                                                rel="noreferrer"
                                                                className="text-emerald-600 hover:text-emerald-800 flex items-center gap-1"
                                                                title="Closing Meter"
                                                            >
                                                                <ImageIcon className="w-4 h-4" />
                                                                <span className="text-[9px] font-bold">C</span>
                                                            </a>
                                                        )}
                                                    </div>
                                                </div>
                                                <div className="flex items-center space-x-3 text-slate-700">
                                                    <div className="flex flex-col">
                                                        <span className="text-[9px] font-bold text-slate-400 uppercase tracking-tighter">Opening</span>
                                                        <span className="text-xs font-bold font-mono">{record.opening_meter}</span>
                                                    </div>
                                                    <ArrowRight className="w-3.5 h-3.5 text-slate-300" />
                                                    <div className="flex flex-col">
                                                        <span className="text-[9px] font-bold text-slate-400 uppercase tracking-tighter">Closing</span>
                                                        <span className="text-xs font-bold font-mono text-slate-900">{record.closing_meter}</span>
                                                    </div>
                                                    <div className="flex-1 text-right">
                                                        <span className="text-[9px] font-bold text-slate-400 uppercase tracking-tighter block">Usage</span>
                                                        <span className="text-xs font-black bg-slate-900 text-white px-2 py-0.5 rounded leading-none">
                                                            {record.closing_meter - record.opening_meter} hrs
                                                        </span>
                                                    </div>
                                                </div>
                                            </div>
                                        ))
                                    )}
                                </div>
                            </div>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
};

export default Vehicles;
