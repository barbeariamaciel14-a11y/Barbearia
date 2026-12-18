module.exports=async path=>{
const {PGlite}=require('@electric-sql/pglite'),{btree_gist}=require('@electric-sql/pglite/contrib/btree_gist')
const db=new PGlite(path,{extensions:{btree_gist}})
if(!(await db.query("select to_regclass('people') as t")).rows[0].t){await db.exec(require('fs').readFileSync('schema.sql','utf8').replace(/^create extension.*;/,'').replace(/,exclude using gist.*/,' );'))}
await db.exec("alter table people alter column email drop not null, add column if not exists cpf_hash text unique;")
await db.exec("ALTER TABLE agenda ADD COLUMN IF NOT EXISTS guest_name text, ADD COLUMN IF NOT EXISTS guest_phone text;")
process.env.DATABASE_URL='local'
if(!path)process.env.CPF_KEY=require('crypto').randomBytes(32).toString('hex')
else{
 const fs=require('fs'),key='.env.cpf'
 if(!fs.existsSync(key)){
 if((await db.query('select count(*) n from people where cpf_hash is not null')).rows[0].n>0)throw Error('Restaure .env.cpf')
 fs.writeFileSync(key,require('crypto').randomBytes(32).toString('hex'),{flag:'wx',mode:0o600})
 }
 process.env.CPF_KEY=fs.readFileSync(key,'utf8').trim()
}
return db
}


