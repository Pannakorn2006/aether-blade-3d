import * as THREE from 'three';

const scene = new THREE.Scene();
scene.background = new THREE.Color(0x87ceeb);
scene.fog = new THREE.Fog(0x87ceeb, 20, 60);
const camera = new THREE.PerspectiveCamera(60, innerWidth/innerHeight, 0.1, 100);
camera.position.set(0, 6, 10);
camera.lookAt(0, 1, 0);
const renderer = new THREE.WebGLRenderer({antialias:true});
renderer.setSize(innerWidth, innerHeight);
renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
document.body.appendChild(renderer.domElement);

scene.add(new THREE.HemisphereLight(0xffffff, 0x556b2f, 1.1));
const sun = new THREE.DirectionalLight(0xffffff, 1);
sun.position.set(5, 10, 5);
scene.add(sun);

const ground = new THREE.Mesh(
  new THREE.PlaneGeometry(200,200),
  new THREE.MeshLambertMaterial({color:0x4a7c3a}));
ground.rotation.x = -Math.PI/2;
scene.add(ground);

const trees = [];
function makeTree(x, z){
  const g = new THREE.Group();
  const trunk = new THREE.Mesh(
    new THREE.CylinderGeometry(0.3,0.4,2.5,8),
    new THREE.MeshLambertMaterial({color:0x6b4423}));
  trunk.position.y = 1.25;
  const leaves = new THREE.Mesh(
    new THREE.ConeGeometry(1.6,3.5,8),
    new THREE.MeshLambertMaterial({color:0x1f5a2a}));
  leaves.position.y = 4;
  g.add(trunk, leaves);
  g.position.set(x,0,z);
  g.userData = {hp:5, falling:false};
  scene.add(g); trees.push(g);
}
const rnd = () => (Math.random()-0.5)*40;
for(let i=0;i<40;i++) makeTree(rnd(), rnd()*0.75-5);

let wood = 0;
const woodEl = document.getElementById('wood');
const ray = new THREE.Raycaster();
const pointer = new THREE.Vector2();

renderer.domElement.addEventListener('pointerdown', e => {
  pointer.set(e.clientX/innerWidth*2-1, -(e.clientY/innerHeight)*2+1);
  ray.setFromCamera(pointer, camera);
  const hit = ray.intersectObjects(trees, true)[0];
  if(!hit) return;
  let t = hit.object;
  while(t.parent !== scene) t = t.parent;
  if(t.userData.falling) return;
  t.userData.hp--;
  t.rotation.z = (Math.random()-0.5)*0.15;
  if(t.userData.hp <= 0) t.userData.falling = true;
});

function loop(){
  for(const t of [...trees]){
    if(!t.userData.falling) continue;
    t.rotation.x += 0.03;
    if(t.rotation.x > Math.PI/2){
      scene.remove(t);
      trees.splice(trees.indexOf(t), 1);
      wood += 3;
      woodEl.textContent = wood;
      setTimeout(() => makeTree(rnd(), rnd()*0.75-5), 8000);
    }
  }
  renderer.render(scene, camera);
  requestAnimationFrame(loop);
}
loop();

addEventListener('resize', () => {
  camera.aspect = innerWidth/innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(innerWidth, innerHeight);
});
