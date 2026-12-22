// Somente leitura. A revisão da LP não cria pedidos nem grava contatos.
export default async function handler(req,res){
 if(process.env.VERCEL_ENV!=='preview'||req.method!=='GET')return res.status(404).end();
 try{
  const response=await fetch('https://rayus.space/api/billing?action=plans',{signal:AbortSignal.timeout(7000)});
  if(!response.ok)throw Error();
  const {plans}=await response.json();
  const items=['start','business'].map(id=>{
   const p=plans.find(plan=>plan.id===id);
   if(!p?.annualEnabled||!Number.isInteger(p.annual)||!Number.isInteger(p.annualInstallmentEstimate))throw Error();
   return {id,name:p.name.replace('R-','R'),annual:p.annual,annualInstallmentEstimate:p.annualInstallmentEstimate,months:p.months??12,installments:p.installments??12,renew:p.renew??false};
  });
  res.setHeader('Cache-Control','private, no-store');
  return res.status(200).json(items);
 }catch{return res.status(503).json({ok:false})}
}
