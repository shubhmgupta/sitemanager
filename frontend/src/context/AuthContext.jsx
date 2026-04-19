import { createContext, useContext, useState, useEffect, useCallback, useMemo } from 'react';
import api from '../api/axios';

const AuthContext = createContext({
    user: null,
    loading: true,
    login: async () => {},
    logout: async () => {},
    switchSite: async () => {},
    siteChangeCounter: 0
});

export const AuthProvider = ({ children }) => {
    const [user, setUser] = useState(null);
    const [loading, setLoading] = useState(true);
    const [siteChangeCounter, setSiteChangeCounter] = useState(0);

    const checkAuth = useCallback(async () => {
        try {
            const savedUser = localStorage.getItem('user');
            if (savedUser) {
                setUser(JSON.parse(savedUser));
            }
        } catch (error) {
            console.error("Auth check failed", error);
        } finally {
            setLoading(false);
        }
    }, []);

    useEffect(() => {
        checkAuth();
    }, [checkAuth]);

    const login = useCallback(async (username, password) => {
        const formData = new FormData();
        formData.append('username', username);
        formData.append('password', password);

        const response = await api.post('/auth/login.php', formData);
        if (response.data.status) {
            setUser(response.data.data);
            localStorage.setItem('user', JSON.stringify(response.data.data));
            return { success: true };
        } else {
            return { success: false, message: response.data.message };
        }
    }, []);

    const logout = useCallback(async () => {
        try {
            await api.post('/auth/logout.php');
        } catch (error) {
            console.error("Logout failed", error);
        } finally {
            setUser(null);
            localStorage.removeItem('user');
        }
    }, []);

    const switchSite = useCallback(async (siteId) => {
        const formData = new FormData();
        formData.append('site_id', siteId === null ? '' : siteId);

        const response = await api.post('/sites/change_site.php', formData);
        if (response.data.status) {
            const updatedUser = {
                ...user,
                site_id: response.data.data.site_id,
                site_name: response.data.data.site_name
            };
            setUser(updatedUser);
            localStorage.setItem('user', JSON.stringify(updatedUser));
            // Increment counter to trigger re-fetch in components
            setSiteChangeCounter(prev => prev + 1);
            return { success: true };
        } else {
            return { success: false, message: response.data.message };
        }
    }, [user]);

    const value = useMemo(() => ({
        user,
        loading,
        login,
        logout,
        switchSite,
        siteChangeCounter
    }), [user, loading, login, logout, switchSite, siteChangeCounter]);

    return (
        <AuthContext.Provider value={value}>
            {children}
        </AuthContext.Provider>
    );
};

export const useAuth = () => useContext(AuthContext);
