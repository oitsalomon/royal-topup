import InstantTopUpForm from '@/components/preview/InstantTopUpForm'
import { getStorePackages } from '@/services/store-packages'
import { getSystemConfig } from '@/services/config'

export const revalidate = 60

export default async function Home() {
  const [initialPackages, initialConfig] = await Promise.all([
    getStorePackages(),
    getSystemConfig()
  ])

  return (
    <div className="min-h-screen bg-[#0d0d0f]">
      <InstantTopUpForm
        gameCode="royal-dream"
        gameName="Royal Dream"
        gameId={1}
        initialPackages={initialPackages}
        initialConfig={initialConfig}
      />
    </div>
  )
}


