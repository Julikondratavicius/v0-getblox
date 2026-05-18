import { featureFlags, type FeatureFlags } from '@/lib/config/features.config'

export function useFeatures(): FeatureFlags {
  return featureFlags
}
