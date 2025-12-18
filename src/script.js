import * as THREE from 'three'
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js'
import * as dat from 'lil-gui'

/**
 * Base setup
 */
const gui = new dat.GUI()
const canvas = document.querySelector('canvas.webgl')
const scene = new THREE.Scene()

/**
 * Lights
 */
// Ambient light
const ambientLight = new THREE.AmbientLight(0xffffff, 0.5)
gui.add(ambientLight, 'intensity').min(0).max(1).step(0.001).name('Ambient Intensity')
scene.add(ambientLight)

// Directional light
const directionalLight = new THREE.DirectionalLight(0xffffff, 0.5)
directionalLight.position.set(2, 2, 2)
directionalLight.castShadow = true
directionalLight.shadow.mapSize.width = 1024
directionalLight.shadow.mapSize.height = 1024
directionalLight.shadow.camera.near = 1
directionalLight.shadow.camera.far = 6
directionalLight.shadow.camera.left = -2
directionalLight.shadow.camera.right = 2
directionalLight.shadow.camera.top = 2
directionalLight.shadow.camera.bottom = -2
scene.add(directionalLight)

// ✅ Add helpers to visualize the shadow camera and light direction
const directionalLightCameraHelper = new THREE.CameraHelper(directionalLight.shadow.camera)
directionalLightCameraHelper.visible = false
scene.add(directionalLightCameraHelper)

const directionalLightHelper = new THREE.DirectionalLightHelper(directionalLight, 0.3, 0xffcc00)
directionalLightHelper.visible = false
scene.add(directionalLightHelper)

// GUI controls for Directional Light
const dirLightFolder = gui.addFolder('Directional Light')
dirLightFolder.add(directionalLight, 'intensity').min(0).max(2).step(0.001).name('Intensity')
dirLightFolder.add(directionalLight.position, 'x').min(-5).max(5).step(0.01).name('X')
dirLightFolder.add(directionalLight.position, 'y').min(-5).max(5).step(0.01).name('Y')
dirLightFolder.add(directionalLight.position, 'z').min(-5).max(5).step(0.01).name('Z')
dirLightFolder.add(directionalLightCameraHelper, 'visible').name('Show Camera Helper')
dirLightFolder.add(directionalLightHelper, 'visible').name('Show Light Helper')

/**
 * Textures
 */
const textureLoader = new THREE.TextureLoader()
const bakedShadow = textureLoader.load('/textures/bakedShadow.jpg')

/**
 * Materials
 */
const material = new THREE.MeshStandardMaterial({ color: 0x0077ff, roughness: 0.7 })
gui.add(material, 'metalness').min(0).max(1).step(0.001)
gui.add(material, 'roughness').min(0).max(1).step(0.001)

/**
 * Objects
 */
// Sphere (casts real-time shadow)
const sphere = new THREE.Mesh(
    new THREE.SphereGeometry(0.5, 32, 32),
    material
)
sphere.castShadow = true
sphere.position.y = 0.5

// Plane 1: dynamic shadow receiver
const dynamicPlane = new THREE.Mesh(
    new THREE.PlaneGeometry(5, 5),
    new THREE.MeshStandardMaterial({ color: 0xaaaaaa })
)
dynamicPlane.rotation.x = -Math.PI * 0.5
dynamicPlane.position.y = -0.51
dynamicPlane.receiveShadow = true
scene.add(dynamicPlane)

// ✅ Plane 2: baked shadow overlay (fixed for both-mode visibility)
const bakedPlaneMaterial = new THREE.MeshBasicMaterial({
    map: bakedShadow,
    transparent: true,
    opacity: 1,
    depthWrite: false // prevent baked plane from blocking real shadows
})

const bakedPlane = new THREE.Mesh(
    new THREE.PlaneGeometry(5, 5),
    bakedPlaneMaterial
)
bakedPlane.rotation.x = -Math.PI * 0.5
bakedPlane.position.y = -0.52 // slightly lower to avoid z-fighting
scene.add(bakedPlane)

scene.add(sphere)

/**
 * GUI Controls
 */
const shadowFolder = gui.addFolder('Shadow Settings')
const shadowOptions = {
    mode: 'Both',
    bakedOpacity: 1
}

shadowFolder.add(shadowOptions, 'mode', ['Baked', 'Real', 'Both']).name('Shadow Mode').onChange(value => {
    if (value === 'Baked') {
        bakedPlane.visible = true
        dynamicPlane.visible = false
        directionalLight.castShadow = false
    } else if (value === 'Real') {
        bakedPlane.visible = false
        dynamicPlane.visible = true
        directionalLight.castShadow = true
    } else {
        bakedPlane.visible = true
        dynamicPlane.visible = true
        directionalLight.castShadow = true
    }
})

shadowFolder.add(shadowOptions, 'bakedOpacity').min(0).max(1).step(0.01).name('Baked Opacity').onChange(value => {
    bakedPlane.material.opacity = value
})

// ✅ Add baked plane Y-offset control for fine tuning
shadowFolder.add(bakedPlane.position, 'y').min(-0.6).max(-0.4).step(0.001).name('Baked Y Offset')

/**
 * Camera
 */
const sizes = {
    width: window.innerWidth,
    height: window.innerHeight
}

const camera = new THREE.PerspectiveCamera(75, sizes.width / sizes.height, 0.1, 100)
camera.position.set(1, 1, 2)
scene.add(camera)

/**
 * Renderer
 */
const renderer = new THREE.WebGLRenderer({ canvas })
renderer.setSize(sizes.width, sizes.height)
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2))
renderer.shadowMap.enabled = true
renderer.shadowMap.type = THREE.PCFSoftShadowMap // soft shadows

/**
 * Controls
 */
const controls = new OrbitControls(camera, canvas)
controls.enableDamping = true

/**
 * Handle Resize
 */
window.addEventListener('resize', () => {
    sizes.width = window.innerWidth
    sizes.height = window.innerHeight
    camera.aspect = sizes.width / sizes.height
    camera.updateProjectionMatrix()
    renderer.setSize(sizes.width, sizes.height)
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2))
})

/**
 * Animation
 */
const clock = new THREE.Clock()

const tick = () => {
    const elapsedTime = clock.getElapsedTime()

    // Rotate sphere
    sphere.rotation.y = 0.3 * elapsedTime

    // Update helpers to match light movement
    directionalLightCameraHelper.update()
    directionalLightHelper.update()

    // Update controls
    controls.update()

    // Render
    renderer.render(scene, camera)

    // Loop
    window.requestAnimationFrame(tick)
}

tick()