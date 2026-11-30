/** @type {import('next').NextConfig} */
const nextConfig = {
  outputFileTracingRoot: __dirname,
  // Permite compilar producción en otra carpeta sin pisar el servidor de desarrollo.
  distDir: process.env.NEXT_DIST_DIR || '.next',
  // Solo en desarrollo: deja abrir el localhost desde el teléfono en la misma red (192.168.x.x)
  // con recarga en vivo; sin esto Next bloquea esas peticiones de otro origen.
  allowedDevOrigins: ['192.168.*.*', '10.*.*.*', '172.16.*.*'],
}

module.exports = nextConfig
