uniform vec2 uResolution;
uniform sampler2D uTexture;
uniform vec2 uMouse;
uniform vec2 uMouseUv;
uniform float uTime;
uniform float uHoverStrength;
uniform float uDisplacementStrength;

varying vec2 vUv;

// Random function for particle displacement
float random(vec2 st) {
    return fract(sin(dot(st.xy, vec2(12.9898,78.233))) * 43758.5453123);
}

void main()
{
    // Final position
    vec4 modelPosition = modelMatrix * vec4(position, 1.0);
    
    float picIntensity = texture(uTexture, uv).r;
    
    // Pass UV to fragment shader
    vUv = uv;
    
    // Calculate distance from mouse in UV space (so only the plane area affects)
    float distanceToMouse = distance(uv, uMouseUv);

    // Create influence area around mouse in UV space
    float influence = 1.0 - smoothstep(0.0, 0.25, distanceToMouse);
    influence *= uHoverStrength;
    
    // Add random displacement when influenced by mouse
    if(influence > 0.0) {
        vec2 randomOffset = vec2(
            random(uv + uTime * 0.1) - 0.5,
            random(uv + uTime * 0.1 + 1000.0) - 0.5
        );
        
        // Add some animated variation
        randomOffset += vec2(
            sin(uTime * 2.0 + modelPosition.x * 0.5) * 0.3,
            cos(uTime * 2.0 + modelPosition.y * 0.5) * 0.3
        );
        
        modelPosition.xy += randomOffset * influence * uDisplacementStrength;
    }
    
    vec4 viewPosition = viewMatrix * modelPosition;
    vec4 projectedPosition = projectionMatrix * viewPosition;

    gl_Position = projectedPosition;

    // Point size
    gl_PointSize = 0.3 * uResolution.y * picIntensity;
    gl_PointSize *= (1.0 / - viewPosition.z);
}