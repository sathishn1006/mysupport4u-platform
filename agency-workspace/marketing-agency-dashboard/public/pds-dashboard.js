const $=id=>document.getElementById(id);
let taskRows=[];
const fmt=x=>Number.isFinite(Number(x))?Number(x).toFixed(2):'—';
const esc=value=>String(value??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
async function get(path){const r=await fetch(path,{credentials:'same-origin',cache:'no-store'});if(!r.ok)throw new Error((await r.json().catch(()=>({}))).error||'Unable to load analytics');return r.json()}
function metric(label,value){return '<div class="metric"><small>'+esc(label)+'</small><strong>'+esc(value)+'</strong></div>'}
function renderTasks(){
 const q=$('filter').value.trim().toLowerCase();
 const rows=taskRows.filter(t=>[t.task_id,t.status,t.priority].join(' ').toLowerCase().includes(q));
 $('tasks').innerHTML=rows.length?rows.map(t=>'<tr><td>'+esc(t.task_id)+'</td><td><span class="status">'+esc(t.status)+'</span></td><td>'+esc(t.priority)+'</td><td>'+esc(t.description_words)+'</td><td>'+esc(t.assignment_count)+'</td></tr>').join(''):'<tr><td colspan="5">No matching task records.</td></tr>';
 $('task-count').textContent=rows.length+' of '+taskRows.length+' records';
}
function csvDownload(filename,rows){
 if(!rows.length)return;
 const csv=rows.map(row=>row.map(v=>'"'+String(v??'').replace(/"/g,'""')+'"').join(',')).join('\r\n');
 const blob=new Blob(['\ufeff'+csv],{type:'text/csv;charset=utf-8'});
 const url=URL.createObjectURL(blob),a=document.createElement('a');a.href=url;a.download=filename;a.click();URL.revokeObjectURL(url);
}
function renderOperationalAnalytics(){
 const total=taskRows.length;
 const norm=s=>String(s||'').trim().toLowerCase();
 const completed=taskRows.filter(t=>norm(t.status)==='completed').length;
 const running=taskRows.filter(t=>['running','in progress'].includes(norm(t.status))).length;
 const attention=taskRows.filter(t=>['failed','blocked','partially completed','awaiting approval','awaiting clarification'].includes(norm(t.status))).length;
 const rate=total?((completed/total)*100).toFixed(1)+'%':'—';
 $('operational-kpis').innerHTML=metric('Tasks recorded',total)+metric('Completed',completed)+metric('In progress',running)+metric('Needs attention',attention)+metric('Recorded completion rate',rate);
 const employeeCounts=new Map();
 for(const task of taskRows)for(const name of (task.employee_names||[])){employeeCounts.set(name,(employeeCounts.get(name)||0)+1)}
 const employeeRows=[...employeeCounts.entries()].sort((a,b)=>b[1]-a[1]);
 $('employee-workload').innerHTML=employeeRows.length?employeeRows.map(([name,count])=>'<div class="model"><strong>'+esc(name)+'</strong><span>'+count+' assigned task records</span><div class="bar-track"><span class="bar-fill" style="width:'+Math.max(3,Math.round(count/Math.max(...employeeRows.map(x=>x[1]))*100))+'%"></span></div></div>').join(''):'<p>No employee assignments are recorded in the live ledger.</p>';
 const statuses=new Map();for(const task of taskRows){const key=String(task.status||'Not recorded');statuses.set(key,(statuses.get(key)||0)+1)}
 const statusRows=[...statuses.entries()].sort((a,b)=>b[1]-a[1]);
 $('status-distribution').innerHTML=statusRows.length?statusRows.map(([name,count])=>'<div class="model"><strong>'+esc(name)+'</strong><span>'+count+' tasks · '+(total?(count/total*100).toFixed(1):'0.0')+'%</span></div>').join(''):'<p>No task statuses are recorded.</p>';
 $('operational-note').textContent='Source: '+(total?'live Google Sheets task ledger':'Google Sheets task ledger (no records returned)')+'. Employee workload counts task assignments; one task assigned to multiple employees is counted once for each assigned employee. Completion rate = completed task records ÷ all returned task records.';
}
function loadHistory(){try{return JSON.parse(localStorage.getItem('pdsPredictionHistory')||'[]').slice(0,50)}catch{return []}}
function saveHistory(item){const rows=[item,...loadHistory()].slice(0,50);localStorage.setItem('pdsPredictionHistory',JSON.stringify(rows));renderHistory()}
function renderHistory(){
 const rows=loadHistory();
 $('prediction-history').innerHTML=rows.length?rows.map(x=>'<tr><td>'+esc(new Date(x.createdAt).toLocaleString())+'</td><td>'+esc(x.priority)+'</td><td>'+esc(x.outcome)+'</td><td>'+esc((Number(x.probability)*100).toFixed(1))+'%</td></tr>').join(''):'<tr><td colspan="4">No estimates saved in this browser yet.</td></tr>';
 $('history-count').textContent=rows.length+' saved estimates on this browser';
}
function renderModels(m){
 const entries=Object.entries(m.models||{});
 $('models').innerHTML=entries.length?'<div class="model-grid">'+entries.map(([name,v])=>'<div class="model"><strong>'+esc(name)+'</strong><span>Accuracy: '+fmt(v.accuracy)+'</span><span>Precision: '+fmt(v.precision)+'</span><span>Recall: '+fmt(v.recall)+'</span><span>F1: '+fmt(v.f1)+'</span><span>ROC-AUC: '+fmt(v.roc_auc)+'</span></div>').join('')+'</div>':'<p>Model evaluation is not available yet.</p>';
 const limits=(m.limitations||[]).map(esc).join(' ');
 $('warning').textContent='Selected by F1: '+(m.selected_model_by_f1||'None')+'. '+(limits||m.reason||'Review the evaluation before interpreting results.');
}
async function init(){
 try{
  const {report,role}=await get('/api/pds/summary');
  $('role').textContent=role==='admin'?'Admin workspace':'Analyst workspace';
  $('admin-panel').hidden=role!=='admin';$('analyst-panel').hidden=role!=='analyst';
  document.querySelector('.intro h1').textContent=role==='admin'?'Administration & Model Review':'Task Outcome Analysis';
  document.querySelector('.intro p:last-child').textContent=role==='admin'?'Review dataset quality, task history and model performance.':'Explore task history and estimate a proposed task outcome.';
  const d=report.dataset_summary||{},m=report.model_evaluation||{},counts=d.status_counts||{};
  const unsuccessful=Object.entries(counts).filter(([k])=>['failed','partially completed','blocked'].includes(k.toLowerCase())).reduce((a,[,v])=>a+Number(v||0),0);
  $('message').textContent=role==='admin'?'Admin access confirmed.':'Analyst access confirmed.';
  $('metrics').innerHTML=metric('Unique tasks',d.total_unique_tasks??'—')+metric('Completed',counts.completed??0)+metric('Unsuccessful',unsuccessful)+metric('Median description words (live ledger)', 'Loading');
  $('dataset-quality').innerHTML='<div class="quality-grid">'+metric('Labelled tasks',m.labelled_tasks??0)+metric('Training / test classes','Success '+(m.class_counts?.['1']??0)+' · Other '+(m.class_counts?.['0']??0))+metric('Missing creation dates',d.missing_created_at??'—')+metric('Held-out test rows',m.test_rows??'—')+'</div>';
  renderModels(m);
  const taskResult=await get('/api/pds/tasks');taskRows=Array.isArray(taskResult.tasks)?taskResult.tasks:[];
  const liveMedian=taskResult.live_summary?.median_description_words;\n  renderOperationalAnalytics();
  $('metrics').innerHTML=metric('Unique tasks',d.total_unique_tasks??'—')+metric('Completed',counts.completed??0)+metric('Unsuccessful',unsuccessful)+metric('Median description words (live ledger)',liveMedian??'Not available');
  $('task-count').textContent=(taskResult.live_summary?.task_count??taskRows.length)+' live Google Sheets records · separate from the 39-record model dataset';
  renderTasks();
  renderHistory();
 }catch(e){$('message').textContent=e.message+' — sign in with your PDS account.';$('message').className='message warning'}
}
$('filter').addEventListener('input',renderTasks);
$('export-tasks').addEventListener('click',()=>csvDownload('pds-task-history.csv',[['Task ID','Status','Priority','Description words','Assignments'],...taskRows.map(t=>[t.task_id,t.status,t.priority,t.description_words,t.assignment_count])]));
$('export-history').addEventListener('click',()=>{const rows=loadHistory();csvDownload('pds-prediction-history.csv',[['Created','Priority','Outcome','Completion probability'],...rows.map(x=>[x.createdAt,x.priority,x.outcome,x.probability])])});
$('predict-form').addEventListener('submit',async event=>{
 event.preventDefault();const out=$('prediction-result');out.textContent='Calculating estimate…';out.className='message';
 try{
  const payload={description:$('description').value,priority:$('priority').value,assignment_count:Number($('assignments').value),employee_count:Number($('employees').value),requires_approval:$('approval').checked,has_client_context:$('client').checked};
  const r=await fetch('/api/pds/predict',{method:'POST',headers:{'Content-Type':'application/json'},credentials:'same-origin',body:JSON.stringify(payload)});
  const data=await r.json();if(!r.ok)throw new Error(data.error||'Prediction failed');
  const p=data.prediction;
  out.textContent='Experimental estimate: '+p.predicted_outcome+' · Completion probability: '+(p.completion_probability*100).toFixed(1)+'% · '+(p.interpretation||'');
  out.className='warning';
  saveHistory({createdAt:new Date().toISOString(),priority:payload.priority,outcome:p.predicted_outcome,probability:p.completion_probability});
 }catch(e){out.textContent=e.message;out.className='warning'}
});
init();
