// ===== LOGIN =====

function fazerLogin() {
  const usuario = document.getElementById('inputUsuario').value.trim();
  const senha = document.getElementById('inputSenha').value.trim();

  if (!usuario || !senha) {
    mostrarErro('Preencha o usuário e a senha.');
    return;
  }

  const usuarios = DB.getUsuarios();
  const encontrado = usuarios.find(u => u.usuario === usuario && u.senha === senha && u.ativo);

  if (!encontrado) {
    mostrarErro('Usuário ou senha incorretos. Tente novamente.');
    return;
  }

  Sessao.salvar(encontrado);

  const redirecionamento = {
    admin: 'admin.html',
    tecnico: 'tecnico.html',
    solicitante: 'solicitante.html',
  };

  window.location.href = redirecionamento[encontrado.perfil] || 'login.html';
}

function mostrarErro(msg) {
  const el = document.getElementById('errorMsg');
  el.textContent = '❌ ' + msg;
  el.style.display = 'flex';
  setTimeout(() => el.style.display = 'none', 4000);
}

function preencherDemo(usuario, senha) {
  document.getElementById('inputUsuario').value = usuario;
  document.getElementById('inputSenha').value = senha;
}

// Enter para logar
document.addEventListener('keydown', e => {
  if (e.key === 'Enter') fazerLogin();
});

// Se já está logado, redirecionar
const usuarioLogado = Sessao.obter();
if (usuarioLogado) {
  const r = { admin: 'admin.html', tecnico: 'tecnico.html', solicitante: 'solicitante.html' };
  window.location.href = r[usuarioLogado.perfil] || 'login.html';
}
