
import { useEffect, useState } from 'react';
import {
  Routes,
  Route,
  Navigate,
  useNavigate,
} from 'react-router-dom';

import App from './App.jsx';
import AdminLogin from './pages/AdminLogin.jsx';
import AdminDashboard from './pages/AdminDashboard.jsx';

function ProtectedAdminRoute() {
  const [authorized, setAuthorized] = useState(false);
  const [checking, setChecking] = useState(true);
  const navigate = useNavigate();

  useEffect(() => {
    const verifyAdmin = async () => {
      const token = sessionStorage.getItem('adminToken');

      if (!token) {
        setChecking(false);
        navigate('/admin/login', { replace: true });
        return;
      }

      try {
        const response = await fetch(
          'http://localhost:5000/api/auth/me',
          {
            headers: {
              Authorization: `Bearer ${token}`,
            },
          }
        );

        if (!response.ok) {
          throw new Error('Session expired');
        }

        setAuthorized(true);
      } catch {
        sessionStorage.removeItem('adminToken');
        sessionStorage.removeItem('adminUser');
        navigate('/admin/login', { replace: true });
      } finally {
        setChecking(false);
      }
    };

    verifyAdmin();
  }, [navigate]);

  if (checking) {
    return <div style={{ color: 'white', background: '#050813', minHeight: '100vh', display: 'grid', placeItems: 'center' }}>Verifying admin access...</div>;
  }

  return authorized ? <AdminDashboard /> : null;
}

export default function Router() {
  return (
    <Routes>
      <Route path="/" element={<App />} />
      <Route path="/admin/login" element={<AdminLogin />} />
      <Route path="/admin" element={<ProtectedAdminRoute />} />
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}
