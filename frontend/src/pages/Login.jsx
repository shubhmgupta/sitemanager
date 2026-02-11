import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { Lock, User, AlertCircle, Loader2 } from 'lucide-react';
import { toast } from 'react-hot-toast';

const Login = () => {
    const [username, setUsername] = useState('');
    const [password, setPassword] = useState('');
    const [error, setError] = useState('');
    const [loading, setLoading] = useState(false);
    const { login } = useAuth();
    const navigate = useNavigate();

    const handleSubmit = async (e) => {
        e.preventDefault();
        setError('');
        setLoading(true);

        try {
            const result = await login(username, password);
            if (result.success) {
                toast.success('Signed in successfully');
                navigate('/');
            } else {
                setError(result.message);
                toast.error(result.message || 'Login failed');
            }
        } catch (err) {
            setError('Something went wrong. Please try again.');
            toast.error('Connection error. Please try again.');
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="min-h-screen bg-slate-50 flex items-center justify-center p-6 font-sans antialiased">
            <div className="max-w-md w-full">
                <div className="bg-white rounded border border-slate-200 shadow-sm p-8">
                    <div className="text-center mb-8">
                        <div className="w-12 h-12 bg-slate-900 rounded flex items-center justify-center mx-auto mb-4">
                            <span className="text-white font-bold text-xl">S</span>
                        </div>
                        <h1 className="text-2xl font-bold text-slate-900">Sign In</h1>
                        <p className="text-sm text-slate-500 mt-1.5">Access your site management system</p>
                    </div>

                    <form onSubmit={handleSubmit} className="space-y-6">
                        <div className="min-h-[40px]">
                            {error && (
                                <div className="bg-rose-50 border border-rose-100 text-rose-600 px-4 py-3 rounded flex items-center space-x-3 text-sm animate-in fade-in slide-in-from-top-1 duration-200">
                                    <AlertCircle className="w-5 h-5 shrink-0" />
                                    <span>{error}</span>
                                </div>
                            )}
                        </div>

                        <div className="space-y-2">
                            <label className="text-xs font-bold text-slate-500 uppercase tracking-wider ml-0.5">Username</label>
                            <div className="relative group">
                                <User className="absolute left-3.5 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-400" />
                                <input
                                    type="text"
                                    required
                                    value={username}
                                    onChange={(e) => setUsername(e.target.value)}
                                    className="block w-full pl-10 pr-4 py-2.5 bg-white border border-slate-200 rounded text-sm focus:ring-1 focus:ring-slate-900 focus:border-slate-900 outline-none transition-all placeholder:text-slate-300"
                                    placeholder="Username"
                                />
                            </div>
                        </div>

                        <div className="space-y-2">
                            <label className="text-xs font-bold text-slate-500 uppercase tracking-wider ml-0.5">Password</label>
                            <div className="relative group">
                                <Lock className="absolute left-3.5 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-400" />
                                <input
                                    type="password"
                                    required
                                    value={password}
                                    onChange={(e) => setPassword(e.target.value)}
                                    className="block w-full pl-10 pr-4 py-2.5 bg-white border border-slate-200 rounded text-sm focus:ring-1 focus:ring-slate-900 focus:border-slate-900 outline-none transition-all placeholder:text-slate-300"
                                    placeholder="Password"
                                />
                            </div>
                        </div>

                        <button
                            type="submit"
                            disabled={loading}
                            className="w-full bg-slate-900 hover:bg-black text-white font-bold py-3 rounded text-sm transition-colors disabled:opacity-50 flex items-center justify-center space-x-2 mt-6 uppercase tracking-wider"
                        >
                            {loading ? <Loader2 className="w-5 h-5 animate-spin" /> : <span>Start Session</span>}
                        </button>
                    </form>
                </div>
                <p className="text-center mt-8 text-slate-300 text-xs uppercase font-bold tracking-widest">
                    SiteManager Pro &bull; 2026
                </p>
            </div>
        </div>
    );
};

export default Login;
