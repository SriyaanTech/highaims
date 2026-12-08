import { Route, Routes } from 'react-router-dom';
import SiteLayout from './components/SiteLayout.jsx';
import Home from './pages/Home.jsx';
import Achievers from './pages/Achievers.jsx';
import { BlogList, BlogPost } from './pages/Blog.jsx';
import { About, Courses, CourseDetail, Accommodation, Gallery, Contact, NotFound } from './pages/Pages.jsx';
import { AdminProvider } from './admin/AdminContext.jsx';
import AdminLayout from './admin/AdminLayout.jsx';
import Login from './admin/Login.jsx';
import Dashboard from './admin/Dashboard.jsx';
import Students from './admin/Students.jsx';
import BlogAdmin from './admin/BlogAdmin.jsx';
import BlogForm from './admin/BlogForm.jsx';
import Enquiries from './admin/Enquiries.jsx';
import Password from './admin/Password.jsx';

export default function App() {
  return (
    <Routes>
      {/* Public website */}
      <Route element={<SiteLayout />}>
        <Route index element={<Home />} />
        <Route path="about" element={<About />} />
        <Route path="courses" element={<Courses />} />
        <Route path="courses/:slug" element={<CourseDetail />} />
        <Route path="achievers" element={<Achievers />} />
        <Route path="accommodation" element={<Accommodation />} />
        <Route path="gallery" element={<Gallery />} />
        <Route path="blog" element={<BlogList />} />
        <Route path="blog/:slug" element={<BlogPost />} />
        <Route path="contact" element={<Contact />} />
        <Route path="*" element={<NotFound />} />
      </Route>

      {/* Admin panel */}
      <Route path="admin/*" element={<AdminProvider><AdminRoutes /></AdminProvider>} />
    </Routes>
  );
}

function AdminRoutes() {
  return (
    <Routes>
      <Route path="login" element={<Login />} />
      <Route element={<AdminLayout />}>
        <Route index element={<Dashboard />} />
        <Route path="students" element={<Students />} />
        <Route path="students/*" element={<Students />} />
        <Route path="blog" element={<BlogAdmin />} />
        <Route path="blog/new" element={<BlogForm />} />
        <Route path="blog/:id" element={<BlogForm />} />
        <Route path="enquiries" element={<Enquiries />} />
        <Route path="password" element={<Password />} />
        <Route path="*" element={<Dashboard />} />
      </Route>
    </Routes>
  );
}
