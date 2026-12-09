import { useState } from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import DashboardLayout from './layouts/DashboardLayout';
import Login from './pages/Login';
import Dashboard from './pages/Dashboard';
import Students from './pages/Students';
import Grades from './pages/Grades';
import Messages from './pages/Messages';
import AdminSettings from './pages/AdminSettings';
import Sikap from './pages/Sikap';
import DataGuru from './pages/DataGuru';
import WaliKelas from './pages/WaliKelas';
import Presensi from './pages/Presensi';
import AdminSubjects from './pages/AdminSubjects';

function Protected({ user, children }) {
  return user ? children : <Navigate to="/login" replace />;
}

function RequireRole({ user, role, children }) {
  return user?.role === role ? children : <Navigate to="/" replace />;
}

export default function App() {
  const [user, setUser] = useState(() => {
    try { return JSON.parse(localStorage.getItem('rapot_user') || 'null'); } catch { return null; }
  });

  return (
    <BrowserRouter>
      <Routes>
        <Route path="/login" element={user ? <Navigate to="/" replace /> : <Login onLogin={setUser} />} />
        <Route path="/pilih-kelas" element={<Navigate to="/" replace />} />
        <Route path="/" element={<Protected user={user}><DashboardLayout user={user} /></Protected>}>
          <Route index element={<Dashboard />} />
          <Route path="nilai" element={<Grades />} />
          <Route path="siswa" element={<Students />} />
          <Route path="designation" element={<Messages />} />
          <Route path="guru" element={<RequireRole user={user} role="ADMIN"><DataGuru /></RequireRole>} />
          <Route path="admin-mapel" element={<RequireRole user={user} role="ADMIN"><AdminSubjects /></RequireRole>} />
          <Route path="wali-kelas" element={<WaliKelas />} />
          <Route path="presensi" element={<Presensi />} />
          <Route path="sikap" element={<Sikap />} />
          <Route path="admin" element={<RequireRole user={user} role="ADMIN"><AdminSettings /></RequireRole>} />
        </Route>
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </BrowserRouter>
  );
}
