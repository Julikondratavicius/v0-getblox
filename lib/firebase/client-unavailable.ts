/** Señal interna: el SDK web no pudo inicializarse. No mostrar copy de configuración al usuario. */
export class FirebaseClientUnavailableError extends Error {
  constructor() {
    super('FirebaseClientUnavailable')
    this.name = 'FirebaseClientUnavailableError'
    Object.setPrototypeOf(this, new.target.prototype)
  }
}

export function isFirebaseClientUnavailableError(e: unknown): boolean {
  return e instanceof FirebaseClientUnavailableError
}
