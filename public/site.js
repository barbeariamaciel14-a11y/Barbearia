const main=document.querySelector('main'),modal=document.querySelector('dialog'),esc=x=>String(x??'').replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('"','&quot;').replaceAll('>','&gt;'),money=n=>(n/100).toLocaleString('pt-BR',{style:'currency',currency:'BRL'}),img=x=>/^https:\/\//.test(x)?'<img referrerpolicy="no-referrer" alt="Barbearia Maciel" src="'+esc(x)+'">':''
const catalog=[{"name":"Corte tradicional","detail":"Corte na tesoura ou máquina com acabamento.","amount":3500,"kind":"Serviço"},{"name":"Corte + barba","detail":"Combo completo para renovar o visual.","amount":6000,"kind":"Serviço"},{"name":"Barba","detail":"Modelagem e acabamento.","amount":3000,"kind":"Serviço"},{"name":"Sobrancelha","detail":"Limpeza e alinhamento.","amount":1500,"kind":"Serviço"},{"name":"Pezinho","detail":"Contorno e acabamento.","amount":1200,"kind":"Serviço"},{"name":"Corte infantil","detail":"Corte para os pequenos.","amount":3000,"kind":"Serviço"}]
let portfolio=[];let me,cfg,items,barbers,users,bookings,ledger,admin,client,pending
const btn=(title,fn)=>'<button type="button" class=line onclick="'+fn+'">'+esc(title)+'</button>',cards=(arr,f)=>'<div class=grid>'+ (arr.length?arr.map(x=>'<article>'+f(x)+'</article>').join(''):'<p>Nenhum registro disponível.</p>')+'</div>'
async function api(action,data={}){
document.body.classList.add('loading')
try{let r=await fetch('/api',{method:'POST',headers:{'Content-Type':'application/json','X-Maciel':'1'},body:JSON.stringify({...data,action})}),v=await r.json();if(v.error)throw Error(v.error);return v}
catch(e){alert(e.message);throw e}finally{document.body.classList.remove('loading')}}
async function load(panel=false){
let d=await api('read');me=d.me;cfg=d.cfg;[items,barbers,users,bookings,ledger]=['items','barbers','users','bookings','ledger'].map(k=>d[k]||[])
admin=me?.role==='dono';client=me?.role==='cliente'
access.textContent=me?'Meu painel':'Minha conta'
if(img(cfg.logo))brand.innerHTML=img(cfg.logo)
portfolio=[...(d.photos||[]).map(p=>({...p,url:'/api?photo='+p.id})),...items.filter(x=>x.active&&x.kind==='Galeria'&&img(x.detail)).map(x=>({...x,url:x.detail,worker:'Barbearia Maciel'}))]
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
<section id="equipe"><div class="about">${brand.innerHTML}<div><small>A barbearia</small><h2>Barbearia Maciel</h2><p>Desde 2021, cada corte começa com uma conversa. A gente ouve o que você quer, combina o comprimento e cuida dos detalhes, do contorno da barba ao acabamento na nuca.</p>${barbers.length?cards(barbers,x=>'<h3>'+esc(x.name)+'</h3>'+btn('Ver agenda','book(0,'+x.id+')')):''}</div></div></section>
${galleryView()}
${reviews.length?'<section><h2>Avaliações</h2>'+cards(reviews,x=>esc(x.detail)+'<p>'+esc(x.name)+'</p>')+'</section>':''}
<footer id="contato"><small>Atendimento</small><h2>Seu próximo corte</h2>${cfg.phone?'<p>'+esc(cfg.address)+'<br>'+esc(cfg.open)+' – '+esc(cfg.close)+' · '+[...cfg.days].map(n=>['Dom','Seg','Ter','Qua','Qui','Sex','Sáb'][n]).join(', ')+'</p><a class=btn href="https://wa.me/'+cfg.phone+'">WhatsApp　↗</a>':'<p>Reservas online em breve.</p>'}<button class="line" onclick="account()">Minha conta</button><p>© ${new Date().getFullYear()} Barbearia Maciel</p></footer>`

if(location.hash)document.getElementById(location.hash.slice(1))?.scrollIntoView()
}
const field=(k,title,t='text',v='',optional=false)=>'<label>'+title+(Array.isArray(t)?'<select name="'+k+'" required>'+t.map(o=>{let [i,n]=Array.isArray(o)?o:[o,o];return '<option value="'+esc(i)+'" '+(i==v?'selected':'')+'>'+esc(n)+'</option>'}).join('')+'</select>':'<input '+(optional?'':'required')+' type="'+t+'" name="'+k+'" value="'+esc(v)+'">')+'</label>'
function form(title,fields,submit,fn,extra=''){
box.innerHTML='<h3>'+title+'</h3><form>'+fields+'<button>'+submit+'</button></form>'+extra
box.querySelector('form').onsubmit=e=>{e.preventDefault();fn(Object.fromEntries(new FormData(e.target)))}
modal.showModal()}
async function save(a,b={}){
let r=await api(a,b);if((a==='book'||a==='block')&&!client){day=b.date;workerId=Number(b.barber)||0}modal.close()
if(r.code)prompt('Guarde o código privado de recuperação. Ele só aparece uma vez.',r.code)
else if(!['login','logout'].includes(a))alert('Operação concluída.')
await load(true)
if(pending&&client){let p=pending;pending=null;book(...p)}
}
function account(){if(me)dashboard();else auth()}
function cpfField(){
return '<label>CPF<input inputmode="numeric" name="cpf" autocomplete="username" required maxlength="14" placeholder="000.000.000-00" oninput="formatCpf(this)"></label>'
}
function formatCpf(input){
const n=input.value.replace(/\D/g,'').slice(0,11)
input.value=n.slice(0,3)+(n.length>3?'.'+n.slice(3,6):'')+(n.length>6?'.'+n.slice(6,9):'')+(n.length>9?'-'+n.slice(9):'')
}
function auth(a='login'){
let title={login:'Entrar',register:'Criar conta',reset:'Redefinir senha'}
form(title[a],(a==='register'?field('name','Nome completo'):'')+cpfField()+(a==='reset'?field('code','Código de recuperação'):'')+field('pass','Senha','password'),title[a],b=>save(a,b),Object.keys(title).filter(k=>k!==a).map(k=>btn(title[k],"auth('"+k+"')")).join(''))}
const options=xs=>xs.map(x=>[x.id,x.name])
function book(s=0,w=0,id=0,preferred=''){
if(!cfg.open||!barbers.length||!items.some(x=>x.active&&x.kind==='Serviço')){form('Agenda em preparação','<p>As reservas online ainda não abriram. Consulte os serviços e valores disponíveis.</p>','Ver serviços',()=>{modal.close();location.href='/#servicos'},cfg.phone?'<a class=btn href="https://wa.me/'+cfg.phone+'">Falar no WhatsApp</a>':'');return}if(!me){pending=[s,w,id];return auth()}
if(!client&&!admin)return dashboard()
let services=items.filter(x=>x.kind==='Serviço'&&x.active)
if(!services.length||!barbers.length||!cfg.open)return alert('Agenda ainda não aberta. Consulte a barbearia.')
form('Agendar horário',field('service','Serviço',services.map(x=>[x.id,x.name+' · '+money(x.amount)+' · '+x.minutes+' min']),s)+field('barber','Barbeiro',options(barbers),w)+(admin?field('client','Cliente',options(users.filter(x=>x.active&&x.role==='cliente')),bookings.find(x=>x.id===id)?.client):'')+field('date','Data','date',admin?day:''),'Consultar horários',async b=>{
let {times}=await api('slots',{...b,id});if(!times.length)return alert('Sem vagas. Escolha outra data.')
form('Pagamento presencial','<p>'+esc(services.find(x=>x.id==b.service).name)+' · '+esc(barbers.find(x=>x.id==b.barber).name)+' · '+b.date+'</p>'+field('time','Horário de Manaus',times,preferred),'Confirmar reserva',x=>save('book',{...b,...x,id}),btn('Voltar','book('+[s,w,id]+')'))})}
function edit(type,id=0,role='cliente',preset){
let x=(type==='item'?items:users).find(x=>x.id===id)||preset||{},f=(k,l,t='text',v=x[k],o=false)=>field(k,l,t,v,o)
let fields=type==='item'?f('kind','Categoria',['Serviço','Recompensa','VIP','Cupom','Promoção','Galeria','Avaliação'])+f('name','Nome ou título')+f('detail','Descrição ou URL HTTPS da foto','text',x.detail,true)+f('amount','Preço em centavos ou custo em pontos','number',x.amount||0)+f('minutes','Duração em minutos','number',x.minutes||0):f('name','Nome completo')+(id?'':cpfField())+f('rate','Comissão (%)','number',x.rate||0)+(id?'':f('pass','Senha inicial','password'))
form(type==='item'?'Catálogo':x.role||role,fields+(id||type==='item'?f('active','Ativo',['sim','não'],x.active===false?'não':'sim'):''),'Salvar',b=>save(type,{...b,id,role:x.role||role}))}
function config(){
form('Funcionamento',Object.entries({days:'Dias · 0 domingo a 6 sábado, ex. 123456',open:'Abertura',close:'Fechamento',phone:'WhatsApp com DDI, somente números',address:'Endereço',points:'Pontos por atendimento',notice:'Antecedência para alterações (min)',logo:'Logo · URL HTTPS'}).map(([k,v])=>field(k,v,['open','close'].includes(k)?'time':['points','notice'].includes(k)?'number':'text',cfg[k],k==='logo')).join(''),'Salvar',b=>save('config',b))}
function block(w=workerId,start='',minutes=''){form('Bloquear horário',(admin?field('barber','Profissional',options(barbers),w):'')+field('date','Data','date',day)+field('time','Início','time',start)+field('minutes','Minutos','number',minutes),'Bloquear',b=>save('block',b))}
function act(a,id){if(confirm('Confirmar operação?'))save(a,{id})}
const action=(t,a,id)=>btn(t,"act('"+a+"',"+id+")")
function dashboard(){if(location.hash)history.replaceState(null,"","/");
let done=bookings.filter(x=>x.status==='concluído'),paid=done.filter(x=>x.paid),sum=(xs,k)=>xs.reduce((s,x)=>s+x[k],0),counts={}
done.forEach(x=>counts[x.worker]=(counts[x.worker]||0)+1)
let report=period=>{let groups={};paid.forEach(x=>{let k=x.paid.slice(0,period);groups[k]=(groups[k]||0)+x.amount});return Object.keys(groups).sort().reverse().map(k=>k+' · '+money(groups[k])+'<meter value="'+groups[k]+'" max="'+Math.max(1,...Object.values(groups))+'"></meter>').join('')}
let html='<section><small>'+me.role+'</small><h2>'+esc(me.name)+'</h2>'+btn('Sair',"save('logout')")+(client||admin?btn('Agendar','book()'):'')+(!client?btn('Bloquear horário','block()'):'')
if(!client)html='<section><div class="row"><small>'+esc(me.name)+' · '+me.role+'</small>'+btn('Sair',"save('logout')")+'</div><div id="daily">'+daily()+'</div><details><summary>Financeiro e desempenho</summary>'
if(!client)html+='<article><h3>'+bookings.filter(x=>x.client&&x.status!=='cancelado').length+' agendamentos · '+done.length+' concluídos</h3>Comissões calculadas · '+money(sum(paid,'commission'))+(admin?'<p>'+users.filter(x=>x.active&&x.role==='cliente').length+' clientes ativos · Receita '+money(sum(paid,'amount'))+'</p>'+Object.entries(counts).map(([k,v])=>esc(k)+' · '+v+' atendimentos').join('<br>')+'<h3>Receita mensal</h3>'+report(7)+'<h3>Receita diária</h3>'+report(10)+btn('Imprimir relatório','print()'):'')+'</article>'
if(client)html+='<article><small>Cartão fidelidade</small><h2>'+sum(ledger,'points')+' pontos</h2>Favorito · '+esc(Object.keys(counts).sort((a,b)=>counts[b]-counts[a])[0]||'Ainda sem atendimentos')+'</article>'+cards(items.filter(x=>['VIP','Promoção','Cupom','Recompensa'].includes(x.kind)),x=>'<small>'+x.kind+'</small><h3>'+esc(x.name)+'</h3>'+esc(x.detail)+(x.kind==='Recompensa'?action('Resgatar · '+x.amount+' pts','redeem',x.id):x.kind==='VIP'?money(x.amount):''))
if(!client)html+='</details><details><summary>Todos os agendamentos e histórico</summary>'
for(let history of [false,true])html+='<h3>'+(history?'Histórico':'Agenda')+'</h3>'+cards(bookings.filter(x=>['cancelado','concluído'].includes(x.status)===history),x=>'<small>'+x.status+'</small><h3>'+esc(x.label)+'</h3>'+x.t.slice(0,16).replace('T',' ')+' – '+x.finish.slice(11,16)+'<p>'+esc(x.customer)+' · '+esc(x.worker)+' · '+money(x.price)+'</p>'+(x.paid?'Pago em '+x.paid.slice(0,10)+(!client?' · Comissão '+money(x.commission):''):'')+(history?admin&&!x.paid&&x.status==='concluído'?action('Registrar pagamento','pay',x.id):'':(client||admin||!x.client?action('Cancelar','cancel',x.id):'')+(x.client&&(client||admin)?btn('Remarcar','book('+[x.service,x.barber,x.id]+')'):'')+(!client&&x.client?action('Concluir','done',x.id):'')))
if(!client)html+='</details><details><summary>Galeria de cortes</summary>'+galleryView(true)+'</details>'
if(client||admin)html+='<h3>Extrato de pontos</h3>'+cards(ledger,x=>x.created.slice(0,10)+' · '+esc(x.label)+' · '+x.points+' pts '+(admin?esc(users.find(u=>u.id===x.uid)?.name):''))
if(admin)html+='<h2>Gestão</h2>'+btn('Funcionamento','config()')+btn('Novo cliente',"edit('person')")+btn('Novo barbeiro',"edit('person',0,'barbeiro')")+cards(users,x=>'<p>'+esc(x.name)+' · '+x.role+(x.active?'':' · inativo')+'</p>'+btn('Editar',"edit('person',"+x.id+")")+(x.role==='cliente'?action('Excluir','delete',x.id):''))+'<h3>Serviços, conteúdo e benefícios</h3>'+catalog.map((x,i)=>items.some(y=>y.name===x.name)?'':btn('+ '+x.name,"edit('item',0,'cliente',catalog["+i+"])")).join('')+btn('Adicionar',"edit('item')")+cards(items,x=>'<p>'+esc(x.kind)+' · '+esc(x.name)+'</p>'+btn('Editar',"edit('item',"+x.id+")"))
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
 <p>${count('reservado')} reservados · ${count('concluído')} concluídos · ${count('bloqueado')} bloqueios</p>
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
 line+='<div class="slot"><b>'+(x.t<day?'00:00':hm(x.t))+' – '+(x.finish>=end?'24:00':hm(x.finish))+'</b><span>'+esc(x.customer||'Bloqueado')+'<br><em>'+esc(x.label)+' · '+x.status+'</em></span><div>'+controls+'</div></div>'
 }
 line+=gap(close)
 html+=(line||'<p>Nenhum horário restante neste dia.</p>')+'</article>'
 }
 return html
}

load()

