let gameState = 'menu'; // menu, playing, paused
let jogadorLogado = null;
let progressoJogo = null;

// ============ FUNÇÕES DE UI ============

function mostrarLogin() {
    document.getElementById('login-cadastro').style.display = 'block';
    document.getElementById('form-titulo').textContent = 'Login';
}

function voltarMenu() {
    document.getElementById('login-cadastro').style.display = 'none';
}

function mostrarControles() {
    const msg = `
        🎮 CONTROLES:
        
        ← → ou A D = Mover
        ↑ ou Espaço = Pular (pressione 2x para pulo duplo)
        Z ou X = Atacar com espada de peixe
        P ou ESC = Pausar
        
        🎯 OBJETIVO:
        Derrote todos os cachorros para avançar de nível!
        Colete moedas para aumentar sua pontuação.
        
        💡 DICAS:
        - Atravesse plataformas pulando por baixo!
        - Sair da tela te leva pro outro lado!
        - Inimigos só machucam quando atacam!
    `;
    mostrarMensagem(msg);
}

function mostrarMensagem(texto) {
    const msg = document.getElementById('mensagem');
    msg.innerHTML = texto.replace(/\n/g, '<br>');
    msg.style.display = 'block';
    
    setTimeout(() => {
        msg.style.display = 'none';
    }, 3000);
}

async function fazerLogin() {
    const usuario = document.getElementById('usuario').value.trim();
    const senha = document.getElementById('senha').value;

    if (!usuario || !senha) {
        mostrarMensagem('Preencha todos os campos!');
        return;
    }

    try {
        const response = await fetch('auth.php', {
            method: 'POST',
            headers: {'Content-Type': 'application/x-www-form-urlencoded'},
            body: `acao=login&usuario=${encodeURIComponent(usuario)}&senha=${encodeURIComponent(senha)}`
        });

        const data = await response.json();

        if (data.sucesso) {
            jogadorLogado = data.usuario || usuario;
            progressoJogo = data.progresso;
            
            document.getElementById('login-cadastro').style.display = 'none';
            iniciarJogo();
        } else {
            mostrarMensagem(data.mensagem);
        }
    } catch (error) {
        mostrarMensagem('Erro ao conectar com o servidor!');
        console.error(error);
    }
}

async function fazerCadastro() {
    const usuario = document.getElementById('usuario').value.trim();
    const senha = document.getElementById('senha').value;

    if (!usuario || !senha) {
        mostrarMensagem('Preencha todos os campos!');
        return;
    }

    if (usuario.length < 3) {
        mostrarMensagem('Usuário deve ter no mínimo 3 caracteres!');
        return;
    }

    if (senha.length < 6) {
        mostrarMensagem('Senha deve ter no mínimo 6 caracteres!');
        return;
    }

    try {
        const response = await fetch('auth.php', {
            method: 'POST',
            headers: {'Content-Type': 'application/x-www-form-urlencoded'},
            body: `acao=cadastrar&usuario=${encodeURIComponent(usuario)}&senha=${encodeURIComponent(senha)}`
        });

        const data = await response.json();

        if (data.sucesso) {
            mostrarMensagem(data.mensagem + ' Agora faça login!');
            document.getElementById('senha').value = '';
        } else {
            mostrarMensagem(data.mensagem);
        }
    } catch (error) {
        mostrarMensagem('Erro ao conectar com o servidor!');
        console.error(error);
    }
}

function iniciarJogo() {
    document.getElementById('menu-principal').style.display = 'none';
    document.getElementById('game-canvas').style.display = 'block';
    document.getElementById('hud').style.display = 'block';
    document.getElementById('controls-info').style.display = 'block';
    
    gameState = 'playing';
    game.init();
    
    if (animationId) cancelAnimationFrame(animationId);
    lastTime = performance.now();
    gameLoop(lastTime);

    mostrarMensagem(`Bem-vindo, ${jogadorLogado}! 🐱⚔️`);
}

function pausarJogo() {
    gameState = 'paused';
    document.getElementById('menu-pausa').style.display = 'block';
}

function continuarJogo() {
    gameState = 'playing';
    document.getElementById('menu-pausa').style.display = 'none';
    lastTime = performance.now();
}

function reiniciarJogo() {
    game.player.health = game.player.maxHealth;
    game.player.x = game.checkpoint.x;
    game.player.y = game.checkpoint.y;
    game.player.state = 'idle';
    
    continuarJogo();
    mostrarMensagem('Jogo reiniciado!');
}

function voltarMenuPrincipal() {
    game.salvarProgresso();
    
    gameState = 'menu';
    document.getElementById('menu-pausa').style.display = 'none';
    document.getElementById('game-canvas').style.display = 'none';
    document.getElementById('hud').style.display = 'none';
    document.getElementById('controls-info').style.display = 'none';
    document.getElementById('menu-principal').style.display = 'flex';
    
    if (animationId) {
        cancelAnimationFrame(animationId);
        animationId = null;
    }
}

// Auto-save a cada 30 segundos
setInterval(() => {
    if (gameState === 'playing' && jogadorLogado) {
        game.salvarProgresso();
    }
}, 30000);