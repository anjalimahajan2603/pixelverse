import { useEffect } from 'react'
import { Link, Route, Routes, useLocation } from 'react-router-dom'
import Icon from './components/Icon'
import Navbar from './components/Navbar'
import ProtectedRoute from './components/ProtectedRoute'
import Checkout from './pages/Checkout'
import Dashboard from './pages/Dashboard'
import Home from './pages/Home'
import Login from './pages/Login'
import Messages from './pages/Messages'
import NotFound from './pages/NotFound'
import PhotoDetail from './pages/PhotoDetail'
import Profile from './pages/Profile'
import Purchases from './pages/Purchases'
import Register from './pages/Register'
import Upload from './pages/Upload'

function ScrollToTop() {
  const { pathname } = useLocation()
  useEffect(() => {
    window.scrollTo(0, 0)
  }, [pathname])
  return null
}

export default function App() {
  return (
    <div className="flex min-h-screen flex-col">
      <ScrollToTop />
      <Navbar />
      <main className="flex-1">
        <Routes>
          <Route path="/" element={<Home />} />
          <Route
            path="/upload"
            element={
              <ProtectedRoute>
                <Upload />
              </ProtectedRoute>
            }
          />
          <Route path="/photos/:id" element={<PhotoDetail />} />
          <Route path="/u/:username" element={<Profile />} />
          <Route
            path="/checkout/:photoId"
            element={
              <ProtectedRoute>
                <Checkout />
              </ProtectedRoute>
            }
          />
          <Route
            path="/messages"
            element={
              <ProtectedRoute>
                <Messages />
              </ProtectedRoute>
            }
          />
          <Route path="/login" element={<Login />} />
          <Route path="/register" element={<Register />} />
          <Route
            path="/purchases"
            element={
              <ProtectedRoute>
                <Purchases />
              </ProtectedRoute>
            }
          />
          <Route
            path="/dashboard"
            element={
              <ProtectedRoute>
                <Dashboard />
              </ProtectedRoute>
            }
          />
          <Route path="*" element={<NotFound />} />
        </Routes>
      </main>
      <footer className="border-t border-outline-variant bg-surface-container-lowest">
        <div className="mx-auto flex max-w-[1440px] flex-col gap-gutter-md px-gutter-md py-gutter-lg sm:flex-row sm:items-center sm:justify-between sm:px-gutter-lg lg:px-gutter-xl">
          <div className="flex items-center gap-gutter-sm">
            <span className="flex h-8 w-8 items-center justify-center rounded-md bg-primary-container text-on-primary-container">
              <Icon name="camera" className="text-body-lg" />
            </span>
            <div>
              <p className="font-display text-title-md text-on-surface">PixelVerse</p>
              <p className="font-body text-body-sm text-outline">
                Compress, share and sell your photography.
              </p>
            </div>
          </div>
          <nav aria-label="Footer navigation" className="flex flex-wrap items-center gap-gutter-md">
            <Link
              to="/"
              className="font-label text-label-md text-on-surface-variant transition hover:text-primary"
            >
              Discover
            </Link>
            <Link
              to="/upload"
              className="font-label text-label-md text-on-surface-variant transition hover:text-primary"
            >
              Upload
            </Link>
            <Link
              to="/dashboard"
              className="font-label text-label-md text-on-surface-variant transition hover:text-primary"
            >
              Dashboard
            </Link>
            <Link
              to="/purchases"
              className="font-label text-label-md text-on-surface-variant transition hover:text-primary"
            >
              My Downloads
            </Link>
          </nav>
        </div>
      </footer>
    </div>
  )
}
