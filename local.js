;(async()=>{
if(!process.env.DATABASE_URL){
const db=await require('./embedded.cjs')('./.localdata')
if(!(await db.query("select id from people where role='dono'")).rows.length){
 const file='.env.admin',disk=require('fs')
 if(!disk.existsSync(file))disk.writeFileSync(file,require('crypto').randomBytes(16).toString('hex'),{flag:'wx',mode:0o600})
 process.env.ADMIN_SETUP_KEY=disk.readFileSync(file,'utf8').trim()
}
let queue=Promise.resolve()
require('pg').Pool=class{async connect(){
let release,prev=queue;queue=new Promise(resolve=>release=resolve);await prev
return {release,query:(s,v)=>db.query(s,v)}
}}
}
const fs=require('fs'),api=require('./api')
require('http').createServer(async(req,res)=>{
try{if(req.headers.host!=='127.0.0.1:3187')throw Error()

res.json=x=>res.end(JSON.stringify(x));res.status=n=>{res.statusCode=n;return res}
if(req.url.startsWith('/api?photo='))return await api(req,res)
if(req.url==='/api'){let data='';for await(const chunk of req){data+=chunk;if(data.length>2000000)throw Error()}req.body=JSON.parse(data);return await api(req,res)}
let file={'/admin':'index.html','/admin/':'index.html','/':'index.html','/site.js':'site.js','/banner.jpg':'banner.jpg'}[req.url]
if(!file)throw Error()
res.setHeader('Content-Type',file.endsWith('jpg')?'image/jpeg':file.endsWith('js')?'application/javascript':'text/html; charset=utf-8')
res.end(fs.readFileSync('public/'+file))
}catch{res.statusCode=404;res.end()}
}).listen(3187,'127.0.0.1')
})()
