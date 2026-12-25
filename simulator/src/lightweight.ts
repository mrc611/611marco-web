import * as T from 'three'

// Weak devices keep the same geometry, colours, textures and labels but render
// them with a cheap diffuse-lit material instead of the PBR + procedural patina
// shader. The full-quality path is left untouched.
const cache=new WeakMap<T.Material,T.Material>()

function lighter(src:T.MeshStandardMaterial){
  return new T.MeshLambertMaterial({
    name:src.name,color:src.color.clone(),map:src.map,vertexColors:src.vertexColors,
    transparent:src.transparent,opacity:src.opacity,alphaTest:src.alphaTest,alphaMap:src.alphaMap,
    side:src.side,depthWrite:src.depthWrite,depthTest:src.depthTest,toneMapped:src.toneMapped,
    fog:src.fog,emissive:src.emissive.clone(),emissiveMap:src.emissiveMap,
    emissiveIntensity:src.emissiveIntensity,flatShading:src.flatShading,wireframe:src.wireframe,
    polygonOffset:src.polygonOffset,polygonOffsetFactor:src.polygonOffsetFactor,polygonOffsetUnits:src.polygonOffsetUnits,
  })
}

export function lightweight(scene:T.Object3D){
  scene.traverse(obj=>{
    const mesh=obj as T.Mesh
    if(!mesh.isMesh)return
    const swap=(mat:T.Material)=>{
      if(!(mat instanceof T.MeshStandardMaterial))return mat
      let l=cache.get(mat)
      if(!l){l=lighter(mat);cache.set(mat,l)}
      return l
    }
    mesh.material=Array.isArray(mesh.material)?mesh.material.map(swap):swap(mesh.material)
  })
}

export function lowShadowMap(scene:T.Object3D,size=1024){
  scene.traverse(obj=>{
    if(!(obj instanceof T.DirectionalLight)||!obj.castShadow)return
    if(obj.shadow.mapSize.x<=size)return
    obj.shadow.mapSize.set(size,size)
    obj.shadow.map?.dispose()
    obj.shadow.map=null
  })
}
