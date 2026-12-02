'use client'

import { usePathname } from 'next/navigation'
import { useState } from 'react'
import { MessageCircle, X } from 'lucide-react'
import { useConfig } from '@/contexts/ConfigContext'
import { getWhatsappUrl } from '@/lib/contact-utils'

export default function FloatingChat() {
    const [isVisible, setIsVisible] = useState(true)
    const pathname = usePathname()
    const { config } = useConfig()

    if (
        pathname.startsWith('/admin') ||
        pathname === '/' ||
        pathname.startsWith('/preview-topup') ||
        pathname.startsWith('/topup') ||
        pathname === '/terms' ||
        pathname === '/privacy' ||
        pathname === '/check-transaction'
    ) return null
    if (!isVisible) return null

    const handleChat = () => {
        const url = getWhatsappUrl(config)
        if (url.startsWith('http')) {
            window.open(url, '_blank')
        } else {
            window.location.href = url
        }
    }

    return (
        <div className="fixed bottom-6 right-6 z-40 animate-in slide-in-from-bottom-10 fade-in duration-500 flex flex-col items-end gap-2 max-w-[200px]">
            {/* Chat Bubble */}
            <div className="bg-white text-gray-900 p-3 rounded-2xl rounded-br-none shadow-xl border border-gray-200 relative">
                <button
                    onClick={() => setIsVisible(false)}
                    className="absolute -top-2 -right-2 bg-gray-200 rounded-full p-1 text-gray-500 hover:bg-gray-300"
                >
                    <X size={10} />
                </button>
                <p className="text-xs font-medium leading-relaxed text-right">
                    Ada yang bisa dibantu? Silakan klik ini 👇
                </p>
            </div>

            {/* WhatsApp Button */}
            <button
                onClick={handleChat}
                className="bg-[#25D366] hover:bg-[#20bd5a] text-white p-3 rounded-full shadow-lg shadow-green-500/30 transition-transform hover:scale-110 flex items-center justify-center group"
            >
                <MessageCircle size={28} fill="currentColor" className="text-white" />
            </button>
        </div>
    )
}
