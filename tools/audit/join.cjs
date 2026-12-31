// Puts the parts of one measurement together: lists are joined, everything else is the same in all of them.
const {write}=require('./common.cjs'),path=require('node:path'),[name,...files]=process.argv.slice(2),out={}
for(const f of files)for(const [k,v] of Object.entries(require(path.resolve(f))))out[k]=Array.isArray(v)&&Array.isArray(out[k])&&k!=='heroes'&&k!=='once'?[...out[k],...v]:v
write(name,out)
