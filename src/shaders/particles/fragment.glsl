
uniform sampler2D uTexture;
varying vec2 vUv;

void main()
{
    vec2 uv = gl_PointCoord;

    // Sample the image at the particle's UV coordinate
    float imageColor = pow(texture(uTexture, vUv).r,2.0)    ;

    float d2c = distance(uv, vec2(0.5));
    if(d2c > 0.5)
    {
        discard;
    }

    gl_FragColor = vec4(vec3(imageColor), 1.0);

    #include <tonemapping_fragment>
    #include <colorspace_fragment>
}