/* ====== ELEMENTOS ====== */
const listaReceberEl = document.getElementById('lista-receber');
const listaPagarEl = document.getElementById('lista-pagar');
const listaHistoricoEl = document.getElementById('lista-historico');
const saldoEl = document.getElementById('saldo');
const totalReceberEl = document.getElementById('total-receber');
const totalPagarEl = document.getElementById('total-pagar');
const alertsArea = document.getElementById('alerts-area');

const btnAddReceber = document.getElementById('btn-add-receber');
const btnAddPagar = document.getElementById('btn-add-pagar');

const recDescr = document.getElementById('rec-descr');
const recValor = document.getElementById('rec-valor');
const recData = document.getElementById('rec-data');
const recRecorr = document.getElementById('rec-recorrencia');
const recInstallments = document.getElementById('rec-installments');

const pagDescr = document.getElementById('pag-descr');
const pagValor = document.getElementById('pag-valor');
const pagData = document.getElementById('pag-data');
const pagRecorr = document.getElementById('pag-recorrencia');
const pagInstallments = document.getElementById('pag-installments');

const btnRequestNotif = document.getElementById('btn-request-notif');
const btnInstall = document.getElementById('btn-install');

const btnExport = document.getElementById('btn-export');
const fileImport = document.getElementById('file-import');

let data = JSON.parse(localStorage.getItem('financas_v2')) || { receber: [], pagar: [], historico: [] };

/* ====== UI helpers ====== */
function save(){ localStorage.setItem('financas_v2', JSON.stringify(data)); }
function formatMoney(v){ return v.toLocaleString('pt-BR', {minimumFractionDigits:2, maximumFractionDigits:2}); }
function parseDate(d){ return new Date(d + 'T00:00:00'); }
function todayISO(){ const d=new Date(); return d.toISOString().slice(0,10); }
function escapeHtml(s){ return String(s).replace(/[&<>"']/g, m => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":"&#39;"}[m])); }

function showInAppAlert(message, kind='warn', ms=6000){
  const el = document.createElement('div');
  el.className = 'alert ' + (kind === 'danger' ? 'danger' : 'warn');
  el.innerHTML = `<div class="title">${message}</div><div class="time">${new Date().toLocaleString()}</div>`;
  alertsArea.appendChild(el);
  setTimeout(()=> el.remove(), ms);
}

/* ====== RENDER ====== */
function render(){
  listaReceberEl.innerHTML = '';
  listaPagarEl.innerHTML = '';
  listaHistoricoEl.innerHTML = '';

  let totRec = 0, totPag = 0;

  data.receber.sort((a,b)=> new Date(a.date) - new Date(b.date));
  data.pagar.sort((a,b)=> new Date(a.date) - new Date(b.date));
  data.historico.sort((a,b)=> new Date(b.date) - new Date(a.date)); // recente primeiro

  data.receber.forEach((item,i)=>{
    totRec += item.amount;
    const li = document.createElement('li');
    li.innerHTML = `
      <div class="item-left">
        <strong>${escapeHtml(item.desc)}</strong>
        <span class="small">${item.date} • ${item.recType}${item.recExtra?(' • '+item.recExtra):''}</span>
      </div>
      <div class="item-right">
        <span>R$ ${formatMoney(item.amount)}</span>
        <button class="icon" data-action="edit-rec" data-i="${i}">✎</button>
        <button class="icon" data-action="mark-rec" data-i="${i}">✓</button>
        <button class="icon" data-action="del-rec" data-i="${i}">🗑</button>
      </div>`;
    listaReceberEl.appendChild(li);
  });

  data.pagar.forEach((item,i)=>{
    totPag += item.amount;
    const li = document.createElement('li');
    li.innerHTML = `
      <div class="item-left">
        <strong>${escapeHtml(item.desc)}</strong>
        <span class="small">${item.date} • ${item.recType}${item.recExtra?(' • '+item.recExtra):''}</span>
      </div>
      <div class="item-right">
        <span>R$ ${formatMoney(item.amount)}</span>
        <button class="icon" data-action="edit-pag" data-i="${i}">✎</button>
        <button class="icon" data-action="mark-pag" data-i="${i}">✓</button>
        <button class="icon" data-action="del-pag" data-i="${i}">🗑</button>
      </div>`;
    listaPagarEl.appendChild(li);
  });

  data.historico.forEach((item,i)=>{
    const li = document.createElement('li');
    li.innerHTML = `
      <div class="item-left">
        <strong>${escapeHtml(item.desc)}</strong>
        <span class="small">${item.date} • ${item.type} ${item.note?('• '+escapeHtml(item.note)) : ''}</span>
      </div>
      <div class="item-right">
        <span>R$ ${formatMoney(item.amount)}</span>
      </div>`;
    listaHistoricoEl.appendChild(li);
  });

  saldoEl.textContent = 'R$ ' + formatMoney(totRec - totPag);
  totalReceberEl.textContent = 'R$ ' + formatMoney(totRec);
  totalPagarEl.textContent = 'R$ ' + formatMoney(totPag);

  save();
}

/* ====== ADICIONAR / EDITAR ====== */
let editRecIndex = null;
let editPagIndex = null;

recRecorr.addEventListener('change', ()=> recInstallments.style.display = recRecorr.value === 'installment' ? 'block' : 'none');
pagRecorr.addEventListener('change', ()=> pagInstallments.style.display = pagRecorr.value === 'installment' ? 'block' : 'none');

btnAddReceber.addEventListener('click', ()=>{
  const desc = recDescr.value.trim();
  const amount = parseFloat(recValor.value);
  const date = recData.value;
  const recType = recRecorr.value;
  const installments = parseInt(recInstallments.value) || 0;

  if(!desc || !date || !amount || isNaN(amount)) return showInAppAlert('Preencha descrição, valor e data', 'warn');

  // se parcelado: cria N parcelas (simples)
  if(recType === 'installment' && installments > 1){
    const parcelaVal = +(amount / installments).toFixed(2);
    for(let k=0;k<installments;k++){
      const d = new Date(date);
      d.setMonth(d.getMonth() + k);
      data.receber.push({ desc: `${desc} (Parcela ${k+1}/${installments})`, amount: parcelaVal, date: d.toISOString().slice(0,10), recType:'parcelado', recExtra:`${installments}x` , notified:false });
    }
  } else {
    data.receber.push({ desc, amount, date, recType: recType === 'none' ? 'único' : recType, recExtra: recType==='installment' ? `${installments}x` : '', notified:false });
  }

  recDescr.value=''; recValor.value=''; recData.value=''; recRecorr.value='none'; recInstallments.value=''; recInstallments.style.display='none';
  render();
});

btnAddPagar.addEventListener('click', ()=>{
  const desc = pagDescr.value.trim();
  const amount = parseFloat(pagValor.value);
  const date = pagData.value;
  const recType = pagRecorr.value;
  const installments = parseInt(pagInstallments.value) || 0;

  if(!desc || !date || !amount || isNaN(amount)) return showInAppAlert('Preencha descrição, valor e data', 'warn');

  if(recType === 'installment' && installments > 1){
    const parcelaVal = +(amount / installments).toFixed(2);
    for(let k=0;k<installments;k++){
      const d = new Date(date);
      d.setMonth(d.getMonth() + k);
      data.pagar.push({ desc: `${desc} (Parcela ${k+1}/${installments})`, amount: parcelaVal, date: d.toISOString().slice(0,10), recType:'parcelado', recExtra:`${installments}x`, notified:false });
    }
  } else {
    data.pagar.push({ desc, amount, date, recType: recType === 'none' ? 'único' : recType, recExtra: recType==='installment' ? `${installments}x` : '', notified:false });
  }

  pagDescr.value=''; pagValor.value=''; pagData.value=''; pagRecorr.value='none'; pagInstallments.value=''; pagInstallments.style.display='none';
  render();
});

/* ====== DELEÇÃO / EDIÇÃO / MARCAR COMO PAGO ====== */
document.addEventListener('click', (ev)=>{
  const btn = ev.target.closest('button[data-action]');
  if(!btn) return;
  const action = btn.dataset.action;
  const i = Number(btn.dataset.i);

  if(action === 'del-rec'){
    if(confirm('Tem certeza que quer excluir esta entrada a receber?')) {
      data.receber.splice(i,1);
      render();
      showInAppAlert('Entrada excluída', 'warn', 3000);
    }
  } else if(action === 'del-pag'){
    if(confirm('Tem certeza que quer excluir esta conta a pagar?')) {
      data.pagar.splice(i,1);
      render();
      showInAppAlert('Conta excluída', 'warn', 3000);
    }
  } else if(action === 'edit-rec'){
    // preencher formulário de receber para edição
    const it = data.receber[i];
    recDescr.value = it.desc; recValor.value = it.amount; recData.value = it.date;
    recRecorr.value = it.recType === 'parcelado' ? 'installment' : (it.recType==='único' ? 'none' : it.recType);
    recInstallments.value = it.recExtra? parseInt(it.recExtra) : '';
    recInstallments.style.display = recRecorr.value === 'installment' ? 'block' : 'none';
    document.getElementById('btn-add-receber').style.display='none';
    document.getElementById('btn-update-receber').style.display='inline-block';
    document.getElementById('btn-cancel-edit-rec').style.display='inline-block';
    editRecIndex = i;
  } else if(action === 'edit-pag'){
    const it = data.pagar[i];
    pagDescr.value = it.desc; pagValor.value = it.amount; pagData.value = it.date;
    pagRecorr.value = it.recType === 'parcelado' ? 'installment' : (it.recType==='único' ? 'none' : it.recType);
    pagInstallments.value = it.recExtra? parseInt(it.recExtra) : '';
    pagInstallments.style.display = pagRecorr.value === 'installment' ? 'block' : 'none';
    document.getElementById('btn-add-pagar').style.display='none';
    document.getElementById('btn-update-pagar').style.display='inline-block';
    document.getElementById('btn-cancel-edit-pag').style.display='inline-block';
    editPagIndex = i;
  } else if(action === 'mark-rec'){
    // marcar como recebido: mover para histórico
    const it = data.receber.splice(i,1)[0];
    data.historico.push({ desc: it.desc, amount: it.amount, date: todayISO(), type: 'recebido', note: `Data original ${it.date}` });
    render();
    showInAppAlert('Marcado como recebido', 'warn', 3000);
  } else if(action === 'mark-pag'){
    // marcar como pago: mover para histórico
    const it = data.pagar.splice(i,1)[0];
    data.historico.push({ desc: it.desc, amount: it.amount, date: todayISO(), type: 'pago', note: `Data original ${it.date}` });
    render();
    showInAppAlert('Marcado como pago', 'warn', 3000);
  }
});

/* ====== SALVAR E CANCELAR EDIÇÃO ====== */
document.getElementById('btn-update-receber').addEventListener('click', ()=>{
  if(editRecIndex === null) return;
  const desc = recDescr.value.trim();
  const amount = parseFloat(recValor.value);
  const date = recData.value;
  const recType = recRecorr.value;
  const installments = parseInt(recInstallments.value) || 0;
  if(!desc || !date || !amount || isNaN(amount)) return showInAppAlert('Preencha descrição, valor e data', 'warn');

  data.receber[editRecIndex] = { desc, amount, date, recType: recType === 'none' ? 'único' : recType, recExtra: recType==='installment' ? `${installments}` : '', notified:false };
  editRecIndex = null;
  document.getElementById('btn-add-receber').style.display='inline-block';
  document.getElementById('btn-update-receber').style.display='none';
  document.getElementById('btn-cancel-edit-rec').style.display='none';
  recDescr.value=''; recValor.value=''; recData.value=''; recRecorr.value='none'; recInstallments.value=''; recInstallments.style.display='none';
  render();
});

document.getElementById('btn-cancel-edit-rec').addEventListener('click', ()=>{
  editRecIndex = null;
  document.getElementById('btn-add-receber').style.display='inline-block';
  document.getElementById('btn-update-receber').style.display='none';
  document.getElementById('btn-cancel-edit-rec').style.display='none';
  recDescr.value=''; recValor.value=''; recData.value=''; recRecorr.value='none'; recInstallments.value=''; recInstallments.style.display='none';
});

document.getElementById('btn-update-pagar').addEventListener('click', ()=>{
  if(editPagIndex === null) return;
  const desc = pagDescr.value.trim();
  const amount = parseFloat(pagValor.value);
  const date = pagData.value;
  const recType = pagRecorr.value;
  const installments = parseInt(pagInstallments.value) || 0;
  if(!desc || !date || !amount || isNaN(amount)) return showInAppAlert('Preencha descrição, valor e data', 'warn');

  data.pagar[editPagIndex] = { desc, amount, date, recType: recType === 'none' ? 'único' : recType, recExtra: recType==='installment' ? `${installments}` : '', notified:false };
  editPagIndex = null;
  document.getElementById('btn-add-pagar').style.display='inline-block';
  document.getElementById('btn-update-pagar').style.display='none';
  document.getElementById('btn-cancel-edit-pag').style.display='none';
  pagDescr.value=''; pagValor.value=''; pagData.value=''; pagRecorr.value='none'; pagInstallments.value=''; pagInstallments.style.display='none';
  render();
});

document.getElementById('btn-cancel-edit-pag').addEventListener('click', ()=>{
  editPagIndex = null;
  document.getElementById('btn-add-pagar').style.display='inline-block';
  document.getElementById('btn-update-pagar').style.display='none';
  document.getElementById('btn-cancel-edit-pag').style.display='none';
  pagDescr.value=''; pagValor.value=''; pagData.value=''; pagRecorr.value='none'; pagInstallments.value=''; pagInstallments.style.display='none';
});

/* ====== EXPORT / IMPORT ====== */
btnExport.addEventListener('click', ()=>{
  const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url; a.download = `financas-backup-${new Date().toISOString().slice(0,10)}.json`;
  document.body.appendChild(a); a.click(); a.remove(); URL.revokeObjectURL(url);
});

fileImport.addEventListener('change', (e)=>{
  const f = e.target.files[0];
  if(!f) return;
  const reader = new FileReader();
  reader.onload = () => {
    try {
      const imported = JSON.parse(reader.result);
      if(imported.receber && imported.pagar){
        data = imported;
        render();
        showInAppAlert('Backup importado com sucesso', 'warn', 4000);
      } else {
        showInAppAlert('Arquivo inválido', 'danger', 4000);
      }
    } catch(err){
      showInAppAlert('Erro ao ler arquivo', 'danger', 4000);
    }
  };
  reader.readAsText(f);
});

/* ====== NOTIFICAÇÕES ====== */
btnRequestNotif.addEventListener('click', async () => {
  if (!('Notification' in window)) {
    showInAppAlert('Seu navegador não suporta notificações', 'warn');
    return;
  }
  const perm = await Notification.requestPermission();
  if (perm === 'granted') {
    showInAppAlert('Notificações ativadas!', 'warn', 4000);
  } else {
    showInAppAlert('Notificações negadas. Usaremos alertas na tela.', 'warn', 4000);
  }
});

function notifyUser(title, body){
  if (navigator.serviceWorker && navigator.serviceWorker.getRegistration) {
    navigator.serviceWorker.getRegistration().then(reg => {
      if (reg && reg.showNotification && Notification.permission === 'granted') {
        reg.showNotification(title, { body, icon: 'icon-192.png', badge: 'icon-192.png', tag: title });
        return;
      } else {
        try {
          if (Notification.permission === 'granted') {
            new Notification(title, { body, icon: 'icon-192.png' });
            return;
          }
        } catch(e){}
      }
      showInAppAlert(`${title} — ${body}`, (title.toLowerCase().includes('venc')||title.toLowerCase().includes('atras')) ? 'danger' : 'warn', 8000);
    }).catch(()=> {
      try { if (Notification.permission === 'granted') new Notification(title, { body, icon: 'icon-192.png' }); }
      catch(e){ showInAppAlert(`${title} — ${body}`, 'warn', 8000); }
    });
  } else {
    try { if (Notification.permission === 'granted') new Notification(title, { body, icon: 'icon-192.png' }); }
    catch(e){ showInAppAlert(`${title} — ${body}`, 'warn', 8000); }
  }
}

/* ====== VENCIMENTOS E RECURRÊNCIAS ====== */
function checkDueAndNotify(){
  const now = new Date();
  const daysAhead = 2; // notifica vencimentos próximos em X dias

  const checkList = [
    ...data.receber.map(it => ({...it, type:'receber'})),
    ...data.pagar.map(it => ({...it, type:'pagar'}))
  ];

  checkList.forEach(item => {
    const dt = parseDate(item.date);
    const diffDays = Math.floor((dt - new Date(now.getFullYear(), now.getMonth(), now.getDate())) / (1000*60*60*24));
    let shouldNotify = false;
    let title = '';
    if (diffDays < 0) {
      shouldNotify = true;
      title = `${item.type === 'pagar' ? 'Conta vencida' : 'Recebimento atrasado'}: ${item.desc}`;
    } else if (diffDays === 0) {
      shouldNotify = true;
      title = `${item.type === 'pagar' ? 'Conta vence hoje' : 'Recebimento hoje'}: ${item.desc}`;
    } else if (diffDays <= daysAhead) {
      shouldNotify = true;
      title = `${item.type === 'pagar' ? 'Conta vencendo em ' : 'Recebimento em '} ${diffDays} dia(s): ${item.desc}`;
    }

    if (shouldNotify && !item.notified) {
      notifyUser(title, `R$ ${formatMoney(item.amount)} — ${item.date}`);
      // marcar notificado (procura e altera no array original)
      markNotified(item);
    }

    // reset flag se estiver longe
    if (diffDays > daysAhead) {
      resetNotified(item);
    }
  });

  // processar recorrências mensais e anuais automaticamente:
  autoCreateRecurrences();

  save();
}

function markNotified(item){
  // busca por referência aproximada nos arrays
  ['receber','pagar'].forEach(col => {
    data[col].forEach(it => {
      if(it.desc === item.desc && it.amount === item.amount && it.date === item.date && !it.notified) it.notified = true;
    });
  });
}
function resetNotified(item){
  ['receber','pagar'].forEach(col => {
    data[col].forEach(it => {
      if(it.desc === item.desc && it.amount === item.amount && it.date === item.date && it.notified) it.notified = false;
    });
  });
}

/* Auto criar próximas ocorrências para itens recorrentes:
   - mensal: ao ultrapassar a data (vencida e não marcada), cria próxima parcela mensal
   - yearly: similar anual
   Observação: execução simplificada para uso local. */
function autoCreateRecurrences(){
  const now = new Date();
  ['receber','pagar'].forEach(col => {
    for(let i=data[col].length-1;i>=0;i--){
      const it = data[col][i];
      if(it.recType === 'monthly' || it.recType === 'yearly'){
        const dt = parseDate(it.date);
        // se a data já passou e não foi marcada, cria a próxima e marca notified para evitar spams
        if(dt < new Date(new Date().getFullYear(), new Date().getMonth(), new Date().getDate())){
          let next = new Date(it.date);
          if(it.recType === 'monthly') next.setMonth(next.getMonth()+1);
          if(it.recType === 'yearly') next.setFullYear(next.getFullYear()+1);
          // evita duplicar se já existir uma entrada igual
          const exists = data[col].some(e => e.desc === it.desc && e.date === next.toISOString().slice(0,10) && Math.abs(e.amount - it.amount) < 0.01);
          if(!exists){
            data[col].push({ desc: it.desc, amount: it.amount, date: next.toISOString().slice(0,10), recType: it.recType, recExtra: it.recExtra || '', notified:false });
          }
          // opcional: se quiser, podemos mover o item vencido automaticamente para histórico como não pago/recebido; por enquanto só geramos próxima ocorrência.
          it.notified = true;
        }
      }
    }
  });
}

/* ====== LOOP ====== */
render();
checkDueAndNotify();
setInterval(checkDueAndNotify, 60 * 1000);

/* ====== EXPORTAÇÕES / UTILS FINAIS ====== */
// já implementado export/import acima
