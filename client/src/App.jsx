import React from 'react';
import { BrowserRouter, HashRouter, Routes, Route, Navigate } from 'react-router-dom';
import { isNativeApp } from './api/client';
import { AuthProvider, useAuth } from './context/AuthContext';
import { ToastProvider } from './context/ToastContext';
import Layout from './components/Layout';
import { LoadingState } from './components/UI';

import HomePage from './pages/HomePage';
import AuthPage from './pages/AuthPage';
import DashboardPage from './pages/DashboardPage';
import LessonModulePage from './pages/LessonModulePage';
import DosAndDontsPage from './pages/DosAndDontsPage';
import QuizPage from './pages/QuizPage';
import FlashcardsPage from './pages/FlashcardsPage';
import ScenariosPage from './pages/ScenariosPage';
import LegalLibraryPage from './pages/LegalLibraryPage';
import SearchPage from './pages/SearchPage';
import BookmarksPage from './pages/BookmarksPage';
import ResourcesPage from './pages/ResourcesPage';
import CertificatesPage from './pages/CertificatesPage';
import ProfilePage from './pages/ProfilePage';
import ContactPage from './pages/ContactPage';
import AdminPage from './pages/AdminPage';

function ProtectedRoute({ children, adminOnly = false }) {
  const { user, loading } = useAuth();
  if (loading) return <LoadingState message="Verifying session..." />;
  if (!user) return <Navigate to="/auth" replace />;
  if (adminOnly && user.role !== 'admin') return <Navigate to="/dashboard" replace />;
  return children;
}

export default function App() {
  const Router = isNativeApp() ? HashRouter : BrowserRouter;

  return (
    <AuthProvider>
      <ToastProvider>
        <Router>
          <Layout>
            <Routes>
              <Route path="/" element={<HomePage />} />
              <Route path="/auth" element={<AuthPage />} />
              <Route
                path="/dashboard"
                element={
                  <ProtectedRoute>
                    <DashboardPage />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/awareness"
                element={
                  <LessonModulePage
                    category="awareness"
                    eyebrow="Core Curriculum"
                    title="Public Photography Awareness"
                    subtitle="Understand the meaning of public photography, privacy expectations, consent, private property rules, child safety, and responsible field ethics."
                  />
                }
              />
              <Route
                path="/legal-rights"
                element={
                  <LessonModulePage
                    category="legal"
                    eyebrow="Indian Legal Framework"
                    title="Legal Rights in India"
                    subtitle="Explore Articles 19(1)(a) & 21, the Bharatiya Nyaya Sanhita (BNS) 2023, IT Act 2000, DPDP Act 2023, and your practical rights when questioned."
                  />
                }
              />
              <Route
                path="/situations"
                element={
                  <LessonModulePage
                    category="situations"
                    eyebrow="Location-Specific Rules"
                    title="Real-Life Photography Situations"
                    subtitle="Clear guidance for railway stations, metro rail, shopping malls, colleges, hospitals, government buildings, monuments, public events, and drones."
                  />
                }
              />
              <Route path="/dos-and-donts" element={<DosAndDontsPage />} />
              <Route path="/quiz" element={<QuizPage examMode={false} />} />
              <Route path="/practice-exam" element={<QuizPage examMode={true} />} />
              <Route path="/flashcards" element={<FlashcardsPage />} />
              <Route path="/scenarios" element={<ScenariosPage />} />
              <Route path="/legal-library" element={<LegalLibraryPage />} />
              <Route path="/search" element={<SearchPage />} />
              <Route
                path="/bookmarks"
                element={
                  <ProtectedRoute>
                    <BookmarksPage />
                  </ProtectedRoute>
                }
              />
              <Route path="/resources" element={<ResourcesPage />} />
              <Route path="/certificates" element={<CertificatesPage />} />
              <Route
                path="/profile"
                element={
                  <ProtectedRoute>
                    <ProfilePage />
                  </ProtectedRoute>
                }
              />
              <Route path="/contact" element={<ContactPage />} />
              <Route
                path="/admin"
                element={
                  <ProtectedRoute adminOnly>
                    <AdminPage />
                  </ProtectedRoute>
                }
              />
              <Route path="*" element={<Navigate to="/" replace />} />
            </Routes>
          </Layout>
        </Router>
      </ToastProvider>
    </AuthProvider>
  );
}
