import { NextResponse } from 'next/server'
import cloudinary from '@/lib/cloudinary'
import fs from 'fs/promises'
import path from 'path'

const cleanEnv = (val?: string) => (val || '').trim().replace(/^['"]|['"]$/g, '')

export async function POST(request: Request) {
    try {
        const data = await request.formData()
        const file: File | null = data.get('file') as unknown as File

        if (!file) {
            return NextResponse.json({ error: 'Tidak ada file yang diunggah' }, { status: 400 })
        }

        const bytes = await file.arrayBuffer()
        const buffer = Buffer.from(bytes)

        if (buffer.length === 0) {
            return NextResponse.json({ error: 'File gambar kosong' }, { status: 400 })
        }

        const cloudName = cleanEnv(process.env.CLOUDINARY_CLOUD_NAME)
        const apiKey = cleanEnv(process.env.CLOUDINARY_API_KEY)
        const apiSecret = cleanEnv(process.env.CLOUDINARY_API_SECRET)
        const hasCloudinaryKeys = Boolean(cloudName && apiKey && apiSecret)
        const hasCloudinaryUrl = Boolean(cleanEnv(process.env.CLOUDINARY_URL))

        // 1. Upload ke Cloudinary (wajib di production / Vercel)
        let cloudinaryErrorMsg = ''
        if (hasCloudinaryKeys || hasCloudinaryUrl) {
            try {
                if (hasCloudinaryKeys) {
                    cloudinary.config({
                        cloud_name: cloudName,
                        api_key: apiKey,
                        api_secret: apiSecret,
                        secure: true,
                    })
                }

                const mimeType = file.type && file.type.startsWith('image/') ? file.type : 'image/jpeg'
                const dataUri = `data:${mimeType};base64,${buffer.toString('base64')}`

                const result = await cloudinary.uploader.upload(dataUri, {
                    folder: 'royal-topup-proofs',
                    resource_type: 'image',
                })

                if (result?.secure_url) {
                    return NextResponse.json({ url: result.secure_url })
                }
                cloudinaryErrorMsg = 'Cloudinary tidak mengembalikan URL gambar.'
            } catch (cError: any) {
                cloudinaryErrorMsg = cError?.message || String(cError)
                console.error('Cloudinary upload error:', cError)
            }
        } else {
            const missing: string[] = []
            if (!cloudName) missing.push('CLOUDINARY_CLOUD_NAME')
            if (!apiKey) missing.push('CLOUDINARY_API_KEY')
            if (!apiSecret) missing.push('CLOUDINARY_API_SECRET')
            cloudinaryErrorMsg = `Environment variable belum diset di server: ${missing.join(', ')}`
            console.error('Cloudinary env missing:', missing.join(', '))
        }

        // 2. Di Vercel / production, filesystem read-only sehingga tidak bisa tulis ke public/uploads
        if (process.env.VERCEL || process.env.NODE_ENV === 'production') {
            return NextResponse.json(
                { error: `Upload ke Cloudinary gagal. ${cloudinaryErrorMsg}` },
                { status: 500 }
            )
        }

        // 3. Fallback disk lokal HANYA untuk development di komputer lokal
        const uploadsDir = path.join(process.cwd(), 'public', 'uploads')
        await fs.mkdir(uploadsDir, { recursive: true })
        const ext = file.name ? path.extname(file.name) || '.jpg' : '.jpg'
        const cleanExt = ext.startsWith('.') ? ext : `.${ext}`
        const fileName = `upload-${Date.now()}-${Math.random().toString(36).substring(2, 9)}${cleanExt}`
        const filePath = path.join(uploadsDir, fileName)
        await fs.writeFile(filePath, buffer)

        return NextResponse.json({ url: `/uploads/${fileName}` })
    } catch (error: any) {
        console.error('Upload Error:', error)
        return NextResponse.json({ error: error?.message || 'Upload gagal' }, { status: 500 })
    }
}
