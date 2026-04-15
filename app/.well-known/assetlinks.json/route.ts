/**
 * Android App Links verification file.
 * Permite que https://getblox.io/c/* abra la app Blox en Android.
 *
 * IMPORTANTE: reemplazar SHA256_CERT_FINGERPRINT con el fingerprint real.
 * Se obtiene corriendo: keytool -list -v -keystore [tu-keystore.jks]
 * O desde Expo: eas credentials (luego de hacer el build de producción)
 */
export function GET() {
  const assetlinks = [
    {
      relation: ['delegate_permission/common.handle_all_urls'],
      target: {
        namespace: 'android_app',
        package_name: 'io.getblox.alumno',
        sha256_cert_fingerprints: ['REEMPLAZAR_CON_SHA256_DEL_KEYSTORE'],
      },
    },
  ]

  return new Response(JSON.stringify(assetlinks), {
    headers: {
      'Content-Type': 'application/json',
      'Cache-Control': 'public, max-age=3600',
    },
  })
}
