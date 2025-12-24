import { useRef, useMemo, useState } from 'react'
import { Canvas, useFrame } from '@react-three/fiber'
import { Text } from '@react-three/drei'
import * as THREE from 'three'
import HandControl from './HandControl'

// Component tạo particles cho cây thông - có thể phân tán và xoay
function TreeParticles({ isScattered, rotation }) {
  const groupRef = useRef()
  const pointsRef = useRef()
  const materialRef = useRef()
  
  // Tạo particles data - lưu vị trí gốc
  const { positions, originalPositions, colors, sizes, opacities } = useMemo(() => {
    const count = 7000 // Tăng gấp đôi số lượng hạt
    const positions = new Float32Array(count * 3)
    const originalPositions = new Float32Array(count * 3)
    const colors = new Float32Array(count * 3)
    const sizes = new Float32Array(count)
    const opacities = new Float32Array(count)

    for (let i = 0; i < count; i++) {
      const i3 = i * 3
      
      // --- LOGIC HÌNH NÓN XOẮN ỐC ---
      // y đi từ 3.0 (đỉnh) xuống -2.5 (gốc)
      const ratio = i / count
      const y = 3.0 - (ratio * 5.5) 
      
      // Bán kính phụ thuộc vào độ cao (càng thấp càng to)
      // Math.pow để hạt tập trung nhiều ở lõi hơn -> cây trông đặc hơn
      const radiusBase = (3.2 - y) * 0.45 
      const radius = radiusBase * Math.sqrt(Math.random()) 
      
      // Góc xoắn ốc để tạo vân cây đẹp
      const spinAngle = y * 5.0 + Math.random() * 0.5
      const angle = (i % 100) * 0.1 + spinAngle + Math.random() * Math.PI * 2

      positions[i3] = Math.cos(angle) * radius
      positions[i3 + 1] = y
      positions[i3 + 2] = Math.sin(angle) * radius
      
      // Lưu vị trí gốc
      originalPositions[i3] = positions[i3]
      originalPositions[i3 + 1] = positions[i3 + 1]
      originalPositions[i3 + 2] = positions[i3 + 2]
      
      // Màu sắc: Phân bố theo lớp để nhìn có chiều sâu
      // Lõi cây màu đỏ/vàng, lá ngoài màu xanh
      const distFromCenter = radius / radiusBase // 0 (lõi) -> 1 (vỏ)
      
      if (Math.random() > 0.85) {
         // Đèn trang trí (Vàng/Đỏ)
         if (Math.random() > 0.5) {
             colors[i3] = 1.0; colors[i3+1] = 0.2; colors[i3+2] = 0.1; // Đỏ
         } else {
             colors[i3] = 1.0; colors[i3+1] = 0.9; colors[i3+2] = 0.1; // Vàng
         }
         sizes[i] = 0.35 + Math.random() * 0.2 // Đèn to hơn
      } else {
         // Lá cây (Xanh) - Mix nhiều tone xanh
         const greenMix = Math.random()
         colors[i3] = 0.1 + greenMix * 0.2
         colors[i3 + 1] = 0.5 + greenMix * 0.5
         colors[i3 + 2] = 0.1 + greenMix * 0.2
         sizes[i] = 0.15 + Math.random() * 0.2
      }
      
      opacities[i] = 0.6 + Math.random() * 0.4
    }
    
    return { positions, originalPositions, colors, sizes, opacities }
  }, [])
  
  // Apply rotation to group
  useFrame(() => {
    if (groupRef.current && rotation) {
      groupRef.current.rotation.y += rotation.x * 0.01
      groupRef.current.rotation.x += rotation.y * 0.01
    }
  })

  // Animation cho twinkle effects và scatter
  useFrame((state) => {
    if (pointsRef.current && materialRef.current) {
      const time = state.clock.elapsedTime
      const geometry = pointsRef.current.geometry
      const positionAttr = geometry.attributes.position
      const opacityAttr = geometry.attributes.opacity
      const colorAttr = geometry.attributes.color
      
      if (positionAttr && opacityAttr && colorAttr) {
        const count = positionAttr.count
        
        for (let i = 0; i < count; i++) {
          const i3 = i * 3
          
          // Scatter effect - particles fly outward when hand is open
          if (isScattered) {
            const scatterDistance = 3 + Math.random() * 2
            const angle = Math.atan2(originalPositions[i3 + 2], originalPositions[i3])
            const verticalSpread = (Math.random() - 0.5) * 3
            
            const targetX = originalPositions[i3] + Math.cos(angle) * scatterDistance
            const targetY = originalPositions[i3 + 1] + verticalSpread
            const targetZ = originalPositions[i3 + 2] + Math.sin(angle) * scatterDistance
            
            positionAttr.array[i3] += (targetX - positionAttr.array[i3]) * 0.03
            positionAttr.array[i3 + 1] += (targetY - positionAttr.array[i3 + 1]) * 0.03
            positionAttr.array[i3 + 2] += (targetZ - positionAttr.array[i3 + 2]) * 0.03
          } else {
            // Return to original position
            positionAttr.array[i3] += (originalPositions[i3] - positionAttr.array[i3]) * 0.05
            positionAttr.array[i3 + 1] += (originalPositions[i3 + 1] - positionAttr.array[i3 + 1]) * 0.05
            positionAttr.array[i3 + 2] += (originalPositions[i3 + 2] - positionAttr.array[i3 + 2]) * 0.05
          }
          
          // Opacity animation - tăng hiệu ứng lấp lánh
          const frequency = 2.0 + (i % 50) * 0.05  // Tăng tần số nhấp nháy
          const phase = (i % 25) * 0.25
          const baseOpacity = 0.8 + Math.sin(time * 0.8 + i) * 0.4  // Tăng độ sáng cơ bản
          const flicker = Math.sin(time * frequency + phase) * 0.6 + 0.4  // Tăng biên độ nhấp nháy
          const sparkle = Math.sin(time * frequency * 3 + phase) * 0.3  // Thêm sparkle
          opacityAttr.array[i] = Math.max(0.1, (baseOpacity * flicker + sparkle))
          
          // Color animation - tăng độ sáng màu sắc
          const colorType = i % 10
          const colorIntensity = 0.3 + Math.sin(time * 2 + i) * 0.4  // Tăng biên độ màu
          if (colorType < 5) {
            // Xanh lá sáng hơn
            colorAttr.array[i3] = 0.1 + colorIntensity * 0.3
            colorAttr.array[i3 + 1] = 0.6 + colorIntensity * 0.4
            colorAttr.array[i3 + 2] = 0.2 + colorIntensity * 0.3
          } else if (colorType < 8) {
            // Vàng ánh kim lấp lánh
            colorAttr.array[i3] = 1.0 + colorIntensity * 0.2
            colorAttr.array[i3 + 1] = 0.8 + colorIntensity * 0.3
            colorAttr.array[i3 + 2] = 0.1 + colorIntensity * 0.2
          } else {
            // Đỏ sáng rực rỡ
            colorAttr.array[i3] = 1.0 + colorIntensity * 0.2
            colorAttr.array[i3 + 1] = 0.2 + colorIntensity * 0.3
            colorAttr.array[i3 + 2] = 0.1 + colorIntensity * 0.2
          }
        }
        
        positionAttr.needsUpdate = true
        opacityAttr.needsUpdate = true
        colorAttr.needsUpdate = true
      }
    }
  })

  return (
    <group ref={groupRef}>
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
            float distance = length(mvPosition.xyz);
            float pointSize = size * (400.0 / distance); // Tăng size scaler lên 400
            gl_PointSize = pointSize;
            
            gl_Position = projectionMatrix * mvPosition;
          }
        `}
        fragmentShader={`
          varying vec3 vColor;
          varying float vOpacity;
          
          void main() {
            vec2 center = gl_PointCoord - 0.5;
            float distance = length(center);
            
            // Hiệu ứng glow mạnh hơn
            float alpha = smoothstep(0.5, 0.1, distance);  // Giảm ngưỡng để glow rộng hơn
            float glow = exp(-distance * 6.0) * 1.2;  // Tăng cường độ glow
            float sparkle = exp(-distance * 15.0) * 0.8;  // Thêm sparkle giữa hạt
            
            // Kết hợp các hiệu ứng ánh sáng
            float finalAlpha = (alpha + glow + sparkle) * vOpacity;
            
            gl_FragColor = vec4(vColor * 1.3, finalAlpha);  // Tăng độ sáng màu
          }
        `}
      />
    </points>
    </group>
  )
}

// Component chữ Merry Christmas 2025
function MerryChristmasText({ isVisible }) {
  const textRef = useRef()
  
  useFrame((state) => {
    if (textRef.current) {
      const time = state.clock.elapsedTime
      // Hiệu ứng fade in/out mượt mà + glow
      const glowIntensity = 0.8 + Math.sin(time * 2) * 0.2
      const targetOpacity = isVisible ? glowIntensity : 0
      
      // Smooth transition - nhanh hơn khi ẩn
      const speed = isVisible ? 0.08 : 0.15
      textRef.current.material.opacity += (targetOpacity - textRef.current.material.opacity) * speed
      
      // Đảm bảo opacity không bao giờ âm
      if (textRef.current.material.opacity < 0.01 && !isVisible) {
        textRef.current.material.opacity = 0
      }
      
      // Hiệu ứng scale nhẹ khi xuất hiện
      const scale = isVisible ? 1 + Math.sin(time * 1.5) * 0.05 : 0
      textRef.current.scale.setScalar(scale)
      
      // Ẩn hoàn toàn khi không visible
      textRef.current.visible = isVisible || textRef.current.material.opacity > 0.01
    }
  })
  
  return (
    <Text
      ref={textRef}
      position={[0, 1.2, 0]}  // Điều chỉnh vị trí text
      fontSize={0.5}  // Giảm kích thước font cho vừa vặn
      color="#FFD700"
      anchorX="center"
      anchorY="middle"
      outlineWidth={0.02}
      outlineColor="#FF8C00"
    >
      MERRY CHRISTMAS
      <meshStandardMaterial
        transparent
        emissive="#FFD700"
        emissiveIntensity={2}
      />
    </Text>
  )
}

// Component năm 2025
function YearText({ isVisible }) {
  const textRef = useRef()
  
  useFrame((state) => {
    if (textRef.current) {
      const time = state.clock.elapsedTime
      // Hiệu ứng fade in/out mượt mà + glow với phase khác
      const glowIntensity = 0.8 + Math.sin(time * 2 + 1) * 0.2
      const targetOpacity = isVisible ? glowIntensity : 0
      
      // Smooth transition - nhanh hơn khi ẩn
      const speed = isVisible ? 0.08 : 0.15
      textRef.current.material.opacity += (targetOpacity - textRef.current.material.opacity) * speed
      
      // Đảm bảo opacity không bao giờ âm
      if (textRef.current.material.opacity < 0.01 && !isVisible) {
        textRef.current.material.opacity = 0
      }
      
      // Hiệu ứng scale nhẹ khi xuất hiện (phase khác với text trên)
      const scale = isVisible ? 1 + Math.sin(time * 1.2 + 0.5) * 0.06 : 0
      textRef.current.scale.setScalar(scale)
      
      // Ẩn hoàn toàn khi không visible
      textRef.current.visible = isVisible || textRef.current.material.opacity > 0.01
    }
  })
  
  return (
    <Text
      ref={textRef}
      position={[0, -0.8, 0]}  // Điều chỉnh vị trí
      fontSize={0.7}  // Giảm kích thước font
      color="#FFD700"
      anchorX="center"
      anchorY="middle"
      outlineWidth={0.04}
      outlineColor="#FF8C00"
    >
      2025
      <meshStandardMaterial
        transparent
        emissive="#FFD700"
        emissiveIntensity={3}
      />
    </Text>
  )
}

// Component tuyết rơi
function FallingSnow() {
  const snowRef = useRef()
  const snowCount = 500
  
  const { positions, velocities } = useMemo(() => {
    const positions = new Float32Array(snowCount * 3)
    const velocities = new Float32Array(snowCount)
    
    for (let i = 0; i < snowCount; i++) {
      const i3 = i * 3
      positions[i3] = (Math.random() - 0.5) * 25  // Tăng phạm vi tuyết rơi
      positions[i3 + 1] = Math.random() * 12 + 6  // Tăng chiều cao
      positions[i3 + 2] = (Math.random() - 0.5) * 25  // Tăng phạm vi
      velocities[i] = 0.01 + Math.random() * 0.02
    }
    
    return { positions, velocities }
  }, [])
  
  useFrame(() => {
    if (snowRef.current) {
      const positionsAttr = snowRef.current.geometry.attributes.position.array
      
      for (let i = 0; i < snowCount; i++) {
        const i3 = i * 3
        positionsAttr[i3 + 1] -= velocities[i]
        
        // Reset khi chạm đất
        if (positionsAttr[i3 + 1] < -3) {  // Giảm điểm reset xuống thấp hơn
          positionsAttr[i3 + 1] = 12 + Math.random() * 6  // Tăng chiều cao reset
          positionsAttr[i3] = (Math.random() - 0.5) * 25  // Tăng phạm vi
          positionsAttr[i3 + 2] = (Math.random() - 0.5) * 25
        }
      }
      
      snowRef.current.geometry.attributes.position.needsUpdate = true
    }
  })
  
  return (
    <points ref={snowRef}>
      <bufferGeometry>
        <bufferAttribute
          attach="attributes-position"
          array={positions}
          count={snowCount}
          itemSize={3}
        />
      </bufferGeometry>
      <pointsMaterial
        size={0.1}
        color="#ffffff"
        transparent
        opacity={0.8}
        sizeAttenuation={true}
      />
    </points>
  )
}

// Component hộp quà từ particles
function GiftBoxes() {
  const pointsRef = useRef()
  
  const { positions, originalPositions, colors, sizes, opacities, giftIndices, lidFlags } = useMemo(() => {
    const giftCount = 6 // Giảm xuống 6 hộp để đỡ lag nếu máy yếu, nhưng tăng chất lượng mỗi hộp
    const particlesPerGift = 30000 // Tăng mạnh số lượng hạt mỗi hộp
    const totalCount = giftCount * particlesPerGift
    
    const positions = new Float32Array(totalCount * 3)
    const originalPositions = new Float32Array(totalCount * 3)
    const colors = new Float32Array(totalCount * 3)
    const sizes = new Float32Array(totalCount)
    const opacities = new Float32Array(totalCount)
    const giftIndices = new Float32Array(totalCount)
    const lidFlags = new Float32Array(totalCount)

    // Vị trí hộp (Responsive tương đối)
    const giftPositions = [
        [-6, -3, 2], [6, -3, 2], // Gần
        [-10, 2, -2], [10, 2, -2], // Xa vừa
        [-14, -2, -5], [14, -2, -5] // Rất xa
    ]

    for (let g = 0; g < giftCount; g++) {
        const basePos = giftPositions[g % giftPositions.length]
        const boxSize = 1.2
        const half = boxSize / 2
        
        for (let i = 0; i < particlesPerGift; i++) {
            const idx = g * particlesPerGift + i
            const i3 = idx * 3
            
            // LOGIC TẠO KHỐI LẬP PHƯƠNG ĐẶC (Solid Cube Surface)
            // Chọn ngẫu nhiên 1 trong 6 mặt
            const face = Math.floor(Math.random() * 6)
            let x, y, z
            const u = (Math.random() - 0.5) * boxSize
            const v = (Math.random() - 0.5) * boxSize
            
            if (face === 0) { x=u; y=v; z=half; } // Trước
            else if (face === 1) { x=u; y=v; z=-half; } // Sau
            else if (face === 2) { x=half; y=u; z=v; } // Phải
            else if (face === 3) { x=-half; y=u; z=v; } // Trái
            else if (face === 4) { x=u; y=half; z=v; } // Trên (Nắp)
            else { x=u; y=-half; z=v; } // Dưới
            
            // Xác định phần nắp (Lid)
            let isLid = (face === 4) || (y > half * 0.6)
            
            // Logic Ruy Băng (Hình chữ thập)
            const ribbonWidth = 0.25
            let isRibbon = false
            
            if (face === 4 || face === 5) { // Mặt trên/dưới: chữ thập
                if (Math.abs(x) < ribbonWidth || Math.abs(z) < ribbonWidth) isRibbon = true
            } else if (face === 0 || face === 1) { // Trước/Sau: Dọc
                if (Math.abs(x) < ribbonWidth) isRibbon = true
            } else { // Trái/Phải: Dọc
                if (Math.abs(z) < ribbonWidth) isRibbon = true
            }

            // Gán vị trí
            positions[i3] = basePos[0] + x
            positions[i3+1] = basePos[1] + y
            positions[i3+2] = basePos[2] + z
            
            // Lưu gốc
            originalPositions[i3] = positions[i3]
            originalPositions[i3+1] = positions[i3+1]
            originalPositions[i3+2] = positions[i3+2]
            
            // Màu sắc
            if (isRibbon) {
                colors[i3] = 1.0; colors[i3+1] = 1.0; colors[i3+2] = 1.0; // Trắng tinh
                sizes[idx] = 0.08 // Ruy băng hạt nhỏ mịn
            } else {
                colors[i3] = 1.0; colors[i3+1] = 0.1; colors[i3+2] = 0.1; // Đỏ tươi
                sizes[idx] = 0.12 // Hộp hạt to hơn chút để lấp đầy
            }
            
            opacities[idx] = 0.8
            giftIndices[idx] = g
            lidFlags[idx] = isLid ? 1 : 0
        }
    }
    
    return { positions, originalPositions, colors, sizes, opacities, giftIndices, lidFlags }
  }, [])

  // Animation Nắp hộp
  useFrame((state) => {
      if (pointsRef.current) {
        const time = state.clock.elapsedTime
        const posAttr = pointsRef.current.geometry.attributes.position
        
        for(let i=0; i<posAttr.count; i++) {
            const i3 = i*3
            const gIdx = giftIndices[i]
            const isLid = lidFlags[i] === 1
            
            // Chu kỳ mở nắp
            const cycle = (time + gIdx) % 6
            const isOpen = cycle > 3
            
            if (isLid && isOpen) {
                // Mở lên và hơi nghiêng ra sau
                const t = Math.min((cycle - 3) * 2, 1) // animation speed
                const lift = t * 1.5 // Bay lên 1.5 đơn vị
                
                // Vị trí gốc
                const ox = originalPositions[i3]
                const oy = originalPositions[i3+1]
                const oz = originalPositions[i3+2]
                
                // Lerp đơn giản
                posAttr.array[i3] = ox 
                posAttr.array[i3+1] = THREE.MathUtils.lerp(posAttr.array[i3+1], oy + lift, 0.1)
                posAttr.array[i3+2] = oz 
            } else {
                // Đóng lại
                posAttr.array[i3] = THREE.MathUtils.lerp(posAttr.array[i3], originalPositions[i3], 0.1)
                posAttr.array[i3+1] = THREE.MathUtils.lerp(posAttr.array[i3+1], originalPositions[i3+1], 0.1)
                posAttr.array[i3+2] = THREE.MathUtils.lerp(posAttr.array[i3+2], originalPositions[i3+2], 0.1)
            }
        }
        posAttr.needsUpdate = true
      }
  })

  return (
    <points ref={pointsRef}>
        <bufferGeometry>
            <bufferAttribute attach="attributes-position" array={positions} count={positions.length/3} itemSize={3} />
            <bufferAttribute attach="attributes-color" array={colors} count={colors.length/3} itemSize={3} />
            <bufferAttribute attach="attributes-size" array={sizes} count={sizes.length} itemSize={1} />
            <bufferAttribute attach="attributes-opacity" array={opacities} count={opacities.length} itemSize={1} />
        </bufferGeometry>
        <shaderMaterial transparent depthWrite={false} blending={THREE.AdditiveBlending}
            vertexShader={`
                attribute float size; attribute vec3 color; attribute float opacity;
                varying vec3 vColor; varying float vOpacity;
                void main() {
                    vColor = color; vOpacity = opacity;
                    vec4 mv = modelViewMatrix * vec4(position, 1.0);
                    gl_PointSize = size * (500.0 / length(mv.xyz)); // Tăng size scaler lên
                    gl_Position = projectionMatrix * mv;
                }
            `}
            fragmentShader={`
                varying vec3 vColor; varying float vOpacity;
                void main() {
                    float d = distance(gl_PointCoord, vec2(0.5));
                    if(d > 0.5) discard;
                    // Hạt của hộp quà nên đặc (solid) hơn là tỏa sáng (glow)
                    float alpha = smoothstep(0.5, 0.3, d) * vOpacity; 
                    gl_FragColor = vec4(vColor, alpha);
                }
            `}
        />
    </points>
  )
}

// Component ngôi sao từ particles vàng lấp lánh
function StarParticles({ isVisible = true, isScattered = false }) {
  const groupRef = useRef()
  const pointsRef = useRef()
  const materialRef = useRef()
  
  // Tạo particles data cho hình ngôi sao
  const { positions, originalPositions, colors, sizes, opacities } = useMemo(() => {
    const count = 800  // Ít hạt hơn cho ngôi sao
    const positions = new Float32Array(count * 3)
    const originalPositions = new Float32Array(count * 3)
    const colors = new Float32Array(count * 3)
    const sizes = new Float32Array(count)
    const opacities = new Float32Array(count)

    // Tạo hình ngôi sao 5 cánh
    const createStarShape = (i, count) => {
      const spikes = 5
      const outerRadius = 0.3
      const innerRadius = 0.12
      
      // Tạo các điểm trên viền ngôi sao
      if (i < count * 0.7) {
        const progress = (i / (count * 0.7)) * spikes * 2
        const spikeIndex = Math.floor(progress)
        const t = progress - spikeIndex
        
        const angle1 = (spikeIndex / (spikes * 2)) * Math.PI * 2 - Math.PI / 2
        const angle2 = ((spikeIndex + 1) / (spikes * 2)) * Math.PI * 2 - Math.PI / 2
        const radius1 = spikeIndex % 2 === 0 ? outerRadius : innerRadius
        const radius2 = (spikeIndex + 1) % 2 === 0 ? outerRadius : innerRadius
        
        const x1 = Math.cos(angle1) * radius1
        const y1 = Math.sin(angle1) * radius1
        const x2 = Math.cos(angle2) * radius2
        const y2 = Math.sin(angle2) * radius2
        
        const x = x1 + (x2 - x1) * t + (Math.random() - 0.5) * 0.02
        const y = y1 + (y2 - y1) * t + (Math.random() - 0.5) * 0.02  // Y là chiều cao ngôi sao
        const z = (Math.random() - 0.5) * 0.05  // Z là chiều dày
        
        return { x, y, z }
      } else {
        // Tạo các hạt rải rác trong ngôi sao
        const angle = Math.random() * Math.PI * 2
        const distance = Math.random() * outerRadius * 0.8
        return {
          x: Math.cos(angle) * distance + (Math.random() - 0.5) * 0.1,
          y: Math.sin(angle) * distance + (Math.random() - 0.5) * 0.1,  // Y là chiều cao
          z: (Math.random() - 0.5) * 0.08  // Z là chiều dày
        }
      }
    }

    for (let i = 0; i < count; i++) {
      const i3 = i * 3
      const starPos = createStarShape(i, count)
      
      positions[i3] = starPos.x
      positions[i3 + 1] = starPos.y  
      positions[i3 + 2] = starPos.z
      
      // Lưu vị trí gốc
      originalPositions[i3] = positions[i3]
      originalPositions[i3 + 1] = positions[i3 + 1]
      originalPositions[i3 + 2] = positions[i3 + 2]
      
      // Màu sắc: trắng tâm, vàng viền
      const distanceFromCenter = Math.sqrt(starPos.x * starPos.x + starPos.y * starPos.y)
      const isCenter = distanceFromCenter < 0.1
      
      if (isCenter) {
        // Trắng tâm sáng rực
        colors[i3] = 1.0; colors[i3 + 1] = 1.0; colors[i3 + 2] = 1.0
        sizes[i] = 0.25 + Math.random() * 0.2  // Tâm to hơn
        opacities[i] = 0.9 + Math.random() * 0.1  // Tâm sáng hơn
      } else {
        // Vàng viền rực rỡ
        const goldType = i % 3
        if (goldType === 0) {
          colors[i3] = 1.0; colors[i3 + 1] = 0.9; colors[i3 + 2] = 0.0  // Vàng kim
        } else if (goldType === 1) {
          colors[i3] = 1.0; colors[i3 + 1] = 0.8; colors[i3 + 2] = 0.2  // Vàng cam
        } else {
          colors[i3] = 1.0; colors[i3 + 1] = 1.0; colors[i3 + 2] = 0.4  // Vàng sáng
        }
        sizes[i] = 0.15 + Math.random() * 0.2  // Viền vừa phải
        opacities[i] = 0.7 + Math.random() * 0.3  // Viền sáng vừa
      }
    }
    
    return { positions, originalPositions, colors, sizes, opacities }
  }, [])
  
  // Animation cho ngôi sao lấp lánh
  useFrame((state) => {
    if (pointsRef.current && materialRef.current && isVisible) {
      const time = state.clock.elapsedTime
      const geometry = pointsRef.current.geometry
      const opacityAttr = geometry.attributes.opacity
      const colorAttr = geometry.attributes.color
      
      if (opacityAttr && colorAttr) {
        const count = opacityAttr.count
        
        for (let i = 0; i < count; i++) {
          const i3 = i * 3
          
          // Scatter effect cho ngôi sao - particles bay ra ngoài khi scatter
          if (isScattered) {
            const scatterDistance = 2 + Math.random() * 1.5
            const angle = Math.atan2(originalPositions[i3 + 2], originalPositions[i3])
            const verticalSpread = (Math.random() - 0.5) * 2
            
            const targetX = originalPositions[i3] + Math.cos(angle) * scatterDistance
            const targetY = originalPositions[i3 + 1] + verticalSpread
            const targetZ = originalPositions[i3 + 2] + Math.sin(angle) * scatterDistance
            
            // Smooth lerp to scattered position
            geometry.attributes.position.array[i3] += (targetX - geometry.attributes.position.array[i3]) * 0.04
            geometry.attributes.position.array[i3 + 1] += (targetY - geometry.attributes.position.array[i3 + 1]) * 0.04
            geometry.attributes.position.array[i3 + 2] += (targetZ - geometry.attributes.position.array[i3 + 2]) * 0.04
          } else {
            // Return to original star position
            geometry.attributes.position.array[i3] += (originalPositions[i3] - geometry.attributes.position.array[i3]) * 0.06
            geometry.attributes.position.array[i3 + 1] += (originalPositions[i3 + 1] - geometry.attributes.position.array[i3 + 1]) * 0.06
            geometry.attributes.position.array[i3 + 2] += (originalPositions[i3 + 2] - geometry.attributes.position.array[i3 + 2]) * 0.06
          }
          
          // Hiệu ứng lấp lánh nhẹ nhàng hơn cho ngôi sao
          const frequency = 1.5 + (i % 30) * 0.05  // Giảm tần số hơn
          const phase = (i % 20) * 0.31
          const baseOpacity = 0.5 + Math.sin(time * 0.6 + i * 0.1) * 0.15  // Giảm hơn nữa
          const flicker = Math.sin(time * frequency + phase) * 0.3 + 0.7  // Giảm flicker
          const superSparkle = Math.sin(time * frequency * 1.2 + phase) * 0.15  // Giảm sparkle hơn
          opacityAttr.array[i] = Math.max(0.05, (baseOpacity * flicker + superSparkle) * 0.6) * (isVisible ? 1 : 0)
          
          // Animation màu vàng rất nhẹ nhàng
          const goldType = i % 4
          const intensity = 0.1 + Math.sin(time * 1.0 + i * 0.1) * 0.15  // Giảm hơn nữa
          
          if (goldType === 0) {
            colorAttr.array[i3] = 0.6 + intensity * 0.1
            colorAttr.array[i3 + 1] = 0.55 + intensity * 0.15
            colorAttr.array[i3 + 2] = intensity * 0.1
          } else if (goldType === 1) {
            colorAttr.array[i3] = 0.65 + intensity * 0.1
            colorAttr.array[i3 + 1] = 0.45 + intensity * 0.15
            colorAttr.array[i3 + 2] = intensity * 0.08
          } else if (goldType === 2) {
            colorAttr.array[i3] = 0.7 + intensity * 0.08
            colorAttr.array[i3 + 1] = 0.6 + intensity * 0.15
            colorAttr.array[i3 + 2] = 0.2 + intensity * 0.1
          } else {
            colorAttr.array[i3] = 0.6 + intensity * 0.08
            colorAttr.array[i3 + 1] = 0.5 + intensity * 0.15
            colorAttr.array[i3 + 2] = 0.08 + intensity * 0.1
          }
        }
        
        geometry.attributes.position.needsUpdate = true
        opacityAttr.needsUpdate = true
        colorAttr.needsUpdate = true
      }
    }
    
    // Xoay ngôi sao
    if (groupRef.current && isVisible) {
      const time = state.clock.elapsedTime
      groupRef.current.rotation.z = time * 0.5
    }
  })

  return (
    <group ref={groupRef} position={[0, 3.5, 0]}>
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
              float distance = length(mvPosition.xyz);
              float pointSize = size * (600.0 / distance); // Tăng size riêng cho ngôi sao
              gl_PointSize = pointSize;
              
              gl_Position = projectionMatrix * mvPosition;
            }
          `}
          fragmentShader={`
            varying vec3 vColor;
            varying float vOpacity;
            
            void main() {
              vec2 center = gl_PointCoord - 0.5;
              float distance = length(center);
              
              // Hiệu ứng glow rất nhẹ cho ngôi sao
              float alpha = smoothstep(0.5, 0.25, distance);
              float glow = exp(-distance * 10.0) * 0.4;  // Giảm glow xuống 0.4
              float superGlow = exp(-distance * 20.0) * 0.2;  // Giảm super glow xuống 0.2
              
              float finalAlpha = (alpha + glow + superGlow) * vOpacity;
              
              gl_FragColor = vec4(vColor * 0.9, finalAlpha);  // Giảm brightness xuống 0.9
            }
          `}
        />
      </points>
    </group>
  )
}

// Component Camera Controller - zoom in/out based on hand gesture
function CameraController({ isHandOpen }) {
  useFrame((state) => {
    const camera = state.camera
    
    // Target zoom: hand open = zoom in (4), hand closed = zoom out (8) - gần hơn
    const targetZ = isHandOpen ? 4 : 8  // Giảm từ 6/12 xuống 4/8 để gần hơn
    const targetY = isHandOpen ? 0 : 0.5  // Camera ở giữa để thấy cả cây
    
    // Smooth lerp to target position
    camera.position.z = THREE.MathUtils.lerp(camera.position.z, targetZ, 0.05)
    camera.position.y = THREE.MathUtils.lerp(camera.position.y, targetY, 0.05)
    
    // Look at tree center - điểm giữa cây thông
    camera.lookAt(0, 0.5, 0)  // Nhìn vào giữa cây (từ y=-2.5 đến y=3.5)
  })
  
  return null
}

export default function ChristmasTreeWithGesture() {
  const [isHandOpen, setIsHandOpen] = useState(false)
  const [rotation, setRotation] = useState({ x: 0, y: 0 })

  const handleHandChange = (isOpen) => {
    setIsHandOpen(isOpen)
  }

  const handleRotate = (deltaX, deltaY) => {
    setRotation({ x: deltaX, y: deltaY })
  }
  
  return (
    <div style={{ width: '100vw', height: '100vh', position: 'relative' }}>
      {/* Hand Control Component */}
      <HandControl 
        onHandChange={handleHandChange}
        onRotate={handleRotate}
      />

      {/* Info Display */}
      <div style={{
        position: 'absolute',
        top: 20,
        left: 20,
        color: 'white',
        background: 'rgba(0,0,0,0.9)',
        padding: '15px',
        borderRadius: '10px',
        zIndex: 1000,
        fontSize: '16px',
        maxWidth: '280px',
        fontFamily: 'Arial'
      }}>
        {/* <div style={{ marginBottom: '10px', fontSize: '18px' }}>
          🎄 <strong>Christmas Tree Control</strong>
        </div>
        
        <div style={{ marginBottom: '8px', color: isHandOpen ? '#00ff00' : '#ff6666' }}>
          ✋ Status: {isHandOpen ? 
            <span style={{color: '#FFD700', fontWeight: 'bold'}}>✨ SCATTERED</span> : 
            <span style={{color: '#00ff00', fontWeight: 'bold'}}>🎄 TREE</span>
          }
        </div>
        
        <div style={{ fontSize: '12px', color: '#aaaaaa', marginTop: '10px' }}>
          💡 🖐️ Open Palm → Scatter + Text<br/>
          💡 ✊ Closed Fist → Tree Form<br/>
          💡 👌 Pinch → Rotate<br/>
          📹 Camera: bottom-right corner
        </div> */}
      </div>
      
      <Canvas
  // Camera gần cây hơn: x=0 (giữa), y=0.5 (giữa cây), z=8 (gần hơn)
  camera={{ position: [0, 0.5, 8], fov: 80 }}  // Giảm z từ 12 xuống 8, tăng FOV 
  style={{ 
    width: '100%', 
    height: '100%',
    background: '#000000'
  }}
>
        <ambientLight intensity={0.4} />
        <directionalLight 
          position={[0, 5, 5]} 
          intensity={1.0}
          color="#ffffff"
        />
        
        {/* Camera Controller */}
        <CameraController isHandOpen={isHandOpen} />
        
        {/* Cây thông particles - phân tán khi xòe tay */}
        <TreeParticles isScattered={isHandOpen} rotation={rotation} />
        
        {/* Chữ Merry Christmas 2025 - hiện khi xòe tay */}
        <MerryChristmasText isVisible={isHandOpen} />
        <YearText isVisible={isHandOpen} />
        
        {/* Tuyết rơi */}
        <FallingSnow />
        
        {/* Hộp quà particles */}
        <GiftBoxes />
        
        {/* Ngôi sao particles vàng - ẩn khi xòe tay, bung ra khi xòe tay */}
        <StarParticles isVisible={!isHandOpen} isScattered={isHandOpen} />
      </Canvas>
    </div>
  )
}