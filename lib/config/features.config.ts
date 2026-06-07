export type FeatureFlags = {
  misClientes: boolean
  mensajes: boolean
  planesDePago: boolean
  miNegocio: boolean
  referidos: boolean
  rutinas: boolean
  ejercicios: boolean
  notificaciones: boolean
  editarCliente: boolean
  wods: boolean
}

export const featureFlags: FeatureFlags = {
  misClientes: true,
  mensajes: false,
  planesDePago: true,
  miNegocio: true,
  referidos: false,
  rutinas: true,
  ejercicios: true,
  notificaciones: true,
  editarCliente: false,
  wods: true,
}
