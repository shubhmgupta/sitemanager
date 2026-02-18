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
import Vehicles from './pages/Vehicles';
import VehicleRecords from './pages/VehicleRecords';
import Transactions from './pages/Transactions';
import AllTransactions from './pages/AllTransactions';

import { Toaster } from 'react-hot-toast';

function App() {
  return (
    <AuthProvider>
      <Toaster position="top-right" toastOptions={{ duration: 3000, className: 'text-xs font-bold' }} />
      <Router>
        <Routes>
          <Route path="/login" element={<Login />} />

          <Route path="/" element={
            <ProtectedRoute allowedRoles={['admin']}>
              <Layout>
                <Dashboard />
              </Layout>
            </ProtectedRoute>
          } />

          <Route path="/sites" element={
            <ProtectedRoute allowedRoles={['admin']}>
              <Layout>
                <Sites />
              </Layout>
            </ProtectedRoute>
          } />

          <Route path="/users" element={
            <ProtectedRoute allowedRoles={['admin']}>
              <Layout>
                <Users />
              </Layout>
            </ProtectedRoute>
          } />

          <Route path="/accounts" element={
            <ProtectedRoute allowedRoles={['admin']}>
              <Layout>
                <Accounts />
              </Layout>
            </ProtectedRoute>
          } />

          <Route path="/vehicles" element={
            <ProtectedRoute allowedRoles={['admin']}>
              <Layout>
                <Vehicles />
              </Layout>
            </ProtectedRoute>
          } />

          <Route path="/vehicle-records" element={
            <ProtectedRoute>
              <Layout>
                <VehicleRecords />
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
            <ProtectedRoute allowedRoles={['admin']}>
              <Layout>
                <AllTransactions />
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
