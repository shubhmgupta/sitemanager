import { useState, useEffect } from 'react';
import { Calendar, Filter, RotateCcw, Truck, ArrowRight, Loader2, ImageIcon, X, Plus, Camera } from 'lucide-react';
import api from '../api/axios';
import { cn } from '../utils/cn';
import { toast } from 'react-hot-toast';
import { useAuth } from '../context/AuthContext';

const VehicleRecords = () => {
    const { siteChangeCounter } = useAuth();
    const [records, setRecords] = useState([]);
    const [vehicles, setVehicles] = useState([]);
    const [loading, setLoading] = useState(true);
    const [selectedVehicle, setSelectedVehicle] = useState('');
    const [fromDate, setFromDate] = useState('');
    const [toDate, setToDate] = useState('');
    const [lightboxImage, setLightboxImage] = useState(null);
    const [isModalOpen, setIsModalOpen] = useState(false);
    const [submitting, setSubmitting] = useState(false);
    const [formData, setFormData] = useState({
        vehicle_id: '',
        opening_meter: '',
        closing_meter: '',
        record_date: new Date().toISOString().split('T')[0],
        opening_img: null,
        closing_img: null
    });

    useEffect(() => {
        fetchVehicles();
        fetchRecords();
    }, [siteChangeCounter]);

    const fetchVehicles = async () => {
        try {
            const res = await api.post('/vehicles/vehicle.php', new URLSearchParams({ action: 'fetch' }));
            if (res.data.status) {
                setVehicles(res.data.data);
            }
        } catch (err) {
            console.error(err);
        }
    };

    const fetchRecords = async () => {
        setLoading(true);
        try {
            const params = new URLSearchParams({ action: 'fetch_all' });
            if (selectedVehicle) params.append('vehicle_id', selectedVehicle);
            if (fromDate) params.append('from_date', fromDate);
            if (toDate) params.append('to_date', toDate);

            const res = await api.post('/vehicles/records.php', params);
            if (res.data.status) {
                setRecords(res.data.data);
            } else {
                toast.error(res.data.message || 'Failed to fetch records');
            }
        } catch (err) {
            console.error(err);
            toast.error('Failed to load records');
        } finally {
            setLoading(false);
        }
    };

    const handleResetFilters = () => {
        setSelectedVehicle('');
        setFromDate('');
        setToDate('');
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        setSubmitting(true);
        try {
            const fd = new FormData();
            fd.append('action', 'create');
            fd.append('vehicle_id', formData.vehicle_id);
            fd.append('opening_meter', formData.opening_meter);
            fd.append('closing_meter', formData.closing_meter);
            fd.append('record_date', formData.record_date);
            if (formData.opening_img) {
                fd.append('opening_img', formData.opening_img);
            }
            if (formData.closing_img) {
                fd.append('closing_img', formData.closing_img);
            }

            const res = await api.post('/vehicles/records.php', fd, {
                headers: { 'Content-Type': 'multipart/form-data' }
            });

            if (res.data.status) {
                toast.success(res.data.message || 'Record saved successfully');
                fetchRecords();
                setIsModalOpen(false);
                setFormData({
                    vehicle_id: '',
                    opening_meter: '',
                    closing_meter: '',
                    record_date: new Date().toISOString().split('T')[0],
                    opening_img: null,
                    closing_img: null
                });
            } else {
                toast.error(res.data.message || 'Failed to save record');
            }
        } catch (err) {
            console.error(err);
            toast.error('An error occurred while saving record');
        } finally {
            setSubmitting(false);
        }
    };

    useEffect(() => {
        if (!loading) {
            fetchRecords();
        }
    }, [selectedVehicle, fromDate, toDate]);

    const openLightbox = (imageUrl) => {
        setLightboxImage(imageUrl);
    };

    const closeLightbox = () => {
        setLightboxImage(null);
    };

    return (
        <div className="p-6 space-y-6">
            {/* Header */}
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
                <div>
                    <h1 className="text-2xl font-black text-slate-900">Vehicle Records</h1>
                    <p className="text-sm text-slate-500 mt-1">View and filter all meter readings</p>
                </div>
                <button
                    onClick={() => setIsModalOpen(true)}
                    className="px-4 py-2 bg-slate-900 hover:bg-black text-white font-bold rounded text-xs uppercase transition-colors flex items-center gap-2"
                >
                    <Plus className="w-4 h-4" />
                    Add Record
                </button>
            </div>

            {/* Filters */}
            <div className="bg-white rounded-lg border border-slate-200 p-4">
                <div className="flex items-center gap-2 mb-4">
                    <Filter className="w-4 h-4 text-slate-600" />
                    <h3 className="text-sm font-bold text-slate-900 uppercase tracking-wider">Filters</h3>
                </div>
                <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
                    <div className="space-y-1.5">
                        <label className="text-xs font-bold text-slate-500 uppercase tracking-wider">Vehicle</label>
                        <select
                            value={selectedVehicle}
                            onChange={(e) => setSelectedVehicle(e.target.value)}
                            className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded text-sm outline-none focus:border-slate-900"
                        >
                            <option value="">All Vehicles</option>
                            {vehicles.map(vehicle => (
                                <option key={vehicle.id} value={vehicle.id}>
                                    {vehicle.name} ({vehicle.number})
                                </option>
                            ))}
                        </select>
                    </div>
                    <div className="space-y-1.5">
                        <label className="text-xs font-bold text-slate-500 uppercase tracking-wider">From Date</label>
                        <input
                            type="date"
                            value={fromDate}
                            onChange={(e) => setFromDate(e.target.value)}
                            className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded text-sm outline-none focus:border-slate-900"
                        />
                    </div>
                    <div className="space-y-1.5">
                        <label className="text-xs font-bold text-slate-500 uppercase tracking-wider">To Date</label>
                        <input
                            type="date"
                            value={toDate}
                            onChange={(e) => setToDate(e.target.value)}
                            className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded text-sm outline-none focus:border-slate-900"
                        />
                    </div>
                    <div className="flex items-end">
                        <button
                            onClick={handleResetFilters}
                            className="w-full px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold rounded text-xs uppercase transition-colors flex items-center justify-center gap-2"
                        >
                            <RotateCcw className="w-4 h-4" />
                            Reset
                        </button>
                    </div>
                </div>
            </div>

            {/* Records Table */}
            <div className="bg-white rounded-lg border border-slate-200 overflow-hidden">
                {loading ? (
                    <div className="py-20 text-center">
                        <Loader2 className="w-8 h-8 animate-spin mx-auto text-slate-400" />
                    </div>
                ) : records.length === 0 ? (
                    <div className="py-20 text-center">
                        <Truck className="w-12 h-12 mx-auto text-slate-300 mb-3" />
                        <p className="text-sm text-slate-500">No records found</p>
                        <p className="text-xs text-slate-400 mt-1">Try adjusting your filters</p>
                    </div>
                ) : (
                    <div className="overflow-x-auto">
                        <table className="w-full">
                            <thead className="bg-slate-50 border-b border-slate-200">
                                <tr>
                                    <th className="px-4 py-3 text-left text-xs font-bold text-slate-600 uppercase tracking-wider">Date</th>
                                    <th className="px-4 py-3 text-left text-xs font-bold text-slate-600 uppercase tracking-wider">Vehicle</th>
                                    <th className="px-4 py-3 text-left text-xs font-bold text-slate-600 uppercase tracking-wider">Opening</th>
                                    <th className="px-4 py-3 text-left text-xs font-bold text-slate-600 uppercase tracking-wider">Closing</th>
                                    <th className="px-4 py-3 text-left text-xs font-bold text-slate-600 uppercase tracking-wider">Usage (Hrs)</th>
                                    <th className="px-4 py-3 text-center text-xs font-bold text-slate-600 uppercase tracking-wider">Images</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-slate-100">
                                {records.map((record) => (
                                    <tr key={record.id} className="hover:bg-slate-50 transition-colors">
                                        <td className="px-4 py-3 text-sm font-bold text-slate-900">
                                            {new Date(record.record_date).toLocaleDateString(undefined, {
                                                month: 'short',
                                                day: 'numeric',
                                                year: 'numeric'
                                            })}
                                        </td>
                                        <td className="px-4 py-3">
                                            <div className="flex flex-col">
                                                <span className="text-sm font-bold text-slate-900">{record.vehicle_name}</span>
                                                <span className="text-xs text-slate-500">{record.vehicle_number}</span>
                                            </div>
                                        </td>
                                        <td className="px-4 py-3 text-sm font-mono font-bold text-slate-700">
                                            {record.opening_meter}
                                        </td>
                                        <td className="px-4 py-3 text-sm font-mono font-bold text-slate-900">
                                            {record.closing_meter}
                                        </td>
                                        <td className="px-4 py-3">
                                            <span className="inline-flex items-center px-2.5 py-1 bg-slate-900 text-white text-xs font-black rounded">
                                                {record.closing_meter - record.opening_meter} hrs
                                            </span>
                                        </td>
                                        <td className="px-4 py-3">
                                            <div className="flex items-center justify-center gap-2">
                                                {record.meter_opening_img_url ? (
                                                    <button
                                                        onClick={() => openLightbox(`${import.meta.env.VITE_API_URL.replace('/api', '')}/${record.meter_opening_img_url}`)}
                                                        className="relative group"
                                                    >
                                                        <img
                                                            src={`${import.meta.env.VITE_API_URL.replace('/api', '')}/${record.meter_opening_img_url}`}
                                                            alt="Opening Meter"
                                                            className="w-12 h-12 object-cover rounded border-2 border-blue-200 hover:border-blue-500 transition-colors cursor-pointer"
                                                        />
                                                        <span className="absolute -top-1 -left-1 bg-blue-600 text-white text-[9px] font-bold px-1 rounded">O</span>
                                                    </button>
                                                ) : (
                                                    <div className="w-12 h-12 bg-slate-100 rounded border border-slate-200 flex items-center justify-center">
                                                        <span className="text-[9px] text-slate-400">No img</span>
                                                    </div>
                                                )}
                                                {record.meter_closing_img_url ? (
                                                    <button
                                                        onClick={() => openLightbox(`${import.meta.env.VITE_API_URL.replace('/api', '')}/${record.meter_closing_img_url}`)}
                                                        className="relative group"
                                                    >
                                                        <img
                                                            src={`${import.meta.env.VITE_API_URL.replace('/api', '')}/${record.meter_closing_img_url}`}
                                                            alt="Closing Meter"
                                                            className="w-12 h-12 object-cover rounded border-2 border-emerald-200 hover:border-emerald-500 transition-colors cursor-pointer"
                                                        />
                                                        <span className="absolute -top-1 -left-1 bg-emerald-600 text-white text-[9px] font-bold px-1 rounded">C</span>
                                                    </button>
                                                ) : (
                                                    <div className="w-12 h-12 bg-slate-100 rounded border border-slate-200 flex items-center justify-center">
                                                        <span className="text-[9px] text-slate-400">No img</span>
                                                    </div>
                                                )}
                                            </div>
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                )}
            </div>

            {/* Add Record Modal */}
            {isModalOpen && (
                <div className="fixed inset-0 bg-black bg-opacity-50 z-50 flex items-center justify-center p-4">
                    <div className="bg-white rounded-lg w-full max-w-md">
                        <div className="flex items-center justify-between p-4 border-b border-slate-200">
                            <h3 className="text-lg font-black text-slate-900">Add Vehicle Record</h3>
                            <button onClick={() => setIsModalOpen(false)} className="p-1 hover:bg-slate-200 rounded transition-colors">
                                <X className="w-5 h-5 text-slate-400" />
                            </button>
                        </div>
                        <form onSubmit={handleSubmit} className="p-4 space-y-4">
                            <div className="space-y-1.5">
                                <label className="text-xs font-bold text-slate-500 uppercase tracking-wider">Vehicle</label>
                                <select
                                    required
                                    value={formData.vehicle_id}
                                    onChange={(e) => setFormData({ ...formData, vehicle_id: e.target.value })}
                                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded text-sm outline-none focus:border-slate-900"
                                >
                                    <option value="">Select Vehicle</option>
                                    {vehicles.map(vehicle => (
                                        <option key={vehicle.id} value={vehicle.id}>
                                            {vehicle.name} ({vehicle.number})
                                        </option>
                                    ))}
                                </select>
                            </div>
                            <div className="space-y-1.5">
                                <label className="text-xs font-bold text-slate-500 uppercase tracking-wider">Date</label>
                                <input
                                    type="date"
                                    required
                                    value={formData.record_date}
                                    onChange={(e) => setFormData({ ...formData, record_date: e.target.value })}
                                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded text-sm outline-none focus:border-slate-900"
                                />
                            </div>
                            <div className="grid grid-cols-2 gap-4">
                                <div className="space-y-1.5">
                                    <label className="text-xs font-bold text-slate-500 uppercase tracking-wider">Opening Reading (Hrs)</label>
                                    <input
                                        type="number"
                                        required
                                        value={formData.opening_meter}
                                        onChange={(e) => setFormData({ ...formData, opening_meter: e.target.value })}
                                        className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded text-sm outline-none focus:border-slate-900 font-bold"
                                        placeholder="0.0"
                                    />
                                </div>
                                <div className="space-y-1.5">
                                    <label className="text-xs font-bold text-slate-500 uppercase tracking-wider">Closing Reading (Hrs)</label>
                                    <input
                                        type="number"
                                        required
                                        value={formData.closing_meter}
                                        onChange={(e) => setFormData({ ...formData, closing_meter: e.target.value })}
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
                                            onChange={(e) => setFormData({ ...formData, opening_img: e.target.files[0] })}
                                            className="hidden"
                                            id="opening-upload"
                                        />
                                        <label
                                            htmlFor="opening-upload"
                                            className="flex flex-col items-center justify-center p-3 border-2 border-dashed border-slate-200 rounded cursor-pointer hover:border-slate-400 hover:bg-slate-50 transition-all"
                                        >
                                            {formData.opening_img ? (
                                                <div className="flex items-center text-xs font-bold text-emerald-600">
                                                    <ImageIcon className="w-4 h-4 mr-1" />
                                                    <span className="truncate max-w-[80px]">{formData.opening_img.name}</span>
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
                                            onChange={(e) => setFormData({ ...formData, closing_img: e.target.files[0] })}
                                            className="hidden"
                                            id="closing-upload"
                                        />
                                        <label
                                            htmlFor="closing-upload"
                                            className="flex flex-col items-center justify-center p-3 border-2 border-dashed border-slate-200 rounded cursor-pointer hover:border-slate-400 hover:bg-slate-50 transition-all"
                                        >
                                            {formData.closing_img ? (
                                                <div className="flex items-center text-xs font-bold text-emerald-600">
                                                    <ImageIcon className="w-4 h-4 mr-1" />
                                                    <span className="truncate max-w-[80px]">{formData.closing_img.name}</span>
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
                                {submitting ? <Loader2 className="w-4 h-4 animate-spin" /> : 'Save Record'}
                            </button>
                        </form>
                    </div>
                </div>
            )}

            {/* Lightbox Modal */}
            {lightboxImage && (
                <div
                    className="fixed inset-0 bg-black bg-opacity-90 z-50 flex items-center justify-center p-4"
                    onClick={closeLightbox}
                >
                    <button
                        onClick={closeLightbox}
                        className="absolute top-4 right-4 p-2 bg-white rounded-full hover:bg-slate-100 transition-colors"
                    >
                        <X className="w-6 h-6 text-slate-900" />
                    </button>
                    <img
                        src={lightboxImage}
                        alt="Meter Reading"
                        className="max-w-full max-h-full object-contain"
                        onClick={(e) => e.stopPropagation()}
                    />
                </div>
            )}
        </div>
    );
};

export default VehicleRecords;
