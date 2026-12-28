import {openTraining,category} from './training.js';
import {model} from './model.js';
const $=id=>document.getElementById(id);
const view=model($('model'));
const money=n=>(n/100).toFixed(2);
const go=(text,action,cl='go')=>`<button class="${cl}" data-action="${action}">${text}</button>`;
const next=(text,action)=>go(text+' <span aria-hidden="true">→</span>',action);
const line=(key,val)=>`<div class="line"><span>${key}</span><strong>${val}</strong></div>`;
const tabs=(items,id,selected,label)=>`<div class="tabs" role="group" aria-label="${label}">${items.map((t,i)=>`<button data-${id}="${i}" aria-pressed="${selected===i}">${t}</button>`).join('')}</div>`;
const select=(id,label,list,n)=>`<label class="field">${label}<select id="${id}">${list.map((s,i)=>`<option value="${i}" ${n===i?'selected':''}>${s}</option>`).join('')}</select></label>`;
const intro=(k,h,p)=>`<div class="intro"><div class="eyebrow"><i></i>${k}</div><h1>${h}</h1><p>${p}</p></div>`;
const titles={learn:'Train the AI Brain',brain:'AI Brain',network:'3D network',wallet:'Wallet simulator',research:'Research Lab',progress:'Development progress'};
const note='All examples run in this browser. No real coins or keys.';
let page,stage=0,mode=0,example=0,account=0,filter=0,phase=0,receiptView=0;
const accounts=['Account A','Account B'],labels=['North Grid','City Energy','Sun Power'];
let fallback={},storageOK=true;
const memKey=()=> 'nullwave.lab.label.v1.'+account;
function recall(){
  let idx;
  try {idx=storageOK?localStorage.getItem(memKey()):fallback[memKey()]}catch{storageOK=false;idx=fallback[memKey()]}
  return labels[Number(idx)] && idx!==null ? labels[Number(idx)] : null;
}
function remember(value){
  const key=memKey();
  if(value===null)delete fallback[key];else fallback[key]=value;
  try{if(value===null)localStorage.removeItem(key);else localStorage.setItem(key,value)}catch{storageOK=false}
}
const samples=[
  {name:'Electricity bill',amount:32,reason:'A recurring bill is on your approved list.'},
  {name:'Maya',amount:120,reason:'Maya is a saved contact. This is a new payment.'},
  {name:'Unknown recipient',amount:25,reason:'The recipient has no permission to receive an automated payment.'}
];
const initial=()=>({balance:25000,payee:1,amount:'120',limit:50,paused:false,pending:null,last:null,count:0});
let wallet=initial();
function policy(payee,cents,limit,paused,balance){
  if(paused)return ['Block','Agents are paused. Resume them to review a request.'];
  if(payee===2)return ['Block','This recipient is outside the approved list, even for small payments.'];
  if(cents>balance)return ['Block','The payment exceeds the available demo balance.'];
  if(cents>limit*100)return ['Ask first','The request is '+money(cents-limit*100)+' coins over the limit. The owner must approve it.'];
  return ['Allow','The recipient is approved and the amount is within the per-payment limit.'];
}
const stages=['Understand','Check permissions','Decide','Remember'];
function brainSteps(){
  const item=samples[example];
  const [result,reason]=policy(example,item.amount*100,wallet.limit,wallet.paused,wallet.balance);
  return [
    ['Read the request',item.name+' · '+money(item.amount*100)+' coins. '+item.reason],
    ['Check the rules','The wallet requires an approved recipient and asks for confirmation above '+wallet.limit+' coins. Agents are '+(wallet.paused?'paused':'active')+'. You have '+money(wallet.balance)+' test coins.'],
    [result,reason+' The wallet enforces this rule independently of the AI.'],
    ['Keep the right lesson','A label can help recognise a future invoice. A past decision never grants new spending rights. Try the memory experiment to see the difference.']
  ];
}
const networkStages=['Prepare','Relay','Validate','Settle'];
function networkSteps(){
  return [
    ['Prepare a transfer','The wallet would create evidence of a valid payment. The model highlights one starting node. No personal details travel between real devices.'],
    ['Pass it to peers','The highlighted node relays the example to neighbours. The 38 dots are illustrative peers, unrelated to the number of people using the site.'],
    ['Check the record','Nodes would check authorisation and balance, then reject a spend marker already in the ledger. This visualisation performs no cryptographic checks.'],
    ['Record the outcome','A payment would become final under an agreed consensus rule. That rule is still open. Explore the sample record below.']
  ];
}
function publicRecord(){
  return line('Record','Illustrative transfer')+line('Participants','Concealed')+line('Amount','Concealed')+line('Timing','Approximate')+'<p class="hint">A public observer could still infer timing and traffic patterns.</p>';
}
function showMemory(message=''){
  const value=recall();
  return tabs(['Reasoning','Memory','Train'],'mode',1,'Brain experiment')+
    '<p class="hint">Save a sample bill label, reload it and switch accounts. This memory experiment saves one label per account on your device.</p>'+
    select('account','Sample account',accounts,account)+line('Remembered label',value||'None')+
    select('label','Electricity bill label',labels,Math.max(0,labels.indexOf(value)))+
    '<div class="row">'+go('Save label','save')+go('Reload memory','reload','outline')+go('Forget','forget','text')+'</div>'+
    '<p class="notice" role="status">'+message+'</p><p class="hint">'+(storageOK?'Spending permissions stay unchanged.':'Browser storage is unavailable. Changes last only in this page.')+'</p>';
}
function drawScene(msg=''){
  const net=page==='network',mem=!net&&mode===1;
  $('heading').textContent=titles[page];
  $('subtitle').textContent=net?'Trace a simulated transfer across 38 peers, from the first relay to a shared record.':'Follow a sample payment decision or test what an assistant could remember between sessions.';
  const names=net?networkStages:stages,[title,body]=(net?networkSteps():brainSteps())[stage];
  const input=net?'<div class="twos"><h2>Payment route</h2>'+go('Restart','restart','text')+'</div><p>'+(wallet.last?'Following demo payment #'+wallet.count+' from your wallet.':'Using a sample transfer. Try the wallet to create your own.')+'</p>':
    tabs(['Reasoning','Memory','Train'],'mode',0,'Brain experiment')+select('scenario','Example request',samples.map(x=>x.name+' · '+x.amount+' coins'),example);
  $('inspector').innerHTML=mem?showMemory(msg):input+
    '<div class="track" aria-label="Steps">'+names.map((n,i)=>`<button data-stage="${i}" aria-label="Step ${i+1} · ${n}" title="${n}" ${i===stage?'aria-current="step"':''} class="${i<=stage?'done':''}"></button>`).join('')+'</div>'+
    `<div class="focus" aria-live="polite"><div class="micro">0${stage+1} / 04   ·   ${names[stage]}</div><h2>${title}</h2><p>${body}</p></div>`+
    (net&&stage===3?'<div class="receipt">'+publicRecord()+'</div>':'')+
    '<div class="row actions">'+(stage?go('Back','prev','outline'):'')+
    (stage<3?next('Next step','next'):net?'<a class="go" href="#wallet">Open wallet →</a>':next('Test memory','memory'))+'</div>'+
    (!net&&stage>=2?go('Try this request in the wallet →','try','link'):!net?'<a class="link" href="/#loop">Explore all 13 design steps ↗</a>':'<a class="link" href="#research">Explore open questions →</a>');
  view(page,mem?3:stage);
}
function walletView(){
  const w=wallet;
  $('content').innerHTML=intro('Simulation only','Wallet simulator',note+' Set a limit and see which payments need your approval.')+
  `<div class="split wallet"><div class="panel"><div class="twos"><h2>Send test coins</h2>${go('Reset demo','reset','text')}</div>
  ${select('payee','Recipient',samples.map(s=>s.name),w.payee)}
  <label class="field">Amount in coins<input type="number" step="0.01" min="0.01" max="250" id="amount" inputmode="decimal" value="${w.amount}"></label>
  <label for="limit" class="twos">Ask me above <output id="threshold">${w.limit} coins</output></label>
  <input id="limit" type="range" min="0" max="200" step="5" value="${w.limit}">
  <label class="row"><input type="checkbox" id="pause" ${w.paused?'checked':''}>Pause agents</label>
  <div id="review" aria-live="polite" class="receipt"></div><div id="suggestion" class="hint"></div></div>
  <div class="panel"><div class="balance"><svg viewBox="0 0 170 140" aria-hidden="true">${Array.from({length:26},(_,i)=>`<ellipse cx="93" cy="70" rx="76" ry="36" transform="rotate(${i*5} 93 70)" fill="none" stroke="#432483" stroke-width=".85"/>`).join('')}</svg>
  <div class="micro">Demo balance</div><div class="num" id="balance">${money(w.balance)}</div>test coins</div><div id="receipt" class="receipt" aria-live="polite"></div></div></div>`;
  showReceipt();review();
}
function review(){
  const w=wallet;
  w.pending=null;
  const amount=$('amount').value;
  w.amount=amount;w.payee=Number($('payee').value);w.paused=$('pause').checked;w.limit=Number($('limit').value);
  $('threshold').textContent=w.limit+' coins';
  $('suggestion').innerHTML=w.payee===0?
    'North Grid bill · '+accounts[account]+' · '+category(account,'North Grid bill')+'<br>Labels never change approval rules.<br><a class="link" href="#learn">Train the classifier →</a>':'';
  if(!/^\d{1,5}(\.\d{1,2})?$/.test(amount)||Number(amount)<=0){
    $('review').innerHTML='<p>Enter a positive amount with up to two decimal places.</p>';return;
  }
  const cents=Math.round(Number(amount)*100);
  const [status,reason]=policy(w.payee,cents,w.limit,w.paused,w.balance);
  $('review').innerHTML=`<h2 class="${status==='Allow'?'mint':'coral'}">${status}</h2><p>${reason}</p>`;
  if(status==='Block')return;
  w.pending={cents,payee:w.payee,status};
  $('review').innerHTML+='<div class="row actions">'+go(status==='Allow'?'Simulate transfer':'Review payment','submit')+'</div>';
}
function complete(confirm){
  const w=wallet,p=w.pending;
  if(!p||w.paused||p.cents>w.balance)return;
  if(p.status==='Ask first'&&!confirm){
    p.reviewed=true;
    $('review').innerHTML='<h2>Confirm payment</h2><p>Send '+money(p.cents)+' test coins to '+samples[p.payee].name+'? This approval applies once.</p><div class="row actions">'+go('Approve once','approve')+go('Decline','decline','outline')+'</div>';return;
  }
  if(confirm&&!p.reviewed)return;
  w.pending=null;w.balance-=p.cents;w.last=p;w.count++;receiptView=0;
  $('balance').textContent=money(w.balance);
  $('review').innerHTML='<h2 class="mint">Simulation complete</h2><p>No real funds moved.</p><div class="row actions">'+go('New payment','again','outline')+'</div>';
  showReceipt();
  $('receipt').scrollIntoView({block:'nearest'});
}
function showReceipt(){
  const p=wallet.last;
  $('receipt').innerHTML='<h2>Last receipt</h2>'+(p?
    tabs(['Wallet view','Public view'],'receipt',receiptView,'Receipt visibility')+
    (receiptView?publicRecord():line('Demo payment','#'+wallet.count)+line('Recipient',samples[p.payee].name)+line('Test coins',money(p.cents))+line('Decision',p.reviewed?'Approved once':'Within limit')+line('Remaining balance',money(wallet.balance)))+
    '<a class="link" href="#network">Trace this transfer →</a>':
    '<p>Complete a simulated transfer to compare your private receipt with the public view.</p><p class="hint">This demo starts at 250 coins and omits fees. Refreshing the page clears the balance and receipt.</p>');
}
const topics=['All questions','Privacy','Network','Wallet','AI'];
const questions=[
  [1,'What can a public observer infer?','Open','The proposed ledger would conceal the parties and amounts. Timing, packet size and a small user population could still identify patterns.','Compare what a recipient, a ledger reader and a network observer can infer across different activity levels.','privacy'],
  [2,'Who can join the first validator set?','Open','Proof of stake is a candidate. If the first validators need coins before rewards exist, an initial participation rule is necessary.','Publish a proposed starting distribution and evaluate how much voting power each participant would have.','network'],
  [3,'How much work would two signatures add?','To measure','The draft proposes ML-DSA and SLH-DSA together. Their standards cover the individual signature schemes. The complete payment design still needs review.','Measure bytes per payment, peak memory and verification time on named devices and software versions.','protection'],
  [4,'Could a remembered label change spending rights?','Rule proposed','The wallet would check permissions separately from any AI suggestion. A remembered supplier name should never authorise payment.','Correct a label in one account and reload it. Confirm the second account remains separate, permissions remain fixed and deletion removes the label.','agents'],
  [2,'Can fees cover operating costs as issuance falls?','Open','The proposal halves the remaining issuance every four years. Fee revenue would need to cover more of the cost of running a node over time.','Publish cost assumptions, hardware measurements and scenarios with different levels of payment activity.','coin'],
  [3,'What if the owner loses a device?','Open','The proposal considers offline signing, separate devices and recovery material. The recovery process has yet to be specified.','Demonstrate recovery from a stale backup using test funds. Document which permissions persist and how access to the old device is retired.','protection']
];
function research(){
  $('content').innerHTML=intro('Open questions','Research Lab','Explore six open questions about Nullwave. Each one outlines a proposed design and the evidence still needed to evaluate it.')+
    '<div class="filters" role="group" aria-label="Filter research">'+topics.map((t,i)=>`<button data-filter="${i}" aria-pressed="${filter===i}">${t}</button>`).join('')+'</div>'+
    questions.filter(q=>!filter||q[0]===filter).map(([topic,q,status,answer,test,ref],i)=>
      `<details ${!i?'open':''}><summary><span class="micro">${topics[topic]}</span><b>${q}</b><span class="status ${status==='Open'?'wait':''}">${status}</span></summary>
      <div class="answer"><p>${answer}</p><p><b>How to test it</b><br>${test}</p><a class="link" href="/#wp-${ref}">Read the proposal ↗</a></div></details>`).join('')+
    '<div class="row actions"><a class="go" href="#progress">Development progress →</a><a class="outline" href="/#wp-refs">Sources ↗</a></div>';
}
const milestones=[
  ['Research','The draft describes intended behaviour. The simulations show examples of those decisions. The network has no live transactions.','Publish the assumptions, privacy boundaries and unresolved tradeoffs.','Research questions','#research'],
  ['Design','The draft names candidate technologies. The consensus rules, proof system, recovery process and initial allocation remain open.','Publish a full specification and responses to independent comments.','Network proposal','/#wp-network'],
  ['Build','A small classifier learns payment categories on this device. In this Lab, the wallet and network use synthetic data and fixed rules. An early payment system runs in the separate Windows test app, which has not been audited.','Demonstrate a complete transfer, rejection and recovery in a closed test environment.','Payment requirements','/#wp-payment'],
  ['Public trial','An early test network with valueless coins is open. No results have been published yet.','Publish reproducible results for payment cost, privacy, failure recovery and node performance.','Review the test plan','/Nullwave-whitepaper.pdf#page=11'],
  ['Audit','Independent review would cover the implementation, assumptions and unresolved risks. No audit results are claimed.','Publish reviewer reports, fixes and repeat-test outcomes.','Risks and limits','/#wp-risks'],
  ['Decision','No date or coin sale has been announced. A launch decision depends on the evidence collected.','Review security, performance, operating costs and remaining concerns before deciding whether to launch.','Read the roadmap','/#wp-roadmap']
];
function progress(){
  const [name,desc,need,link,url]=milestones[phase];
  $('content').innerHTML=intro('Current phase · Research','Development progress','Select a phase to inspect its requirements. The timeline reflects the public proposal, with no projected launch date.')+
    '<div class="stages" role="group" aria-label="Development stage">'+milestones.map(([t],i)=>`<button data-phase="${i}" aria-pressed="${phase===i}">${t}</button>`).join('')+'</div>'+
    `<div class="panel info" aria-live="polite"><div><div class="status ${phase&&phase!==3?'wait':''}">${!phase?'In progress':phase===3?'Early version open':'Planned'}</div><h2>${name}</h2><p>${desc}</p></div><div><div class="micro">Evidence needed</div><p style="margin-top:14px">${need}</p><a class="link" href="${url}">${link} ↗</a></div></div>
    <div class="evidence"><h2>Public materials</h2><p class="hint">December 2026 · Research draft 0.3</p><br>
    <div class="line"><a href="#learn">Local classifier →</a><span>Working experiment</span></div>
    <div class="line"><a href="/#whitepaper">Web whitepaper ↗</a><span>Project proposal</span></div>
    <div class="line"><a href="/Nullwave-whitepaper.pdf">Illustrated PDF ↗</a><span>13 pages</span></div>
    <div class="line"><a href="https://github.com/eldinkorrani1/nullwave">Website source ↗</a><span>Public website and demos</span></div>
    <div class="line"><span>Network benchmarks and independent audit</span><strong>Pending</strong></div></div>`;
}
function route(){
  const key=location.hash.slice(1);
  page=Object.hasOwn(titles,key)?key:'brain';
  document.title='Nullwave Lab | '+titles[page];
  document.querySelectorAll('nav a').forEach(el=>{
    if(el.hash==='#'+(page==='learn'?'brain':page))el.setAttribute('aria-current','page');else el.removeAttribute('aria-current');
  });
  const scene=page==='brain'||page==='network';
  $('visual').hidden=!scene;$('content').hidden=scene;stage=0;
  if(scene)drawScene();
  else{
    view(page,0);
    if(page==='learn')openTraining($('content'),account, next=>{account=next});
    if(page==='wallet')walletView();
    if(page==='research')research();
    if(page==='progress')progress();
  }
  scrollTo(0,0);
  if(location.hash)$('lab').focus({preventScroll:true});
}
$('lab').addEventListener('click',e=>{
  const btn=e.target.closest('button');
  if(!btn)return;
  const d=btn.dataset,focus=btn.matches(':focus-visible');
  if(d.mode==='2'){location.hash='learn';return}
  if(d.mode!==undefined){mode=+d.mode;stage=0;drawScene()}
  if(d.stage!==undefined){stage=+d.stage;drawScene()}
  if(d.receipt!==undefined){receiptView=+d.receipt;showReceipt()}
  if(d.filter!==undefined){filter=+d.filter;research()}
  if(d.phase!==undefined){phase=+d.phase;progress()}
  switch(d.action){
    case 'next':stage=Math.min(3,stage+1);drawScene();break;
    case 'prev':stage=Math.max(0,stage-1);drawScene();break;
    case 'restart':stage=0;drawScene();break;
    case 'memory':mode=1;drawScene();break;
    case 'save':remember($('label').value);drawScene('Label saved for '+accounts[account]+'.');break;
    case 'forget':remember(null);drawScene('Label removed for '+accounts[account]+'.');break;
    case 'reload':drawScene(recall()?'Restored the saved label.':'No saved label for this account.');break;
    case 'bill':
    case 'try':
      wallet.payee=d.action==='bill'?0:example;
      wallet.amount=String(samples[wallet.payee].amount);
      location.hash='wallet';
      break;
    case 'reset':wallet=initial();receiptView=0;walletView();break;
    case 'submit':complete(false);break;
    case 'approve':complete(true);break;
    case 'again':review();$('amount').focus();break;
    case 'decline':wallet.pending=null;$('review').innerHTML='<p>Declined. The demo balance is unchanged.</p>'+go('New payment','again','text');break;
  }
  if(focus&&!btn.isConnected){
    const [k,v]=Object.entries(d)[0]||[];
    if(!k)return;
    const target=$('lab').querySelector('[data-'+k+'="'+v+'"]')||$('lab').querySelector(page==='wallet'?'#review button':'#inspector .actions .go,#inspector select');
    target?.focus({preventScroll:true});
  }
});
$('lab').addEventListener('input',e=>{
  if(page==='wallet'&&['amount','limit','pause','payee'].includes(e.target.id)){
    if(e.target.id==='payee')$('amount').value=samples[+e.target.value].amount;
    review();
  }
});
$('lab').addEventListener('change',e=>{
  if(e.target.id==='scenario'){example=+e.target.value;stage=0;drawScene();$('scenario').focus({preventScroll:true})}
  if(e.target.id==='account'){account=+e.target.value;drawScene();$('account').focus({preventScroll:true})}
});
addEventListener('hashchange',route);
route();
