import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'
import { terrain } from './country.js?willows'
import { willowSites } from './willow-sites.js'

async function loadWillow(loader, variant, bark) {
  const url = new URL('./assets/willow-' + variant + '.glb.gz', import.meta.url)
  const response = await fetch(url)
  if (!response.ok || !response.body) throw new Error('Vrbu se nepodařilo načíst')
  const stream = response.body.pipeThrough(new DecompressionStream('gzip'))
  const { scene } = await loader.parseAsync(await new Response(stream).arrayBuffer(), '')
  scene.traverse(mesh => {
    if (!mesh.isMesh) return
    mesh.geometry.computeVertexNormals()
    mesh.material.flatShading = false
    mesh.receiveShadow = true
    if (mesh.material.name === 'Bark') {
      mesh.material.bumpMap = bark
      mesh.material.bumpScale = .025
    }
  })
  return scene
}

export function previewWillows(scene, view, bark) {
  const loader = new GLTFLoader()
  const trees = []
  let started = false
  return player => {
    if (!started && player && player.x > 40) {
      started = true
      for (const variant of new Set(willowSites.map(site => site.variant))) {
        loadWillow(loader, variant, bark).then(model => {
          for (const site of willowSites.filter(site => site.variant === variant)) {
            const tree = model.clone()
            tree.position.set(site.x, terrain(site.x, site.z) - .035, site.z)
            tree.scale.setScalar(site.scale)
            tree.rotation.y = site.yaw
            scene.add(tree)
            trees.push({ tree, radius: site.scale * (variant === 'b' ? 8 : 3.4) })
          }
        }).catch(error => console.warn('Ukázková vrba se nenačetla.', error))
      }
    }
    for (const { tree, radius } of trees) view.show(tree, radius)
  }
}
