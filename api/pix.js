const {createHmac,timingSafeEqual}=require('node:crypto');
const AMOUNT=39.99;
const PREFIX='rayus-start-';
function sign(secret,id,ref){return createHmac('sha256',secret).update('rayus-pix-status:'+id+':'+ref).digest('hex')}
function safeEqual(a,b){return typeof a==='string'&&/^[a-f0-9]{64}$/.test(a)&&timingSafeEqual(Buffer.from(a,'hex'),Buffer.from(b,'hex'))}
function validUUID(x){return typeof x==='string'&&/^[a-f0-9]{8}-[a-f0-9]{4}-4[a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12}$/i.test(x)}
module.exports=async function(req,res){
 res.setHeader('Cache-Control','no-store');res.setHeader('X-Content-Type-Options','nosniff');
 if(req.method!=='POST'){res.setHeader('Allow','POST');return res.status(405).json({error:'Método não permitido.'})}
 const origin=req.headers.origin;
 if(origin!=='https://rayuslp.vercel.app'&&origin!=='https://rayuslp-luz-e-amor.vercel.app')return res.status(403).json({error:'Origem não permitida.'});
 const token=process.env.MERCADO_PAGO_ACCESS_TOKEN;
 if(!token)return res.status(503).json({error:'Pagamento temporariamente indisponível.'});
 try{
 const b=typeof req.body==='string'?JSON.parse(req.body):req.body||{};
 if(b.action==='status'){
 const id=String(b.id||''),ref=String(b.reference||'');
 if(!/^\d{1,24}$/.test(id)||!ref.startsWith(PREFIX)||!validUUID(ref.slice(PREFIX.length))||!safeEqual(b.proof,sign(token,id,ref)))return res.status(400).json({error:'Referência de pagamento inválida.'});
 const response=await fetch('https://api.mercadopago.com/v1/payments/'+id,{headers:{Authorization:'Bearer '+token},signal:AbortSignal.timeout(10000)});
 if(!response.ok)return res.status(502).json({error:'Não foi possível consultar o pagamento.'});
 const p=await response.json();
 if(String(p.id)!==id||p.external_reference!==ref||Number(p.transaction_amount)!==AMOUNT||p.currency_id!=='BRL'||p.payment_method_id!=='pix')return res.status(409).json({error:'Pagamento incompatível.'});
 return res.status(200).json({status:p.status});
 }
 if(b.action!=='create')return res.status(400).json({error:'Solicitação inválida.'});
 const email=typeof b.email==='string'?b.email.trim().toLowerCase():'';
 const docType=b.docType==='CNPJ'?'CNPJ':'CPF';const doc=String(b.document||'').replace(/\D/g,'');
 if(email.length>254||!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)||doc.length!==(docType==='CPF'?11:14)||!validUUID(b.attempt))return res.status(400).json({error:'Confira o e-mail, o documento e tente novamente.'});
 const reference=PREFIX+b.attempt;
 const response=await fetch('https://api.mercadopago.com/v1/payments',{method:'POST',headers:{Authorization:'Bearer '+token,'Content-Type':'application/json','X-Idempotency-Key':b.attempt},body:JSON.stringify({transaction_amount:AMOUNT,description:'RAYUS Start - 30 dias',payment_method_id:'pix',external_reference:reference,payer:{email,identification:{type:docType,number:doc}}}),signal:AbortSignal.timeout(15000)});
 const p=await response.json();
 if(!response.ok){console.warn('Mercado Pago Pix create failed',response.status,typeof p.error==='string'?p.error:'unknown');return res.status(response.status===400?400:502).json({error:response.status===400?'O Mercado Pago não aceitou os dados informados. Confira seus dados ou tente mais tarde.':'Não foi possível gerar o Pix agora. Tente novamente.'})}
 const data=p.point_of_interaction?.transaction_data;
 if(!p.id||!data?.qr_code||!data?.qr_code_base64||p.external_reference!==reference||Number(p.transaction_amount)!==AMOUNT)return res.status(502).json({error:'O Mercado Pago não retornou um Pix válido. Tente novamente.'});
 return res.status(200).json({id:String(p.id),reference,proof:sign(token,String(p.id),reference),qr:data.qr_code,image:data.qr_code_base64,status:p.status,expires:p.date_of_expiration||null});
 }catch(e){return res.status(502).json({error:'Não foi possível concluir a solicitação. Tente novamente.'})}
};
