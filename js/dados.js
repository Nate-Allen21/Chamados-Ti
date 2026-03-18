// ===== DADOS CENTRAIS DO SISTEMA =====
// Este arquivo gerencia todos os dados via localStorage

const DB = {
  // ---- USUÁRIOS ----
  getUsuarios() {
    const u = localStorage.getItem('hd_usuarios');
    if (!u) {
      const defaults = [
        { id: 'u1', usuario: 'admin', senha: '1234', nome: 'Administrador', email: 'admin@escola.edu', perfil: 'admin', ativo: true },
        { id: 'u2', usuario: 'tecnico1', senha: '1234', nome: 'Carlos Técnico', email: 'carlos@escola.edu', perfil: 'tecnico', especialidade: 'Redes', ativo: true },
        { id: 'u3', usuario: 'tecnico2', senha: '1234', nome: 'Ana Suporte', email: 'ana@escola.edu', perfil: 'tecnico', especialidade: 'Hardware', ativo: true },
        { id: 'u4', usuario: 'solicitante1', senha: '1234', nome: 'Prof. João Silva', email: 'joao@escola.edu', perfil: 'solicitante', setor: 'Matemática', ativo: true },
        { id: 'u5', usuario: 'solicitante2', senha: '1234', nome: 'Profa. Maria Costa', email: 'maria@escola.edu', perfil: 'solicitante', setor: 'Português', ativo: true },
      ];
      localStorage.setItem('hd_usuarios', JSON.stringify(defaults));
      return defaults;
    }
    return JSON.parse(u);
  },

  salvarUsuarios(usuarios) {
    localStorage.setItem('hd_usuarios', JSON.stringify(usuarios));
  },

  // ---- CHAMADOS ----
  getChamados() {
    const c = localStorage.getItem('hd_chamados');
    if (!c) {
      const defaults = [
        {
          id: 'ch001', protocolo: 'CH001', tipo: 'chamado',
          titulo: 'Computador não liga na sala 12',
          descricao: 'O computador da mesa do professor não está ligando desde ontem.',
          categoria: 'Computador não liga', prioridade: 'Alta',
          local: 'Sala 12', solicitanteId: 'u4', solicitanteNome: 'Prof. João Silva',
          status: 'Pendente', tecnicoId: null, tecnicoNome: null,
          dataCriacao: '2025-07-10T08:30:00', dataAtualizacao: '2025-07-10T08:30:00',
          observacaoTecnico: ''
        },
        {
          id: 'ch002', protocolo: 'CH002', tipo: 'chamado',
          titulo: 'Impressora não imprime',
          descricao: 'A impressora da secretaria está com problema de papel.',
          categoria: 'Impressora', prioridade: 'Média',
          local: 'Secretaria', solicitanteId: 'u5', solicitanteNome: 'Profa. Maria Costa',
          status: 'Em andamento', tecnicoId: 'u2', tecnicoNome: 'Carlos Técnico',
          dataCriacao: '2025-07-09T14:00:00', dataAtualizacao: '2025-07-10T09:00:00',
          observacaoTecnico: 'Verificando o driver da impressora.'
        },
        {
          id: 'ch003', protocolo: 'CH003', tipo: 'chamado',
          titulo: 'Internet lenta no laboratório',
          descricao: 'A internet no laboratório de informática está muito lenta.',
          categoria: 'Internet', prioridade: 'Urgente',
          local: 'Laboratório', solicitanteId: 'u4', solicitanteNome: 'Prof. João Silva',
          status: 'Finalizado', tecnicoId: 'u2', tecnicoNome: 'Carlos Técnico',
          dataCriacao: '2025-07-08T10:00:00', dataAtualizacao: '2025-07-09T16:00:00',
          observacaoTecnico: 'Problema no roteador. Substituído.'
        },
      ];
      localStorage.setItem('hd_chamados', JSON.stringify(defaults));
      return defaults;
    }
    return JSON.parse(c);
  },

  salvarChamados(chamados) {
    localStorage.setItem('hd_chamados', JSON.stringify(chamados));
  },

  // ---- NOTEBOOKS ----
  getNotebooks() {
    const n = localStorage.getItem('hd_notebooks');
    if (!n) {
      const defaults = [
        {
          id: 'nb001', protocolo: 'NB001', tipo: 'notebook',
          solicitanteId: 'u4', solicitanteNome: 'Prof. João Silva',
          sala: 'Sala 10', turma: '9º A', data: '2025-07-11',
          horario: '08:00', quantidade: 30, observacoes: 'Aula de pesquisa.',
          status: 'Pendente', tecnicoId: null, tecnicoNome: null,
          dataCriacao: '2025-07-10T07:00:00', dataEntrega: null
        },
        {
          id: 'nb002', protocolo: 'NB002', tipo: 'notebook',
          solicitanteId: 'u5', solicitanteNome: 'Profa. Maria Costa',
          sala: 'Sala 5', turma: '8º B', data: '2025-07-11',
          horario: '10:00', quantidade: 20, observacoes: '',
          status: 'Entregue', tecnicoId: 'u3', tecnicoNome: 'Ana Suporte',
          dataCriacao: '2025-07-10T08:00:00', dataEntrega: '2025-07-11T09:55:00'
        },
      ];
      localStorage.setItem('hd_notebooks', JSON.stringify(defaults));
      return defaults;
    }
    return JSON.parse(n);
  },

  salvarNotebooks(notebooks) {
    localStorage.setItem('hd_notebooks', JSON.stringify(notebooks));
  },

  // ---- UTILITÁRIOS ----
  gerarId() {
    return '_' + Math.random().toString(36).substr(2, 9);
  },

  gerarProtocoloChamado() {
    const chamados = this.getChamados();
    const nums = chamados.filter(c => c.tipo === 'chamado').map(c => {
      const n = parseInt(c.protocolo.replace('CH', ''));
      return isNaN(n) ? 0 : n;
    });
    const max = nums.length ? Math.max(...nums) : 0;
    return 'CH' + String(max + 1).padStart(3, '0');
  },

  gerarProtocoloNotebook() {
    const notebooks = this.getNotebooks();
    const nums = notebooks.map(n => {
      const num = parseInt(n.protocolo.replace('NB', ''));
      return isNaN(num) ? 0 : num;
    });
    const max = nums.length ? Math.max(...nums) : 0;
    return 'NB' + String(max + 1).padStart(3, '0');
  },

  formatarData(isoStr) {
    if (!isoStr) return '—';
    const d = new Date(isoStr);
    return d.toLocaleDateString('pt-BR') + ' ' + d.toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' });
  },

  agora() {
    return new Date().toISOString();
  }
};

// ===== SESSÃO =====
const Sessao = {
  salvar(usuario) {
    sessionStorage.setItem('hd_usuario_logado', JSON.stringify(usuario));
  },
  obter() {
    const s = sessionStorage.getItem('hd_usuario_logado');
    return s ? JSON.parse(s) : null;
  },
  limpar() {
    sessionStorage.removeItem('hd_usuario_logado');
  },
  requireAuth(perfilEsperado) {
    const user = this.obter();
    if (!user) {
      window.location.href = 'login.html';
      return null;
    }
    if (perfilEsperado && user.perfil !== perfilEsperado && user.perfil !== 'admin') {
      window.location.href = 'login.html';
      return null;
    }
    return user;
  }
};

// ===== TOAST NOTIFICATIONS =====
function showToast(msg, tipo = 'success') {
  let container = document.getElementById('toastContainer');
  if (!container) {
    container = document.createElement('div');
    container.id = 'toastContainer';
    container.className = 'toast-container';
    document.body.appendChild(container);
  }
  const icons = { success: '✅', error: '❌', info: 'ℹ️' };
  const toast = document.createElement('div');
  toast.className = `toast toast-${tipo}`;
  toast.innerHTML = `<span>${icons[tipo] || 'ℹ️'}</span> ${msg}`;
  container.appendChild(toast);
  setTimeout(() => { toast.remove(); }, 3500);
}

// ===== HELPER BADGES =====
function badgeStatus(status) {
  const map = {
    'Pendente': 'pendente',
    'Em andamento': 'andamento',
    'Finalizado': 'finalizado',
    'Cancelado': 'cancelado',
    'Em separação': 'separacao',
    'Em rota de entrega': 'rota',
    'Entregue': 'entregue',
  };
  const cls = map[status] || 'pendente';
  return `<span class="badge badge-${cls}">${status}</span>`;
}

function badgePrioridade(prioridade) {
  const cls = (prioridade || '').toLowerCase().replace(' ', '');
  return `<span class="priority-dot ${cls}"></span>${prioridade}`;
}
