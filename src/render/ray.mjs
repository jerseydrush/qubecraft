// Packed box models use 0..16 coordinates. This predicate does not allocate.
export function containsVoxelPoint(boxes,x,y,z){
 for(let i=0;i<boxes.length;i++){
  const b=boxes[i];
  if(x>=b[0]&&x<=b[3]&&y>=b[1]&&y<=b[4]&&z>=b[2]&&z<=b[5])return true;
 }
 return false;
}
