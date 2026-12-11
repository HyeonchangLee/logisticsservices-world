// An apron, flooded paddies and three ridgelines encircle the playable cutaway.
export function countryside(T,scene){
 const positions=[],colors=[],triangles=[];
 function triangle(a,b,c,color){
  const rgb=new T.Color(color);
  positions.push(...a,...b,...c);for(let i=0;i<3;i++)colors.push(rgb.r,rgb.g,rgb.b);
  triangles.push({points:[a,b,c],color});
 }
 function plot(x,z,w,d,y,color){
  const a=[x,y,z],b=[x+w,y,z],c=[x+w,y,z+d],e=[x,y,z+d];
  triangle(a,e,b,color);triangle(b,e,c,color);
 }
 const palette=['#b1c894','#bbcd9c','#a8c9be','#cbd7b4','#9fc2b0','#d4cc9a'];
 plot(-175,-175,350,350,-1.12,'#889f70');
 for(let i=-7;i<7;i++)for(let j=-9;j<9;j++){
  const x=i*21,z=j*17,k=Math.abs(i*83+j*47);
  plot(x+.5,z+.4,20.1,16,-1.03,palette[k%palette.length]);
  if(k%3===0)for(let n=1;n<5;n++)plot(x+4*n,z+.6,.11,15.6,-.99,'#96b391');
 }
 plot(-38,-24,76,71,-.8,'#8d9999');plot(-43,-139,2.8,278,-.88,'#8db9bf');
 plot(-41,-139,1.5,278,-.84,'#d7c9ac');plot(-115,49,230,2.7,-.82,'#c4b89b');
 function ridge(radius,height,seed,shades){
  const outer=[],inner=[];
  for(let i=0;i<72;i++){
   const a=i*Math.PI/36,h=height*(.72+.24*Math.sin(5*a+seed)+.16*Math.cos(11*a-seed)+.08*Math.sin(21*a));
   outer.push([Math.cos(a)*radius,h,Math.sin(a)*radius+8]);
   inner.push([Math.cos(a)*(radius-22),-1.1,Math.sin(a)*(radius-22)+8]);
  }
  for(let i=0;i<72;i++){let j=(i+1)%72;triangle(inner[i],outer[i],outer[j],shades[i%shades.length]);triangle(inner[i],outer[j],inner[j],shades[j%shades.length]);}
 }
 ridge(150,26,1,['#91b0bf','#99b7c3','#95b1c0']);ridge(122,17,4,['#84a6a9','#88abab','#8eafaf']);ridge(105,10,7,['#80a68d','#89ad95','#85a990']);
 const geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(positions,3));geo.setAttribute('color',new T.Float32BufferAttribute(colors,3));
 const mesh=new T.Mesh(geo,new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide,fog:false}));mesh.userData.landscape=true;scene.add(mesh);
 return triangles;
}
