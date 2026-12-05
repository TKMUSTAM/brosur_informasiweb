import { Suspense, lazy, useState } from 'react'
import { Outlet } from 'react-router-dom'
import { RiChatSmile3Line } from 'react-icons/ri'
import Navbar from './Navbar'
import Footer from './Footer'
import MobileCTA from './MobileCTA'
import ScrollToTop from './ScrollToTop'

const loadChatWidget = () => import('../chat/ChatWidget')
const ChatWidget = lazy(loadChatWidget)

export default function Layout() {
  const [chatActivated, setChatActivated] = useState(false)

  return (
    <div className="flex min-h-screen flex-col">
      <ScrollToTop />
      <a
        href="#konten-utama"
        className="sr-only z-[80] rounded-full bg-primary px-5 py-2.5 font-bold text-white shadow-lift focus:not-sr-only focus:fixed focus:left-4 focus:top-4"
      >
        Langsung ke konten utama
      </a>
      <Navbar />
      <main id="konten-utama" className="flex-1 scroll-mt-24 pb-16 lg:pb-0">
        <Outlet />
      </main>
      <Footer />
      <MobileCTA />
      {chatActivated ? (
        <Suspense fallback={null}>
          <ChatWidget defaultOpen />
        </Suspense>
      ) : (
        <div className="fixed bottom-5 right-5 z-[60] hidden sm:flex">
          <button
            type="button"
            onPointerEnter={() => {
              void loadChatWidget()
            }}
            onFocus={() => {
              void loadChatWidget()
            }}
            onClick={() => setChatActivated(true)}
            className="chat-pop flex h-12 w-12 items-center justify-center rounded-full bg-primary text-white shadow-lift transition-colors hover:bg-primary-light focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-gold"
            aria-label="Buka Pusat Informasi Sekolah"
            aria-expanded={false}
          >
            <RiChatSmile3Line className="h-5 w-5" />
          </button>
        </div>
      )}
    </div>
  )
}
