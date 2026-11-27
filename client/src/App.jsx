import { Routes, Route, Navigate } from 'react-router-dom';
import { ThemeProvider } from './context/ThemeContext';
import { AuthProvider } from './context/AuthContext';
import { ToastProvider } from './hooks/useToast';
import { ProtectedRoute, AdminRoute } from './components/ProtectedRoute';

import Landing from './pages/Landing';
import Login from './pages/Login';
import Register from './pages/Register';
import NotFound from './pages/NotFound';
import Unauthorized from './pages/Unauthorized';

import Dashboard from './pages/Dashboard';
import BrowseMaterials from './pages/BrowseMaterials';
import MaterialDetails from './pages/MaterialDetails';
import UploadMaterial from './pages/UploadMaterial';
import MyUploads from './pages/MyUploads';
import Profile from './pages/Profile';

import AdminDashboard from './pages/admin/AdminDashboard';
import AdminPending from './pages/admin/AdminPending';
import AdminMaterials from './pages/admin/AdminMaterials';
import AdminUsers from './pages/admin/AdminUsers';
import AdminSubjects from './pages/admin/AdminSubjects';

import Layout from './components/Layout';

export default function App() {
  return (
    <ThemeProvider>
      <AuthProvider>
        <ToastProvider>
          <Routes>
            {/* Public */}
            <Route path="/" element={<Landing />} />
            <Route path="/login" element={<Login />} />
            <Route path="/register" element={<Register />} />
            <Route path="/unauthorized" element={<Unauthorized />} />

            {/* Authenticated student area */}
            <Route element={<ProtectedRoute />}>
              <Route element={<Layout />}>
                <Route path="/dashboard" element={<Dashboard />} />
                <Route path="/materials" element={<BrowseMaterials />} />
                <Route path="/materials/:id" element={<MaterialDetails />} />
                <Route path="/upload" element={<UploadMaterial />} />
                <Route path="/my-uploads" element={<MyUploads />} />
                <Route path="/profile" element={<Profile />} />
              </Route>
            </Route>

            {/* Admin-only area */}
            <Route element={<AdminRoute />}>
              <Route element={<Layout />}>
                <Route path="/admin" element={<AdminDashboard />} />
                <Route path="/admin/pending" element={<AdminPending />} />
                <Route path="/admin/materials" element={<AdminMaterials />} />
                <Route path="/admin/users" element={<AdminUsers />} />
                <Route path="/admin/subjects" element={<AdminSubjects />} />
              </Route>
            </Route>

            <Route path="/dashboard-home" element={<Navigate to="/dashboard" replace />} />
            <Route path="*" element={<NotFound />} />
          </Routes>
        </ToastProvider>
      </AuthProvider>
    </ThemeProvider>
  );
}
