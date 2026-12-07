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
 return res.status(410).json({error:'Use o checkout integrado à sua conta RAYUS.',checkout:'https://rayus.space/?checkout=1'});
 }catch(e){return res.status(502).json({error:'Não foi possível concluir a solicitação. Tente novamente.'})}
};
