const fs=require('node:fs'),path=require('node:path');
function walk(dir){for(const e of fs.readdirSync(dir,{withFileTypes:true})){const f=path.join(dir,e.name);if(e.isDirectory())walk(f);else if(/\.tsx?$/.test(f)){const s=fs.readFileSync(f,'utf8');for(const m of s.matchAll(/(?:from\s*|import\s*\(?\s*)['"]([^'"]+)['"]/g)){if(m[1].startsWith('.')&&!path.resolve(path.dirname(f),m[1]).startsWith(path.resolve('src/core')+path.sep))throw Error('Core dependency: '+f+' -> '+m[1]);}}}}
walk('src/core');console.log('Core import boundary OK');
