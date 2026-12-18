const vm=require('vm'),fs=require('fs'),assert=require('assert')
const src=fs.readFileSync('public/site.js','utf8').replace(/load\(\)\s*$/,'')
vm.runInNewContext(src+`
for(const [value,expected] of [['25',2500],['25,50',2550],['25,5',2550],['0,01',1],['25.50',2550],['25,555',null],['-1',null],['',null]])assert.strictEqual(readAmount(value),expected)
assert(amountField('Serviço',2550).includes('25,50'))
assert.strictEqual(readAmount('25',true),25)
assert.strictEqual(readAmount('25,50',true),null)
admin=true;client=false;me={role:'dono',name:'Dono Local'}
cfg={open:'09:00',close:'18:00',days:'0123456'}
users=[{id:1,name:'Equipe Teste',role:'barbeiro',active:true,rate:20},{id:2,name:'Cliente Teste',role:'cliente',active:true}]
barbers=[users[0]];items=[{kind:'Serviço',amount:3500,minutes:30,name:'Corte',active:true,id:1}];ledger=[]
bookings=[{id:1,t:day+'T10:00:00',finish:day+'T10:30:00',customer:'Cliente Teste',worker:'Equipe Teste',barber:1,client:2,label:'Corte',price:3500,status:'concluído',paid:day+'T10:30:00',amount:3500,commission:700}]
dashboard();assert(main.innerHTML.includes('Agenda do dia'))
sections.forEach((name,i)=>{ownerPanel(i);assert(main.innerHTML.includes('class="workspace"'));if(i===5)assert(main.innerHTML.includes('28,00'));console.log(name,'OK')})
admin=false;main.innerHTML='';ownerPanel(5);assert.equal(main.innerHTML,'')
`,{document:{querySelector:()=>({})},assert,console,location:{hash:'',pathname:'/admin'},scrollTo(){}})

