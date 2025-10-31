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
 * UI Controls (slider, pause, burst) + accessibility + keyboard/touch support
 */
const displacementSlider = document.getElementById('displacement')
const playPauseBtn = document.getElementById('playPause')
const burstBtn = document.getElementById('burst')

let paused = false
let burstStart = null
const burstDuration = 0.6 // seconds

// Clock needs to exist before triggerBurst uses it
const clock = new THREE.Clock()

// Initialize slider value into the uniform (safety check whether control exists)
if(displacementSlider) {
    const v = parseFloat(displacementSlider.value)
    particlesMaterial.uniforms.uDisplacementStrength.value = v
    displacementSlider.setAttribute('aria-valuenow', String(v))
    displacementSlider.addEventListener('input', (e) => {
        const val = parseFloat(e.target.value)
        particlesMaterial.uniforms.uDisplacementStrength.value = val
        displacementSlider.setAttribute('aria-valuenow', String(val))
    })
}

function setPaused(p) {
    paused = p
    if(playPauseBtn) {
        playPauseBtn.textContent = p ? 'Resume' : 'Pause'
        playPauseBtn.setAttribute('aria-pressed', String(p))
    }
}

if(playPauseBtn) {
    playPauseBtn.addEventListener('click', () => setPaused(!paused))
}

function triggerBurst() {
    burstStart = clock.getElapsedTime()
    if(burstBtn) {
        burstBtn.classList.add('active')
        setTimeout(() => burstBtn.classList.remove('active'), 160)
    }
}

if(burstBtn) {
    burstBtn.addEventListener('click', triggerBurst)
}

// Keyboard shortcuts: Space = burst, P = pause/resume, arrows adjust slider
window.addEventListener('keydown', (e) => {
    if(e.code === 'Space') {
        e.preventDefault()
        triggerBurst()
    } else if(e.key === 'p' || e.key === 'P') {
        setPaused(!paused)
    } else if(e.key === 'ArrowUp') {
        if(displacementSlider) {
            displacementSlider.value = Math.min(parseFloat(displacementSlider.value) + 0.1, parseFloat(displacementSlider.max))
            displacementSlider.dispatchEvent(new Event('input'))
        }
    } else if(e.key === 'ArrowDown') {
        if(displacementSlider) {
            displacementSlider.value = Math.max(parseFloat(displacementSlider.value) - 0.1, parseFloat(displacementSlider.min))
            displacementSlider.dispatchEvent(new Event('input'))
        }
    }
})

// Touch support: mirror mouse move handling for first touch
window.addEventListener('touchmove', (event) => {
    if(event.touches && event.touches.length > 0) {
        const t = event.touches[0]
        mouse.x = (t.clientX / sizes.width) * 2 - 1
        mouse.y = -(t.clientY / sizes.height) * 2 + 1

        raycaster.setFromCamera(mouse, camera)
        const intersects = raycaster.intersectObject(hitMesh)
        if(intersects.length > 0 && intersects[0].uv) {
            const uv = intersects[0].uv
            if(uv.x >= 0 && uv.x <= 1 && uv.y >= 0 && uv.y <= 1) {
                isHovering = true
                mouseUv.copy(uv)
                return
            }
        }
        isHovering = false
    }
}, { passive: true })

/**
 * Animate
 */
let frozenTime = 0

const tick = () =>
{
    const realTime = clock.getElapsedTime()
    // Respect pause: freeze time (so shaders using uTime stop advancing)
    if(!paused) {
        frozenTime = realTime
    }

    // Update uniforms
    particlesMaterial.uniforms.uTime.value = frozenTime
    particlesMaterial.uniforms.uMouse.value.copy(mouse)
    particlesMaterial.uniforms.uMouseUv.value.copy(mouseUv)

    // Burst handling: compute a temporary burst factor in [0,1]
    let burstFactor = 0
    if(burstStart !== null) {
        const dt = realTime - burstStart
        if(dt <= burstDuration) {
            burstFactor = Math.sin(Math.PI * (dt / burstDuration)) // ease in-out pulse
        } else {
            burstStart = null
        }
    }

    // Animate hover strength (hover OR burst)
    const baseTargetHover = isHovering ? 1.0 : 0.0
    const targetHoverStrength = Math.max(baseTargetHover, burstFactor)
    particlesMaterial.uniforms.uHoverStrength.value = THREE.MathUtils.lerp(
        particlesMaterial.uniforms.uHoverStrength.value,
        targetHoverStrength,
        0.08
    )

    // Temporarily increase displacement during burst for impact
    if(displacementSlider) {
        const base = parseFloat(displacementSlider.value)
        const boosted = base * (1 + 0.7 * burstFactor)
        particlesMaterial.uniforms.uDisplacementStrength.value = boosted
    }

    // Update controls
    controls.update()

    // Render
    renderer.render(scene, camera)

    // Call tick again on the next frame
    window.requestAnimationFrame(tick)
}

tick()
tick()