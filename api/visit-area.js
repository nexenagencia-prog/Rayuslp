export default function handler(req,res){
 res.setHeader('Cache-Control','private, no-store');
 if(req.method!=='POST'||req.headers['x-analysis-consent']!=='yes')return res.status(403).end();
 const get=k=>{try{return decodeURIComponent(String(req.headers['x-vercel-ip-'+k]||'').replace(/\+/g,' ')).slice(0,70)}catch{return ''}};
 res.status(200).json({city:get('city'),state:get('country-region'),country:get('country')});
}