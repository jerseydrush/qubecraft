// Material-free passes shared by the Worker and synchronous fallback.
export const FACE_ALL = 63;
export function buildFacePlan({voxels, flags, width, height}) {
  const halo = width + 2;
  const plane = halo * halo;
  const output = new Uint8Array(width * width * height);
  let writeIndex = 0;
  // The output follows the compatibility mesher's x -> z -> y traversal.
  for (let x = 1; x <= width; x++) for (let z = 1; z <= width; z++) {
    let voxelIndex = x + z * halo + plane;
    for (let y = 1; y <= height; y++, voxelIndex += plane) {
      const voxel = voxels[voxelIndex];
      if (!voxel) { output[writeIndex++] = 0; continue; }
      if (!flags[voxel]) { output[writeIndex++] = FACE_ALL; continue; }
      output[writeIndex++] =
        (!flags[voxels[voxelIndex - 1]] ? 1 : 0) |
        (!flags[voxels[voxelIndex + 1]] ? 2 : 0) |
        (!flags[voxels[voxelIndex - plane]] ? 4 : 0) |
        (!flags[voxels[voxelIndex + plane]] ? 8 : 0) |
        (!flags[voxels[voxelIndex - halo]] ? 16 : 0) |
        (!flags[voxels[voxelIndex + halo]] ? 32 : 0);
    }
  }
  return output;
}
export function packMeshBatches(batches, centerX, centerZ) {
  for (const batch of batches) {
    if (!batch) continue;
    const points = batch.p;
    let minX = Infinity, minY = Infinity, minZ = Infinity;
    let maxX = -Infinity, maxY = -Infinity, maxZ = -Infinity;
    for (let index = 0; index < points.length; index += 3) {
      const x = points[index], y = points[index + 1], z = points[index + 2];
      minX = Math.min(minX, x); minY = Math.min(minY, y); minZ = Math.min(minZ, z);
      maxX = Math.max(maxX, x); maxY = Math.max(maxY, y); maxZ = Math.max(maxZ, z);
    }
    const centerY = (minY + maxY) * .5;
    const origin = batch.type === 1 ? [centerX, centerY, centerZ] : [0, 0, 0];
    const x = (minX + maxX) * .5 - origin[0];
    const y = centerY - origin[1];
    const z = (minZ + maxZ) * .5 - origin[2];
    let radiusSquared = 0;
    for (let index = 0; index < points.length; index += 3) {
      if (batch.type === 1) {
        points[index] -= origin[0];
        points[index + 1] -= origin[1];
        points[index + 2] -= origin[2];
      }
      const dx = points[index] - x, dy = points[index + 1] - y, dz = points[index + 2] - z;
      radiusSquared = Math.max(radiusSquared, dx * dx + dy * dy + dz * dz);
    }
    batch.origin = origin;
    batch.sphere = [x, y, z, Math.sqrt(radiusSquared) + 1e-5];
  }
  return batches;
}
export function batchTransfers(batches) {
  const transfers = [];
  for (const batch of batches) if (batch) {
    for (const name of ['p','u','c','i','source','saw','book','owners']) if (batch[name]?.buffer) transfers.push(batch[name].buffer);
  }
  return transfers;
}
export function createMeshWorker(url, onDisabled = () => {}) {
  let worker, nextId = 0, enabled = true;
  const callbacks = new Map();
  if (typeof Worker !== 'function' || globalThis.location?.protocol === 'file:') return null;
  try { worker = new Worker(url, {type:'module', name:'qubecraft-mesher'}); }
  catch { return null; }
  function disable() {
    if (!enabled) return;
    enabled = false;
    worker.terminate();
    for (const {callback, timer} of callbacks.values()) { clearTimeout(timer); callback(null); }
    callbacks.clear();
    onDisabled();
  }
  worker.addEventListener('error', disable);
  worker.addEventListener('messageerror', disable);
  worker.addEventListener('message', ({data}) => {
    const request = callbacks.get(data?.id);
    if (!request) return;
    callbacks.delete(data.id);
    clearTimeout(request.timer);
    if (data.error) { request.callback(null); disable(); }
    else request.callback(data.result);
  });
  return {
    submit(type, payload, transfers, callback) {
      if (!enabled) return 0;
      const id = ++nextId;
      const timer = setTimeout(disable, 4000);
      callbacks.set(id, {callback, timer});
      try { worker.postMessage({id, type, payload}, transfers); }
      catch { disable(); }
      return id;
    },
    cancel(id) {
      const current = callbacks.get(id);
      if (current) { clearTimeout(current.timer); callbacks.delete(id); }
    },
    close: disable
  };
}
