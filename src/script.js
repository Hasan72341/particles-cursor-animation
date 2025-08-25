import * as THREE from 'three'
import { OrbitControls } from 'three/addons/controls/OrbitControls.js'
import particlesVertexShader from './shaders/particles/vertex.glsl'
import particlesFragmentShader from './shaders/particles/fragment.glsl'


/**
 * Base
 */
// Canvas
const canvas = document.querySelector('canvas.webgl')

// Scene
const scene = new THREE.Scene()

// Loaders
const textureLoader = new THREE.TextureLoader()

/**
 * Sizes
 */
const sizes = {
    width: window.innerWidth,
    height: window.innerHeight,
    pixelRatio: Math.min(window.devicePixelRatio, 2)
}

window.addEventListener('resize', () =>
{
    // Update sizes
    sizes.width = window.innerWidth
    sizes.height = window.innerHeight
    sizes.pixelRatio = Math.min(window.devicePixelRatio, 2)

    // Materials
    particlesMaterial.uniforms.uResolution.value.set(sizes.width * sizes.pixelRatio, sizes.height * sizes.pixelRatio)

    // Update camera
    camera.aspect = sizes.width / sizes.height
    camera.updateProjectionMatrix()

    // Update renderer
    renderer.setSize(sizes.width, sizes.height)
    renderer.setPixelRatio(sizes.pixelRatio)
})

/**
 * Camera
 */
// Base camera
const camera = new THREE.PerspectiveCamera(35, sizes.width / sizes.height, 0.1, 100)
camera.position.set(0, 0, 18)
scene.add(camera)

// Controls
const controls = new OrbitControls(camera, canvas)
controls.enableDamping = true

/**
 * Mouse
 */
const mouse = new THREE.Vector2()
const mouseUv = new THREE.Vector2()
let isHovering = false
const raycaster = new THREE.Raycaster();
// Note: event listeners that raycast against `hitMesh` are added after `hitMesh` is created

/**
 * Renderer
 */
const renderer = new THREE.WebGLRenderer({
    canvas: canvas,
    antialias: true
})
renderer.setClearColor('#181818')
renderer.setSize(sizes.width, sizes.height)
renderer.setPixelRatio(sizes.pixelRatio)


/**
 * Particles
 */
const particlesGeometry = new THREE.PlaneGeometry(10, 10, 128, 128)
const particlesTexture = textureLoader.load('/picture-4.png')
const particlesMaterial = new THREE.ShaderMaterial({
    vertexShader: particlesVertexShader,
    fragmentShader: particlesFragmentShader,
    uniforms:
    {
        uTexture: new THREE.Uniform(particlesTexture),
        uResolution: new THREE.Uniform(new THREE.Vector2(sizes.width * sizes.pixelRatio, sizes.height * sizes.pixelRatio)),
        uMouse: new THREE.Uniform(new THREE.Vector2()),
        uMouseUv: new THREE.Uniform(new THREE.Vector2()),
        uTime: new THREE.Uniform(0),
        uHoverStrength: new THREE.Uniform(0),
        uDisplacementStrength: new THREE.Uniform(2.0),
    }
})
const particles = new THREE.Points(particlesGeometry, particlesMaterial)
scene.add(particles)

// Create an invisible plane with the same geometry for accurate raycasting (provides UVs)
const hitMaterial = new THREE.MeshBasicMaterial({ visible: false })
const hitMesh = new THREE.Mesh(particlesGeometry, hitMaterial)
scene.add(hitMesh)

// Add event listeners now that hitMesh exists
window.addEventListener('mousemove', (event) => {
    // update normalized device coords
    mouse.x = (event.clientX / sizes.width) * 2 - 1
    mouse.y = -(event.clientY / sizes.height) * 2 + 1

    raycaster.setFromCamera(mouse, camera)
    const intersects = raycaster.intersectObject(hitMesh)
    if(intersects.length > 0 && intersects[0].uv) {
        const uv = intersects[0].uv
        // make sure uv is in 0..1 range (on plane)
        if(uv.x >= 0 && uv.x <= 1 && uv.y >= 0 && uv.y <= 1) {
            isHovering = true
            mouseUv.copy(uv)
            return
        }
    }

    isHovering = false
})

canvas.addEventListener('mouseleave', () => {
    isHovering = false
})

/**
 * Animate
 */
const clock = new THREE.Clock()

const tick = () =>
{
    const elapsedTime = clock.getElapsedTime()
    
    // Update uniforms
    particlesMaterial.uniforms.uTime.value = elapsedTime
    particlesMaterial.uniforms.uMouse.value.copy(mouse)
    particlesMaterial.uniforms.uMouseUv.value.copy(mouseUv)
    
    // Animate hover strength
    const targetHoverStrength = isHovering ? 1.0 : 0.0
    particlesMaterial.uniforms.uHoverStrength.value = THREE.MathUtils.lerp(
        particlesMaterial.uniforms.uHoverStrength.value,
        targetHoverStrength,
        0.08
    )

    // Update controls
    controls.update()

    // Render
    renderer.render(scene, camera)

    // Call tick again on the next frame
    window.requestAnimationFrame(tick)
}

tick()