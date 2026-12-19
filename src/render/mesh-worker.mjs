import {buildFacePlan, packMeshBatches, batchTransfers} from './mesher.mjs';
self.addEventListener('message', ({data}) => {
  if (!data || !Number.isSafeInteger(data.id)) return;
  try {
    if (data.type === 'faces') {
      const result = buildFacePlan(data.payload);
      self.postMessage({id:data.id, result}, [result.buffer]);
    } else if (data.type === 'pack') {
      const {batches, centerX, centerZ} = data.payload;
      const result = packMeshBatches(batches, centerX, centerZ);
      self.postMessage({id:data.id, result}, batchTransfers(result));
    }
  } catch {
    self.postMessage({id:data.id, error:true});
  }
});
