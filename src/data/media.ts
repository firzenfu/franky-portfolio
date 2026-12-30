export type SceneKey = 'bikes' | 'jobs' | 'support'

export type SceneMedia = {
  video: string
  mobileVideo?: string
  poster: string
}

const referenceBase = 'https://raw.githubusercontent.com/ryota-kk/personal-homepage/efaa277681640156d3178cc45a0e4d8bdc1efd77/assets'

export const sceneMedia: Record<SceneKey, SceneMedia> = {
  bikes: { video: `${referenceBase}/scene2.mp4`, poster: '/images/bikes-r-us-sales.png' },
  jobs: { video: `${referenceBase}/scene2_idle_loop.mp4`, poster: '/images/job-board.png' },
  support: { video: `${referenceBase}/scene3.mp4`, poster: '/images/ai-support-assistant.png' },
}
