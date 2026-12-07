// src/App.jsx
import { BrowserRouter, Navigate, Route, Routes, useNavigate } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext';
import Layout, { ProtectedRoute } from './components/Layout';
import LoginPage from './pages/LoginPage';
import RegisterPage from './pages/RegisterPage';
import DashboardPage from './pages/DashboardPage';
import LocationsPage from './pages/LocationsPage';
import LocationDetailPage from './pages/LocationDetailPage';
import FoodsPage from './pages/FoodsPage';
import FoodLogsPage from './pages/FoodLogsPage';
import AdminLocationsPage from './pages/AdminLocationsPage';
import AdminFoodsPage from './pages/AdminFoodsPage';
import ProfilePage from './pages/ProfilePage';
import GraphqlPlayground from './pages/GraphqlPlayground';

function AppRoutes() {
  const navigate = useNavigate();
  const onNavigate = (path, options) => navigate(path, options);

  return (
    <Routes>
      <Route path="/login" element={<LoginPage onNavigate={onNavigate} />} />
      <Route path="/register" element={<RegisterPage onNavigate={onNavigate} />} />

      <Route element={<ProtectedRoute onNavigate={onNavigate} />}>
        <Route element={<Layout onNavigate={onNavigate} />}>
          <Route path="/dashboard" element={<DashboardPage onNavigate={onNavigate} />} />
          <Route path="/locations" element={<LocationsPage onNavigate={onNavigate} />} />
          <Route path="/locations/:id" element={<LocationDetailPage onNavigate={onNavigate} />} />
          <Route path="/foods" element={<FoodsPage onNavigate={onNavigate} />} />
          <Route path="/food-logs" element={<FoodLogsPage onNavigate={onNavigate} />} />
          <Route path="/profile" element={<ProfilePage onNavigate={onNavigate} />} />
          <Route path="/graphql-playground" element={<GraphqlPlayground onNavigate={onNavigate} />} />

          <Route element={<ProtectedRoute adminOnly onNavigate={onNavigate} />}>
            <Route path="/admin/locations" element={<AdminLocationsPage onNavigate={onNavigate} />} />
            <Route path="/admin/foods" element={<AdminFoodsPage onNavigate={onNavigate} />} />
          </Route>
        </Route>
      </Route>

      <Route path="*" element={<Navigate to="/dashboard" replace />} />
    </Routes>
  );
}

export default function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <AppRoutes />
      </BrowserRouter>
    </AuthProvider>
  );
}