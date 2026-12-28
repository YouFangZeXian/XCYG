import * as T from './three.module.min.js';
import { share } from './commons.js?v=client1';

// Replicas never enter collision tests, reflections or the player's saved data.
export function crowd(scene, makePeer, altitude, position, invalidate) {
  const objects = new Map();
  const beacon = new T.OctahedronGeometry(0.33),
    paper = new T.MeshBasicMaterial({ color: 0xffd6a6 });
  function create(tag, fit, displayName) {
    const replica = makePeer(fit);
    if (!replica) return null;
    const root = new T.Group(),
      body = replica.body,
      fly = new T.Mesh(beacon, paper);
    root.userData.noProbe = true;
    const text = displayName || '同学 ' + tag.slice(0, 6);
    const canvas = document.createElement('canvas');
    canvas.width = 320;
    canvas.height = 68;
    const c = canvas.getContext('2d');
    c.fillStyle = 'rgba(20, 24, 32, 0.78)';
    c.fillRect(0, 0, 320, 68);
    c.fillStyle = '#fff';
    c.font = '600 32px "PingFang SC","Microsoft YaHei",sans-serif';
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    c.fillText(text, 160, 36, 296);
    const map = new T.CanvasTexture(canvas);
    map.colorSpace = T.SRGBColorSpace;
    const label = new T.Sprite(new T.SpriteMaterial({ map, depthWrite: false }));
    root.add(body, fly, label);
    scene.add(root);
    const entry = { fit, name: text, root, body, fly, label, dispose: replica.dispose, goal: new T.Vector3() };
    objects.set(tag, entry);
    return entry;
  }
  share(position, (people) => {
    for (const [tag, o] of objects)
      if (!people.some((p) => p.tag === tag && p.fit === o.fit && (p.name || '同学 ' + tag.slice(0, 6)) === o.name)) {
        scene.remove(o.root);
        o.dispose();
        o.label.material.map.dispose();
        o.label.material.dispose();
        objects.delete(tag);
      }
    for (const p of people) {
      const fresh = !objects.has(p.tag),
        o = objects.get(p.tag) ?? create(p.tag, p.fit, p.name);
      if (!o) continue;
      o.goal.set(p.x, p.kind === 'pixel' ? altitude(p.x, p.z, 0) : p.y, p.z);
      if (fresh || o.root.position.distanceTo(o.goal) > 24) o.root.position.copy(o.goal);
      o.body.rotation.y = (-p.yaw * Math.PI) / 180;
      o.fly.visible = p.kind === 'fly';
      o.body.visible = !o.fly.visible;
      o.label.position.y = o.fly.visible ? 0.75 : 2.06;
    }
    document.querySelector('#view').dataset.peers = objects.size;
    invalidate();
  });
  let prev = 0;
  return function update(cam, hidden, clean) {
    const now = performance.now(),
      step = 1 - Math.exp(-Math.min(250, now - prev) / 330);
    prev = now;
    for (const { root, goal, label } of objects.values()) {
      const distance = cam.position.distanceTo(goal);
      root.visible = !hidden && distance > 0.85 && distance < 170;
      label.visible = !clean && distance < 70;
      const w = Math.max(1.35, distance * 0.16);
      label.scale.set(w, w * 68 / 320, 1);
      if (!root.visible || root.position.distanceToSquared(goal) < 0.0004) root.position.copy(goal);
      else {
        root.position.lerp(goal, step);
        invalidate();
      }
    }
  };
}
