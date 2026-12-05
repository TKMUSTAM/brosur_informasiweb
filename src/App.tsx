import { Suspense, lazy, useCallback, useEffect, useState } from 'react'
import { Route, Routes, Navigate } from 'react-router-dom'
import Layout from './components/layout/Layout'
import PageLoader, { LogoRingSpinner } from './components/layout/PageLoader'
import Home from './pages/Home'

const BrochurePopup = lazy(() => import('./components/ui/BrochurePopup'))

const Profil = lazy(() => import('./pages/Profil'))
const Sejarah = lazy(() => import('./pages/Sejarah'))
const VisiMisi = lazy(() => import('./pages/VisiMisi'))
const Organisasi = lazy(() => import('./pages/Organisasi'))
const Legalitas = lazy(() => import('./pages/Legalitas'))
const Fasilitas = lazy(() => import('./pages/Fasilitas'))
const Program = lazy(() => import('./pages/Program'))
const ProgramDetail = lazy(() => import('./pages/ProgramDetail'))
const Kurikulum = lazy(() => import('./pages/Kurikulum'))
const PPDB = lazy(() => import('./pages/PPDB'))
const PPDBDaftar = lazy(() => import('./pages/PPDBDaftar'))
const PPDBStatus = lazy(() => import('./pages/PPDBStatus'))
const Galeri = lazy(() => import('./pages/Galeri'))
const Kontak = lazy(() => import('./pages/Kontak'))
const NotFound = lazy(() => import('./pages/NotFound'))

function AdminPortalRedirect() {
  const destination = import.meta.env.VITE_ADMIN_PORTAL_URL?.trim() || 'http://localhost:3000'
  useEffect(() => {
    window.location.replace(destination)
  }, [destination])
  return (
    <main className="grid min-h-screen place-items-center bg-cream px-6 text-center text-sm font-semibold text-primary">
      Membuka portal administrasi yang aman…
    </main>
  )
}

function RouteFallback() {
  return (
    <div className="flex min-h-[55vh] flex-col items-center justify-center bg-cream px-6 text-center">
      <LogoRingSpinner size={108} />
    </div>
  )
}

export default function App() {
  const [loaderDone, setLoaderDone] = useState(false)
  const handleLoaderFinish = useCallback(() => setLoaderDone(true), [])

  return (
    <>
      <PageLoader onFinish={handleLoaderFinish} />
      {loaderDone && (
        <Suspense fallback={null}>
          <BrochurePopup ready={loaderDone} />
        </Suspense>
      )}
      <Suspense fallback={<RouteFallback />}>
        <Routes>
        <Route element={<Layout />}>
          <Route path="/" element={<Home />} />
          <Route path="/profil" element={<Profil />} />
          <Route path="/sejarah" element={<Sejarah />} />
          <Route path="/visi-misi" element={<VisiMisi />} />
          <Route path="/organisasi" element={<Organisasi />} />
          <Route path="/legalitas" element={<Legalitas />} />
          <Route path="/fasilitas" element={<Fasilitas />} />
          <Route path="/program" element={<Program />} />
          <Route path="/program/:slug" element={<ProgramDetail />} />
          <Route path="/kurikulum" element={<Kurikulum />} />
          <Route path="/yatim" element={<Navigate to="/" replace />} />
          <Route path="/yatim/donasi" element={<Navigate to="/" replace />} />
          <Route path="/yatim/orangtua-asuh" element={<Navigate to="/" replace />} />
          <Route path="/yatim/transparansi" element={<Navigate to="/" replace />} />
          <Route path="/ppdb" element={<PPDB />} />
          <Route path="/ppdb/daftar" element={<PPDBDaftar />} />
          <Route path="/ppdb/status" element={<PPDBStatus />} />
          <Route path="/berita" element={<Navigate to="/galeri" replace />} />
          <Route path="/berita/:slug" element={<Navigate to="/galeri" replace />} />
          <Route path="/galeri" element={<Galeri />} />
          <Route path="/konten-islami" element={<Navigate to="/" replace />} />
          <Route path="/doa" element={<Navigate to="/" replace />} />
          <Route path="/jadwal-sholat" element={<Navigate to="/" replace />} />
          <Route path="/kontak" element={<Kontak />} />
          <Route path="*" element={<NotFound />} />
        </Route>
        <Route path="/admin" element={<AdminPortalRedirect />} />
        </Routes>
      </Suspense>
    </>
  )
}
