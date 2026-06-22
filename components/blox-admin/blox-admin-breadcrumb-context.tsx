'use client'

/**
 * Reexport del breadcrumb compartido. La implementación vive en
 * `@/components/shared/breadcrumb-context` para que coach y club usen el mismo.
 */

export {
  BreadcrumbProvider,
  useBreadcrumb,
  type BreadcrumbItem,
} from '@/components/shared/breadcrumb-context'
