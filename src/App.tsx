import { HashRouter, Navigate, Route, Routes } from 'react-router-dom';
import { AuthGate } from './lib/auth';
import { ToastProvider } from './components/Toast';
import { CategoriesProvider } from './hooks/useCategories';
import Layout from './components/Layout';
import Home from './pages/Home';
import Settings from './pages/Settings';
import Expenses from './pages/Expenses';
import Income from './pages/Income';
import Investments from './pages/Investments';
import Loans from './pages/Loans';
import ManageCategories from './pages/ManageCategories';
import People from './pages/People';

export default function App() {
  return (
    <AuthGate>
      <ToastProvider>
        <CategoriesProvider>
          {/* Without transitions a tap opens the sheet at once, so iPhone shows the keyboard */}
          <HashRouter useTransitions={false}>
            <Routes>
              <Route element={<Layout />}>
                <Route index element={<Home />} />
                <Route path="expenses" element={<Expenses />} />
                <Route path="income" element={<Income />} />
                <Route path="investments" element={<Investments />} />
                <Route path="loans" element={<Loans />} />
                <Route path="settings" element={<Settings />} />
                <Route path="settings/categories" element={<ManageCategories />} />
                <Route path="settings/people" element={<People />} />
                <Route path="*" element={<Navigate to="/" replace />} />
              </Route>
            </Routes>
          </HashRouter>
        </CategoriesProvider>
      </ToastProvider>
    </AuthGate>
  );
}
