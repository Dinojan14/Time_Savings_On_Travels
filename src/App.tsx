import { lazy, Suspense } from 'react';
import { BrowserRouter, Route, Routes } from 'react-router-dom';
import { AuthProvider } from './hooks/useAuth';
import { Navbar } from './components/Navbar';
import { Footer } from './components/Footer';
import { ADMIN_LINK_ROUTE } from './config/app';

const Home = lazy(() => import('./pages/Home'));
const BusSchedule = lazy(() => import('./pages/BusSchedule'));
const BusPlaces = lazy(() => import('./pages/BusPlaces'));
const BusContacts = lazy(() => import('./pages/BusContacts'));
const VehicleRent = lazy(() => import('./pages/VehicleRent'));
const VehicleRegister = lazy(() => import('./pages/VehicleRegister'));
const VehicleDetail = lazy(() => import('./pages/VehicleDetail'));
const VehicleManage = lazy(() => import('./pages/VehicleManage'));
const TouristPlaces = lazy(() => import('./pages/TouristPlaces'));
const TouristPlaceDetail = lazy(() => import('./pages/TouristPlaceDetail'));
const Login = lazy(() => import('./pages/Login'));
const Register = lazy(() => import('./pages/Register'));
const TimekeeperPanel = lazy(() => import('./pages/TimekeeperPanel'));
const AdminPanel = lazy(() => import('./pages/AdminPanel'));
const AdminLogin = lazy(() => import('./pages/AdminLogin'));
const AdminPortalLink = lazy(() => import('./pages/AdminPortalLink'));
const About = lazy(() => import('./pages/About'));
const Contact = lazy(() => import('./pages/Contact'));
const Feedback = lazy(() => import('./pages/Feedback'));
const ProjectReport = lazy(() => import('./pages/ProjectReport'));
const NotFound = lazy(() => import('./pages/NotFound'));

function PageFallback() {
  return (
    <div className="mx-auto max-w-7xl px-4 py-16 text-center text-sm font-semibold text-slate-600">
      Loading...
    </div>
  );
}

export default function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <div id="top" className="flex min-h-screen flex-col bg-appBg text-slate-900">
          <Navbar />
          <main className="flex-1">
            <Suspense fallback={<PageFallback />}>
              <Routes>
                <Route path="/" element={<Home />} />
                <Route path="/bus-schedule" element={<BusSchedule />} />
                <Route path="/bus-schedule/places" element={<BusPlaces />} />
                <Route path="/bus-schedule/contacts" element={<BusContacts />} />
                <Route path="/vehicle-rent" element={<VehicleRent />} />
                <Route path="/vehicle-rent/register" element={<VehicleRegister />} />
                <Route path="/vehicle-rent/manage" element={<VehicleManage />} />
                <Route path="/vehicle-rent/edit/:id" element={<VehicleRegister />} />
                <Route path="/vehicle-rent/:id" element={<VehicleDetail />} />
                <Route path="/tourist-places" element={<TouristPlaces />} />
                <Route path="/tourist-places/:id" element={<TouristPlaceDetail />} />
                <Route path="/login" element={<Login />} />
                <Route path="/register" element={<Register />} />
                <Route path="/timekeeper" element={<TimekeeperPanel />} />
                <Route path="/admin" element={<AdminPanel />} />
                <Route path="/admin-portal" element={<AdminLogin />} />
                <Route path={ADMIN_LINK_ROUTE} element={<AdminPortalLink />} />
                <Route path="/about" element={<About />} />
                <Route path="/contact" element={<Contact />} />
                <Route path="/feedback" element={<Feedback />} />
                <Route path="/report" element={<ProjectReport />} />
                <Route path="*" element={<NotFound />} />
              </Routes>
            </Suspense>
          </main>
          <Footer />
        </div>
      </BrowserRouter>
    </AuthProvider>
  );
}
