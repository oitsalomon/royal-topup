export function normalizeWhatsappNumber(raw?: string | null): string {
    if (!raw || typeof raw !== 'string') return ''
    let cleaned = raw.trim()
    if (cleaned.includes('wa.me/')) {
        cleaned = cleaned.split('wa.me/')[1]?.split(/[?#]/)[0] || ''
    }
    cleaned = cleaned.replace(/[^0-9]/g, '')
    if (!cleaned) return ''
    if (cleaned.startsWith('0')) {
        cleaned = '62' + cleaned.slice(1)
    } else if (cleaned.startsWith('8')) {
        cleaned = '62' + cleaned
    }
    return cleaned
}

export function getWhatsappUrl(config: any, message?: string): string {
    const num = normalizeWhatsappNumber(config?.contacts?.whatsapp?.number)
    if (num) {
        return message
            ? `https://wa.me/${num}?text=${encodeURIComponent(message)}`
            : `https://wa.me/${num}`
    }

    const liveChat = typeof config?.contacts?.live_chat?.url === 'string'
        ? config.contacts.live_chat.url.trim()
        : ''
    if (liveChat.startsWith('http://') || liveChat.startsWith('https://')) {
        if (message && liveChat.includes('wa.me/') && !liveChat.includes('?')) {
            return `${liveChat}?text=${encodeURIComponent(message)}`
        }
        return liveChat
    }

    return '/contact'
}

export function getTelegramUrl(config: any): string {
    const rawUsername = typeof config?.contacts?.telegram?.username === 'string'
        ? config.contacts.telegram.username.trim()
        : ''
    const rawUrl = typeof config?.contacts?.telegram?.url === 'string'
        ? config.contacts.telegram.url.trim()
        : ''

    const source = rawUsername || rawUrl
    if (!source) return '/contact'

    if (source.startsWith('http://') || source.startsWith('https://')) {
        return source
    }

    let clean = source
    if (clean.includes('t.me/')) {
        clean = clean.split('t.me/')[1] || ''
    }
    clean = clean.replace(/^@+/, '').replace(/^\/+/, '').trim()
    return clean ? `https://t.me/${clean}` : '/contact'
}

export function getInstagramUrl(config: any): string {
    const raw =
        (typeof config?.socials?.instagram === 'string' ? config.socials.instagram.trim() : '') ||
        (typeof config?.contacts?.instagram?.url === 'string' ? config.contacts.instagram.url.trim() : '')

    if (!raw) return '/contact'
    if (raw.startsWith('http://') || raw.startsWith('https://')) return raw
    return `https://instagram.com/${raw.replace(/^@+/, '').replace(/^\/+/, '')}`
}

export function getFacebookUrl(config: any): string {
    const raw = typeof config?.socials?.facebook === 'string' ? config.socials.facebook.trim() : ''
    if (!raw) return ''
    if (raw.startsWith('http://') || raw.startsWith('https://')) return raw
    return `https://${raw}`
}
