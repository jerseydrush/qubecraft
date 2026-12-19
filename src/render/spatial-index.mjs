/* Keys are original voxel indices, not a new save/index format. */
export class VoxelSourceIndex {
 #buckets=new Map();
 #bucketSize;
 #width;
 constructor(width,bucketSize=8){this.#width=width;this.#bucketSize=bucketSize}
 reset(width){
  this.#width=width;this.#buckets.clear();
 }
 #bucket(x,z){
  return Math.floor(x/this.#bucketSize)+Math.floor(z/this.#bucketSize)*65536;
 }
 clear(){this.#buckets.clear()}
 add(key){
  const bucket=this.#bucket(key%this.#width,Math.floor(key/this.#width)%this.#width);
  let values=this.#buckets.get(bucket);
  if(!values){values=new Set();this.#buckets.set(bucket,values)}
  values.add(key);
 }
 delete(key){
  const bucket=this.#bucket(key%this.#width,Math.floor(key/this.#width)%this.#width);
  const values=this.#buckets.get(bucket);if(!values)return;
  values.delete(key);if(!values.size)this.#buckets.delete(bucket);
 }
 collect(x,z,radius,output){
  output.length=0;
  const minX=Math.floor(Math.max(0,x-radius)/this.#bucketSize);
  const maxX=Math.floor(Math.min(this.#width-1,x+radius)/this.#bucketSize);
  const minZ=Math.floor(Math.max(0,z-radius)/this.#bucketSize);
  const maxZ=Math.floor(Math.min(this.#width-1,z+radius)/this.#bucketSize);
  for(let bz=minZ;bz<=maxZ;bz++)for(let bx=minX;bx<=maxX;bx++){
   const values=this.#buckets.get(bx+bz*65536);
   if(values)for(const key of values)output.push(key);
  }
  return output;
 }
}
