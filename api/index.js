const {Pool}=require('pg'), crypto=require('crypto'), derive=require('util').promisify(crypto.scrypt)
const pool=new Pool({connectionString:process.env.DATABASE_URL,max:4})
const token=()=>crypto.randomBytes(24).toString('hex'),hash=s=>crypto.createHash('sha256').update(s).digest('hex')
async function password(p,s=token()){return s+':'+(await derive(p,s,64)).toString('hex')}
module.exports=async(req,res)=>{
res.setHeader('Cache-Control','no-store')
const photoId=new URL(req.url||'/api','http://localhost').searchParams.get('photo'),productPhotoId=new URL(req.url||'/api','http://localhost').searchParams.get('product_photo')
if(req.method==='GET'&&/^[0-9]{1,9}$/.test(productPhotoId)){
 let connection
 try{
 connection=await pool.connect()
 const row=(await connection.query('select image from products where id=$1',[productPhotoId])).rows[0]
 if(!row?.image)throw Error()
 res.setHeader('Content-Type','image/jpeg')
 res.setHeader('X-Content-Type-Options','nosniff')
 return res.end(Buffer.from(row.image,'base64'))
 }catch{res.statusCode=404;return res.end()}finally{connection?.release()}
 }
 if(req.method==='GET'&&/^[0-9]{1,9}$/.test(photoId)){
let connection
try{
connection=await pool.connect()
const row=(await connection.query('select jpeg from photos where id=$1',[photoId])).rows[0]
if(!row)throw Error()
res.setHeader('Content-Type','image/jpeg')
res.setHeader('X-Content-Type-Options','nosniff')
return res.end(Buffer.from(row.jpeg,'base64'))
}catch{res.statusCode=404;return res.end()}finally{connection?.release()}
}
if(req.method!='POST'||req.headers['x-maciel']!='1'||!process.env.DATABASE_URL)return res.status(403).json({error:'Acesso indisponível'})
const portal=req.headers['x-maciel-admin']==='1',cookieName=portal?'maciel_admin':'maciel'
const b=req.body||{},a=b.action,id=Number(b.id)||0,session=hash(req.headers.cookie?.split(/;\s*/).find(x=>x.startsWith(cookieName+'='))?.slice(cookieName.length+1)||'')
let started=false,c,reply={},uid=0
function check(x,m='Operação não permitida'){if(!x)throw Error(m,{cause:'input'})}
const str=(x,n=150)=>{check(typeof x=='string'&&x.trim()&&x.length<=n,'Confira os campos');return x.trim()}
const num=(x,max=10000000)=>{let v=Number(x);check(Number.isInteger(v)&&v>=0&&v<=max,'Número inválido');return v}
const q=async(sql,...args)=>(await c.query(sql,args)).rows,one=async(...args)=>(await q(...args))[0]
try{
check(JSON.stringify(b).length<(['photo','product'].includes(a)?1950000:10000))
c=await pool.connect()
function fullName(){
const name=str(b.name).replace(/\s+/g,' ')
check(name.split(' ').filter(part=>/\p{L}/u.test(part)).length>=2,'Informe nome e sobrenome')
return name
}
function userKey(){
const value=String(b.username||'').trim().toLowerCase()
check(/^[a-z0-9][a-z0-9._@+-]{2,39}$/.test(value),'Informe um usuário com 3 a 40 caracteres (letras, números, ponto, hífen ou @).')
check(process.env.CPF_KEY?.length>=32,'Chave de segurança pendente no servidor')
return crypto.createHmac('sha256',process.env.CPF_KEY).update('username:'+value).digest('hex')
}
let cpf
if(['login','register','reset'].includes(a)){
const username=portal&&String(b.username||'').trim().toLowerCase()==='master'
cpf=username?crypto.createHmac('sha256',process.env.CPF_KEY).update('admin:master').digest('hex'):userKey()
check(typeof b.pass=='string'&&b.pass.length>0,'Informe uma senha')
let k=cpf+Math.floor(Date.now()/600000)
check((await one('insert into attempts values($1,1) on conflict(k) do update set n=attempts.n+1 returning n',k)).n<=15,'Tente novamente em 10 minutos')
}
await q('begin');started=true
await q("set local timezone='America/Manaus'")
if(!['read','slots'].includes(a))await q('select pg_advisory_xact_lock(71902)')
let me=await one('select id,name,role from people join sessions on uid=id where token=$1 and until_at>now() and active',session)
if(me&&(me.role==='dono')!==portal)me=null
uid=me?.id||0
let owner=me?.role==='dono',staff=me?.role==='barbeiro'
await q("create table if not exists products(id serial primary key,name text not null,price int not null check(price>=0),stock int not null default 0 check(stock>=0),active boolean default true,image text,created_at timestamptz default now())")
await q("create table if not exists product_sales(id serial primary key,product int not null references products(id),product_name text not null,quantity int not null check(quantity>0),unit_price int not null,total int not null,created_at timestamptz default now())")
await q("create table if not exists product_entries(id serial primary key,product int not null references products(id),product_name text not null,quantity int not null check(quantity>0),note text,created_at timestamptz default now())")
await q("create table if not exists product_reservations(id serial primary key,client int not null references people(id),product int not null references products(id),product_name text not null,quantity int not null check(quantity>0),unit_price int not null,status text not null default 'solicitada',created_at timestamptz default now())")
await q("alter table product_reservations add column if not exists customer_name text")
await q("alter table product_reservations add column if not exists decision_note text")
if(owner)await q('alter table people add column if not exists phone text, add column if not exists whatsapp text, add column if not exists specialties text, add column if not exists photo_url text')
let cfg=(await one('select info from config')).info
const cookie=t=>res.setHeader('Set-Cookie',cookieName+'='+t+'; HttpOnly; SameSite=Strict; Path=/; Max-Age='+(t?604800:0)+(process.env.VERCEL?'; Secure':''))
const list=async()=>one(`select
(select json_agg(i) from items i where active or $1) items,
(select json_agg(p) from (select id,name from people where role='barbeiro' and active)p) barbers,
(select json_agg(p) from (select id,name,role,rate,active,phone,whatsapp,specialties,photo_url from people where $1 and role!='dono' order by name)p) users,
(select json_agg(x) from (select a.id,a.label,a.status,a.t,a.finish,a.service,a.client,a.barber,a.price,coalesce(p.name,a.guest_name) customer,case when $1 then a.guest_phone end phone,w.name worker,f.amount,case when $1 or a.barber=$2 then f.commission end commission,f.created paid from agenda a left join people p on client=p.id join people w on barber=w.id left join payments f on booking=a.id where allowed($2,client,barber) order by t)x) bookings,
(select json_agg(l) from ledger l where uid=$2 or $1) ledger,
 (select coalesce(json_agg(p),'[]'::json) from (select id,name,price,stock,active,case when image is not null then '/api?product_photo='||id else null end image_url from products where active or $1 order by name)p) products,
 (select coalesce(json_agg(s),'[]'::json) from (select id,product,product_name,quantity,unit_price,total,created_at from product_sales where $1 order by created_at desc limit 50)s) sales,
 (select coalesce(json_agg(r),'[]'::json) from (select r.id,r.product,r.product_name,r.quantity,r.unit_price,r.status,r.created_at,coalesce(nullif(r.customer_name,''),p.name,'Cliente') customer from product_reservations r left join people p on p.id=r.client where $1 order by r.created_at desc limit 100)r) productReservations`,owner,uid)
if(a==='read'){
let photos=[]
if((await one("select to_regclass('photos') as t")).t)photos=await q('select f.id,f.title as name,p.name as worker,($1 or author=$2) as editable from photos f join people p on p.id=f.author order by f.id desc',owner,uid)
reply={me,cfg,photos,...await list()}
if(portal&&!me)reply.setup=!!(process.env.ADMIN_SETUP_KEY?.length>=24&&!await one("select id from people where role='dono'"))
}
else if(a==='logout'){await q('delete from sessions where token=$1',session);cookie('')}
else if(['login','reset','register'].includes(a)){
let p=await one('select * from people where cpf_hash=$1 and active',cpf)
if(a==='register'&&portal)check(process.env.ADMIN_SETUP_KEY?.length>=24&&b.setup===process.env.ADMIN_SETUP_KEY&&!await one("select id from people where role='dono'"),'Código de ativação inválido ou já utilizado.')
if(a!=='register')check(p&&(p.role==='dono')===portal,'Dados de acesso incorretos')
if(a==='login')check(p&&p.pw===await password(b.pass,p.pw.split(':')[0]),'Dados de acesso incorretos')
else{
reply.code=token()
if(a==='register')p=await one("insert into people(name,cpf_hash,pw,recovery,role) values($1,$2,$3,$4,'cliente') returning id",portal&&String(b.username).trim().toLowerCase()==='master'?'master':fullName(),cpf,await password(b.pass),hash(reply.code))
else{
check(p&&p.recovery===hash(String(b.code)),'Código inválido')
await q('update people set pw=$1,recovery=$2 where id=$3',await password(b.pass),hash(reply.code),p.id)
await q('delete from sessions where uid=$1',p.id)
}}
if(portal&&a==='register')await q("update people set role='dono' where id=$1",p.id)
uid=p.id
let t=token();await q('insert into sessions(token,uid) values($1,$2)',hash(t),uid);cookie(t)
}else{
check(me,'Entre na sua conta')
let old=id&&await one('select *,t>localtimestamp+$3*interval \'1 minute\' editable,t<=localtimestamp started from agenda where id=$1 and allowed($2,client,barber)',id,uid,cfg.notice)
if(a==='photo'){
check(owner||staff)
check(b.consent===true,'Confirme a autorização para publicar.')
let jpeg
try{
const codec=require('jpeg-js')
let decoded=codec.decode(Buffer.from(b.image,'base64'),{maxResolutionInMP:2,maxMemoryUsageInMB:96})
jpeg=codec.encode({width:decoded.width,height:decoded.height,data:decoded.data},87).data.toString('base64')
}catch{check(false,'Foto inválida. Escolha outra imagem.')}
if(!(await one("select to_regclass('photos') as t")).t)await q("create table if not exists photos(id serial primary key, author int not null references people, title text not null, jpeg text not null, created timestamptz default now());")
reply.photo=await one('insert into photos(author,title,jpeg) values($1,$2,$3) returning id',uid,str(b.title,80),jpeg)
}else if(a==='removePhoto'){
check(owner||staff)
check(await one('delete from photos where id=$1 and (author=$2 or $3) returning id',id,uid,owner))
 }else if(a==='listProductReservations'){
 check(owner,'Somente o proprietário pode consultar as reservas')
 reply.productReservations=await q("select r.id,r.product,r.product_name,r.quantity,r.unit_price,r.status,r.created_at,r.decision_note,coalesce(nullif(r.customer_name,''),p.name,'Cliente') as customer,coalesce(p.phone,p.whatsapp,'') as phone from product_reservations r left join people p on p.id=r.client order by r.created_at desc limit 200")
 }else if(a==='updateProductReservation'){
 check(owner,'Somente o proprietário pode atualizar reservas')
 const reservationId=num(b.id),status=str(b.status,20),note=typeof b.note==='string'?b.note.trim().slice(0,300):''
 check(['confirmada','recusada'].includes(status),'Situação inválida')
 const reservation=await one('select id,product,quantity,status from product_reservations where id=$1 for update',reservationId)
 check(reservation,'Reserva não encontrada')
 check(reservation.status==='solicitada','Esta reserva já foi respondida')
 if(status==='confirmada'){
  const product=await one('select id,stock from products where id=$1 for update',reservation.product)
  check(product&&product.stock>=reservation.quantity,'Estoque insuficiente para confirmar esta reserva')
  await q('update products set stock=stock-$1 where id=$2',reservation.quantity,reservation.product)
 }
 reply.reservation=await one('update product_reservations set status=$1,decision_note=$2 where id=$3 returning id,status,decision_note',status,note||null,reservationId)
 }else if(a==='reserveProduct'){
 check(me&&me.role==='cliente'&&!portal,'Entre em uma conta de cliente para reservar produtos')
 const productId=num(b.product),quantity=num(b.quantity,1000000)
 check(quantity>0,'Informe uma quantidade válida')
 const product=await one('select id,name,price,stock,active from products where id=$1 for update',productId)
 check(product&&product.active,'Produto indisponível')
 check(product.stock>=quantity,'Estoque insuficiente para esta quantidade')
 reply.reservation=await one("insert into product_reservations(client,product,product_name,quantity,unit_price,customer_name) values($1,$2,$3,$4,$5,$6) returning id,status,created_at,customer_name",uid,product.id,product.name,quantity,product.price,me.name)
}else if(a==='product'){
check(owner,'Somente o proprietário pode cadastrar produtos')
const name=str(b.name,120),price=num(b.price),stock=num(b.stock,1000000)
let jpeg=null
if(b.image){
 try{
 const codec=require('jpeg-js')
 const decoded=codec.decode(Buffer.from(b.image,'base64'),{maxResolutionInMP:2,maxMemoryUsageInMB:96})
 jpeg=codec.encode({width:decoded.width,height:decoded.height,data:decoded.data},87).data.toString('base64')
 }catch{check(false,'Foto inválida. Escolha outra imagem.')}
}
if(id){
 check(await one('update products set name=$1,price=$2,stock=$3,active=$4,image=coalesce($5,image) where id=$6 returning id',name,price,stock,b.active!=='não',jpeg,id),'Produto não encontrado')
}else{
 reply.product=await one('insert into products(name,price,stock,image) values($1,$2,$3,$4) returning id',name,price,stock,jpeg)
}
}else if(a==='stockEntry'){
check(owner,'Somente o proprietário pode registrar entradas de estoque')
const productId=num(b.product),quantity=num(b.quantity,1000000)
check(quantity>0,'Informe uma quantidade válida')
const product=await one('select id,name from products where id=$1 for update',productId)
check(product,'Produto não encontrado')
await q('update products set stock=stock+$1 where id=$2',quantity,product.id)
reply.entry=await one('insert into product_entries(product,product_name,quantity,note) values($1,$2,$3,$4) returning id',product.id,product.name,quantity,typeof b.note==='string'?b.note.slice(0,240):null)
}else if(a==='sellProduct'){
check(owner,'Somente o proprietário pode registrar vendas')
const productId=num(b.product),quantity=num(b.quantity,1000000)
check(quantity>0,'Informe uma quantidade válida')
const product=await one('select id,name,price,stock,active from products where id=$1 for update',productId)
check(product&&product.active,'Produto não encontrado ou inativo')
check(product.stock>=quantity,'Estoque insuficiente')
const total=product.price*quantity
reply.sale=await one('insert into product_sales(product,product_name,quantity,unit_price,total) values($1,$2,$3,$4,$5) returning id',product.id,product.name,quantity,product.price,total)
await q('update products set stock=stock-$1 where id=$2',quantity,product.id)
}else if(['book','slots','block'].includes(a)){
let block=a==='block',barber=staff?uid:num(b.barber)
check(block?owner||staff:!staff)
const guest=!block&&b.client==='guest'
let guestName=null,guestPhone=null
if(guest){
 check(owner)
 guestName=str(b.guestName,100)
 check(/\p{L}/u.test(guestName),'Informe o nome do cliente')
 const raw=str(b.guestPhone,30)
 check(/^[+()0-9 .-]+$/.test(raw),'Telefone inválido')
 guestPhone=raw.replace(/\D/g,'').replace(/^55(?=\d{10,11}$)/,'')
 check(/^[1-9]\d{9,10}$/.test(guestPhone),'Informe o telefone com DDD')
}
check(await one("select id from people where id=$1 and active and role='barbeiro'",barber))
check(/^\d{4}-\d\d-\d\d$/.test(b.date),'Escolha uma data')
let s=block?{minutes:num(b.minutes,1440),name:'Bloqueio',amount:0}:await one("select * from items where active and kind='Serviço' and id=$1",num(b.service))
check(s&&s.minutes>0,'Selecione o serviço')
if(id)check(!block&&old?.status==='reservado'&&(owner||old.editable),'Prazo de alteração encerrado')
if(!block){
check(cfg.open&&cfg.close&&cfg.days.includes(String(new Date(b.date+'T12:00Z').getUTCDay())),'Fechado nesta data')
reply.times=(await q(`select to_char(h,'HH24:MI') slot from generate_series($1::date+$2::time,$1::date+$3::time-$4*interval '1 minute',interval '15 minutes') h where h>localtimestamp and not exists(select from agenda where barber=$5 and id<>$6 and status!='cancelado' and tsrange(t,finish) && tsrange(h,h+$4*interval '1 minute'))`,b.date,cfg.open,cfg.close,s.minutes,barber,id)).map(x=>x.slot)
if(a==='book')check(reply.times.includes(b.time),'Horário indisponível')
}
if(a!=='slots'){
if(block)check(!await one("select id from agenda where barber=$1 and status!='cancelado' and tsrange(t,finish) && tsrange($2::timestamp,$2::timestamp+$3*interval '1 minute')",barber,b.date+' '+b.time,s.minutes),'Horário ocupado')
let client=block||guest?null:owner?num(b.client):uid
if(client!==null)check(await one("select id from people where id=$1 and role='cliente' and active",client))
if(id)await q("update agenda set status='cancelado' where id=$1",id)
check(/^([01]\d|2[0-3]):[0-5]\d$/.test(b.time))
reply.booking=await one(`insert into agenda(client,barber,service,label,price,rate,t,finish,status,guest_name,guest_phone) select $1,id,$3,$4,$5,rate,$6::timestamp,$6::timestamp+$7*interval '1 minute',$8,$9,$10 from people where id=$2 returning id`,client,barber,s.id,s.name,s.amount,b.date+' '+b.time,s.minutes,block?'bloqueado':'reservado',guestName,guestPhone)
}}
else if(a==='cancel'){
check(old&&(old.status==='reservado'&&(owner||!staff&&old.editable)||old.status==='bloqueado'&&(owner||staff)),'Cancelamento indisponível')
await q("update agenda set status='cancelado' where id=$1",id)
}else if(a==='done'){
check((owner||staff)&&old?.started&&old.status==='reservado','Verifique o horário e o estado do atendimento')
await q("update agenda set status='concluído' where id=$1",id)
if(old.client)await q('insert into ledger(uid,booking,label,points) values($1,$2,$3,$4)',old.client,id,old.label,cfg.points)
}else if(a==='redeem'){
let r=await one("select * from items where active and kind='Recompensa' and id=$1",id)
check(me.role==='cliente'&&r&&Number((await one('select coalesce(sum(points),0) n from ledger where uid=$1',uid)).n)>=r.amount,'Saldo insuficiente')
await q('insert into ledger(uid,reward,label,points) values($1,$2,$3,$4)',uid,id,r.name,-r.amount)
}else{
check(owner)
if(a==='pay'){
check(old?.status==='concluído')
await q('insert into payments(booking,amount,commission) values($1,$2,$3)',id,old.price,Math.round(old.price*old.rate/100))
}else if(a==='config'){
check(/^([01]\d|2[0-3]):[0-5]\d$/.test(b.open)&&b.close>b.open&&/^([01]\d|2[0-3]):[0-5]\d$/.test(b.close)&&/^[0-6]+$/.test(b.days)&&/^\d{10,15}$/.test(b.phone),'Confira dias, horários e WhatsApp')
await q('update config set info=$1',{open:b.open,close:b.close,days:b.days,phone:b.phone,address:str(b.address),points:num(b.points),notice:num(b.notice),logo:b.logo||''})
}else if(a==='person'){
let role=str(b.role,20),phone=String(b.phone||'').trim(),whatsapp=String(b.whatsapp||'').trim(),specialties=String(b.specialties||'').trim().slice(0,500),photo=String(b.photo_url||'').trim()
check(['cliente','barbeiro'].includes(role))
check(!phone||/^[+()0-9 .-]{8,25}$/.test(phone),'Telefone inválido')
check(!whatsapp||/^[+()0-9 .-]{8,25}$/.test(whatsapp),'WhatsApp inválido')
check(!photo||/^https:\/\//.test(photo),'A foto deve usar uma URL HTTPS')
let args=[fullName(),id?null:userKey(),num(b.rate,100)]
if(id){
check(await one("update people set name=$1,cpf_hash=coalesce($2,cpf_hash),rate=$3,active=$4,phone=$5,whatsapp=$6,specialties=$7,photo_url=$8 where id=$9 and role=$10 returning id",...args,b.active==='sim',phone||null,whatsapp||null,specialties||null,photo||null,id,role))
await q('delete from sessions where uid=$1',id)
}else{
check(typeof b.pass==='string'&&b.pass.length>0,'Informe uma senha');reply.code=token()
await q('insert into people(name,cpf_hash,rate,role,pw,recovery,phone,whatsapp,specialties,photo_url) values($1,$2,$3,$4,$5,$6,$7,$8,$9,$10)',...args,role,await password(b.pass),hash(reply.code),phone||null,whatsapp||null,specialties||null,photo||null)
}
}else if(a==='deactivateClient'){
check(owner,'Somente o proprietário pode alterar clientes')
check(await one("update people set active=false where id=$1 and role='cliente' returning id",id),'Cliente não encontrado')
}else if(a==='activateClient'){
check(owner,'Somente o proprietário pode alterar clientes')
check(await one("update people set active=true where id=$1 and role='cliente' returning id",id),'Cliente não encontrado')
}else if(a==='deleteClient'){
check(owner,'Somente o proprietário pode excluir clientes')
check(await one("select id from people where id=$1 and role='cliente'",id),'Cliente não encontrado')
check(!await one("select id from agenda where client=$1 limit 1",id),'Este cliente possui agendamentos ou histórico. Desative-o para preservar os registros.')
check(!await one("select id from ledger where uid=$1 limit 1",id),'Este cliente possui pontos registrados. Desative-o para preservar o histórico.')
await q('delete from sessions where uid=$1',id)
check(await one("delete from people where id=$1 and role='cliente' returning id",id),'Não foi possível excluir o cliente.')
}else if(a==='deactivateBarber'){
check(owner,'Somente o proprietário pode alterar barbeiros')
check(await one("update people set active=false where id=$1 and role='barbeiro' returning id",id),'Barbeiro não encontrado')
}else if(a==='activateBarber'){
check(owner,'Somente o proprietário pode alterar barbeiros')
check(await one("update people set active=true where id=$1 and role='barbeiro' returning id",id),'Barbeiro não encontrado')
}else if(a==='deleteBarber'){
check(owner,'Somente o proprietário pode excluir barbeiros')
check(await one("select id from people where id=$1 and role='barbeiro'",id),'Barbeiro não encontrado')
check(!await one("select id from agenda where barber=$1 limit 1",id),'Este barbeiro possui agendamentos ou histórico. Desative-o para preservar os registros.')
if((await one("select to_regclass('photos') as t")).t)check(!await one("select id from photos where author=$1 limit 1",id),'Este barbeiro possui fotos vinculadas. Remova as fotos antes de excluir.')
await q('delete from sessions where uid=$1',id)
check(await one("delete from people where id=$1 and role='barbeiro' returning id",id),'Não foi possível excluir o barbeiro.')
}else if(a==='delete'){
check(!await one("select id from agenda where client=$1 and status='reservado'",id),'Cancele as reservas antes')
await q("update people set active=false,name='Excluído',email=null,cpf_hash=null,pw=null,recovery=null where id=$1 and role='cliente'",id)
}else if(a==='item'){
check(['Serviço','Recompensa','VIP','Cupom','Promoção','Galeria','Avaliação'].includes(b.kind))
let args=[b.kind,str(b.name),num(b.amount),num(b.minutes,1440),String(b.detail||'').slice(0,900),b.active==='sim']
check(b.kind!=='Serviço'||args[3]>0,'Informe a duração')
if(id)await q('update items set kind=$1,name=$2,amount=$3,minutes=$4,detail=$5,active=$6 where id=$7',...args,id)
else await q('insert into items(kind,name,amount,minutes,detail,active) values($1,$2,$3,$4,$5,$6)',...args)
}else check(false)
}}
if(!['read','slots'].includes(a))await q('insert into audit(actor,action,target) values($1,$2,$3)',uid,a,String(reply.photo?.id||reply.booking?.id||id))
await q('commit');res.json(reply)
}catch(e){if(c&&started)await c.query('rollback');res.status(400).json({error:e.cause==='input'?e.message:e.code==='23P01'?'Horário ocupado':e.code==='23505'?'Registro já existente':'Não foi possível concluir. Confira os dados e tente novamente.'})}finally{c?.release()}
}




