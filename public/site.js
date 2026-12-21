const adminRoute=location.pathname.replace(/\/$/,'')==='/admin'
const main=document.querySelector('main'),modal=document.querySelector('dialog'),esc=x=>String(x??'').replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('"','&quot;').replaceAll('>','&gt;'),money=n=>(n/100).toLocaleString('pt-BR',{style:'currency',currency:'BRL'}),img=x=>/^https:\/\//.test(x)?'<img referrerpolicy="no-referrer" alt="Barbearia Maciel" src="'+esc(x)+'">':''
const catalog=[{"name":"Corte tradicional","detail":"Corte na tesoura ou máquina com acabamento.","amount":3500,"kind":"Serviço"},{"name":"Corte + barba","detail":"Combo completo para renovar o visual.","amount":6000,"kind":"Serviço"},{"name":"Barba","detail":"Modelagem e acabamento.","amount":3000,"kind":"Serviço"},{"name":"Sobrancelha","detail":"Limpeza e alinhamento.","amount":1500,"kind":"Serviço"},{"name":"Pezinho","detail":"Contorno e acabamento.","amount":1200,"kind":"Serviço"},{"name":"Corte infantil","detail":"Corte para os pequenos.","amount":3000,"kind":"Serviço"}]
let portfolio=[];let me,cfg,items,barbers,users,bookings,ledger,products=[],sales=[],productReservations=[],admin,client,pending,pendingProduct=null
const btn=(title,fn)=>'<button type="button" class=line onclick="'+fn+'">'+esc(title)+'</button>',cards=(arr,f)=>'<div class=grid>'+ (arr.length?arr.map(x=>'<article>'+f(x)+'</article>').join(''):'<p>Nenhum registro disponível.</p>')+'</div>'
async function api(action,data={}){
document.body.classList.add('loading')
try{let r=await fetch('/api',{method:'POST',headers:{'Content-Type':'application/json','X-Maciel':'1','X-Maciel-Admin':adminRoute?'1':'0'},body:JSON.stringify({...data,action})}),v=await r.json();if(v.error)throw Error(v.error);return v}
catch(e){if(action!=='read')alert(e.message);throw e}finally{document.body.classList.remove('loading')}}
async function load(panel=false){
let d
try{d=await api('read')}catch{
 const warning='<div role="alert" style="padding:16px;text-align:center;background:#251e14">Agenda temporariamente indisponível. <button class="line" onclick="location.reload()">Tentar novamente</button></div>'
 if(adminRoute||panel){main.innerHTML=warning;return}
 d={cfg:{},offline:true}
}
me=d.me;cfg=d.cfg;[items,barbers,users,bookings,ledger]=['items','barbers','users','bookings','ledger'].map(k=>d[k]||[]);products=d.products||[];sales=d.sales||[];productReservations=d.productReservations||[]
admin=me?.role==='dono';client=me?.role==='cliente'
access.textContent=me?'Meu painel':'Minha conta'
if(img(cfg.logo))brand.innerHTML=img(cfg.logo)
portfolio=[...(d.photos||[]).map(p=>({...p,url:'/api?photo='+p.id})),...items.filter(x=>x.active&&x.kind==='Galeria'&&img(x.detail)).map(x=>({...x,url:x.detail,worker:'Barbearia Maciel'}))]
if(adminRoute){
 document.title='Administração · Barbearia Maciel'
 document.querySelector('header nav').hidden=true
 access.textContent='Voltar ao site'
 access.onclick=()=>location.assign('/')
 if(admin)return dashboard()
 return ownerLogin(d.setup?'register':'login')
}
galleryLink.hidden=false
if(panel&&me)return dashboard()
let group=k=>items.filter(x=>x.active&&x.kind===k)
const svg=path=>`<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.55" stroke-linecap="round" stroke-linejoin="round">${path}</svg>`
let calendar=svg('<rect x="3" y="5" width="18" height="16" rx="3"/><path d="M7 3v4m10-4v4M3 10h18M8 15h2m4 0h2"/>')
let scissors=svg('<circle cx="6" cy="6" r="3"/><circle cx="6" cy="18" r="3"/><path d="M8 8l13 13M8 16L21 3"/>')
let blade=svg('<path d="M2 16L17 2l4 4L8 19l-6 2zM8 19l13 2v-3l-10-2M6 16l12-11"/>')
let gallery=group('Galeria'),reviews=group('Avaliação'),services=group('Serviço')

main.innerHTML=`<section id="hero"><small>Barbearia Maciel · Desde 2021</small><h1>Seu estilo.<br><em>Nossa assinatura.</em></h1><p>Corte, barba e acabamento com atenção a cada detalhe. Escolha o visual que combina com você.</p><div><button onclick="book()">${calendar} Agendar horário</button><a class="btn line" href="#servicos">Ver serviços　↓</a></div></section>
<section id="servicos"><small>O que fazemos</small><h2>Serviços <em>& valores</em></h2><div class="menu">${(services.length?services:catalog).map(x=>`<article><div class="row">${/barba|pezinho|sobrancelha/i.test(x.name)?blade:scissors}<b>${money(x.amount)}</b></div><h3>${esc(x.name)}</h3><p>${esc(x.detail)}</p><div class="row"><span>${x.minutes?x.minutes+' min':'Pagamento no local'}</span>${btn('Agendar　↗','book('+(x.id||0)+')')}</div></article>`).join('')}</div></section>
<section id="produtos"><small>Para cuidar do seu visual</small><h2>Nossos produtos</h2><div class="menu">${products.filter(x=>x.active!==false).map(x=>'<article>'+(x.image_url?'<img loading="lazy" alt="Foto de '+esc(x.name)+'" src="'+esc(x.image_url)+'" style="width:100%;height:190px;object-fit:contain;border-radius:10px;background:#171411;margin-bottom:12px">':'<div style="height:190px;display:grid;place-items:center;border-radius:10px;background:#201c16;margin-bottom:12px">Sem foto</div>')+'<h3>'+esc(x.name)+'</h3><p><strong>'+money(x.price)+'</strong></p><small>'+(Number(x.stock)>0?'Disponível · '+Number(x.stock)+' em estoque':'Indisponível no momento')+'</small><label style="display:block;margin:12px 0 8px">Quantidade<input id="product-qty-'+x.id+'" type="number" min="1" max="'+Math.max(1,Number(x.stock)||1)+'" value="1" '+(Number(x.stock)>0?'':'disabled')+' style="width:100%;margin-top:6px"></label><button type="button" '+(Number(x.stock)>0?'':'disabled')+' onclick="reserveProduct('+x.id+')" style="width:100%">'+(Number(x.stock)>0?'Reservar produto':'Indisponível')+'</button>'+'</article>').join('')}</div></section>
<section id="equipe"><div class="about">${brand.innerHTML}<div><small>A barbearia</small><h2>Barbearia Maciel</h2><p>Desde 2021, cada corte começa com uma conversa. A gente ouve o que você quer, combina o comprimento e cuida dos detalhes, do contorno da barba ao acabamento na nuca.</p>${barbers.length?cards(barbers,x=>'<h3>'+esc(x.name)+'</h3>'+btn('Ver agenda','book(0,'+x.id+')')):''}</div></div></section>
${galleryView()}
${reviews.length?'<section><h2>Avaliações</h2>'+cards(reviews,x=>esc(x.detail)+'<p>'+esc(x.name)+'</p>')+'</section>':''}
<footer id="contato"><small>Atendimento</small><h2>Seu próximo corte</h2>${cfg.phone?'<p>'+esc(cfg.address)+'<br>'+esc(cfg.open)+' – '+esc(cfg.close)+' · '+[...cfg.days].map(n=>['Dom','Seg','Ter','Qua','Qui','Sex','Sáb'][n]).join(', ')+'</p><a class=btn href="https://wa.me/'+cfg.phone+'">WhatsApp　↗</a>':'<p>Reservas online em breve.</p>'}<button class="line" onclick="account()">Minha conta</button><p><a href="/admin">Acesso administrativo</a></p><p>© ${new Date().getFullYear()} Barbearia Maciel</p></footer>`

if(d.offline){
 main.insertAdjacentHTML('afterbegin',"<div role=alert style='padding:16px;text-align:center'>Agenda e login temporariamente indisponíveis. <button onclick=location.reload()>Tentar novamente</button></div>")
 for(const el of document.querySelectorAll('button[onclick^="book"],button[onclick="account()"]'))el.disabled=true
}
if(location.hash)document.getElementById(location.hash.slice(1))?.scrollIntoView()
}
const field=(k,title,t='text',v='',optional=false)=>'<label>'+title+(Array.isArray(t)?'<select name="'+k+'" required>'+t.map(o=>{let [i,n]=Array.isArray(o)?o:[o,o];return '<option value="'+esc(i)+'" '+(i==v?'selected':'')+'>'+esc(n)+'</option>'}).join('')+'</select>':'<input '+(optional?'':'required')+' type="'+t+'" name="'+k+'" value="'+esc(v)+'">')+'</label>'
function form(title,fields,submit,fn,extra=''){
box.innerHTML='<h3>'+title+'</h3><form>'+fields+'<button>'+submit+'</button></form>'+extra
box.querySelector('form').onsubmit=e=>{e.preventDefault();fn(Object.fromEntries(new FormData(e.target)))}
modal.showModal()}
async function save(a,b={}){
let r=await api(a,b);if(['logout','login','book','block'].includes(a))panelPage=0;if((a==='book'||a==='block')&&!client){day=b.date;workerId=Number(b.barber)||0}modal.close()
if(r.code)prompt('Guarde o código privado de recuperação. Ele só aparece uma vez.',r.code)
else if(!['login','logout'].includes(a))alert('Operação concluída.')
await load(true)
if(pending&&client){let p=pending;pending=null;book(...p)}
if(pendingProduct&&client){let p=pendingProduct;pendingProduct=null;reserveProduct(p.id,p.qty)}
}
function ownerLogin(mode){
 const setup=mode==='register',reset=mode==='reset'
 main.innerHTML='<section class="entry"><form><small>Barbearia Maciel</small><h2>'+(setup?'Ativar administrador':reset?'Redefinir senha':'Área administrativa')+'</h2><p>'+(setup?'Use o código privado de ativação do servidor para criar a conta do proprietário.':'Acesso exclusivo do proprietário.')+'</p>'+(setup?field('setup','Código de ativação','password')+field('name','Nome completo'):'')+'<label>Usuário<input name="username" autocomplete="username" required minlength="3" maxlength="40"></label>'+(reset?field('code','Código de recuperação'):'')+field('pass',reset?'Nova senha':'Senha','password')+'<button>'+(setup?'Criar administrador':reset?'Salvar nova senha':'Entrar no painel')+'</button>'+(setup?'':btn(reset?'Voltar':'Esqueci minha senha',reset?"ownerLogin('login')":"ownerLogin('reset')"))+'</form></section>'
 main.querySelector('form').onsubmit=e=>{e.preventDefault();save(mode,Object.fromEntries(new FormData(e.target)))}
}
function account(){if(me)dashboard();else auth()}
function usernameField(){
return '<label>Usuário<input name="username" autocomplete="username" required minlength="3" maxlength="40" placeholder="Escolha um usuário"></label>'
}
function auth(a='login'){
let title={login:'Entrar',register:'Criar conta',reset:'Redefinir senha'}
form(title[a],(a==='register'?field('name','Nome completo'):'')+usernameField()+(a==='reset'?field('code','Código de recuperação'):'')+field('pass','Senha','password'),title[a],b=>save(a,b),Object.keys(title).filter(k=>k!==a).map(k=>btn(title[k],"auth('"+k+"')")).join(''))}
const options=xs=>xs.map(x=>[x.id,x.name])
async function reserveProduct(id,quantity=null){
 const p=products.find(x=>Number(x.id)===Number(id)&&x.active!==false)
 if(!p)return alert('Este produto não está disponível.')
 const input=document.getElementById('product-qty-'+id),qty=Number(quantity??input?.value),stock=Number(p.stock)||0
 if(!Number.isInteger(qty)||qty<1)return alert('Escolha uma quantidade válida.')
 if(qty>stock)return alert('Temos apenas '+stock+' unidade(s) em estoque.')
 if(!me||!client){pendingProduct={id,qty};return auth('login')}
 try{
  const result=await api('reserveProduct',{product:id,quantity:qty})
  alert('Reserva #'+result.reservation.id+' registrada com sucesso! A barbearia poderá consultar seu pedido no painel.')
 }catch(e){alert('Não foi possível registrar a reserva: '+e.message)}
}
function book(s=0,w=0,id=0,preferred=''){
if(!cfg.open||!barbers.length||!items.some(x=>x.active&&x.kind==='Serviço')){form('Agenda em preparação','<p>As reservas online ainda não abriram. Consulte os serviços e valores disponíveis.</p>','Ver serviços',()=>{modal.close();location.href='/#servicos'},cfg.phone?'<a class=btn href="https://wa.me/'+cfg.phone+'">Falar no WhatsApp</a>':'');return}if(!me){pending=[s,w,id];return auth()}
if(!client&&!admin)return dashboard()
const previous=bookings.find(x=>x.id===id)
const customers=users.filter(x=>x.active&&x.role==='cliente')
const selected=previous?.client||'guest'
const customerFields=admin?field('client','Cliente',[['guest','Sem cadastro · nome e telefone'],...options(customers)],selected)+'<div id="guestFields">'+field('guestName','Nome do cliente','text',previous?.phone?previous.customer:'')+field('guestPhone','Telefone com DDD','tel',previous?.phone||'')+'</div>':''
let services=items.filter(x=>x.kind==='Serviço'&&x.active)
if(!services.length||!barbers.length||!cfg.open)return alert('Agenda ainda não aberta. Consulte a barbearia.')
form('Agendar horário',field('service','Serviço',services.map(x=>[x.id,x.name+' · '+money(x.amount)+' · '+x.minutes+' min']),s)+field('barber','Barbeiro',options(barbers),w)+customerFields+field('date','Data','date',admin?day:''),'Consultar horários',async b=>{
let {times}=await api('slots',{...b,id});if(!times.length)return alert('Sem vagas. Escolha outra data.')
const back=box.querySelector('form')
const customer=b.client==='guest'?b.guestName+' · '+b.guestPhone:customers.find(x=>x.id==b.client)?.name
form('Pagamento presencial',(admin?'<p>'+esc(customer)+'</p>':'')+'<p>'+esc(services.find(x=>x.id==b.service).name)+' · '+esc(barbers.find(x=>x.id==b.barber).name)+' · '+b.date+'</p>'+field('time','Horário de Manaus',times,preferred),'Confirmar reserva',x=>save('book',{...b,...x,id}),btn('Voltar',''))
box.lastElementChild.onclick=()=>{box.innerHTML='<h3>Agendar horário</h3>';box.append(back)}
})
if(admin){
 const select=box.querySelector('[name=client]'),guest=box.querySelector('#guestFields')
 select.onchange=()=>{
 guest.hidden=select.value!=='guest'
 guest.querySelectorAll('input').forEach(input=>input.disabled=guest.hidden)
 }
 select.onchange()
}
}
function readAmount(value,points=false){
 const text=value.trim()
 if(points)return /^\d+$/.test(text)?Number(text):null
 if(!/^\d+([,.]\d{1,2})?$/.test(text))return null
 const [whole,fraction='']=text.split(/[,.]/)
 return Number(whole+fraction.padEnd(2,'0'))
}
function amountField(kind,amount){
 const points=kind==='Recompensa'
 const value=amount==null?'':points?String(amount):(amount/100).toFixed(2).replace('.',',')
 return '<label>'+(points?'Custo em pontos':'Preço (R$)')+'<input required name="amount" type="text" inputmode="'+(points?'numeric':'decimal')+'" placeholder="'+(points?'Ex. 100':'Ex. 25 ou 25,50')+'" value="'+value+'" onfocus="this.select()"></label>'
}
function edit(type,id=0,role='cliente',preset){
let x=(type==='item'?items:users).find(x=>x.id===id)||preset||{},f=(k,l,t='text',v=x[k],o=false)=>field(k,l,t,v,o)
let fields=type==='item'?f('kind','Categoria',['Serviço','Recompensa','VIP','Cupom','Promoção','Galeria','Avaliação'])+f('name','Nome ou título')+f('detail','Descrição ou URL HTTPS da foto','text',x.detail,true)+'<div id=amountBox>'+amountField(x.kind,x.amount)+'</div>'+f('minutes','Duração em minutos','number',x.minutes||0):x.role==='barbeiro'||role==='barbeiro'?f('name','Nome completo')+(id?'':usernameField())+f('photo_url','Foto de perfil · URL HTTPS','url',x.photo_url||'',true)+f('phone','Telefone','tel',x.phone||'',true)+f('whatsapp','WhatsApp com DDI','tel',x.whatsapp||'',true)+f('rate','Comissão (%)','number',x.rate||0)+f('specialties','Especialidades · separe por vírgula','text',x.specialties||'',true)+(id?'':f('pass','Senha inicial','password')):f('name','Nome completo')+(id?'':usernameField())+(id?'':f('pass','Senha inicial','password'))
form(type==='item'?'Catálogo':x.role||role,fields+(id||type==='item'?f('active','Ativo',['sim','não'],x.active===false?'não':'sim'):''),'Salvar',b=>{
 if(type==='item'){
 const points=b.kind==='Recompensa'
 b.amount=readAmount(b.amount,points)
 if(b.amount===null)return alert(points?'Informe pontos inteiros.':'Informe o preço em reais, como 25 ou 25,50.')
 }
 if(type==='person'&&(x.role==='barbeiro'||role==='barbeiro')&&b.photo_url&&!/^https:\/\//.test(b.photo_url))return alert('A foto deve usar uma URL HTTPS.')
 return save(type,{...b,id,role:x.role||role})
})
if(type==='item'){
 const kind=box.querySelector('[name=kind]'),area=box.querySelector('#amountBox')
 let previous=kind.value
 function refresh(){
 if((previous==='Recompensa')!==(kind.value==='Recompensa'))area.innerHTML=amountField(kind.value,kind.value===x.kind?x.amount:null)
 previous=kind.value
 const hidden=['Galeria','Avaliação'].includes(kind.value)
 area.hidden=hidden
 const input=area.querySelector('input')
 input.required=!hidden
 if(hidden)input.value='0'
 }
 kind.onchange=refresh
 refresh()
}
}
function productForm(id=0){
 const p=products.find(x=>x.id===id)||{}
 let image='',seq=0
 form(id?'Editar produto':'Cadastrar produto',field('name','Nome do produto','text',p.name||'')+'<label>Preço (R$)<input name="price" type="text" inputmode="decimal" placeholder="Ex.: 25,00" value="'+(p.price==null?'':(p.price/100).toFixed(2).replace('.',','))+'" required></label>'+field('stock','Quantidade em estoque','number',p.stock||0)+(id?field('active','Ativo',['sim','não'],p.active===false?'não':'sim'):'')+'<div class="product-photo"><p>Foto do produto (opcional)</p><button type="button" class="line" onclick="this.nextElementSibling.click()">📷 Escolher foto do aparelho</button><input type="file" hidden accept="image/*"><p role="status">Você pode tirar uma foto ou escolher uma imagem.</p><img class="fullshot" alt="Prévia da foto do produto" '+(p.image_url?'src="'+esc(p.image_url)+'"':'hidden')+'></div>','Salvar produto',b=>{b.price=readAmount(b.price);if(b.price===null)return alert('Informe um preço válido, como 25,00.');if(image)b.image=image;save('product',{...b,id})})
 const input=box.querySelector('input[type=file]'),preview=box.querySelector('img'),status=box.querySelector('[role=status]'),submit=box.querySelector('form button[type=submit]')
 input.onchange=async()=>{
  const file=input.files[0];if(!file)return
  const current=++seq;status.textContent='Preparando a foto…'
  let source
  try{
   source=await createImageBitmap(file)
   if(current!==seq)return
   const canvas=document.createElement('canvas'),ratio=Math.min(1,1280/Math.max(source.width,source.height))
   canvas.width=Math.max(1,Math.round(source.width*ratio));canvas.height=Math.max(1,Math.round(source.height*ratio))
   canvas.getContext('2d').drawImage(source,0,0,canvas.width,canvas.height)
   let url=canvas.toDataURL('image/jpeg',.88)
   if(url.length>1900000)url=canvas.toDataURL('image/jpeg',.68)
   if(url.length>1900000)throw Error()
   preview.src=url;preview.hidden=false;image=url.split(',')[1];status.textContent='Foto pronta. Salve o produto para guardar a imagem.'
  }catch{if(current===seq)status.textContent='Não foi possível preparar a imagem. Tente uma foto JPG ou PNG menor.'}
  finally{source?.close();input.value=''}
 }
}
function stockEntryForm(id=0){
 const available=products
 if(!available.length)return alert('Cadastre um produto antes de registrar uma entrada.')
 form('Entrada de mercadoria',field('product','Produto',available.map(x=>[x.id,x.name+' · estoque atual: '+x.stock]),id||available[0].id)+field('quantity','Quantidade recebida','number',1)+field('note','Observação','text','',true),'Adicionar ao estoque',b=>{if(!Number.isInteger(Number(b.quantity))||Number(b.quantity)<1)return alert('Informe uma quantidade inteira maior que zero.');save('stockEntry',b)})
}
function saleForm(id=0){
 const available=products.filter(x=>Number(x.stock)>0)
 if(!available.length)return alert('Cadastre produtos e informe o estoque antes de registrar uma venda.')
 form('Registrar venda',field('product','Produto',available.map(x=>[x.id,x.name+' · '+money(x.price)+' · '+x.stock+' em estoque']),id||available[0].id)+field('quantity','Quantidade','number',1),'Confirmar venda',b=>{if(Number(b.quantity)<1)return alert('Informe uma quantidade válida.');save('sellProduct',b)})
}
function config(){
const week=['Domingo','Segunda','Terça','Quarta','Quinta','Sexta','Sábado']
const selected=String(cfg.days||'').split('')
const daysField='<div style="margin:0 0 16px"><div style="margin-bottom:9px">Dias de funcionamento</div><div style="display:flex;flex-wrap:wrap;gap:6px">'+week.map((name,i)=>'<label style="display:inline-flex;align-items:center;gap:8px;padding:10px 12px;border:1px solid #555;border-radius:10px;cursor:pointer"><input style="width:auto;margin:0" type="checkbox" name="day_'+i+'" value="'+i+'" '+(selected.includes(String(i))?'checked':'')+'>'+name+'</label>').join('')+'</div><small style="display:block;margin-top:7px;opacity:.75">Selecione um ou mais dias da semana.</small></div>'
const fields=daysField+Object.entries({open:'Abertura',close:'Fechamento',phone:'WhatsApp com DDI, somente números',address:'Endereço',points:'Pontos por atendimento',notice:'Antecedência para alterações (min)',logo:'Logo · URL HTTPS'}).map(([k,v])=>field(k,v,['open','close'].includes(k)?'time':['points','notice'].includes(k)?'number':'text',cfg[k],k==='logo')).join('')
form('Funcionamento',fields,'Salvar',b=>{
b.days=week.map((_,i)=>b['day_'+i]?String(i):'').join('')
week.forEach((_,i)=>delete b['day_'+i])
if(!b.days)return alert('Selecione pelo menos um dia de funcionamento.')
save('config',b)
})
}
function block(w=workerId,start='',minutes=''){if(admin&&!barbers.length)return alert('Cadastre um barbeiro ativo antes de bloquear horários.');form('Bloquear horário',(admin?field('barber','Profissional',options(barbers),w):'')+field('date','Data','date',day)+field('time','Início','time',start)+field('minutes','Minutos','number',minutes),'Bloquear',b=>save('block',b))}
function act(a,id){if(confirm(({pay:'Confirmar recebimento presencial de '+money(bookings.find(x=>x.id===id)?.price||0)+'?',cancel:'Cancelar esta reserva ou liberar o bloqueio?',delete:'Excluir os dados deste cliente?',done:'Concluir este atendimento?',removePhoto:'Excluir esta foto da galeria?'})[a]||'Confirmar operação?'))save(a,{id})}
const action=(t,a,id)=>btn(t,"act('"+a+"',"+id+")")
function dashboard(){if(location.hash)history.replaceState(null,"","/");
if(admin)return ownerPanel()
let done=bookings.filter(x=>x.status==='concluído'),paid=done.filter(x=>x.paid),sum=(xs,k)=>xs.reduce((s,x)=>s+x[k],0),counts={}
done.forEach(x=>counts[x.worker]=(counts[x.worker]||0)+1)
let report=period=>{let groups={};paid.forEach(x=>{let k=x.paid.slice(0,period);groups[k]=(groups[k]||0)+x.amount});return Object.keys(groups).sort().reverse().map(k=>k+' · '+money(groups[k])+'<meter value="'+groups[k]+'" max="'+Math.max(1,...Object.values(groups))+'"></meter>').join('')}
let html='<section><small>'+me.role+'</small><h2>'+esc(me.name)+'</h2>'+btn('Sair',"save('logout')")+(client||admin?btn('Agendar','book()'):'')+(!client?btn('Bloquear horário','block()'):'')
if(!client)html='<section><div class="row"><small>'+esc(me.name)+' · '+me.role+'</small>'+btn('Sair',"save('logout')")+'</div><div id="daily">'+daily()+'</div><details><summary>Financeiro e desempenho</summary>'
if(!client)html+='<article><h3>'+bookings.filter(x=>x.service&&x.status!=='cancelado').length+' agendamentos · '+done.length+' concluídos</h3>Comissões calculadas · '+money(sum(paid,'commission'))+(admin?'<p>'+users.filter(x=>x.active&&x.role==='cliente').length+' clientes ativos · Receita '+money(sum(paid,'amount'))+'</p>'+Object.entries(counts).map(([k,v])=>esc(k)+' · '+v+' atendimentos').join('<br>')+'<h3>Receita mensal</h3>'+report(7)+'<h3>Receita diária</h3>'+report(10)+btn('Imprimir relatório','print()'):'')+'</article>'
if(client)html+='<article><small>Cartão fidelidade</small><h2>'+sum(ledger,'points')+' pontos</h2>Favorito · '+esc(Object.keys(counts).sort((a,b)=>counts[b]-counts[a])[0]||'Ainda sem atendimentos')+'</article>'+cards(items.filter(x=>['VIP','Promoção','Cupom','Recompensa'].includes(x.kind)),x=>'<small>'+x.kind+'</small><h3>'+esc(x.name)+'</h3>'+esc(x.detail)+(x.kind==='Recompensa'?action('Resgatar · '+x.amount+' pts','redeem',x.id):x.kind==='VIP'?money(x.amount):''))
if(!client)html+='</details><details><summary>Todos os agendamentos e histórico</summary>'
for(let history of [false,true])html+='<h3>'+(history?'Histórico':'Agenda')+'</h3>'+cards(bookings.filter(x=>['cancelado','concluído'].includes(x.status)===history),x=>'<small>'+x.status+'</small><h3>'+esc(x.label)+'</h3>'+x.t.slice(0,16).replace('T',' ')+' – '+x.finish.slice(11,16)+'<p>'+esc(x.customer)+' · '+esc(x.worker)+' · '+money(x.price)+'</p>'+(x.paid?'Pago em '+x.paid.slice(0,10)+(!client?' · Comissão '+money(x.commission):''):'')+(history?admin&&!x.paid&&x.status==='concluído'?action('Registrar pagamento','pay',x.id):'':(client||admin||!x.service?action('Cancelar','cancel',x.id):'')+(x.service&&(client||admin)?btn('Remarcar','book('+[x.service,x.barber,x.id]+')'):'')+(!client&&x.service?action('Concluir','done',x.id):'')))
if(!client)html+='</details><details><summary>Galeria de cortes</summary>'+galleryView(true)+'</details>'
if(client||admin)html+='<h3>Extrato de pontos</h3>'+cards(ledger,x=>x.created.slice(0,10)+' · '+esc(x.label)+' · '+x.points+' pts '+(admin?esc(users.find(u=>u.id===x.uid)?.name):''))

main.innerHTML=html+'</section>';scrollTo(0,0)}

function galleryView(manage=false){
const pics=portfolio.map((p,i)=>({p,i})).filter(({p})=>!manage||p.editable)
return `<section id="galeria"><small>Portfólio Maciel</small><div class="row"><h2>Galeria <em>de cortes</em></h2>${admin||me?.role==='barbeiro'?'<button onclick="newPhoto()">＋ Adicionar foto</button>':''}</div>
${pics.length?'<div class="shots">'+pics.map(({p,i})=>`<div><button type="button" class="shot" onclick="expandPhoto(${i})"><img loading="lazy" alt="${esc(p.name)}" src="${esc(p.url)}"><span>${esc(p.name)}<br><small>${esc(p.worker)}</small></span></button>${manage?action('Excluir foto','removePhoto',p.id):''}</div>`).join('')+'</div>':'<p>'+(manage?'Tire uma foto ou escolha uma imagem do aparelho para publicar seu trabalho.':'Os próximos cortes da equipe vão aparecer aqui.')+'</p>'}</section>`
}
function expandPhoto(i){
const p=portfolio[i],n=portfolio.length
box.innerHTML=`<h3>${esc(p.name)}</h3><img class="fullshot" src="${esc(p.url)}" alt="${esc(p.name)}"><p>${esc(p.worker)}</p>${n>1?'<div class="row">'+btn('← Anterior','expandPhoto('+((i+n-1)%n)+')')+(i+1)+' / '+n+btn('Próxima →','expandPhoto('+((i+1)%n)+')')+'</div>':''}`
if(!modal.open)modal.showModal()
}
function newPhoto(){
let image='',seq=0
form('Novo corte',`<p>A foto e seu nome ficarão visíveis na galeria pública.</p>
<button type="button" onclick="this.nextElementSibling.click()">Tirar foto</button><input type="file" hidden accept="image/*" capture="environment">
<button class="line" type="button" onclick="this.nextElementSibling.click()">Escolher do aparelho</button><input type="file" hidden accept="image/*">
<p role="status"></p><img hidden class="fullshot" alt="Prévia da foto">
<label>Nome do corte<input required maxlength="80" name="title" placeholder="Ex. Degradê baixo"></label>
<label class="consent"><input required type="checkbox" name="consent">Tenho autorização de quem aparece na foto para publicá-la.</label>`, 'Publicar na galeria', b=>{if(image)return save('photo',{image,title:b.title,consent:b.consent==='on'})})
const submit=box.querySelector('form button:last-child'),preview=box.querySelector('img'),status=box.querySelector('[role=status]')
submit.disabled=true
box.querySelectorAll('input[type=file]').forEach(el=>el.onchange=async()=>{
const file=el.files[0];if(!file)return
const current=++seq
submit.disabled=true;preview.hidden=true;image='';status.textContent='Preparando a foto…'
let source
try{
source=await createImageBitmap(file)
if(current!==seq)return
const canvas=document.createElement('canvas'),ratio=Math.min(1,1280/Math.max(source.width,source.height))
canvas.width=Math.max(1,Math.round(source.width*ratio));canvas.height=Math.max(1,Math.round(source.height*ratio))
canvas.getContext('2d').drawImage(source,0,0,canvas.width,canvas.height)
let url=canvas.toDataURL('image/jpeg',.9)
if(url.length>1900000)url=canvas.toDataURL('image/jpeg',.7)
if(url.length>1900000)throw Error()
preview.src=url;image=url.split(',')[1];preview.hidden=false;submit.disabled=false;status.textContent='Confira o enquadramento antes de publicar.'
}catch{if(current===seq)status.textContent='Não foi possível abrir a foto. Tente uma imagem JPG ou PNG.'}
finally{source?.close();el.value=''}
})
}

const localClock=()=>new Date(Date.now()-4*3600000).toISOString()
let day=localClock().slice(0,10),workerId=0
function moveDay(n){let d=new Date(day+'T12:00Z');d.setUTCDate(d.getUTCDate()+n);return d.toISOString().slice(0,10)}
function changeDay(value,worker=workerId){
 if(/^\d{4}-\d\d-\d\d$/.test(value))day=value
 workerId=Number(worker)
 document.getElementById('daily').innerHTML=daily()
}
function contactLink(x){
 return admin&&x.phone?'<br><a href="tel:+55'+esc(x.phone)+'">'+esc(x.phone)+'</a>':''
}
function daily(){
 const now=localClock(),date=new Date(day+'T12:00Z'),end=moveDay(1)+'T00:00'
 const working=cfg.open&&cfg.days.includes(String(date.getUTCDay()))
 const team=admin?[...barbers]:[{name:me.name,id:me.id}]
 const rows=bookings.filter(x=>x.t<end&&x.finish>day+'T00:00:00'&&x.status!=='cancelado')
 if(admin)for(const x of rows)if(!team.some(p=>p.id===x.barber))team.push({id:x.barber,name:x.worker,inactive:true})
 if(!admin||!team.some(p=>p.id===workerId))workerId=0
 const visible=rows.filter(x=>!workerId||x.barber===workerId)
 const count=status=>visible.filter(x=>x.status===status).length
 const next=visible.find(x=>x.status==='reservado'&&x.t>=now)
 const services=items.filter(x=>x.active&&x.kind==='Serviço')
 let html=`<div class="row"><h2>Agenda do dia</h2><div>${btn('Atualizar','load(true)')}${admin?'<button onclick="book(0,workerId)">+ Agendar</button>':''}${btn('Bloquear horário','block()')}</div></div>
 <div class="daynav">${btn('‹ Anterior','changeDay(moveDay(-1))')}${btn('Hoje','changeDay(localClock().slice(0,10))')}${btn('Próximo ›','changeDay(moveDay(1))')}<input aria-label="Data da agenda" type="date" value="${day}" onchange="changeDay(this.value)">${admin?'<select aria-label="Filtrar profissional" onchange="changeDay(day,this.value)"><option value="0">Todos os barbeiros</option>'+team.map(p=>'<option value="'+p.id+'" '+(workerId===p.id?'selected':'')+'>'+esc(p.name)+'</option>').join('')+'</select>':''}</div>
 <h3>${date.toLocaleDateString('pt-BR',{dateStyle:'full',timeZone:'UTC'})}</h3>
 <div class="metrics">${metric('Reservados',count('reservado'))}${metric('Concluídos',count('concluído'))}${metric('Bloqueios',count('bloqueado'))}${admin?metric('Valor dos serviços',money(total(visible.filter(x=>x.service),'price'))):''}</div>
 ${next?'<article><small>Próximo cliente</small><h3>'+next.t.slice(11,16)+' · '+esc(next.customer)+'</h3>'+esc(next.label)+' com '+esc(next.worker)+'</article>':''}`
 if(admin&&(!cfg.open||!barbers.length||!services.length))html+='<article><h3>Prepare a agenda</h3>'+(!cfg.open?btn('Definir funcionamento','config()'):'')+(!barbers.length?btn('Cadastrar barbeiro',"edit('person',0,'barbeiro')"):'')+(!services.length?btn('Cadastrar serviço',"edit('item')"):'')+'</article>'
 if(!working)html+='<p>Sem expediente configurado para este dia.</p>'
 const hm=t=>t.slice(11,16)
 for(const p of team.filter(p=>!workerId||workerId===p.id)){
 let events=rows.filter(x=>x.barber===p.id),cursor=day+'T'+cfg.open+':00',close=day+'T'+cfg.close+':00'
 while(working&&cursor<=now&&cursor<close)cursor=new Date(Date.parse(cursor+'Z')+900000).toISOString().slice(0,19)
 function gap(until){
 if(!working||p.inactive)return ''
 const limit=until<close?until:close
 if(cursor>=limit)return ''
 const mins=(Date.parse(limit+'Z')-Date.parse(cursor+'Z'))/60000
 const service=services.find(s=>s.minutes<=mins)
 return '<div class="slot free"><b>'+hm(cursor)+' – '+hm(limit)+'</b><span>Livre · '+mins+' min</span><div>'+(admin&&service?btn('Agendar',"book("+service.id+","+p.id+",0,'"+hm(cursor)+"')"):'')+btn('Bloquear',"block("+p.id+",'"+hm(cursor)+"',"+mins+")")+'</div></div>'
 }
 html+='<article><h3>'+esc(p.name)+'</h3>'
 let line=''
 for(const x of events){
 line+=gap(x.t)
 while(working&&cursor<x.finish&&cursor<close)cursor=new Date(Date.parse(cursor+'Z')+900000).toISOString().slice(0,19)
 let controls=''
 if(x.status==='bloqueado')controls=action('Desbloquear','cancel',x.id)
 if(x.status==='reservado')controls=(admin?btn('Remarcar','book('+[x.service,x.barber,x.id]+')')+action('Cancelar','cancel',x.id):'')+(x.t<=now?action('Concluir','done',x.id):'')
 if(x.status==='concluído'&&admin&&!x.paid)controls=action('Registrar pagamento','pay',x.id)
 line+='<div class="slot"><b>'+(x.t<day?'00:00':hm(x.t))+' – '+(x.finish>=end?'24:00':hm(x.finish))+'</b><span>'+esc(x.customer||'Bloqueado')+contactLink(x)+'<br><em>'+esc(x.label)+' · '+x.status+'</em></span><div>'+controls+'</div></div>'
 }
 line+=gap(close)
 html+=(line||'<p>Nenhum horário restante neste dia.</p>')+'</article>'
 }
 return html
}

let panelPage=0,financeMonth=localClock().slice(0,7)
const sections=['Agenda','Agendamentos','Clientes','Barbeiros','Serviços','Financeiro','Fidelidade','Galeria','Configurações','Produtos e vendas','Reservas de produtos']
const total=(xs,key)=>xs.reduce((n,x)=>n+Number(x[key]||0),0)
const metric=(label,value)=>'<div><span>'+esc(label)+'</span><strong>'+esc(value)+'</strong></div>'
const brDate=t=>t.slice(0,10).split('-').reverse().join('/')
function filterList(){
 const text=document.querySelector('#find').value.toLocaleLowerCase().trim()
 const status=document.querySelector('#stateFilter')?.value||''
 let n=0
 for(const row of document.querySelectorAll('#results article')){
 row.hidden=!row.textContent.toLocaleLowerCase().includes(text)||!row.textContent.includes(status)
 if(!row.hidden)n++
 }
 document.querySelector('#matches').textContent=n+' resultado'+(n===1?'':'s')
}
function searchable(list,render,hint,states=[]){
 return '<div class="search"><input id="find" type="search" aria-label="'+hint+'" placeholder="'+hint+'" oninput="filterList()">'+(states.length?'<select id="stateFilter" aria-label="Situação" onchange="filterList()"><option value="">Todas as situações</option>'+states.map(s=>'<option>'+s+'</option>').join('')+'</select>':'')+'</div><p id="matches" aria-live="polite"></p><div id="results">'+cards(list,render)+'</div>'
}
function peoplePage(role){
 const barber=role==='barbeiro',list=users.filter(x=>x.role===role)
 if(!barber)return btn('＋ Novo cliente',"edit('person',0,'cliente')")+searchable(list,x=>{
 const done=bookings.filter(b=>b.client===x.id&&b.status==='concluído')
 return '<small>'+(x.active?'● Ativo':'○ Inativo')+'</small><h3>'+esc(x.name)+'</h3><p>'+done.length+' atendimentos · '+total(ledger.filter(l=>l.uid===x.id),'points')+' pontos</p><div class="row">'+btn('Editar',"edit('person',"+x.id+")")+(x.active?'<button class="line" onclick="confirmClientStatus('+x.id+',false)">Desativar</button>':'<button class="line" onclick="confirmClientStatus('+x.id+',true)">Ativar</button>')+'<button class="line" onclick="confirmClientDelete('+x.id+')">Excluir</button></div>'
 },'Buscar cliente pelo nome',['Ativo','Inativo'])
 return '<div class="row"><p>Gerencie perfis, agenda e desempenho da equipe.</p>'+btn('＋ Novo barbeiro',"edit('person',0,'barbeiro')")+'</div>'+searchable(list,x=>{
 const history=bookings.filter(b=>b.barber===x.id&&b.status==='concluído'),appointments=bookings.filter(b=>b.barber===x.id&&b.status!=='cancelado'),paid=appointments.filter(b=>b.paid)
 const avatar=x.photo_url&&/^https:\/\//.test(x.photo_url)?'<img src="'+esc(x.photo_url)+'" alt="Foto de '+esc(x.name)+'" style="width:76px;height:76px;object-fit:cover;border-radius:50%;border:2px solid #dfb873">':'<div style="width:76px;height:76px;border-radius:50%;border:1px solid #dfb873;display:grid;place-items:center;color:#dfb873;font:26px Georgia">'+esc(x.name.split(/\s+/).slice(0,2).map(n=>n[0]||'').join('').toUpperCase())+'</div>'
 return '<div style="display:flex;align-items:center;gap:14px;margin-bottom:14px">'+avatar+'<div><small>'+(x.active?'● Ativo':'○ Inativo')+'</small><h3 style="margin:4px 0">'+esc(x.name)+'</h3><span>'+Number(x.rate||0)+'% de comissão</span></div></div><div class="metrics">'+metric('Atendimentos',history.length)+metric('Agendamentos',appointments.filter(b=>b.status==='reservado').length)+metric('Comissões pagas',money(total(paid,'commission')))+'</div>'+(x.phone?'<p>Telefone: '+esc(x.phone)+'</p>':'')+(x.whatsapp?'<p>WhatsApp: <a target="_blank" rel="noopener" href="https://wa.me/'+esc(x.whatsapp.replace(/\D/g,''))+'">'+esc(x.whatsapp)+'</a></p>':'')+(x.specialties?'<p>Especialidades: '+esc(x.specialties)+'</p>':'')+'<div class="row">'+btn('Editar cadastro',"edit('person',"+x.id+")")+btn('Ver agenda',"workerId="+x.id+";ownerPanel(0)")+btn('Histórico',"barberView("+x.id+",'history')")+btn('Financeiro',"barberView("+x.id+",'finance')")+(x.active?'<button class="line" onclick="confirmDeactivateBarber('+x.id+')">Desativar</button>':'<button class="line" onclick="confirmActivateBarber('+x.id+')">Ativar</button>')+'<button class="line" onclick="confirmDeleteBarber('+x.id+')">Excluir definitivamente</button></div>'
 },'Pesquisar barbeiro pelo nome',['Ativo','Inativo'])
}

function confirmClientStatus(id,activate){
 const x=users.find(p=>p.id===id&&p.role==='cliente');if(!x)return
 box.innerHTML='<h3>'+(activate?'Ativar':'Desativar')+' cliente?</h3><p>'+(activate?'Deseja reativar':'Deseja desativar')+' <strong>'+esc(x.name)+'</strong>?</p><div class="row"><button type="button" class="line" onclick="modal.close()">Cancelar</button><button type="button" onclick="save('+(activate?"'activateClient'":"'deactivateClient'")+',{id:'+id+'})">'+(activate?'Ativar':'Desativar')+'</button></div>';modal.showModal()
}
function confirmClientDelete(id){
 const x=users.find(p=>p.id===id&&p.role==='cliente');if(!x)return
 box.innerHTML='<h3>Excluir cliente?</h3><p>Deseja excluir <strong>'+esc(x.name)+'</strong> definitivamente?</p><p>A exclusão só será feita se não houver agendamentos ou pontos vinculados. Caso haja histórico, desative o cliente para preservá-lo.</p><div class="row"><button type="button" class="line" onclick="modal.close()">Cancelar</button><button type="button" onclick="save(\'deleteClient\',{id:'+id+'})">Excluir cliente</button></div>';modal.showModal()
}

function confirmDeactivateBarber(id){
 const barber=users.find(x=>x.id===id&&x.role==='barbeiro');if(!barber)return
 box.innerHTML=`<h3>Desativar barbeiro?</h3><p><strong>${esc(barber.name)}</strong> deixará de receber novos agendamentos. O cadastro e todo o histórico serão mantidos.</p><div class="row"><button type="button" class="line" onclick="modal.close()">Cancelar</button><button type="button" onclick="save('deactivateBarber',{id:${id}})">Desativar</button></div>`;modal.showModal()
}
function confirmActivateBarber(id){
 const barber=users.find(x=>x.id===id&&x.role==='barbeiro');if(!barber)return
 box.innerHTML=`<h3>Ativar barbeiro?</h3><p>Deseja reativar <strong>${esc(barber.name)}</strong> para novos agendamentos?</p><div class="row"><button type="button" class="line" onclick="modal.close()">Cancelar</button><button type="button" onclick="save('activateBarber',{id:${id}})">Ativar</button></div>`;modal.showModal()
}
function confirmDeleteBarber(id){
 const barber=users.find(x=>x.id===id&&x.role==='barbeiro');if(!barber)return
 box.innerHTML=`<h3>Excluir definitivamente?</h3><p>Deseja realmente excluir <strong>${esc(barber.name)}</strong>?</p><p>Esta ação remove o cadastro permanentemente. Só será permitida se não houver agendamentos, atendimentos, comissões ou fotos vinculadas. Se houver histórico, use Desativar para preservá-lo.</p><div class="row"><button type="button" class="line" onclick="modal.close()">Cancelar</button><button type="button" onclick="save('deleteBarber',{id:${id}})">Excluir definitivamente</button></div>`;modal.showModal()
}
function barberView(id,tab){
 const barber=users.find(x=>x.id===id&&x.role==='barbeiro');if(!barber)return ownerPanel(3)
 const rows=bookings.filter(x=>x.barber===id).sort((x,y)=>y.t.localeCompare(x.t)),paid=rows.filter(x=>x.paid),pending=rows.filter(x=>x.status==='concluído'&&!x.paid),done=rows.filter(x=>x.status==='concluído')
 let html='<div class="row"><h2>'+esc(barber.name)+'</h2>'+btn('← Voltar aos barbeiros','ownerPanel(3)')+'</div><p>'+(barber.active?'Ativo':'Inativo')+' · '+Number(barber.rate||0)+'% de comissão</p><div class="row">'+btn('Histórico',"barberView("+id+",'history')")+btn('Financeiro e comissões',"barberView("+id+",'finance')")+btn('Agenda',"workerId="+id+";ownerPanel(0)")+'</div>'
 if(tab==='finance')html+='<div class="metrics">'+metric('Atendimentos concluídos',done.length)+metric('Receita recebida',money(total(paid,'amount')))+metric('Comissões pagas',money(total(paid,'commission')))+metric('A receber',money(total(pending,'price')*Number(barber.rate||0)/100))+'</div><h3>Comissões registradas</h3>'+cards(paid,x=>brDate(x.paid)+' · '+esc(x.label)+'<p>'+money(x.amount)+' · Comissão '+money(x.commission)+'</p>')+'<h3>Concluídos aguardando pagamento</h3>'+cards(pending,x=>brDate(x.t)+' · '+esc(x.label)+'<p>'+money(x.price)+' · Comissão estimada '+money(Math.round(x.price*Number(barber.rate||0)/100))+'</p>')
 else html+='<h3>Histórico de atendimentos e agendamentos</h3>'+cards(rows,x=>'<small>'+esc(x.status)+'</small><h3>'+brDate(x.t)+' · '+x.t.slice(11,16)+'</h3>'+esc(x.customer)+'<p>'+esc(x.label)+' · '+money(x.price)+'</p>'+(x.paid?'Pago em '+brDate(x.paid)+' · Comissão '+money(x.commission):''))
 main.innerHTML='<div class="office"><aside><small>Proprietário</small><h3>'+esc(me.name)+'</h3>'+sections.map((name,i)=>'<button onclick="ownerPanel('+i+')">'+name+'</button>').join('')+'</aside><section class="workspace">'+html+'</section></div>';scrollTo(0,0)
}
function finance(){
 const paid=bookings.filter(x=>x.paid&&x.paid.startsWith(financeMonth)),pending=bookings.filter(x=>!x.paid&&x.status==='concluído'&&x.t.startsWith(financeMonth))
 const revenue=total(paid,'amount'),comm=total(paid,'commission')
 const days=new Map()
 for(const x of paid){const k=x.paid.slice(0,10);days.set(k,(days.get(k)||0)+x.amount)}
 return `<div class="row"><label>Mês de referência<input type="month" value="${financeMonth}" onchange="if(this.value){financeMonth=this.value;ownerPanel(5)}"></label>${btn('Imprimir relatório','print()')}</div>
 <div class="metrics">${metric('Recebido',money(revenue))}${metric('Comissões',money(comm))}${metric('Após comissões',money(revenue-comm))}${metric('A receber',money(total(pending,'price')))}</div>
 <details><summary>Receita por mês</summary>${[...new Set(bookings.filter(x=>x.paid).map(x=>x.paid.slice(0,7)))].sort().reverse().map(m=>'<p>'+m.split('-').reverse().join('/')+' · '+money(total(bookings.filter(x=>x.paid?.startsWith(m)),'amount'))+'</p>').join('')||'<p>Sem pagamentos registrados.</p>'}</details><h3>Recebimentos por dia</h3>${[...days.keys()].sort().map(d=>brDate(d)+' · '+money(days.get(d))+'<meter max="'+Math.max(1,...days.values())+'" value="'+days.get(d)+'"></meter>').join('')||'<p>Sem pagamentos no mês.</p>'}
 <h3>Por profissional</h3>${cards([...new Set(paid.map(x=>x.barber))],id=>{let xs=paid.filter(x=>x.barber===id);return '<b>'+esc(xs[0].worker)+'</b><p>'+xs.length+' vendas · '+money(total(xs,'amount'))+'</p>Comissão '+money(total(xs,'commission'))})}
 <h3>Atendimentos a receber</h3>${cards(pending,x=>esc(x.customer)+' · '+brDate(x.t)+'<p>'+esc(x.label)+' · '+money(x.price)+'</p>'+action('Registrar pagamento','pay',x.id))}
 <h3>Pagamentos registrados</h3>${cards(paid.sort((a,b)=>b.paid.localeCompare(a.paid)),x=>brDate(x.paid)+' · '+esc(x.customer)+'<p>'+esc(x.label)+' · '+esc(x.worker)+'</p><b>'+money(x.amount)+'</b>')}`
}
async function updateProductReservation(id,status){
 let note=''
 if(status==='recusada'){
  note=prompt('Motivo da recusa (opcional):')||''
  if(!confirm('Confirma recusar a reserva #'+id+'?'))return
 }else if(!confirm('Confirmar a reserva #'+id+'? O estoque será atualizado.'))return
 try{await api('updateProductReservation',{id,status,note});await refreshProductReservations();alert(status==='confirmada'?'Reserva confirmada! Estoque atualizado.':'Reserva recusada.')}
 catch(e){}
}
async function refreshProductReservations(){try{const d=await api('read');productReservations=d.productReservations||[];products=d.products||products;sales=d.sales||sales;ownerPanel(panelPage===9?9:10)}catch(e){alert('Não foi possível carregar as reservas: '+e.message)}}
function ownerPanel(page=panelPage){
 if(!admin||me?.role!=='dono')return
 panelPage=page
 const title=sections[page]
 let content=page?'<h2>'+title+'</h2>':''
 if(page===0)content='<div id="daily">'+daily()+'</div>'
 if(page===1)content+=btn('Novo agendamento','book()')+searchable([...bookings].reverse(),x=>'<small>'+esc(x.status)+'</small><h3>'+esc(x.customer||'Bloqueio')+contactLink(x)+'</h3><b>'+brDate(x.t)+' · '+x.t.slice(11,16)+'</b><p>'+esc(x.worker)+' · '+esc(x.label)+'</p>'+btn('Ver dia',"day='"+x.t.slice(0,10)+"';workerId="+x.barber+";ownerPanel(0)"),'Buscar cliente, telefone, data ou serviço',['reservado','bloqueado','concluído','cancelado'])
 if(page===2||page===3)content+=peoplePage(page===2?'cliente':'barbeiro')
 if(page===4||page===6){
 const service=page===4
 content+=btn(service?'Novo serviço':'Novo benefício',"edit('item',0,'cliente',{kind:'"+(service?'Serviço':'Recompensa')+"'})")
 if(service){
 const templates=catalog.map((x,i)=>items.some(y=>y.name===x.name)?'':btn('+ '+x.name,"edit('item',0,'cliente',catalog["+i+"])")).join('')
 if(templates)content+='<article><small>Catálogo inicial</small><p>Confira o preço e informe a duração para ativar cada serviço.</p>'+templates+'</article>'
 }
 content+=cards(items.filter(x=>service?x.kind==='Serviço':['Cupom','Promoção','VIP','Recompensa'].includes(x.kind)),x=>'<small>'+esc(x.kind)+(x.active?'':' · Inativo')+'</small><h3>'+esc(x.name)+'</h3><p>'+(service?x.minutes+' min · ':'')+(x.kind==='Recompensa'?x.amount+' pontos':money(x.amount))+'</p>'+btn('Editar',"edit('item',"+x.id+")"))
 if(!service)content+=btn('Configurar pontos','config()')+'<h3>Extrato de pontos</h3>'+cards([...ledger].reverse(),x=>brDate(x.created)+' · '+esc(users.find(u=>u.id===x.uid)?.name)+'<p>'+esc(x.label)+' · '+x.points+' pts</p>')
 }
 if(page===9){
  const low=products.filter(x=>Number(x.stock)<=5&&x.active!==false)
  const stockValue=products.reduce((n,x)=>n+Number(x.price||0)*Number(x.stock||0),0)
  const sold=sales.reduce((n,x)=>n+Number(x.total||0),0)
  const units=products.reduce((n,x)=>n+Number(x.stock||0),0)
  const productCards=cards(products,x=>{
   const photo=x.image_url
    ? '<img loading="lazy" alt="Foto de '+esc(x.name)+'" src="'+esc(x.image_url)+'" style="width:100%;max-height:160px;object-fit:contain;border-radius:10px;margin-bottom:10px">'
    : '<div style="height:90px;display:grid;place-items:center;background:#201c16;border-radius:10px;margin-bottom:10px">Sem foto</div>'
   return photo+'<small>'+(x.active===false?'Inativo':'Ativo')+'</small><h3>'+esc(x.name)+'</h3><p><b>'+money(x.price)+'</b> · '+Number(x.stock)+' em estoque</p><div class="row">'+btn('Editar','productForm('+x.id+')')+btn('Entrada','stockEntryForm('+x.id+')')+(Number(x.stock)>0?btn('Vender','saleForm('+x.id+')'):'')+'</div>'
  })
  const salesCards=cards(sales,x=>'<b>'+esc(x.product_name)+'</b><p>'+x.quantity+' × '+money(x.unit_price)+' = <strong>'+money(x.total)+'</strong></p><small>'+new Date(x.created_at).toLocaleString('pt-BR')+'</small>')
  const pendingReservations=productReservations.filter(x=>x.status==='solicitada').length
  content+='<div class="row"><button onclick="productForm()">＋ Cadastrar produto</button><button class="line" onclick="saleForm()">Registrar venda</button><button class="line" onclick="stockEntryForm()">＋ Entrada de mercadoria</button><button class="line" onclick="refreshProductReservations()">Atualizar reservas</button></div>'
   +'<div class="metrics">'+metric('Produtos cadastrados',products.length)+metric('Unidades em estoque',units)+metric('Valor em estoque',money(stockValue))+metric('Total vendido',money(sold))+metric('Reservas aguardando',pendingReservations)+'</div>'
   +'<article><h3>Estoque baixo</h3>'+(low.length?low.map(x=>'<p>'+esc(x.name)+' · '+Number(x.stock)+' unidade(s) '+btn('Repor estoque','stockEntryForm('+x.id+')')+'</p>').join(''):'<p>Todos os produtos ativos têm mais de 5 unidades.</p>')+'</article>'
   +'<h3>Produtos cadastrados</h3>'+productCards
   +'<h3>Histórico de vendas</h3>'+salesCards
   +'<h3>Reservas de produtos</h3>'+cards(productReservations,x=>'<small>'+esc(x.status==='solicitada'?'Aguardando confirmação':x.status)+'</small><h3>'+esc(x.product_name)+'</h3><p>Cliente: '+esc(x.customer)+' · Quantidade: '+x.quantity+'</p><p>Valor: '+money(x.unit_price*x.quantity)+'</p><small>'+new Date(x.created_at).toLocaleString('pt-BR')+'</small>')
  }
 if(page===10){
  const pending=productReservations.filter(x=>x.status==='solicitada')
  content+='<div class="row"><p>'+pending.length+' reserva(s) aguardando confirmação.</p><button class="line" onclick="refreshProductReservations()">Atualizar reservas</button></div>'
   +cards(productReservations.filter(x=>x.status!=='recusada'),x=>'<small>'+esc(x.status==='solicitada'?'Aguardando confirmação':x.status==='confirmada'?'Confirmada':'Recusada')+' · Pedido #'+x.id+'</small><h3>'+esc(x.product_name)+'</h3><p><strong>Cliente: '+esc(x.customer||'Nome não identificado')+'</strong></p><p>Quantidade: '+Number(x.quantity)+' · Valor: '+money(x.unit_price*x.quantity)+'</p>'+(x.phone?'<p>Contato: '+esc(x.phone)+'</p>':'')+(x.decision_note?'<p>Observação: '+esc(x.decision_note)+'</p>':'')+'<small>'+new Date(x.created_at).toLocaleString('pt-BR')+'</small>'+(x.status==='solicitada'?'<div class="row">'+btn('Confirmar reserva',"updateProductReservation("+x.id+",\'confirmada\')")+btn('Recusar reserva',"updateProductReservation("+x.id+",\'recusada\')")+'</div>':'') )
 }
 if(page===5)content+=finance()
 if(page===7)content=galleryView(true)
 if(page===8)content+='<article><small>Funcionamento</small><h3>'+esc(cfg.open?cfg.open+' – '+cfg.close:'Defina os horários')+'</h3><p>'+esc(cfg.address)+' '+esc(cfg.phone)+'</p>'+btn('Editar funcionamento e contato','config()')+'</article><h3>Conteúdo do site</h3>'+btn('Adicionar avaliação',"edit('item',0,'cliente',{kind:'Avaliação'})")+cards(items.filter(x=>['Galeria','Avaliação'].includes(x.kind)),x=>esc(x.name)+btn('Editar',"edit('item',"+x.id+")"))
 main.innerHTML=`<div class="office"><aside><small>Proprietário</small><h3>${esc(me.name)}</h3><div>${sections.map((name,i)=>'<button class="'+(i===page?'chosen':'')+'" onclick="ownerPanel('+i+')">'+name+'</button>').join('')}</div>${btn('Sair',"save('logout')")}</aside><section class="workspace">${content}</section></div>`
 if(page===3)filterList()
 scrollTo(0,0)
}

load()



