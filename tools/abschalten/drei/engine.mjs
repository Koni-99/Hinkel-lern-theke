// Nur die Teile von Three.js, die die Spiele brauchen (wird zu public/abschalten/drei.js gebündelt, siehe bau-engine.mjs)
export { WebGLRenderer, Scene, PerspectiveCamera, Group, Mesh, InstancedMesh, Object3D, Sprite, Color, Vector2, Vector3, Matrix4, Quaternion, Euler, Box3, Fog, BufferGeometry, Float32BufferAttribute, BufferAttribute,
  BoxGeometry, SphereGeometry, CylinderGeometry, ConeGeometry, CapsuleGeometry, TorusGeometry, LatheGeometry, PlaneGeometry, CircleGeometry, RingGeometry, TubeGeometry, ExtrudeGeometry, ShapeGeometry, IcosahedronGeometry, Shape, Curve, CatmullRomCurve3,
  MeshStandardMaterial, MeshPhysicalMaterial, MeshBasicMaterial, MeshLambertMaterial, SpriteMaterial, ShaderMaterial, ShaderChunk, CanvasTexture, HemisphereLight, DirectionalLight, PointLight, AmbientLight, PMREMGenerator,
  SRGBColorSpace, NeutralToneMapping, ACESFilmicToneMapping, NoToneMapping, PCFShadowMap, PCFSoftShadowMap, DoubleSide, BackSide, FrontSide, AdditiveBlending, NormalBlending, RepeatWrapping, ClampToEdgeWrapping, DynamicDrawUsage } from 'three';
export { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
export { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
