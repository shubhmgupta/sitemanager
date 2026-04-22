import { useState } from 'react'
import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext';
import ProtectedRoute from './components/ProtectedRoute';
import Layout from './components/Layout';
import Login from './pages/Login';
import Dashboard from './pages/Dashboard';
import Sites from './pages/Sites';
import Users from './pages/Users';
import Accounts from './pages/Accounts';
import PaymentModes from './pages/PaymentModes';
import Transactions from './pages/Transactions';
import AllTransactions from './pages/AllTransactions';
import Attendances from './pages/Attendances';
import AttendanceRegister from './pages/AttendanceRegister';

import { Toaster } from 'react-hot-toast';

function App() {
  return (
    <AuthProvider>
      <Toaster position="top-right" toastOptions={{ duration: 3000, className: 'text-xs font-bold' }} />
      <Router>
        <Routes>
          <Route path="/login" element={<Login />} />

          <Route path="/" element={
            <ProtectedRoute allowedRoles={['super_admin', 'admin']}>
              <Layout>
                <Dashboard />
              </Layout>
            </ProtectedRoute>
          } />

          <Route path="/sites" element={
            <ProtectedRoute allowedRoles={['super_admin', 'admin']}>
              <Layout>
                <Sites />
              </Layout>
            </ProtectedRoute>
          } />

          <Route path="/users" element={
            <ProtectedRoute allowedRoles={['super_admin', 'admin']}>
              <Layout>
                <Users />
              </Layout>
            </ProtectedRoute>
          } />

          <Route path="/accounts" element={
            <ProtectedRoute>
              <Layout>
                <Accounts />
              </Layout>
            </ProtectedRoute>
          } />

          <Route path="/payment-modes" element={
            <ProtectedRoute allowedRoles={['super_admin', 'admin']}>
              <Layout>
                <PaymentModes />
              </Layout>
            </ProtectedRoute>
          } />

          <Route path="/transactions" element={
            <ProtectedRoute>
              <Layout>
                <Transactions />
              </Layout>
            </ProtectedRoute>
          } />

          <Route path="/all-transactions" element={
            <ProtectedRoute allowedRoles={['super_admin', 'admin']}>
              <Layout>
                <AllTransactions />
              </Layout>
            </ProtectedRoute>
          } />

          <Route path="/attendances" element={
            <ProtectedRoute allowedRoles={['super_admin', 'admin']}>
              <Layout>
                <Attendances />
              </Layout>
            </ProtectedRoute>
          } />

          <Route path="/attendance-register" element={
            <ProtectedRoute allowedRoles={['super_admin', 'admin']}>
              <Layout>
                <AttendanceRegister />
              </Layout>
            </ProtectedRoute>
          } />

          {/* Add more routes here */}
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </Router>
    </AuthProvider>
  );
}

export default App;
