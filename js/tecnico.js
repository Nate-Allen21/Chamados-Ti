// ===== ÁREA DO TÉCNICO =====
let usuario = null;

document.addEventListener('DOMContentLoaded', () => {
  usuario = Sessao.requireAuth('tecnico');
  if (!usuario) return;

  document.getElementById('nomeUsuario').textContent = usuario.nome;
  document.getElementById('avatarLetra').textContent = usuario.nome.charAt(0).toUpperCase();

  renderizarDashboard();
});

function mostrarAba(aba, el) {
  document.querySelectorAll('[id^="aba-"]').forEach(x => x.style.display = 'none');
  document.getElementById('aba-' + aba).style.display = 'block';
  document.querySelectorAll('.nav-item').forEach(x => x.classList.remove('active'));
  if (el) el.classList.add('active');

  const titulos = { dashboard: 'Dashboard', chamados: 'Chamados Atribuídos', notebooks: 'Solicitações de Notebook' };
  document.getElementById('topbarTitle').textContent = titulos[aba] || '';

  if (aba === 'chamados') renderizarChamados();
  if (aba === 'notebooks') renderizarNotebooks();
  if (aba === 'dashboard') renderizarDashboard();
}

// ===== DASHBOARD =====
function renderizarDashboard() {
  const chamados = DB.getChamados().filter(c => c.tipo === 'chamado' && c.tecnicoId === usuario.id);
  const notebooks = DB.getNotebooks().filter(n => n.tecnicoId === usuario.id);

  const stats = [
    { label: 'Total Atendidos', value: chamados.filter(c => c.status === 'Finalizado').length, icon: '✅', cor: 'green' },
    { label: 'Pendentes', value: chamados.filter(c => c.status === 'Pendente').length, icon: '⏳', cor: 'yellow' },
    { label: 'Em Andamento', value: chamados.filter(c => c.status === 'Em andamento').length, icon: '🔧', cor: 'blue' },
    { label: 'Chamados Finalizados', value: chamados.filter(c => c.status === 'Finalizado').length, icon: '🏁', cor: 'green' },
    { label: 'NB Pendentes', value: notebooks.filter(n => n.status === 'Pendente').length + DB.getNotebooks().filter(n => n.status === 'Pendente' && !n.tecnicoId).length, icon: '💼', cor: 'purple' },
    { label: 'Entregas Realizadas', value: notebooks.filter(n => n.status === 'Entregue').length, icon: '📦', cor: 'pink' },
  ];

  document.getElementById('statsDash').innerHTML = stats.map(s => `
    <div class="stat-card">
      <div class="stat-icon ${s.cor}">${s.icon}</div>
      <div class="stat-info">
        <div class="stat-value">${s.value}</div>
        <div class="stat-label">${s.label}</div>
      </div>
    </div>
  `).join('');

  // Urgentes
  const todos = DB.getChamados().filter(c => c.tipo === 'chamado' && c.prioridade === 'Urgente' && c.status !== 'Finalizado');
  const tbody = document.getElementById('tabelaUrgentes');
  if (todos.length === 0) {
    tbody.innerHTML = `<tr><td colspan="6"><div class="empty-state"><div class="empty-icon">✅</div><p>Nenhum chamado urgente pendente.</p></div></td></tr>`;
  } else {
    tbody.innerHTML = todos.map(c => `
      <tr class="urgente-row">
        <td><span class="protocol-badge">${c.protocolo}</span></td>
        <td>${c.titulo}</td>
        <td>${c.solicitanteNome}</td>
        <td>${c.local}</td>
        <td>${badgeStatus(c.status)}</td>
        <td><button class="btn btn-warning btn-sm" onclick="abrirChamado('${c.id}')">🔧 Atender</button></td>
      </tr>
    `).join('');
  }
}

// ===== CHAMADOS =====
function renderizarChamados() {
  const tbody = document.getElementById('tabelaChamados');
  const busca = (document.getElementById('buscaChamados').value || '').toLowerCase();
  const filtroS = document.getElementById('filtroStatus').value;

  let chamados = DB.getChamados().filter(c => c.tipo === 'chamado' && c.tecnicoId === usuario.id);
  if (busca) chamados = chamados.filter(c => c.titulo.toLowerCase().includes(busca) || c.protocolo.toLowerCase().includes(busca));
  if (filtroS) chamados = chamados.filter(c => c.status === filtroS);
  chamados.sort((a, b) => new Date(b.dataCriacao) - new Date(a.dataCriacao));

  if (chamados.length === 0) {
    tbody.innerHTML = `<tr><td colspan="7"><div class="empty-state"><div class="empty-icon">🎫</div><p>Nenhum chamado atribuído a você.</p></div></td></tr>`;
    return;
  }

  tbody.innerHTML = chamados.map(c => {
    const urgente = c.prioridade === 'Urgente' ? 'class="urgente-row"' : '';
    return `
      <tr ${urgente}>
        <td><span class="protocol-badge">${c.protocolo}</span></td>
        <td>${c.titulo}</td>
        <td>${c.solicitanteNome}</td>
        <td>${badgePrioridade(c.prioridade)}</td>
        <td>${c.local}</td>
        <td>${badgeStatus(c.status)}</td>
        <td>
          <button class="btn btn-primary btn-sm" onclick="abrirChamado('${c.id}')">🔧 Gerenciar</button>
        </td>
      </tr>
    `;
  }).join('');
}

function abrirChamado(id) {
  const c = DB.getChamados().find(x => x.id === id);
  if (!c) return;

  document.getElementById('modalChamadoTitulo').textContent = `🎫 ${c.protocolo} — ${c.titulo}`;

  const finalizado = c.status === 'Finalizado';

  document.getElementById('modalChamadoBody').innerHTML = `
    <div style="display:grid;gap:14px;">
      <div style="display:flex;gap:10px;align-items:center;">
        ${badgeStatus(c.status)}
        ${badgePrioridade(c.prioridade)}
        ${c.prioridade === 'Urgente' ? '<span style="color:#7c3aed;font-weight:700;">⚡ URGENTE</span>' : ''}
      </div>
      <div style="display:grid;grid-template-columns:1fr 1fr;gap:10px;font-size:13px;">
        <div><strong>Solicitante:</strong><br>${c.solicitanteNome}</div>
        <div><strong>Local:</strong><br>${c.local}</div>
        <div><strong>Categoria:</strong><br>${c.categoria}</div>
        <div><strong>Data:</strong><br>${DB.formatarData(c.dataCriacao)}</div>
      </div>
      <div>
        <p style="font-size:11px;color:#9ca3af;text-transform:uppercase;font-weight:600;margin-bottom:4px;">Descrição</p>
        <p style="background:#f9fafb;padding:10px;border-radius:7px;border:1px solid #e5e7eb;font-size:13px;">${c.descricao}</p>
      </div>
      ${!finalizado ? `
      <div class="form-group" style="margin:0;">
        <label class="form-label">Alterar Status</label>
        <select class="form-control" id="novoStatus">
          <option value="Pendente" ${c.status==='Pendente'?'selected':''}>Pendente</option>
          <option value="Em andamento" ${c.status==='Em andamento'?'selected':''}>Em andamento</option>
          <option value="Finalizado">Finalizado</option>
        </select>
      </div>
      <div class="form-group" style="margin:0;">
        <label class="form-label">Observação do Técnico</label>
        <textarea class="form-control" id="obs_tecnico" rows="3" placeholder="Descreva o que foi feito...">${c.observacaoTecnico || ''}</textarea>
      </div>
      ` : `
      <div>
        <p style="font-size:11px;color:#9ca3af;text-transform:uppercase;font-weight:600;margin-bottom:4px;">Observação do Técnico</p>
        <p style="background:#d1fae5;padding:10px;border-radius:7px;border:1px solid #a7f3d0;font-size:13px;">${c.observacaoTecnico || '—'}</p>
      </div>
      <div class="alert alert-success">✅ Este chamado foi finalizado e não pode ser editado.</div>
      `}
    </div>
  `;

  document.getElementById('modalChamadoFooter').innerHTML = finalizado
    ? `<button class="btn btn-ghost" onclick="fecharModal('modalChamado')">Fechar</button>`
    : `
      <button class="btn btn-ghost" onclick="fecharModal('modalChamado')">Cancelar</button>
      <button class="btn btn-primary" onclick="salvarStatusChamado('${c.id}')">💾 Salvar Alterações</button>
    `;

  document.getElementById('modalChamado').classList.add('active');
}

function salvarStatusChamado(id) {
  const novoStatus = document.getElementById('novoStatus').value;
  const obs = document.getElementById('obs_tecnico').value.trim();

  const chamados = DB.getChamados();
  const idx = chamados.findIndex(c => c.id === id);
  if (idx === -1) return;

  chamados[idx].status = novoStatus;
  chamados[idx].observacaoTecnico = obs;
  chamados[idx].dataAtualizacao = DB.agora();

  DB.salvarChamados(chamados);
  fecharModal('modalChamado');
  renderizarChamados();
  renderizarDashboard();
  showToast('Chamado atualizado com sucesso!', 'success');
}

// ===== NOTEBOOKS =====
function renderizarNotebooks() {
  const tbody = document.getElementById('tabelaNotebooks');
  const notebooks = DB.getNotebooks();
  notebooks.sort((a, b) => new Date(b.dataCriacao) - new Date(a.dataCriacao));

  if (notebooks.length === 0) {
    tbody.innerHTML = `<tr><td colspan="7"><div class="empty-state"><div class="empty-icon">💼</div><p>Nenhuma solicitação.</p></div></td></tr>`;
    return;
  }

  tbody.innerHTML = notebooks.map(n => `
    <tr>
      <td><span class="protocol-badge">${n.protocolo}</span></td>
      <td>${n.solicitanteNome}</td>
      <td>${n.sala} / ${n.turma}</td>
      <td>${n.data ? new Date(n.data).toLocaleDateString('pt-BR') : '—'} ${n.horario}</td>
      <td><strong>${n.quantidade}</strong></td>
      <td>${badgeStatus(n.status)}</td>
      <td>
        ${n.status !== 'Entregue' && n.status !== 'Cancelado'
          ? `<button class="btn btn-success btn-sm" onclick="abrirNotebook('${n.id}')">📦 Gerenciar</button>`
          : `<button class="btn btn-ghost btn-sm" onclick="verNotebook('${n.id}')">👁 Ver</button>`
        }
      </td>
    </tr>
  `).join('');
}

function abrirNotebook(id) {
  const n = DB.getNotebooks().find(x => x.id === id);
  if (!n) return;

  document.getElementById('modalNbTitulo').textContent = `💼 ${n.protocolo} — Entrega de Notebooks`;
  document.getElementById('modalNbBody').innerHTML = `
    <div style="display:grid;gap:12px;font-size:13px;">
      <div style="display:grid;grid-template-columns:1fr 1fr;gap:10px;">
        <div><strong>Solicitante:</strong><br>${n.solicitanteNome}</div>
        <div><strong>Sala / Turma:</strong><br>${n.sala} / ${n.turma}</div>
        <div><strong>Data:</strong><br>${n.data ? new Date(n.data).toLocaleDateString('pt-BR') : '—'}</div>
        <div><strong>Horário:</strong><br>${n.horario}</div>
        <div><strong>Quantidade:</strong><br>${n.quantidade} notebooks</div>
        <div><strong>Status Atual:</strong><br>${badgeStatus(n.status)}</div>
      </div>
      ${n.observacoes ? `<div><strong>Observações:</strong><br>${n.observacoes}</div>` : ''}
      <div class="form-group" style="margin:0;">
        <label class="form-label">Atualizar Status</label>
        <select class="form-control" id="novoStatusNb">
          <option value="Pendente" ${n.status==='Pendente'?'selected':''}>Pendente</option>
          <option value="Em separação" ${n.status==='Em separação'?'selected':''}>Em separação</option>
          <option value="Em rota de entrega" ${n.status==='Em rota de entrega'?'selected':''}>Em rota de entrega</option>
          <option value="Entregue">Entregue</option>
          <option value="Cancelado">Cancelado</option>
        </select>
      </div>
    </div>
  `;

  document.getElementById('modalNbFooter').innerHTML = `
    <button class="btn btn-ghost" onclick="fecharModal('modalNotebook')">Cancelar</button>
    <button class="btn btn-success" onclick="salvarNotebook('${n.id}')">💾 Salvar</button>
  `;

  document.getElementById('modalNotebook').classList.add('active');
}

function salvarNotebook(id) {
  const novoStatus = document.getElementById('novoStatusNb').value;
  const notebooks = DB.getNotebooks();
  const idx = notebooks.findIndex(n => n.id === id);
  if (idx === -1) return;

  notebooks[idx].status = novoStatus;
  notebooks[idx].tecnicoId = usuario.id;
  notebooks[idx].tecnicoNome = usuario.nome;
  if (novoStatus === 'Entregue') {
    notebooks[idx].dataEntrega = DB.agora();
  }

  DB.salvarNotebooks(notebooks);
  fecharModal('modalNotebook');
  renderizarNotebooks();
  showToast('Solicitação atualizada!', 'success');
}

function verNotebook(id) {
  const n = DB.getNotebooks().find(x => x.id === id);
  if (!n) return;
  document.getElementById('modalNbTitulo').textContent = `💼 ${n.protocolo}`;
  document.getElementById('modalNbBody').innerHTML = `
    <div style="display:grid;gap:10px;font-size:13px;">
      <div style="display:grid;grid-template-columns:1fr 1fr;gap:10px;">
        <div><strong>Solicitante:</strong><br>${n.solicitanteNome}</div>
        <div><strong>Sala / Turma:</strong><br>${n.sala} / ${n.turma}</div>
        <div><strong>Data:</strong><br>${n.data ? new Date(n.data).toLocaleDateString('pt-BR') : '—'}</div>
        <div><strong>Horário:</strong><br>${n.horario}</div>
        <div><strong>Quantidade:</strong><br>${n.quantidade} notebooks</div>
        <div><strong>Status:</strong><br>${badgeStatus(n.status)}</div>
        ${n.dataEntrega ? `<div><strong>Entregue em:</strong><br>${DB.formatarData(n.dataEntrega)}</div>` : ''}
      </div>
    </div>
  `;
  document.getElementById('modalNbFooter').innerHTML = `<button class="btn btn-ghost" onclick="fecharModal('modalNotebook')">Fechar</button>`;
  document.getElementById('modalNotebook').classList.add('active');
}

function fecharModal(id) {
  document.getElementById(id).classList.remove('active');
}

function logout() {
  if (confirm('Deseja realmente sair do sistema?')) {
    Sessao.limpar();
    window.location.href = 'login.html';
  }
}
