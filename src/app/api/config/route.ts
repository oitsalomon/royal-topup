import { NextResponse } from 'next/server'
import { revalidatePath } from 'next/cache'
import { getSystemConfig, updateSystemConfig } from '@/services/config'

export const dynamic = 'force-dynamic'

export async function GET() {
    const config = await getSystemConfig()
    return NextResponse.json(config, {
        headers: {
            'Cache-Control': 'no-store, no-cache, must-revalidate, proxy-revalidate'
        }
    })
}

const getUserId = (req: Request) => {
    const id = req.headers.get('X-User-Id')
    return id ? Number(id) : 1
}

export async function POST(request: Request) {
    try {
        const body = await request.json()
        const userId = getUserId(request)
        const updatedConfig = await updateSystemConfig(body, userId)
        try {
            revalidatePath('/', 'layout')
            revalidatePath('/')
            revalidatePath('/contact')
            revalidatePath('/topup')
            revalidatePath('/topup/[game]', 'page')
            revalidatePath('/withdraw')
            revalidatePath('/withdraw/[game]', 'page')
            revalidatePath('/check-transaction')
        } catch (e) {
            console.warn('Revalidate config paths warning:', e)
        }
        return NextResponse.json(updatedConfig)
    } catch (error) {
        return NextResponse.json({ error: 'Failed to update config' }, { status: 500 })
    }
}
