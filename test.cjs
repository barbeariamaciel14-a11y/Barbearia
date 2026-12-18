const pg=require('pg'),assert=require('assert'),dummy=0;let db
pg.Pool=class{connect(){return {query:(s,v)=>db.query(({begin:'savepoint step',commit:'release savepoint step',rollback:'rollback to savepoint step'})[s]||s,v).catch(e=>{console.error(e.message);throw e}),release(){}}}}
const api=require('./api')
async function run(){
db=await require('./embedded.cjs')();await db.query('begin')
let cookie='',pass='7',cpf='529.982.247-25'
async function call(action,data={},fail=false){
let out;await api({headers:{cookie,'x-maciel':'1'},method:'POST',body:{action,...data}}, {setHeader(k,v){if(k==='Set-Cookie')cookie=v.split(';')[0]},status(){return this},json(x){out=x}})
console.log(action,out.error||'OK');assert.equal(!!out.error,fail);return out}
await call('read')
await call('register',{name:'Teste Local',cpf,pass:''},true)
let {code}=await call('register',{name:'Teste Local',cpf,pass})
await call('config',{},true)
await call('reset',{cpf,pass,code})
await call('login',{cpf:'52998224725',pass})
await call('login',{cpf,pass:'incorreta123'},true)
await call('register',{name:'Teste Local',cpf:'52998224725',pass},true)
await call('register',{name:'Teste Local',cpf:'52998224724',pass},true)
await call('register',{name:'Teste Local',cpf:'11111111111',pass},true)
await call('register',{name:'Teste',cpf:'11144477735',pass},true)
assert(!JSON.stringify(await call('read')).includes('cpf_hash'))
await db.query("update people set role='dono' where name='Teste Local'")
await call('config',{days:'0123456',open:'09:00',close:'18:00',address:'teste',phone:'5500000000000',notice:0,points:10})
await call('person',{role:'barbeiro',cpf:'11144477735',name:'B Teste',pass,rate:20})
await call('item',{kind:'Serviço',name:'Teste',minutes:45,amount:1000,active:'sim'})
let d=await call('read'),owner=cookie
await call('register',{name:'C Teste',cpf:'12345678909',pass})
let customer=cookie,b={service:d.items.find(x=>x.name==='Teste').id,barber:d.barbers.find(x=>x.name==='B Teste').id,date:'2032-05-05',time:'09:00'}
await call('slots',b)
let {booking:{id}}=await call('book',b)
await call('book',{...b,time:'09:15'},true)
await call('done',{id},true)
await db.query("update agenda set t=t-interval '20 years',finish=finish-interval '20 years' where id=$1",[id])
await call('login',{cpf:'11144477735',pass})
const image=require('jpeg-js').encode({width:8,height:8,data:Buffer.alloc(256)}).data.toString('base64')
let photo={title:'Corte',image,consent:true}
await call('photo',{...photo,consent:false},true)
await call('photo',{...photo,image:'bad'},true)
const pic=(await call('photo',photo)).photo
let staffCookie=cookie
cookie=customer
await call('photo',photo,true)
await call('removePhoto',pic,true)
assert.equal((await call('read')).photos[0].editable,false)
cookie=staffCookie
await call('removePhoto',pic)
assert.equal((await call('read')).photos.length,0)
await call('done',{id});await call('done',{id},true)
cookie=owner;await call('pay',{id});await call('pay',{id},true)
cookie=customer;d=await call('read');assert.equal(d.ledger[0].points,10);assert.equal(d.bookings[0].commission,null);cookie=owner;assert.equal((await call("read")).bookings[0].commission,200)
}
run().catch(e=>{console.error(e.message);process.exitCode=1}).finally(async()=>{await db.query('rollback');await db.close()})



