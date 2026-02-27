import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider } from './contexts/AuthContext';
import { HospitalProvider } from './contexts/HospitalContext';
import ProtectedRoute from './components/protected/ProtectedRoute';
import SuperAdminLayout from './components/layout/SuperAdminLayout';

// Hospital Admin Pages
import HospitalLayout from './components/layout/HospitalLayout';
import HospitalDashboard from './pages/hospital-admin/Dashboard';
import Doctors from './pages/hospital-admin/Doctors';
import AddDoctor from './pages/hospital-admin/AddDoctor';
import StaffManagement from './pages/hospital-admin/StaffManagement';
import AddStaff from './pages/hospital-admin/AddStaff';
import PatientAdmission from './pages/hospital-admin/PatientAdmission';
import Patients from './pages/hospital-admin/Patients';
import DischargedPatients from './pages/hospital-admin/DischargedPatients';
import Appointments from './pages/hospital-admin/Appointments';
import Expenses from './pages/hospital-admin/Expenses';
import HospitalProfile from './pages/hospital-admin/HospitalProfile';
import BedManagement from './pages/hospital-admin/BedManagement';

// Reception Pages
import ReceptionLayout from './components/layout/ReceptionLayout';
import ReceptionDashboard from './pages/reception-admin/Dashboard';

// Pages
import LoginLanding from './pages/LoginLanding';
import SuperAdminLogin from './pages/super-admin/Login';
import Dashboard from './pages/super-admin/Dashboard';
import HospitalsList from './pages/super-admin/HospitalsList';
import CreateHospital from './pages/super-admin/CreateHospital';
import HospitalDetails from './pages/super-admin/HospitalDetails';
import Unauthorized from './pages/Unauthorized';

function App() {
  return (
    <Router>
      <AuthProvider>
        <HospitalProvider>
          <Routes>
            {/* Public Root - Hospital/Reception Login */}
            <Route path="/" element={<LoginLanding />} />

            {/* Hidden Super Admin Route */}
            <Route path="/super-admin/login" element={<SuperAdminLogin />} />

            <Route path="/unauthorized" element={<Unauthorized />} />

            {/* Super Admin Protected Routes */}
            <Route element={<ProtectedRoute allowedRoles={['SUPER_ADMIN']} />}>
              <Route path="/super-admin" element={<SuperAdminLayout />}>
                <Route index element={<Dashboard />} />
                <Route path="hospitals" element={<HospitalsList />} />
                <Route path="hospitals/create" element={<CreateHospital />} />
                <Route path="hospitals/:hospitalId" element={<HospitalDetails />} />
              </Route>
            </Route>

            {/* Hospital Admin Routes */}
            <Route element={<ProtectedRoute allowedRoles={['HOSPITAL_ADMIN']} />}>
              <Route path="/admin" element={<HospitalLayout />}>
                <Route index element={<Navigate to="/admin/dashboard" replace />} />
                <Route path="dashboard" element={<HospitalDashboard />} />

                {/* Doctors & Staff */}
                <Route path="doctors" element={<Doctors />} />
                <Route path="doctors/add" element={<AddDoctor />} />
                <Route path="doctors/edit/:id" element={<AddDoctor />} />
                <Route path="receptionist/create" element={<AddStaff initialRole="RECEPTIONIST" lockRole={true} />} />
                <Route path="staff" element={<StaffManagement />} />
                <Route path="staff/add" element={<AddStaff />} />
                <Route path="staff/edit/:id" element={<AddStaff />} />

                {/* Appointments & Visits */}
                <Route path="appointments" element={<Appointments />} />

                {/* Patient Management */}
                <Route path="patient/admission" element={<PatientAdmission />} />
                <Route path="patients" element={<Patients />} />
                <Route path="patients/discharged" element={<DischargedPatients />} />
                <Route path="patients/:id" element={<PatientAdmission />} />
                <Route path="expenses" element={<Expenses />} />
                <Route path="profile" element={<HospitalProfile />} />
                <Route path="beds" element={<BedManagement />} />
              </Route>
            </Route>

            {/* Receptionist Routes */}
            <Route element={<ProtectedRoute allowedRoles={['RECEPTIONIST']} />}>
              <Route path="/reception" element={<ReceptionLayout />}>
                <Route index element={<Navigate to="/reception/dashboard" replace />} />
                <Route path="dashboard" element={<ReceptionDashboard />} />
                <Route path="appointments" element={<Appointments />} />
                <Route path="staff" element={<StaffManagement />} />
                <Route path="staff/add" element={<AddStaff />} />
                <Route path="staff/edit/:id" element={<AddStaff />} />
                <Route path="patient/admission" element={<PatientAdmission />} />
                <Route path="patients" element={<Patients />} />
                <Route path="patients/:id" element={<PatientAdmission />} />
                <Route path="expenses" element={<Expenses />} />
              </Route>
            </Route>

            {/* 404 - Redirect to Landing */}
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </HospitalProvider>
      </AuthProvider>
    </Router>
  );
}

export default App;
