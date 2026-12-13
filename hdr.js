// Optional presentation bridge. WebGL computes lighting in linear half floats.
// A flipped, highlight-compressed target keeps the readback in canvas row order.
export async function extendedOutput(renderer) {
  if (!navigator.gpu || !matchMedia('(dynamic-range: high)').matches) return
  const adapter = await navigator.gpu.requestAdapter()
  if (!adapter) return
  const device = await adapter.requestDevice()
  const canvas = document.createElement('canvas'),
    ctx = canvas.getContext('webgpu')
  if (!ctx) return
  ctx.configure({
    device,
    format: 'rgba16float',
    toneMapping: { mode: 'extended' },
    usage: GPUTextureUsage.COPY_DST | GPUTextureUsage.RENDER_ATTACHMENT,
  })
  renderer.domElement.after(canvas)
  let busy = false,
    pixels
  function disable() {
    canvas.remove()
    busy = true
  }
  device.lost.then(disable)
  device.onuncapturederror = disable
  return async (target) => {
    if (busy) return
    busy = true
    try {
      const { width, height } = target
      if (canvas.width !== width || canvas.height !== height || !pixels) {
        canvas.width = width
        canvas.height = height
        pixels = new Uint16Array(width * height * 4)
      }
      await renderer.readRenderTargetPixelsAsync(
        target,
        0,
        0,
        width,
        height,
        pixels,
      )
      device.queue.writeTexture(
        { texture: ctx.getCurrentTexture() },
        pixels,
        { bytesPerRow: 8 * width },
        [width, height],
      )
      busy = false
    } catch {
      disable()
    }
  }
}
