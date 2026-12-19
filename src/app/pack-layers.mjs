export function mergePackLayers(layers){
 const tiles=new Map(),icons=new Map(),audio=new Map(),text=Object.create(null),edits=[],faceRules=new Map();
 for(let i=layers.length-1;i>=0;i--){
  const layer=layers[i];
  for(const [target,source] of [[tiles,layer.tiles],[icons,layer.icons],[audio,layer.audio]])
   for(const [key,value] of source)target.set(key,value);
  for(const [id,rules] of layer.faces){
   const entries=faceRules.get(id)||[];entries.unshift(rules);faceRules.set(id,entries);
  }
  edits.push(...layer.locale.edits);
  for(const [lang,phrases] of Object.entries(layer.locale.text)){
   const out=text[lang]??=new Map();for(const [key,value] of phrases)out.set(key,value);
  }
 }
 return {tiles,icons,audio,faceRules,locale:{edits,text}};
}
export function resolveFaceRule(layers,axis,relative){
 const side=axis!=='top'&&axis!=='bottom';
 for(const rules of layers||[]){
  const value=(relative?rules.get(relative):undefined)??rules.get(axis)??(side?rules.get('side'):undefined)??rules.get('all');
  if(value!==undefined)return value;
 }
}
