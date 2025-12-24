import { useRef, useMemo, useState, useEffect } from 'react'
import { Canvas, useFrame } from '@react-three/fiber'
import { Points, PointMaterial, OrbitControls, Text3D } from '@react-three/drei'
import * as THREE from 'three'
import { Hands } from '@mediapipe/hands'
import { Camera } from '@mediapipe/camera_utils'

// Component tạo particles cho cây thông
function TreeParticles() {
  const pointsRef = useRef()
  const materialRef = useRef()
  
  // Tạo positions cho particles theo hình cone với mật độ biến thiên
  const { positions, colors, sizes, opacities } = useMemo(() => {
    const particleCount = 3500
    const positions = new Float32Array(particleCount * 3)
    const colors = new Float32Array(particleCount * 3)
    const sizes = new Float32Array(particleCount)
    const opacities = new Float32Array(particleCount)
    
    for (let i = 0; i < particleCount; i++) {
      const i3 = i * 3
      
      // Tạo hình cone: y từ -2.5 đến 2.2
      const y = -2.5 + Math.random() * 4.7
      
      // Mật độ particles: dày ở giữa, thưa ở mép
      // Radius thay đổi theo y và thêm bias về center
      const maxRadius = Math.max(0.1, (2.2 - y) * 0.7)
      const distanceFromCenter = Math.random()
      const biasToCenter = Math.pow(distanceFromCenter, 1.5) // bias về center
      const radius = maxRadius * biasToCenter
      
      const angle = Math.random() * Math.PI * 2
      
      // Thêm noise cho vị trí tự nhiên hơn
      const noise = (Math.random() - 0.5) * 0.2
      positions[i3] = Math.cos(angle) * radius + noise
      positions[i3 + 1] = y
      positions[i3 + 2] = Math.sin(angle) * radius + noise
      
      // Màu sắc: 60% xanh lá cây thông, 40% vàng đèn
      const isGreen = Math.random() < 0.6
      if (isGreen) {
        // Xanh lá cây thông đậm
        colors[i3] = 0.1 + Math.random() * 0.2     // R (ít đỏ)
        colors[i3 + 1] = 0.4 + Math.random() * 0.5 // G (nhiều xanh lá)  
        colors[i3 + 2] = 0.1 + Math.random() * 0.3 // B (ít xanh dương)
      } else {
        // Vàng đèn LED (ít đỏ hơn)
        colors[i3] = 0.8 + Math.random() * 0.2     // R
        colors[i3 + 1] = 0.7 + Math.random() * 0.3 // G
        colors[i3 + 2] = 0.0 + Math.random() * 0.2 // B
      }
      
      // Kích thước và độ mờ random tạo hiệu ứng bokeh
      sizes[i] = 0.05 + Math.random() * 0.15
      opacities[i] = 0.3 + Math.random() * 0.7
    }
    
    return { positions, colors, sizes, opacities }
  }, [])
  
  // Animation cho hiệu ứng twinkle và flicker
  useFrame((state) => {
    if (pointsRef.current && materialRef.current) {
      // Rotation nhẹ cho cây
      pointsRef.current.rotation.y = Math.sin(state.clock.elapsedTime * 0.1) * 0.05
      
      // Cập nhật opacity để tạo hiệu ứng twinkle
      const time = state.clock.elapsedTime
      const geometry = pointsRef.current.geometry
      const opacityAttr = geometry.attributes.opacity
      const colorAttr = geometry.attributes.color
      
      if (opacityAttr && opacityAttr.array && colorAttr && colorAttr.array) {
        for (let i = 0; i < opacityAttr.count; i++) {
          // Mỗi particle có tần số twinkle khác nhau
          const frequency = 1.0 + (i % 50) * 0.02
          const phase = (i % 25) * 0.25
          const baseOpacity = 0.6 + Math.random() * 0.4
          
          // Tạo hiệu ứng flicker mượt hơn
          const flicker1 = Math.sin(time * frequency + phase) * 0.3
          const flicker2 = Math.sin(time * frequency * 2.3 + phase * 1.7) * 0.2
          const finalOpacity = Math.max(0.2, baseOpacity + flicker1 + flicker2)
          
          opacityAttr.array[i] = finalOpacity
          
          // Cập nhật màu sắc real-time (50% xanh, 30% vàng, 20% đỏ)
          const i3 = i * 3
          const colorType = i % 10
          
          if (colorType < 5) { // 50% xanh lá
            colorAttr.array[i3] = 0.1 + Math.sin(time + i) * 0.1     // R
            colorAttr.array[i3 + 1] = 0.4 + Math.sin(time + i) * 0.3 // G  
            colorAttr.array[i3 + 2] = 0.1 + Math.sin(time + i) * 0.2 // B
          } else if (colorType < 8) { // 30% vàng
            colorAttr.array[i3] = 0.8 + Math.sin(time + i) * 0.1     // R
            colorAttr.array[i3 + 1] = 0.7 + Math.sin(time + i) * 0.2 // G
            colorAttr.array[i3 + 2] = 0.0 + Math.sin(time + i) * 0.1 // B
          } else { // 20% đỏ
            colorAttr.array[i3] = 0.8 + Math.sin(time + i) * 0.2     // R
            colorAttr.array[i3 + 1] = 0.1 + Math.sin(time + i) * 0.1 // G
            colorAttr.array[i3 + 2] = 0.1 + Math.sin(time + i) * 0.1 // B
          }
        }
        opacityAttr.needsUpdate = true
        colorAttr.needsUpdate = true
      }
    }
  })
  
  return (
    <points ref={pointsRef}>
      <bufferGeometry>
        <bufferAttribute
          attach="attributes-position"
          array={positions}
          count={positions.length / 3}
          itemSize={3}
        />
        <bufferAttribute
          attach="attributes-color"
          array={colors}
          count={colors.length / 3}
          itemSize={3}
        />
        <bufferAttribute
          attach="attributes-size"
          array={sizes}
          count={sizes.length}
          itemSize={1}
        />
        <bufferAttribute
          attach="attributes-opacity"
          array={opacities}
          count={opacities.length}
          itemSize={1}
        />
      </bufferGeometry>
      <shaderMaterial
        ref={materialRef}
        transparent
        depthWrite={false}
        blending={THREE.AdditiveBlending}
        vertexShader={`
          attribute float size;
          attribute float opacity;
          attribute vec3 color;
          varying vec3 vColor;
          varying float vOpacity;
          
          void main() {
            vColor = color;
            vOpacity = opacity;
            
            vec4 mvPosition = modelViewMatrix * vec4(position, 1.0);
            
            // Size attenuation với distance
            float distance = length(mvPosition.xyz);
            float pointSize = size * (300.0 / distance);
            gl_PointSize = pointSize;
            
            gl_Position = projectionMatrix * mvPosition;
          }
        `}
        fragmentShader={`
          varying vec3 vColor;
          varying float vOpacity;
          
          void main() {
            // Tạo hiệu ứng bokeh tròn với glow
            vec2 center = gl_PointCoord - 0.5;
            float distance = length(center);
            
            // Soft circular falloff
            float alpha = smoothstep(0.5, 0.2, distance);
            
            // Glow effect
            float glow = exp(-distance * 8.0) * 0.8;
            
            gl_FragColor = vec4(vColor, (alpha + glow) * vOpacity);
          }
        `}
      />
    </points>
  )
}

// Component ngôi sao ở đỉnh với glow mạnh hơn
function Star() {
  const starRef = useRef()
  const glowRef = useRef()
  
  // Tạo geometry ngôi sao 5 cánh thật sự
  const starGeometry = useMemo(() => {
    const shape = new THREE.Shape()
    const outerRadius = 0.15
    const innerRadius = 0.06
    const spikes = 5
    
    for (let i = 0; i < spikes * 2; i++) {
      const angle = (i / (spikes * 2)) * Math.PI * 2 - Math.PI / 2 // Start từ top
      const radius = i % 2 === 0 ? outerRadius : innerRadius
      const x = Math.cos(angle) * radius
      const y = Math.sin(angle) * radius
      
      if (i === 0) {
        shape.moveTo(x, y)
      } else {
        shape.lineTo(x, y)
      }
    }
    shape.closePath()
    
    return new THREE.ExtrudeGeometry(shape, {
      depth: 0.02,
      bevelEnabled: true,
      bevelThickness: 0.01,
      bevelSize: 0.005,
      bevelOffset: 0,
      bevelSegments: 3
    })
  }, [])
  
  useFrame((state) => {
    if (starRef.current) {
      // Hiệu ứng brightness nhấp nháy
      const time = state.clock.elapsedTime
      const intensity = 0.8 + Math.sin(time * 3) * 0.2
      
      // Điều chỉnh opacity thay vì emissive
      starRef.current.material.opacity = intensity
      starRef.current.rotation.z = time * 0.5
      
      if (glowRef.current) {
        glowRef.current.material.opacity = intensity * 0.4
        glowRef.current.rotation.z = -time * 0.3
      }
    }
  })
  
  return (
    <group position={[0, 2.3, 0]}>
      {/* Ngôi sao 5 cánh thật sự */}
      <mesh ref={starRef} geometry={starGeometry}>
        <meshBasicMaterial 
          color="#FFFF00" 
          transparent
          opacity={0.9}
        />
      </mesh>
      
      {/* Glow effect cho ngôi sao */}
      <mesh ref={glowRef}>
        <circleGeometry args={[0.3, 32]} />
        <meshBasicMaterial 
          color="#FFD700" 
          transparent 
          opacity={0.3}
          blending={THREE.AdditiveBlending}
        />
      </mesh>
    </group>
  )
}

export default function ChristmasTree() {
  return (
    <Canvas
      camera={{ position: [3, 2, 5], fov: 50 }}
      style={{ 
        width: '100vw', 
        height: '100vh',
        background: '#000000'
      }}
    >
      {/* Ánh sáng môi trường */}
      <ambientLight intensity={0.4} />
      
      {/* Ánh sáng directional */}
      <directionalLight 
        position={[0, 5, 5]} 
        intensity={1.0}
        color="#ffffff"
      />
      
      {/* OrbitControls để xoay bằng chuột */}
      <OrbitControls
        enablePan={false}
        enableZoom={true}
        enableRotate={true}
        autoRotate={true}
        autoRotateSpeed={0.5}
        minDistance={3}
        maxDistance={10}
        maxPolarAngle={Math.PI / 2}
        minPolarAngle={0}
      />
      
      {/* Cây thông particles */}
      <TreeParticles />
      
      {/* Ngôi sao */}
      <Star />
    </Canvas>
  )
}
