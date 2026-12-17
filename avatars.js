'use strict';

const groups=[
 ['food','Snacks',require('./avatars-food.json')],
 ['animal','Tiere',require('./avatars-animals.json')],
 ['object','Kurioses',require('./avatars-objects.json')],
];
const entries=new Map(), names=new Set();
for(const [prefix,group,items] of groups){
 if(items.length!==10)throw Error('Avatar-Gruppe braucht genau zehn Figuren: '+group);
 for(const a of items){
  if(!new RegExp('^'+prefix+'-[a-z0-9]+(?:-[a-z0-9]+)*$').test(a.id)||entries.has(a.id)||typeof a.name!=='string'||!a.name.trim()||a.name.length>24||names.has(a.name))throw Error('Doppelter oder ungültiger Avatar: '+a.id);
  if(!a.palette||Object.keys(a.palette).length!==6||!'#abcde'.split('').every(k=>/^#[a-f\d]{6}$/i.test(a.palette[k])))throw Error('Ungültige Avatarfarben: '+a.id);
  if(!Array.isArray(a.rows)||a.rows.length!==16||!a.rows.every(row=>typeof row==='string'&&/^[.#abcde]{16}$/.test(row))||!a.rows.some(row=>/[#abcde]/.test(row)))throw Error('Ungültige Avatarpixel: '+a.id);
  names.add(a.name);
  let svg='<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 16 16" shape-rendering="crispEdges">';
  for(const [y,row] of a.rows.entries()){
   for(let x=0;x<16;){
    const c=row[x];let end=x+1;while(end<16&&row[end]===c)end++;
    if(c!=='.')svg+='<rect x="'+x+'" y="'+y+'" width="'+(end-x)+'" height="1" fill="'+a.palette[c]+'"/>';
    x=end;
   }
  }
  svg+='</svg>';
  entries.set(a.id,{profile:Object.freeze({id:a.id,name:a.name,group}),svg,rows:a.rows});
 }
}
const catalog=Object.freeze([...entries.values()].map(x=>x.profile));
const has=id=>typeof id==='string'&&entries.has(id);
const image=id=>has(id)?entries.get(id).svg:null;
module.exports={catalog,has,image};
