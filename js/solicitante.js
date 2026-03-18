// ===== ÁREA DO SOLICITANTE =====
let usuario = null;

document.addEventListener('DOMContentLoaded', () => {
  usuario = Sessao.requireAuth('solicitante');
  if (!usuario) return;

  document.getElementById('nomeUsuario').textContent = usuario.nome;
  document.getElementById('avatarLetra').textContent = usuario.nome.charAt(0).toUpperCase();

  renderizarChamados();
  renderizarNotebooks();
});

function mostrarAba(aba) {
  document.querySelectorAll('[id^="aba-"]').forEach(el => el.style.display = 'none');
  document.getElementById('aba-' + aba).style.display = 'block';

  document.querySelectorAll('.nav-item').forEach(el => el.classList.remove('active'));
  event.currentTarget.classList.add('active');

  const titulos = { meusChamados: 'Meus Chamados', meusNotebooks: 'Minhas Solicitações de Notebook' };
  document.getElementById('topbarTitle').textContent = titulos[aba] || '';
}

// ===== CHAMADOS =====
function renderizarChamados() {
  const tbody = document.getElementById('tabelaChamados');
  const busca = (document.getElementById('buscaChamados').value || '').toLowerCase();
  const filtroP = document.getElementById('filtroPrioridade').value;
  const filtroS = document.getElementById('filtroStatus').value;

  let chamados = DB.getChamados().filter(c =>
    c.tipo === 'chamado' && c.solicitanteId === usuario.id
  );

  if (busca) chamados = chamados.filter(c =>
    c.titulo.toLowerCase().includes(busca) || c.protocolo.toLowerCase().includes(busca)
  );
  if (filtroP) chamados = chamados.filter(c => c.prioridade === filtroP);
  if (filtroS) chamados = chamados.filter(c => c.status === filtroS);

  chamados.sort((a, b) => new Date(b.dataCriacao) - new Date(a.dataCriacao));

  if (chamados.length === 0) {
    tbody.innerHTML = `<tr><td colspan="8"><div class="empty-state"><div class="empty-icon">🎫</div><p>Nenhum chamado encontrado.</p></div></td></tr>`;
    return;
  }

  tbody.innerHTML = chamados.map(c => {
    const urgente = c.prioridade === 'Urgente' ? 'class="urgente-row"' : '';
    const finalizado = c.status === 'Finalizado';
    return `
      <tr ${urgente}>
        <td><span class="protocol-badge">${c.protocolo}</span></td>
        <td>${c.titulo}</td>
        <td>${c.categoria}</td>
        <td>${badgePrioridade(c.prioridade)}</td>
        <td>${DB.formatarData(c.dataCriacao)}</td>
        <td>${badgeStatus(c.status)}</td>
        <td>${c.tecnicoNome || '<span style="color:#9ca3af">—</span>'}</td>
        <td>
          <button class="btn btn-ghost btn-sm" onclick="verChamado('${c.id}')">👁 Ver</button>
        </td>
      </tr>
    `;
  }).join('');
}

function abrirModalChamado() {
  ['ch_titulo','ch_descricao','ch_local'].forEach(id => document.getElementById(id).value = '');
  ['ch_categoria','ch_prioridade'].forEach(id => document.getElementById(id).value = '');
  document.getElementById('modalChamado').classList.add('active');
}

function salvarChamado() {
  const titulo = document.getElementById('ch_titulo').value.trim();
  const descricao = document.getElementById('ch_descricao').value.trim();
  const categoria = document.getElementById('ch_categoria').value;
  const prioridade = document.getElementById('ch_prioridade').value;
  const local = document.getElementById('ch_local').value.trim();

  if (!titulo || !descricao || !categoria || !prioridade || !local) {
    showToast('Preencha todos os campos obrigatórios.', 'error');
    return;
  }

  const chamados = DB.getChamados();
  const novo = {
    id: DB.gerarId(),
    protocolo: DB.gerarProtocoloChamado(),
    tipo: 'chamado',
    titulo, descricao, categoria, prioridade, local,
    solicitanteId: usuario.id,
    solicitanteNome: usuario.nome,
    status: 'Pendente',
    tecnicoId: null, tecnicoNome: null,
    dataCriacao: DB.agora(),
    dataAtualizacao: DB.agora(),
    observacaoTecnico: ''
  };

  chamados.push(novo);
  DB.salvarChamados(chamados);
  fecharModal('modalChamado');
  renderizarChamados();
  showToast(`Chamado ${novo.protocolo} aberto com sucesso!`, 'success');
}

function verChamado(id) {
  const c = DB.getChamados().find(x => x.id === id);
  if (!c) return;

  document.getElementById('detalhesChamado').innerHTML = `
    <div style="display:grid;gap:14px;">
      <div style="display:flex;align-items:center;gap:10px;">
        <span class="protocol-badge" style="font-size:14px;">${c.protocolo}</span>
        ${badgeStatus(c.status)}
        ${c.prioridade === 'Urgente' ? '<span style="color:#7c3aed;font-weight:700;">⚡ URGENTE</span>' : ''}
      </div>
      <div>
        <p style="font-size:11px;color:#9ca3af;text-transform:uppercase;font-weight:600;">Título</p>
        <p style="font-weight:600;font-size:15px;">${c.titulo}</p>
      </div>
      <div style="display:grid;grid-template-columns:1fr 1fr;gap:12px;">
        <div>
          <p style="font-size:11px;color:#9ca3af;text-transform:uppercase;font-weight:600;">Categoria</p>
          <p>${c.categoria}</p>
        </div>
        <div>
          <p style="font-size:11px;color:#9ca3af;text-transform:uppercase;font-weight:600;">Prioridade</p>
          <p>${badgePrioridade(c.prioridade)}</p>
        </div>
        <div>
          <p style="font-size:11px;color:#9ca3af;text-transform:uppercase;font-weight:600;">Local</p>
          <p>${c.local}</p>
        </div>
        <div>
          <p style="font-size:11px;color:#9ca3af;text-transform:uppercase;font-weight:600;">Técnico</p>
          <p>${c.tecnicoNome || '—'}</p>
        </div>
        <div>
          <p style="font-size:11px;color:#9ca3af;text-transform:uppercase;font-weight:600;">Aberto em</p>
          <p>${DB.formatarData(c.dataCriacao)}</p>
        </div>
        <div>
          <p style="font-size:11px;color:#9ca3af;text-transform:uppercase;font-weight:600;">Última atualização</p>
          <p>${DB.formatarData(c.dataAtualizacao)}</p>
        </div>
      </div>
      <div>
        <p style="font-size:11px;color:#9ca3af;text-transform:uppercase;font-weight:600;">Descrição</p>
        <p style="background:#f9fafb;padding:12px;border-radius:7px;border:1px solid #e5e7eb;">${c.descricao}</p>
      </div>
      ${c.observacaoTecnico ? `
      <div>
        <p style="font-size:11px;color:#9ca3af;text-transform:uppercase;font-weight:600;">Observação do Técnico</p>
        <p style="background:#dbeafe;padding:12px;border-radius:7px;border:1px solid #bfdbfe;">${c.observacaoTecnico}</p>
      </div>` : ''}
    </div>
  `;
  document.getElementById('modalVerChamado').classList.add('active');
}

// ===== NOTEBOOKS =====
function renderizarNotebooks() {
  const tbody = document.getElementById('tabelaNotebooks');
  const notebooks = DB.getNotebooks().filter(n => n.solicitanteId === usuario.id);
  notebooks.sort((a, b) => new Date(b.dataCriacao) - new Date(a.dataCriacao));

  if (notebooks.length === 0) {
    tbody.innerHTML = `<tr><td colspan="8"><div class="empty-state"><div class="empty-icon">💼</div><p>Nenhuma solicitação encontrada.</p></div></td></tr>`;
    return;
  }

  tbody.innerHTML = notebooks.map(n => `
    <tr>
      <td><span class="protocol-badge">${n.protocolo}</span></td>
      <td>${n.sala} / ${n.turma}</td>
      <td>${n.data ? new Date(n.data).toLocaleDateString('pt-BR') : '—'}</td>
      <td>${n.horario}</td>
      <td><strong>${n.quantidade}</strong></td>
      <td>${badgeStatus(n.status)}</td>
      <td>${n.dataEntrega ? DB.formatarData(n.dataEntrega) : '<span style="color:#9ca3af">—</span>'}</td>
      <td>
        <button class="btn btn-ghost btn-sm" onclick="verNotebook('${n.id}')">👁 Ver</button>
      </td>
    </tr>
  `).join('');
}

function abrirModalNotebook() {
  const hoje = new Date().toISOString().split('T')[0];
  document.getElementById('nb_data').value = hoje;
  document.getElementById('nb_horario').value = '';
  document.getElementById('nb_sala').value = '';
  document.getElementById('nb_turma').value = '';
  document.getElementById('nb_quantidade').value = '';
  document.getElementById('nb_observacoes').value = '';
  document.getElementById('modalNotebook').classList.add('active');
}

function salvarNotebook() {
  const sala = document.getElementById('nb_sala').value.trim();
  const turma = document.getElementById('nb_turma').value.trim();
  const data = document.getElementById('nb_data').value;
  const horario = document.getElementById('nb_horario').value;
  const quantidade = parseInt(document.getElementById('nb_quantidade').value);
  const observacoes = document.getElementById('nb_observacoes').value.trim();

  if (!sala || !turma || !data || !horario || !quantidade || quantidade < 1) {
    showToast('Preencha todos os campos obrigatórios.', 'error');
    return;
  }

  const notebooks = DB.getNotebooks();
  const novo = {
    id: DB.gerarId(),
    protocolo: DB.gerarProtocoloNotebook(),
    tipo: 'notebook',
    solicitanteId: usuario.id,
    solicitanteNome: usuario.nome,
    sala, turma, data, horario, quantidade, observacoes,
    status: 'Pendente',
    tecnicoId: null, tecnicoNome: null,
    dataCriacao: DB.agora(),
    dataEntrega: null
  };

  notebooks.push(novo);
  DB.salvarNotebooks(notebooks);
  fecharModal('modalNotebook');
  renderizarNotebooks();
  showToast(`Solicitação ${novo.protocolo} registrada com sucesso!`, 'success');
}

function verNotebook(id) {
  const n = DB.getNotebooks().find(x => x.id === id);
  if (!n) return;
  alert(`Protocolo: ${n.protocolo}\nSala: ${n.sala} / Turma: ${n.turma}\nData: ${n.data} às ${n.horario}\nQuantidade: ${n.quantidade} notebooks\nStatus: ${n.status}\nEntrega: ${n.dataEntrega ? DB.formatarData(n.dataEntrega) : 'Pendente'}\nObservações: ${n.observacoes || '—'}`);
}

// ===== UTILITÁRIOS =====
function fecharModal(id) {
  document.getElementById(id).classList.remove('active');
}

function logout() {
  if (confirm('Deseja realmente sair do sistema?')) {
    Sessao.limpar();
    window.location.href = 'login.html';
  }
}
