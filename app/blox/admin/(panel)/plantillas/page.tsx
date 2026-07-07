import { RutinasListClient } from '@/components/blox-admin/rutinas-list-client'

export default function BloxAdminPlantillasPage() {
  // Sección propia de Plantillas. Reusa la lógica de rutinas en modo 'plantillas';
  // los links de editar/usar apuntan al editor de rutinas (basePath por defecto).
  return <RutinasListClient mode="plantillas" />
}
