// Next recibe las solicitudes web y pasa API y recursos del panel al servidor Python.
export default {
  devIndicators: false,
  // :rest* conserva segmentos y nombres de archivos después del prefijo.
  async rewrites() {
    return ['api', 'panel'].map(path => ({
      source: '/' + path + '/:rest*',
      destination: 'http://127.0.0.1:8100/' + path + '/:rest*',
    }))
  },
}
