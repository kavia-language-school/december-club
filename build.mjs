import fs from "node:fs";
import path from "node:path";
const files=JSON.parse(fs.readFileSync("asset-manifest.json","utf8"));
fs.rmSync("dist",{recursive:true,force:true});
for(const file of files){
 if(!fs.existsSync(file)||!fs.statSync(file).isFile())throw Error("Missing site file: "+file);
 if(fs.statSync(file).size>25*1024**2)throw Error("Too large: "+file);
 const dest=path.join("dist",file);fs.mkdirSync(path.dirname(dest),{recursive:true});fs.copyFileSync(file,dest);
}
console.log("Protected deployment files:",files.length);
