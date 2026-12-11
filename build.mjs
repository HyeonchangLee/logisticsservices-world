import {mkdir,copyFile} from 'node:fs/promises';
await mkdir('public/vendor',{recursive:true});
for(const file of ['three.core.js','three.module.js'])await copyFile('node_modules/three/build/'+file,'public/vendor/'+file);
