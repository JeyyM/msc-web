/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useEffect } from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate, useLocation, useParams } from 'react-router-dom';
import Navbar from './components/Navbar';
import Footer from './components/Footer';
import Home from './pages/Home';
import About from './pages/About';
import Events from './pages/Events';
import Projects from './pages/Projects';
import ProjectDetail from './pages/ProjectDetail';
import Officers from './pages/Officers';
import Contact from './pages/Contact';

// Admin Pages
import AdminLogin from './pages/admin/Login';
import AdminLayout from './components/admin/AdminLayout';
import AdminDashboard from './pages/admin/Dashboard';
import AdminMembers from './pages/admin/Members';
import AdminMemberForm from './pages/admin/MemberForm';
import AdminProjects from './pages/admin/Projects';
import AdminProjectArticle from './pages/admin/ProjectArticle';
import AdminSettings from './pages/admin/Settings';
import AdminEditHome from './pages/admin/EditHome';
import AdminEditAbout from './pages/admin/EditAbout';

function ScrollToTop() {
  const { pathname } = useLocation();

  useEffect(() => {
    window.scrollTo(0, 0);
  }, [pathname]);

  return null;
}

function PublicLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex flex-col min-h-screen">
      <Navbar />
      <main className="flex-grow">
        {children}
      </main>
      <Footer />
    </div>
  );
}

function LegacyEditRedirect() {
  const { id } = useParams<{ id: string }>();
  if (!id) return <Navigate to="/admin/projects" replace />;
  return <Navigate to={`/admin/projects/edit/${id}`} replace />;
}

function EventDetailRedirect() {
  const { id } = useParams<{ id: string }>();
  if (!id) return <Navigate to="/events" replace />;
  return <Navigate to={`/projects/${id}`} replace />;
}

export default function App() {
  return (
    <Router>
      <ScrollToTop />
      <Routes>
        {/* Public Routes */}
        <Route path="/" element={<PublicLayout><Home /></PublicLayout>} />
        <Route path="/about" element={<PublicLayout><About /></PublicLayout>} />
        <Route path="/events" element={<PublicLayout><Events /></PublicLayout>} />
        <Route path="/events/:id" element={<EventDetailRedirect />} />
        <Route path="/projects" element={<PublicLayout><Projects /></PublicLayout>} />
        <Route path="/projects/:id" element={<PublicLayout><ProjectDetail /></PublicLayout>} />
        <Route path="/officers" element={<PublicLayout><Officers /></PublicLayout>} />
        <Route path="/contact" element={<PublicLayout><Contact /></PublicLayout>} />

        {/* Admin Routes */}
        <Route path="/admin/login" element={<AdminLogin />} />
        <Route path="/admin" element={<AdminLayout />}>
          <Route index element={<AdminDashboard />} />
          <Route path="members" element={<AdminMembers />} />
          <Route path="members/new" element={<AdminMemberForm />} />
          <Route path="members/:id/edit" element={<AdminMemberForm />} />
          <Route path="events" element={<Navigate to="/admin/projects" replace />} />
          <Route path="events/new" element={<Navigate to="/admin/projects/edit/new" replace />} />
          <Route path="events/:id/edit" element={<LegacyEditRedirect />} />
          <Route path="projects/edit/:id" element={<AdminProjectArticle />} />
          <Route path="projects/new" element={<Navigate to="/admin/projects/edit/new" replace />} />
          <Route path="projects/:id/edit" element={<LegacyEditRedirect />} />
          <Route path="projects" element={<AdminProjects />} />
          <Route path="publications" element={<Navigate to="/admin/projects" replace />} />
          <Route path="home" element={<AdminEditHome />} />
          <Route path="about" element={<AdminEditAbout />} />
          <Route path="settings" element={<AdminSettings />} />
        </Route>
      </Routes>
    </Router>
  );
}
