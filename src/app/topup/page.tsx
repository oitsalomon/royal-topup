import InstantTopUpForm from '@/components/preview/InstantTopUpForm'
import { getSystemConfig } from '@/services/config'

export const dynamic = 'force-dynamic'

export default async function TopUpPage() {
    const initialConfig = await getSystemConfig()

    return (
        <div className="bg-[#0d0d0f]">
            <InstantTopUpForm
                gameCode="royal-dream"
                gameName="Royal Dream"
                gameId={1}
                initialConfig={initialConfig}
            />
        </div>
    )
}
