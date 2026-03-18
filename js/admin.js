// ===== ÁREA DO ADMINISTRADOR =====
let usuario = null;
let editandoId = null;
let editandoPerfil = null;

document.addEventListener('DOMContentLoaded', () => {
  usuario = Sessao.requireAuth('admin');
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

  const titulos = { dashboard: 'Dashboard', chamados: 'Todos os Chamados', notebooks: 'Solicitações de Notebook', usuarios: 'Usuários & Técnicos' };
  document.getElementById('topbarTitle').textContent = titulos[aba] || '';

  if (aba === 'chamados') renderizarChamados();
  if (aba === 'notebooks') renderizarNotebooks();
  if (aba === 'usuarios') { renderizarSolicitantes(); renderizarTecnicos(); }
  if (aba === 'dashboard') renderizarDashboard();
}

function mostrarTabUsuario(tab, el) {
  document.querySelectorAll('.tab-content').forEach(x => x.classList.remove('active'));
  document.querySelectorAll('.tab-btn').forEach(x => x.classList.remove('active'));
  document.getElementById('tab-' + tab).classList.add('active');
  if (el) el.classList.add('active');
}

// ===== DASHBOARD =====
function renderizarDashboard() {
  const usuarios = DB.getUsuarios();
  const chamados = DB.getChamados().filter(c => c.tipo === 'chamado');
  const notebooks = DB.getNotebooks();

  const stats = [
    { label: 'Usuários Cadastrados', value: usuarios.filter(u => u.perfil === 'solicitante').length, icon: '👤', cor: 'blue' },
    { label: 'Técnicos Cadastrados', value: usuarios.filter(u => u.perfil === 'tecnico').length, icon: '🔧', cor: 'green' },
    { label: 'Total de Chamados', value: chamados.length, icon: '🎫', cor: 'purple' },
    { label: 'Chamados Pendentes', value: chamados.filter(c => c.status === 'Pendente').length, icon: '⏳', cor: 'yellow' },
    { label: 'Em Andamento', value: chamados.filter(c => c.status === 'Em andamento').length, icon: '🔨', cor: 'blue' },
    { label: 'Finalizados', value: chamados.filter(c => c.status === 'Finalizado').length, icon: '✅', cor: 'green' },
    { label: 'NB Pendentes', value: notebooks.filter(n => n.status === 'Pendente').length, icon: '💼', cor: 'red' },
  ];

  document.getElementById('statsAdmin').innerHTML = stats.map(s => `
    <div class="stat-card">
      <div class="stat-icon ${s.cor}">${s.icon}</div>
      <div class="stat-info">
        <div class="stat-value">${s.value}</div>
        <div class="stat-label">${s.label}</div>
      </div>
    </div>
  `).join('');

  const ultimosChamados = [...chamados].sort((a,b) => new Date(b.dataCriacao)-new Date(a.dataCriacao)).slice(0, 5);
  document.getElementById('tabelaUltimosChamados').innerHTML = ultimosChamados.length
    ? ultimosChamados.map(c => `<tr><td><span class="protocol-badge">${c.protocolo}</span></td><td>${c.titulo}</td><td>${badgeStatus(c.status)}</td></tr>`).join('')
    : `<tr><td colspan="3"><div class="empty-state"><p>Nenhum chamado.</p></div></td></tr>`;

  const ultimosNb = [...notebooks].sort((a,b) => new Date(b.dataCriacao)-new Date(a.dataCriacao)).slice(0, 5);
  document.getElementById('tabelaUltimosNb').innerHTML = ultimosNb.length
    ? ultimosNb.map(n => `<tr><td><span class="protocol-badge">${n.protocolo}</span></td><td>${n.sala}</td><td>${badgeStatus(n.status)}</td></tr>`).join('')
    : `<tr><td colspan="3"><div class="empty-state"><p>Nenhuma solicitação.</p></div></td></tr>`;
}

// ===== CHAMADOS =====
function renderizarChamados() {
  const tbody = document.getElementById('tabelaChamados');
  const busca = (document.getElementById('buscaChamados').value || '').toLowerCase();
  const filtroS = document.getElementById('filtroStatusCh').value;
  const filtroP = document.getElementById('filtroPrioridadeCh').value;

  let chamados = DB.getChamados().filter(c => c.tipo === 'chamado');
  if (busca) chamados = chamados.filter(c => c.titulo.toLowerCase().includes(busca) || c.protocolo.toLowerCase().includes(busca) || c.solicitanteNome.toLowerCase().includes(busca));
  if (filtroS) chamados = chamados.filter(c => c.status === filtroS);
  if (filtroP) chamados = chamados.filter(c => c.prioridade === filtroP);
  chamados.sort((a, b) => new Date(b.dataCriacao) - new Date(a.dataCriacao));

  if (chamados.length === 0) {
    tbody.innerHTML = `<tr><td colspan="8"><div class="empty-state"><div class="empty-icon">🎫</div><p>Nenhum chamado encontrado.</p></div></td></tr>`;
    return;
  }

  tbody.innerHTML = chamados.map(c => {
    const urgente = c.prioridade === 'Urgente' ? 'class="urgente-row"' : '';
    return `
      <tr ${urgente}>
        <td><span class="protocol-badge">${c.protocolo}</span></td>
        <td>${c.titulo}</td>
        <td>${c.solicitanteNome}</td>
        <td>${c.categoria}</td>
        <td>${badgePrioridade(c.prioridade)}</td>
        <td>${badgeStatus(c.status)}</td>
        <td>${c.tecnicoNome || '<span style="color:#9ca3af">—</span>'}</td>
        <td>
          <button class="btn btn-outline btn-sm" onclick="abrirAtribuir('${c.id}')">👤 Atribuir</button>
        </td>
      </tr>
    `;
  }).join('');
}

function abrirAtribuir(chamadoId) {
  const c = DB.getChamados().find(x => x.id === chamadoId);
  if (!c) return;
  const tecnicos = DB.getUsuarios().filter(u => u.perfil === 'tecnico' && u.ativo);

  document.getElementById('modalAtribuirBody').innerHTML = `
    <p style="margin-bottom:12px;font-size:13.5px;">
      Chamado: <strong>${c.protocolo} — ${c.titulo}</strong>
    </p>
    <div class="form-group">
      <label class="form-label">Selecionar Técnico</label>
      <select class="form-control" id="selectTecnico">
        <option value="">Sem técnico atribuído</option>
        ${tecnicos.map(t => `<option value="${t.id}" ${c.tecnicoId === t.id ? 'selected' : ''}>${t.nome}</option>`).join('')}
      </select>
    </div>
  `;

  document.getElementById('btnAtribuir').onclick = () => salvarAtribuicao(chamadoId);
  document.getElementById('modalAtribuir').classList.add('active');
}

function salvarAtribuicao(chamadoId) {
  const tecnicoId = document.getElementById('selectTecnico').value;
  const chamados = DB.getChamados();
  const idx = chamados.findIndex(c => c.id === chamadoId);
  if (idx === -1) return;

  if (tecnicoId) {
    const tecnico = DB.getUsuarios().find(u => u.id === tecnicoId);
    chamados[idx].tecnicoId = tecnicoId;
    chamados[idx].tecnicoNome = tecnico ? tecnico.nome : '';
  } else {
    chamados[idx].tecnicoId = null;
    chamados[idx].tecnicoNome = null;
  }
  chamados[idx].dataAtualizacao = DB.agora();

  DB.salvarChamados(chamados);
  fecharModal('modalAtribuir');
  renderizarChamados();
  showToast('Técnico atribuído com sucesso!', 'success');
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
      <td><span style="color:#9ca3af;font-size:13px;">${n.tecnicoNome || '—'}</span></td>
    </tr>
  `).join('');
}

// ===== USUÁRIOS =====
function renderizarSolicitantes() {
  const tbody = document.getElementById('tabelaSolicitantes');
  const solicitantes = DB.getUsuarios().filter(u => u.perfil === 'solicitante');

  if (solicitantes.length === 0) {
    tbody.innerHTML = `<tr><td colspan="6"><div class="empty-state"><p>Nenhum solicitante cadastrado.</p></div></td></tr>`;
    return;
  }

  tbody.innerHTML = solicitantes.map(u => `
    <tr>
      <td><strong>${u.nome}</strong></td>
      <td>${u.usuario}</td>
      <td>${u.email}</td>
      <td>${u.setor || '—'}</td>
      <td>${u.ativo ? '<span class="badge badge-finalizado">Ativo</span>' : '<span class="badge badge-cancelado">Inativo</span>'}</td>
      <td style="display:flex;gap:6px;">
        <button class="btn btn-outline btn-sm" onclick="abrirModalCadastro('solicitante', '${u.id}')">✏️</button>
        <button class="btn btn-danger btn-sm" onclick="confirmarExclusao('${u.id}')">🗑</button>
      </td>
    </tr>
  `).join('');
}

function renderizarTecnicos() {
  const tbody = document.getElementById('tabelaTecnicos');
  const tecnicos = DB.getUsuarios().filter(u => u.perfil === 'tecnico');

  if (tecnicos.length === 0) {
    tbody.innerHTML = `<tr><td colspan="6"><div class="empty-state"><p>Nenhum técnico cadastrado.</p></div></td></tr>`;
    return;
  }

  tbody.innerHTML = tecnicos.map(u => `
    <tr>
      <td><strong>${u.nome}</strong></td>
      <td>${u.usuario}</td>
      <td>${u.email}</td>
      <td>${u.especialidade || '—'}</td>
      <td>${u.ativo ? '<span class="badge badge-finalizado">Ativo</span>' : '<span class="badge badge-cancelado">Inativo</span>'}</td>
      <td style="display:flex;gap:6px;">
        <button class="btn btn-outline btn-sm" onclick="abrirModalCadastro('tecnico', '${u.id}')">✏️</button>
        <button class="btn btn-danger btn-sm" onclick="confirmarExclusao('${u.id}')">🗑</button>
      </td>
    </tr>
  `).join('');
}

function abrirModalCadastro(perfil, id = null) {
  editandoId = id;
  editandoPerfil = perfil;

  const u = id ? DB.getUsuarios().find(x => x.id === id) : null;
  const titulo = id ? `✏️ Editar ${perfil === 'tecnico' ? 'Técnico' : 'Solicitante'}` : `➕ Novo ${perfil === 'tecnico' ? 'Técnico' : 'Solicitante'}`;

  document.getElementById('modalCadastroTitulo').textContent = titulo;
  document.getElementById('modalCadastroBody').innerHTML = `
    <div class="form-row">
      <div class="form-group">
        <label class="form-label">Nome Completo *</label>
        <input class="form-control" id="cad_nome" value="${u?.nome || ''}" placeholder="Nome do usuário">
      </div>
      <div class="form-group">
        <label class="form-label">Usuário (login) *</label>
        <input class="form-control" id="cad_usuario" value="${u?.usuario || ''}" placeholder="Ex: joao.silva">
      </div>
    </div>
    <div class="form-row">
      <div class="form-group">
        <label class="form-label">E-mail *</label>
        <input class="form-control" id="cad_email" type="email" value="${u?.email || ''}" placeholder="email@escola.edu">
      </div>
      <div class="form-group">
        <label class="form-label">Senha *</label>
        <input class="form-control" id="cad_senha" type="password" placeholder="${id ? 'Deixe em branco para manter' : 'Senha de acesso'}">
      </div>
    </div>
    ${perfil === 'tecnico'
      ? `<div class="form-group">
          <label class="form-label">Especialidade</label>
          <input class="form-control" id="cad_extra" value="${u?.especialidade || ''}" placeholder="Ex: Redes, Hardware...">
        </div>`
      : `<div class="form-group">
          <label class="form-label">Setor</label>
          <input class="form-control" id="cad_extra" value="${u?.setor || ''}" placeholder="Ex: Matemática, Português...">
        </div>`
    }
    ${id ? `
    <div class="form-group">
      <label class="form-label">Status</label>
      <select class="form-control" id="cad_ativo">
        <option value="1" ${u?.ativo ? 'selected' : ''}>Ativo</option>
        <option value="0" ${!u?.ativo ? 'selected' : ''}>Inativo</option>
      </select>
    </div>` : ''}
  `;

  document.getElementById('modalCadastro').classList.add('active');
}

function salvarCadastro() {
  const nome = document.getElementById('cad_nome').value.trim();
  const usuario = document.getElementById('cad_usuario').value.trim();
  const email = document.getElementById('cad_email').value.trim();
  const senha = document.getElementById('cad_senha').value.trim();
  const extra = document.getElementById('cad_extra')?.value.trim() || '';
  const ativoEl = document.getElementById('cad_ativo');
  const ativo = ativoEl ? ativoEl.value === '1' : true;

  if (!nome || !usuario || !email || (!editandoId && !senha)) {
    showToast('Preencha todos os campos obrigatórios.', 'error');
    return;
  }

  const usuarios = DB.getUsuarios();

  // Verificar usuário duplicado
  const duplicado = usuarios.find(u => u.usuario === usuario && u.id !== editandoId);
  if (duplicado) {
    showToast('Esse nome de usuário já está em uso.', 'error');
    return;
  }

  if (editandoId) {
    const idx = usuarios.findIndex(u => u.id === editandoId);
    if (idx === -1) return;
    usuarios[idx].nome = nome;
    usuarios[idx].usuario = usuario;
    usuarios[idx].email = email;
    if (senha) usuarios[idx].senha = senha;
    if (editandoPerfil === 'tecnico') usuarios[idx].especialidade = extra;
    else usuarios[idx].setor = extra;
    usuarios[idx].ativo = ativo;
    showToast('Usuário atualizado com sucesso!', 'success');
  } else {
    const novo = {
      id: DB.gerarId(),
      usuario, nome, email, senha,
      perfil: editandoPerfil,
      ativo: true,
    };
    if (editandoPerfil === 'tecnico') novo.especialidade = extra;
    else novo.setor = extra;
    usuarios.push(novo);
    showToast('Usuário cadastrado com sucesso!', 'success');
  }

  DB.salvarUsuarios(usuarios);
  fecharModal('modalCadastro');

  if (editandoPerfil === 'tecnico') renderizarTecnicos();
  else renderizarSolicitantes();
}

function confirmarExclusao(id) {
  const u = DB.getUsuarios().find(x => x.id === id);
  if (!u) return;

  document.getElementById('msgConfirmar').textContent = `Tem certeza que deseja excluir o usuário "${u.nome}"? Esta ação não pode ser desfeita.`;
  document.getElementById('btnConfirmarExcluir').onclick = () => excluirUsuario(id);
  document.getElementById('modalConfirmar').classList.add('active');
}

function excluirUsuario(id) {
  let usuarios = DB.getUsuarios().filter(u => u.id !== id);
  DB.salvarUsuarios(usuarios);
  fecharModal('modalConfirmar');
  renderizarSolicitantes();
  renderizarTecnicos();
  showToast('Usuário excluído com sucesso.', 'info');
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
