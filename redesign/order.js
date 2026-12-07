
const products=[["White SPIDER sweatshirt", 650], ["Black graphic sweatshirt", 650], ["Burgundy graphic hoodie", 750], ["White RELAX long-sleeve", 850], ["Tan RELAX long-sleeve", 900], ["White & red SUP long-sleeve", 850], ["Olive STUDIOS tee", 600], ["White oversized tee", 699]], sel=document.querySelector('#product'),qty=document.querySelector('#qty');
products.forEach((p,i)=>{const o=document.createElement('option');o.value=i;o.textContent=p[0]+' — ৳'+p[1];sel.appendChild(o)});
function calc(){const p=products[+sel.value], n=Math.min(20,Math.max(1,parseInt(qty.value)||1));document.querySelector('#subtotal').textContent='পণ্যের মূল্য: ৳'+p[1]+' × '+n+' = ৳'+p[1]*n;document.querySelector('#total').textContent='মোট: ৳'+(p[1]*n+150)}
sel.addEventListener('change',calc);qty.addEventListener('input',calc);calc();document.querySelectorAll('.choose').forEach(b=>b.addEventListener('click',()=>{sel.value=b.dataset.index;calc();document.querySelector('#order').scrollIntoView({behavior:'smooth'});sel.focus({preventScroll:true})}));
// Deployment must supply the Apps Script /exec URL; never use an invented endpoint.
const ORDER_ENDPOINT = 'https://script.google.com/macros/s/AKfycbxpS9mzn8N2GhG7OSIChgEgAOzg_DHXOzbuBakJhd0O0ZGcDlbOTpH6ZU5_pw4uRdRazg/exec';
const orderForm=document.querySelector('#orderform'), trackForm=document.querySelector('#track-form');
let busy=false, activeCorrelation='', activeTarget=null, frame=null, responseTimer=null;
const orderResult=document.querySelector('#order-result'), trackResult=document.querySelector('#track-result');
const get=id=>document.getElementById(id).value.trim();
const uuid=()=>{if(crypto.randomUUID)return crypto.randomUUID();const a=new Uint8Array(16);crypto.getRandomValues(a);a[6]=(a[6]&15)|64;a[8]=(a[8]&63)|128;const h=Array.from(a,x=>x.toString(16).padStart(2,'0')).join('');return h.slice(0,8)+'-'+h.slice(8,12)+'-'+h.slice(12,16)+'-'+h.slice(16,20)+'-'+h.slice(20)};
const orderId=()=>{const b=new Uint8Array(16);crypto.getRandomValues(b);return 'RONG-'+Array.from(b,x=>x.toString(16).padStart(2,'0')).join('').toUpperCase()};
function sendRequest(data,target){
  if(busy)return;
  if(!/^https:\/\/script\.google\.com\/macros\/s\/[\w-]+\/exec$/.test(ORDER_ENDPOINT)){target.textContent='অর্ডার সিস্টেম এখনও চালু হয়নি। অনুগ্রহ করে দোকানে যোগাযোগ করুন।';return}
  busy=true;activeTarget=target;activeCorrelation=uuid();data.correlation=activeCorrelation;
  document.querySelectorAll('#orderform button,#track-form button').forEach(b=>b.disabled=true);
  frame=document.createElement('iframe');frame.name='rongOrderFrame';frame.hidden=true;document.body.appendChild(frame);
  const form=document.createElement('form');form.method='post';form.action=ORDER_ENDPOINT;form.target=frame.name;form.hidden=true;
  const input=document.createElement('input');input.name='payload';input.value=JSON.stringify(data);form.appendChild(input);document.body.appendChild(form);
  target.textContent='অনুগ্রহ করে অপেক্ষা করুন…';form.submit();form.remove();
  responseTimer=setTimeout(()=>{finish();target.textContent=data.action==='create' ? 'সংযোগ নিশ্চিত করা যায়নি। অর্ডারটি জমা হয়েছে কিনা নিশ্চিত নয়। একই তথ্য দিয়ে আবার চেষ্টা করুন অথবা এই আইডি দিয়ে ট্র্যাক করুন: '+data.orderId : 'সংযোগ পাওয়া যায়নি। অনুগ্রহ করে আবার চেষ্টা করুন।'},30000);
}
function finish(){busy=false;clearTimeout(responseTimer);document.querySelectorAll('#orderform button,#track-form button').forEach(b=>b.disabled=false);if(frame){frame.remove();frame=null}}
window.addEventListener('message',e=>{
  if(!busy || !/^https:\/\/(?:[a-z0-9-]+-)?script\.googleusercontent\.com$/.test(e.origin) || !e.data || e.data.correlation!==activeCorrelation)return;
  const d=e.data;const target=activeTarget;finish();
  if(!d.ok){target.textContent=d.error || 'সমস্যা হয়েছে। অনুগ্রহ করে আবার চেষ্টা করুন।';return}
  if(d.action==='create'){
    sessionStorage.removeItem('rong-pending-request');
    target.textContent='অর্ডার জমা হয়েছে। আপনার অর্ডার আইডি: '+d.orderId+'। আইডিটি সংরক্ষণ করুন। স্ট্যাটাস: Pending — পেমেন্ট যাচাইয়ের অপেক্ষায়।';
    document.querySelector('#tracking-id').value=d.orderId;orderForm.reset();calc();
  } else {
    const status={pending:'Pending — পেমেন্ট যাচাইয়ের অপেক্ষায়',success:'Success — অর্ডার নিশ্চিত',failed:'Failed — দোকানে যোগাযোগ করুন'};
    target.textContent='অর্ডার '+d.orderId+': '+(status[d.status]||'স্ট্যাটাস পাওয়া যায়নি');
  }
});
orderForm.addEventListener('submit',async e=>{
  e.preventDefault();if(!orderForm.reportValidity())return;
  const payload={action:'create',product:Number(sel.value),qty:Number(qty.value),size:get('size'),name:get('name'),phone:get('phone'),address:get('address'),method:get('method'),sender:get('sender'),trx:get('trx')};
  const digest=await crypto.subtle.digest('SHA-256',new TextEncoder().encode(JSON.stringify(payload)));const fingerprint=Array.from(new Uint8Array(digest),x=>x.toString(16).padStart(2,'0')).join('');let previous=null;try{previous=JSON.parse(sessionStorage.getItem('rong-pending-request'))}catch(_){}
  if(previous && previous.fingerprint===fingerprint){payload.requestId=previous.requestId;payload.orderId=previous.orderId}
  else {payload.requestId=uuid();payload.orderId=orderId();sessionStorage.setItem('rong-pending-request',JSON.stringify({fingerprint,requestId:payload.requestId,orderId:payload.orderId}))}
  sendRequest(payload,orderResult);
});
trackForm.addEventListener('submit',e=>{e.preventDefault();if(!trackForm.reportValidity())return;sendRequest({action:'track',orderId:get('tracking-id').toUpperCase()},trackResult)});
