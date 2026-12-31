import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { AdminLayout } from './components/admin/AdminLayout';
import { ProtectedRoute } from './components/common/ProtectedRoute';
import { AuthProvider } from './context/AuthContext';
import { ToastProvider } from './context/ToastContext';
import { AddBook } from './pages/admin/AddBook';
import { AdminLogin } from './pages/admin/AdminLogin';
import { BooksList } from './pages/admin/BooksList';
import { Categories } from './pages/admin/Categories';
import { Dashboard } from './pages/admin/Dashboard';
import { EditBook } from './pages/admin/EditBook';
import { ResetPassword } from './pages/admin/ResetPassword';
import { Settings } from './pages/admin/Settings';
import { UploadedPdfs } from './pages/admin/UploadedPdfs';
import { LibraryHome } from './pages/public/LibraryHome';

export default function App() {
  return (
    <ToastProvider>
      <AuthProvider>
        <BrowserRouter>
          <Routes>
            {/* Public Library Route */}
            <Route path="/" element={<LibraryHome />} />

            {/* Public Admin Auth Routes */}
            <Route path="/admin/login" element={<AdminLogin />} />
            <Route path="/admin/reset-password" element={<ResetPassword />} />

            {/* Protected Administrator Routes */}
            <Route
              path="/admin"
              element={
                <ProtectedRoute>
                  <AdminLayout />
                </ProtectedRoute>
              }
            >
              <Route index element={<Navigate to="/admin/dashboard" replace />} />
              <Route path="dashboard" element={<Dashboard />} />
              <Route path="books" element={<BooksList />} />
              <Route path="books/add" element={<AddBook />} />
              <Route path="books/:id/edit" element={<EditBook />} />
              <Route path="categories" element={<Categories />} />
              <Route path="pdfs" element={<UploadedPdfs />} />
              <Route path="settings" element={<Settings />} />
            </Route>

            {/* Fallback */}
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </BrowserRouter>
      </AuthProvider>
    </ToastProvider>
  );
}
