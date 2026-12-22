'use strict';
const $=q=>document.querySelector(q);
const node=(tag,txt,cls)=>{
 const el=document.createElement(tag);
 if(txt!=null)el.textContent=txt;
 if(cls)el.className=cls;
 return el;
};
const action=(txt,fn)=>{const el=node('button',txt);el.type='button';el.onclick=fn;return el};
const get=(k,f)=>{try{return sessionStorage.getItem(k)||f}catch{return f}};
const set=(k,v)=>{try{sessionStorage.setItem(k,v)}catch{}};
const params=new URLSearchParams(location.search);
const utms=Object.fromEntries([...params].filter(([k,v])=>/^utm_(source|medium|campaign|term|content)$/.test(k)&&/^[\w.-]{1,60}$/.test(v)&&!/[0-9]{6}/.test(v)));
const visit=get('visit',crypto.randomUUID());
set('visit',visit);
const review=location.hostname.endsWith('.vercel.app');
if(review){
 const note=node('small','Versão de revisão · Compras e inscrições desativadas.');
 $('.hero>div').append(note);
 $('#join').disabled=true;
 $('#join').after(node('small','Inscrições desativadas nesta revisão.'));
 $('#privacy').hidden=true;
 $('#search button').textContent='Ver amostra de estética';
 $('#search small').textContent='Nesta revisão, a busca ao vivo está desativada. Explore a amostra de estética em Canoas e Porto Alegre.';
}
const endpoint='https://rayus.space/api/prospect?landing=1';
async function api(mode,body={}){
 if(review){
  if(mode!=='plans')throw Error('review');
  const prices=await fetch('/api/review');
  if(!prices.ok)throw Error('review');
  return prices.json();
 }
 const r=await fetch(endpoint,{method:'POST',credentials:'omit',referrerPolicy:'origin',keepalive:mode==='event',signal:AbortSignal.timeout(mode==='preview'?56000:10000),body:JSON.stringify({mode,...body})});
 if(!r.ok)throw Error(String(r.status));
 return r.json();
}
const consent=()=>get('metrics','')==='yes';
function eventLog(name,data={},once=false){
 if(!consent()||once&&get(name,''))return;
 if(once)set(name,'1');
 api('event',{id:crypto.randomUUID(),name,data:{...utms,origem:'lp',visita:visit,...data}}).catch(()=>{});
}
const view=()=>eventLog('lp_view',{origem:utms.utm_source||'direta'},true);
view();
$('#privacy').onclick=()=>$('dialog').showModal();
$('dialog').onclose=()=>{set('metrics',$('dialog').returnValue==='yes'?'yes':'no');view()};
if(!review&&!get('metrics','')){
 const ask=node('div',null,'row consent');
 ask.append(node('small','Permitir análise de uso para melhorar a Rayus?'));
 for(const [label,key] of [['Permitir','yes'],['Recusar','no']])ask.append(action(label,()=>{set('metrics',key);ask.remove();view()}));
 $('#guia>div').append(ask);
}
document.querySelectorAll('[data-pos]').forEach(el=>el.onclick=()=>eventLog('hero_cta_click',{posicao:el.dataset.pos}));
$('a[href^="mailto"]').onclick=()=>eventLog('support_click',{canal:'email'});
const floating=$('.floating');
function dock(){
 const top=$('.hero .btn').getBoundingClientRect().bottom;
 const visible=x=>$(x).getBoundingClientRect().top<innerHeight&&$(x).getBoundingClientRect().bottom>60;
 floating.hidden=top>60||['#guia','#planos','footer','.final'].some(visible)||document.activeElement.matches('input,textarea,select');
}
for(const type of ['scroll','resize','focusin','focusout'])addEventListener(type,dock,{passive:true});
dock();
const sample=[{city:'Canoas',whatsapp:true},{city:'Porto Alegre',whatsapp:true},{city:'Porto Alegre',whatsapp:false}];
function entry({city,whatsapp},index,segment,interactive=false){
 const row=node(interactive?'button':'div',null,'entry');
 const who=node('span','Empresa '+String(index+1).padStart(2,'0'));
 who.append(node('small',segment+' · '+city));
 row.append(node('i',String(index+1).padStart(2,'0')),who,node('span',whatsapp?'WhatsApp listado':'Sem WhatsApp listado',whatsapp?'':'off'));
 return row;
}
let selected=0;
const saved=new Set(),drafts=new Map();
const demo=()=>eventLog('demo_play',{tipo:'interativa'},true);
document.querySelectorAll('[href="#demo"]').forEach(el=>el.onclick=demo);
function select(i){
 selected=i;
 [...$('#choices').children].forEach((el,j)=>el.setAttribute('aria-pressed',String(i===j)));
 $('#selected').textContent='Empresa 0'+(i+1)+' · '+sample[i].city;
 $('#detail').textContent=sample[i].whatsapp?'WhatsApp listado. Confirme se o canal aceita propostas antes de falar com a equipe.':'Sem WhatsApp listado. Verifique o canal comercial da empresa antes do contato.';
 $('#draft').hidden=true;
 $('#save').disabled=saved.has(i);
 $('#save').textContent=saved.has(i)?'Salva no CRM':'Salvar no CRM';
}
sample.forEach((x,i)=>{
 $('#sample').append(entry(x,i,'Estética'));
 const button=entry(x,i,'Estética',true);
 button.onclick=()=>{demo();select(i)};
 $('#choices').append(button);
});
select(0);
$('#prepare').onclick=()=>{
 demo();$('#draft').hidden=false;
 $('#msg').value=drafts.get(selected)??('Olá, equipe de '+sample[selected].city+'! Trabalho com fotografia para clínicas de estética. Com quem posso conversar sobre as fotos dos tratamentos e do espaço de vocês?');
 $('#msg').focus();
};
$('#msg').oninput=e=>drafts.set(selected,e.target.value);
$('#save').onclick=()=>{
 demo();saved.add(selected);select(selected);
 $('#crm').textContent='CRM de demonstração · Primeiro contato: '+[...saved].map(i=>'Empresa 0'+(i+1)).join(', ');
};
const job=$('#job'),niche=$('#niche'),city=$('#city'),ideas=$('#ideas'),results=$('#results');
let catalog,occupation='',version=0;
const norm=s=>s.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().trim();
async function loadGuide(){
 if(catalog)return catalog;
 const response=await fetch('guia.json');
 if(!response.ok)throw Error();
 catalog=await response.json();
 catalog.forEach(p=>$('#jobs').append(new Option(p.name,p.name)));
 return catalog;
}
loadGuide().catch(()=>{});
function clearSearch(){
 version++;ideas.replaceChildren();results.replaceChildren();$('#search').hidden=true;
 $('#search button').disabled=false;
}
function start(){
 const known=catalog?.find(p=>norm(p.name)===norm(job.value));
 eventLog('guide_start',{profissao:known?.name||'livre'},true);
}
job.oninput=()=>{clearSearch();start()};
for(const el of document.querySelectorAll('#quick button'))el.onclick=()=>{job.value=el.textContent;$('#profession').requestSubmit()};
function choose(keyword){
 version++;results.replaceChildren();$('#search button').disabled=false;
 niche.value=keyword;$('#search').hidden=false;
 for(const e of ideas.querySelectorAll('button'))e.classList.toggle('chosen',e.dataset.keyword===keyword);
 eventLog('guide_suggestion_click',{profissao:occupation,segmento:keyword||'livre'});
 (keyword?city:niche).focus();
}
function distance(a,b){
 let prev=Array.from({length:b.length+1},(_,i)=>i);
 for(const c of a){
  const next=[prev[0]+1];
  for(let i=0;i<b.length;i++)next.push(Math.min(prev[i]+(c===b[i]?0:1),prev[i+1]+1,next[i]+1));
  prev=next;
 }
 return prev[b.length];
}
$('#profession').onsubmit=async e=>{
 e.preventDefault();clearSearch();start();
 const current=version,input=norm(job.value);
 if(!input){ideas.textContent='Digite uma profissão.';return}
 ideas.textContent='Procurando sugestões…';
 try{
  const list=await loadGuide();
  if(current!==version)return;
  const p=list.find(x=>norm(x.name)===input);
  ideas.replaceChildren();
  occupation=p?.name||'livre';
  if(!p){
   ideas.append(node('p','Não encontramos essa profissão. Escolha uma opção próxima ou informe um segmento.'));
   const score=x=>norm(x.name).includes(input)?-1:distance(input,norm(x.name));
   for(const item of [...list].sort((a,b)=>score(a)-score(b)).slice(0,3))ideas.append(action(item.name,()=>{job.value=item.name;$('#profession').requestSubmit()}));
  }else{
   ideas.append(node('p',p.offer),node('strong','Escolha um segmento'));
   for(const {keyword,reason} of p.targets){
    const btn=action(keyword,()=>choose(keyword));btn.dataset.keyword=keyword;btn.append(node('small',reason));ideas.append(btn);
   }
  }
  ideas.append(action('Informar outro segmento',()=>choose('')));
  eventLog('guide_complete',{profissao:occupation,quantidade:p?.targets.length||0});
 }catch{if(current===version)ideas.textContent='Não foi possível carregar o Guia. Tente novamente.'}
};
for(const km of [5,10,20,50,100,200,400,500])$('#radius').append(new Option(km+' km',km));
const context=()=>({profissao:job.value.trim(),segmento:niche.value.trim(),cidade:city.value.trim(),raio:$('#radius').value,meta:$('#goal').value});
$('#search').oninput=()=>{version++;results.replaceChildren();$('#search button').disabled=false};
$('#search').onsubmit=async e=>{
 e.preventDefault();
 if(review){location.hash='demo';return}
 const current=++version,{segmento,cidade,raio,meta}=context();
 const submit=$('#search button');
 submit.disabled=true;results.textContent='Consultando empresas…';
 try{
  const {rows,partial}=await api('preview',{niche:segmento,city:cidade,radius:raio,goal:Number(meta)});
  if(current!==version)return;
  eventLog('preview_search',{nicho:catalog.flatMap(x=>x.targets).some(t=>t.keyword===segmento)?segmento:'livre',cidade:/^[\p{L} .'-]+,? [A-Z]{2}$/u.test(cidade)?cidade:'outra',resultados:rows.length});
  results.replaceChildren();
  if(!rows.length){results.textContent=partial?'Consulta parcial sem resultados. Tente novamente.':'Nenhum resultado nesta prévia. Tente outro segmento ou amplie o raio.';return}
  results.append(node('p',partial?'Resultados parciais':'Prévia de oportunidades'));
  rows.forEach((x,i)=>results.append(entry(x,i,segmento)));
  const cta=node('a','Ver planos e criar conta →','btn');cta.href='#planos';
  results.append(node('small','Para liberar contatos, listas e CRM, escolha um plano e conclua o cadastro após o pagamento.'),cta);
 }catch(error){
  if(current===version)results.textContent=({'400':'Confira o segmento e a cidade com UF. Ex. Canoas, RS.','429':'Muitas tentativas. Aguarde um minuto e tente de novo.'})[error.message]||'Não foi possível concluir a busca. Tente novamente.';
 }finally{if(current===version)submit.disabled=false}
};
const features=[
 ['Busca por nicho e região','now'],['Listas, propostas e CRM','now'],['Preparação de campanhas de e-mail','now'],
 ['Envio coletivo de e-mails','release'],['Integrações oficiais com WhatsApp e Instagram','future'],['Chat no Direct e automações de conversa','future']
];
const states={now:'Disponível agora',release:'Envio em liberação',future:'Em breve'};
for(const [state,label] of Object.entries(states)){
 const article=node('article');article.append(node('i',label));
 for(const [name,status] of features)if(status===state)article.append(node('p',name));
 $('#features').append(article);
}
for(const [a,b] of [['Rotina manual','Com a Rayus'],['Depende de indicações','Descobre segmentos e regiões'],['Pesquisa empresa por empresa','Busca por nicho e localização'],['Procura contatos em várias fontes','Consulta os canais disponíveis em uma busca'],['Espalha negociações por planilhas e conversas','Organiza retornos e propostas no CRM'],['Tem dúvidas sobre para quem vender','Recebe sugestões por profissão']]){
 const line=node('div',null,'vs');line.append(node('span',a),node('span',b));$('#compare').append(line);
}
function faq(q,a){
 const d=node('details');d.append(node('summary',q),node('p',a));
 d.ontoggle=()=>{if(d.open)eventLog('faq_open',{pergunta:q})};
 $('#questions').append(d);return d.lastChild;
}
faq('Posso testar antes de assinar?','Use o Guia e a demonstração sem cartão. Os dados de contato ficam ocultos na prévia.');
faq('Existe garantia?','Não oferecemos garantia comercial adicional nesta oferta. Consulte a seção 3 dos Termos para conhecer as condições de arrependimento e reembolso.');
const renewal=faq('O plano renova automaticamente?','Consulte as condições no plano.');
faq('Quantas consultas estão incluídas?','Consulte o suporte antes da contratação para verificar a cota, a reposição e as opções ao atingir o limite.');
faq('De onde vêm os contatos?','De registros públicos, diretórios comerciais e bases geográficas. A cobertura e a atualização variam por fonte.');
faq('Todos os contatos têm WhatsApp confirmado?','Não. Um número divulgado pode estar desatualizado ou não ter conta ativa.');
faq('Posso exportar os resultados?','Você pode salvar listas no CRM. A prévia gratuita não inclui exportação.');
faq('Preciso instalar algum programa?','Não. A Rayus funciona pelo navegador.');
faq('O WhatsApp envia mensagens automaticamente?','Não. Você revisa o texto e inicia a conversa pelo seu próprio canal.');
faq('Já posso enviar campanhas de e-mail?',features.filter(x=>x[0].includes('e-mail')).map(([name,state])=>name+' · '+states[state]).join('. ')+'.');
faq('Como usar os contatos respeitando a LGPD?','Verifique a finalidade e a base legal da abordagem, identifique sua empresa e respeite pedidos de descadastro. Um contato público não equivale a consentimento.');
faq('Qual é a diferença entre R1, R2 e Empresarial?','O R1 atende à prospecção individual. O Empresarial é para equipes. O R2 aceita inscrições na lista de espera, sem cobrança.');
const priceAnswer=faq('Quanto custa cada plano?','Carregando condições…');
faq('Como funciona o suporte?','Escreva para contato@rayus.space com sua dúvida e o plano de interesse.');
const money=cents=>(cents/100).toLocaleString('pt-BR',{style:'currency',currency:'BRL'});
async function plans(){
 try{
  const data=await api('plans');
  const summary=[];
  for(const id of ['start','business']){
   const p=data.find(x=>x.id===id);
   const card=$('#'+id),amount=p.annualInstallmentEstimate;
   const cash=money(p.annual)+' à vista';
   const credit='Estimativa de '+p.installments+'× de '+money(amount)+' no cartão. Total estimado de '+money(amount*p.installments)+'. Juros e total final dependem do cartão.';
   const terms=p.months+' meses · '+(p.renew?'Com':'Sem')+' renovação automática.';
   summary.push(p.name+' — '+cash+'. '+credit+' '+terms);
   const link=node('a','Escolher '+p.name,'btn');
   link.href='https://rayus.space/purchase.html?period=annual&plan='+id;
   link.onclick=()=>{
    eventLog('plan_click',{plano:p.name,posicao:'planos'});
    const url=new URL(link.href);
    url.search=new URLSearchParams({...utms,plan:id,period:'annual',origem:'lp',visita:visit,medir:consent()?'1':'0'});
    url.hash=new URLSearchParams(context());link.href=url.href;
   };
   card.replaceChildren(node('small',id==='start'?'Individual':'Equipe'),node('h3',p.name),node('p',id==='start'?'Para quem prospecta e acompanha as próprias negociações.':'Para equipes de até 5 pessoas que organizam a operação comercial.'),node('strong',cash),node('p',credit),node('small',terms),review?node('small','Contratação desativada nesta revisão.'):link);
  }
  priceAnswer.textContent=summary.join(' ');
  renewal.textContent=data.map(p=>p.name+' · '+(p.renew?'Sim':'Não')).join(' / ');
 }catch{
  priceAnswer.textContent='Valores indisponíveis no momento.';
  for(const id of ['start','business'])$('#'+id).replaceChildren(node('h3',id==='start'?'R1':'Empresarial'),node('p','Não foi possível consultar as condições.'),action('Tentar novamente',plans));
 }
}
plans();
$('#join').onclick=()=>{
 eventLog('plan_click',{plano:'R2',posicao:'planos'});
 $('#join').hidden=true;$('#wait').hidden=false;$('#email').focus();
};
$('#wait').onsubmit=async e=>{
 e.preventDefault();const btn=$('#wait button');btn.disabled=true;$('#response').textContent='Registrando…';
 try{
  const result=await api('wait',{email:$('#email').value.trim(),accept:$('#wait input[type=checkbox]').checked,analytics:consent(),data:{origem:'lp',visita:visit,...utms}});
  if(!result.ok)throw Error();
  $('#wait').reset();$('#wait').hidden=true;$('#response').textContent='Inscrição confirmada. Você está na lista do R2.';
 }catch{$('#response').textContent='Não foi possível registrar. Confira o e-mail e tente novamente em um minuto.'}
 finally{btn.disabled=false}
};
