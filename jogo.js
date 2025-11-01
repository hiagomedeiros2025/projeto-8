// ============ CONFIGURAÇÃO E VARIÁVEIS GLOBAIS ============
const canvas = document.getElementById('game-canvas');
const ctx = canvas.getContext('2d');

// Física
const GRAVITY = 1800;
const JUMP_FORCE = -600;
const MOVE_SPEED = 200;
const ATTACK_DURATION = 400;
const IFRAME_DURATION = 500;

// Game Loop
let lastTime = 0;
let animationId = null;

// ============ GAME MANAGER ============

class Game {
    constructor() {
        this.player = null;
        this.enemies = [];
        this.platforms = [];
        this.coins = [];
        this.background = null;
        this.nivel = 1;
        this.pontos = 0;
        this.moedas = 0;
        this.checkpoint = {x: 100, y: 400};
        this.animFrame = 0;
        
        this.keys = {};
        this.setupControls();
    }

    setupControls() {
        window.addEventListener('keydown', (e) => {
            this.keys[e.key.toLowerCase()] = true;
            
            if (gameState === 'playing') {
                if (e.key === 'p' || e.key === 'Escape') {
                    pausarJogo();
                }
                if (e.key === ' ' || e.key === 'ArrowUp') {
                    this.player.jump();
                }
                if (e.key === 'z' || e.key === 'x') {
                    if (this.player.attack()) {
                        this.checkAttackHits();
                    }
                }
            }
        });

        window.addEventListener('keyup', (e) => {
            this.keys[e.key.toLowerCase()] = false;
        });
    }

    init() {
        this.player = new Player(100, 400);
        this.nivel = progressoJogo?.nivel_atual || 1;
        this.moedas = progressoJogo?.moedas || 0;
        this.pontos = progressoJogo?.pontuacao || 0;
        
        this.criarNivel();
        this.atualizarHUD();
    }

    criarNivel() {
        this.platforms = [];
        this.enemies = [];
        this.coins = [];

        // Layout das plataformas varia por nível
        const levelLayout = this.nivel % 5;
        
        // Chão sempre presente
        this.platforms.push(new Platform(0, 550, 1000, 50));
        
        if (levelLayout === 1) {
            // Layout 1: Plataformas escalonadas
            this.platforms.push(new Platform(200, 450, 150, 20));
            this.platforms.push(new Platform(450, 350, 150, 20));
            this.platforms.push(new Platform(700, 450, 150, 20));
            this.platforms.push(new Platform(300, 250, 200, 20));
            this.platforms.push(new Platform(600, 150, 150, 20));
        } else if (levelLayout === 2) {
            // Layout 2: Plataformas em linha
            this.platforms.push(new Platform(100, 400, 120, 20));
            this.platforms.push(new Platform(280, 400, 120, 20));
            this.platforms.push(new Platform(460, 400, 120, 20));
            this.platforms.push(new Platform(640, 400, 120, 20));
            this.platforms.push(new Platform(820, 400, 100, 20));
            this.platforms.push(new Platform(400, 250, 200, 20));
        } else if (levelLayout === 3) {
            // Layout 3: Plataformas em pirâmide
            this.platforms.push(new Platform(450, 450, 100, 20));
            this.platforms.push(new Platform(300, 350, 120, 20));
            this.platforms.push(new Platform(580, 350, 120, 20));
            this.platforms.push(new Platform(150, 250, 100, 20));
            this.platforms.push(new Platform(750, 250, 100, 20));
            this.platforms.push(new Platform(400, 150, 200, 20));
        } else if (levelLayout === 4) {
            // Layout 4: Plataformas labirinto
            this.platforms.push(new Platform(100, 450, 200, 20));
            this.platforms.push(new Platform(400, 450, 200, 20));
            this.platforms.push(new Platform(700, 450, 200, 20));
            this.platforms.push(new Platform(250, 300, 150, 20));
            this.platforms.push(new Platform(600, 300, 150, 20));
            this.platforms.push(new Platform(400, 150, 200, 20));
        } else {
            // Layout 0: Plataformas zigzag
            this.platforms.push(new Platform(150, 450, 120, 20));
            this.platforms.push(new Platform(350, 380, 120, 20));
            this.platforms.push(new Platform(550, 310, 120, 20));
            this.platforms.push(new Platform(750, 380, 120, 20));
            this.platforms.push(new Platform(200, 220, 150, 20));
            this.platforms.push(new Platform(600, 150, 150, 20));
        }

        // Inimigos baseados no nível (mais inimigos a cada nível)
        const enemyCount = Math.min(3 + Math.floor(this.nivel / 2), 8);
        const enemyTypes = ['basic', 'fast', 'tank'];
        
        for (let i = 0; i < enemyCount; i++) {
            const x = 250 + i * 150;
            const y = 400;
            
            // A partir do nível 3, começa a ter inimigos mais fortes
            let type = 'basic';
            if (this.nivel >= 5) {
                type = enemyTypes[i % 3];
            } else if (this.nivel >= 3) {
                type = i % 2 === 0 ? 'basic' : 'fast';
            }
            
            this.enemies.push(new Enemy(x, y, type));
        }

        // Moedas (mais moedas em níveis mais altos)
        const coinCount = 10 + Math.floor(this.nivel / 2);
        for (let i = 0; i < coinCount; i++) {
            const x = 100 + i * (800 / coinCount);
            const y = 150 + Math.sin(i) * 150 + Math.random() * 50;
            this.coins.push(new Coin(x, y));
        }
    }

    update(deltaTime) {
        if (this.player.state === 'dead') {
            // Só respawn se realmente morreu
            if (!this.playerDeadHandled) {
                this.playerDeadHandled = true;
                setTimeout(() => {
                    this.respawn();
                    this.playerDeadHandled = false;
                }, 2000);
            }
            return;
        }

        // Input do jogador
        this.player.vx = 0;
        if (this.keys['arrowright'] || this.keys['d']) {
            this.player.vx = MOVE_SPEED;
            this.player.facing = 1;
        }
        if (this.keys['arrowleft'] || this.keys['a']) {
            this.player.vx = -MOVE_SPEED;
            this.player.facing = -1;
        }

        // Update entities
        this.player.update(deltaTime);
        
        // Wrap around nas bordas da tela (teleporte)
        if (this.player.x + this.player.width < 0) {
            this.player.x = canvas.width;
        } else if (this.player.x > canvas.width) {
            this.player.x = -this.player.width;
        }
        
        this.enemies.forEach(enemy => {
            enemy.update(deltaTime, this.player);
            if (enemy.state === 'dead') return;
            
            // Colisão com jogador (apenas quando inimigo está atacando)
            if (enemy.state === 'attack' && this.checkCollision(this.player, enemy) && !this.player.invincible) {
                this.player.takeDamage(enemy.damage);
                this.atualizarHUD();
                
                // Knockback
                const knockbackDir = enemy.x > this.player.x ? -1 : 1;
                this.player.vx = knockbackDir * 300;
                this.player.vy = -200;
            }
        });

        this.coins.forEach(coin => {
            if (!coin.collected && this.checkCollision(this.player, coin)) {
                coin.collected = true;
                this.moedas++;
                this.pontos += 10;
                this.atualizarHUD();
            }
            coin.update(deltaTime);
        });

        // Física de plataformas
        this.handlePlatformCollisions();

        // Verifica vitória
        if (this.enemies.every(e => e.state === 'dead')) {
            this.proximoNivel();
        }

        // Morte por queda
        if (this.player.y > 650) {
            this.player.health = 0;
            this.player.state = 'dead';
        }
    }

    checkAttackHits() {
        const hitbox = this.player.getAttackHitbox();
        if (!hitbox) return;

        this.enemies.forEach(enemy => {
            if (enemy.state === 'dead') return;
            
            if (this.checkCollision(hitbox, enemy)) {
                if (enemy.takeDamage(15)) {
                    this.pontos += 50;
                    if (enemy.state === 'dead') {
                        this.pontos += 100;
                    }
                    this.atualizarHUD();
                }
            }
        });
    }

    handlePlatformCollisions() {
        this.player.onGround = false;
        
        this.platforms.forEach(platform => {
            const playerBottom = this.player.y + this.player.height;
            const playerTop = this.player.y;
            const platformTop = platform.y;
            const platformBottom = platform.y + platform.height;
            
            // Verifica se o jogador está horizontalmente alinhado com a plataforma
            const horizontalOverlap = this.player.x < platform.x + platform.width &&
                                     this.player.x + this.player.width > platform.x;
            
            if (horizontalOverlap) {
                // Colisão de cima (pousa na plataforma)
                if (this.player.vy >= 0 && 
                    playerBottom >= platformTop && 
                    playerBottom <= platformTop + 15 &&
                    this.player.y < platformTop) {
                    this.player.y = platformTop - this.player.height;
                    this.player.vy = 0;
                    this.player.onGround = true;
                }
                // Colisão de baixo (bate a cabeça) - ATRAVESSA se estiver pulando
                else if (this.player.vy < 0 && 
                         playerTop <= platformBottom && 
                         playerTop >= platformBottom - 15) {
                    // NÃO BLOQUEIA - permite atravessar
                }
            }
        });

        // Inimigos nas plataformas
        this.enemies.forEach(enemy => {
            enemy.onGround = false;
            this.platforms.forEach(platform => {
                if (this.checkCollision(enemy, platform)) {
                    if (enemy.vy > 0 && enemy.y + enemy.height - enemy.vy * 0.016 <= platform.y) {
                        enemy.y = platform.y - enemy.height;
                        enemy.vy = 0;
                        enemy.onGround = true;
                    }
                }
            });
        });
    }

    checkCollision(a, b) {
        return a.x < b.x + b.width &&
               a.x + a.width > b.x &&
               a.y < b.y + b.height &&
               a.y + a.height > b.y;
    }

    respawn() {
        this.player = new Player(this.checkpoint.x, this.checkpoint.y);
        this.player.health = 100;
        this.criarNivel(); // Recria os inimigos
        mostrarMensagem('💀 Você morreu! Respawn no checkpoint...');
    }

    proximoNivel() {
        this.nivel++;
        this.pontos += 500;
        this.checkpoint = {x: 100, y: 400};
        
        const cenarios = ['noturno 🌙', 'dia ensolarado ☀️', 'pôr do sol 🌅', 'tempestade ⛈️'];
        const cenarioAtual = cenarios[this.nivel % 4];
        
        let mensagemBonus = '';
        if (this.nivel % 5 === 0) {
            mensagemBonus = '\n🎉 MARCO DE 5 NÍVEIS! +1000 PONTOS BÔNUS!';
            this.pontos += 1000;
        }
        
        mostrarMensagem(`✨ Nível ${this.nivel} completo! +500 pontos\n🗺️ Próximo cenário: ${cenarioAtual}${mensagemBonus}`);
        
        setTimeout(() => {
            this.criarNivel();
            this.player.x = 100;
            this.player.y = 400;
            this.player.health = this.player.maxHealth;
            this.atualizarHUD();
            this.salvarProgresso();
        }, 3000);
    }

    atualizarHUD() {
        document.getElementById('health-fill').style.width = 
            (this.player.health / this.player.maxHealth * 100) + '%';
        document.getElementById('moedas-count').textContent = this.moedas;
        document.getElementById('pontos-count').textContent = this.pontos;
        document.getElementById('nivel-count').textContent = this.nivel;
    }

    salvarProgresso() {
        if (!jogadorLogado) return;

        fetch('salvar_progresso.php', {
            method: 'POST',
            headers: {'Content-Type': 'application/x-www-form-urlencoded'},
            body: `nivel=${this.nivel}&pontuacao=${this.pontos}&moedas=${this.moedas}&checkpoint_x=${this.checkpoint.x}&checkpoint_y=${this.checkpoint.y}`
        })
        .then(r => r.json())
        .then(data => {
            if (data.sucesso) {
                console.log('Progresso salvo!');
            }
        });
    }

    draw() {
        // Limpa canvas
        ctx.fillStyle = '#1a1a2e';
        ctx.fillRect(0, 0, canvas.width, canvas.height);

        // Cenário de fundo
        this.drawBackground();

        // Plataformas
        this.platforms.forEach(p => p.draw(ctx));

        // Moedas
        this.coins.forEach(c => c.draw(ctx));

        // Inimigos
        this.enemies.forEach(e => e.draw(ctx));

        // Jogador
        this.player.draw(ctx);
    }

    drawBackground() {
        const scenarioType = this.nivel % 4;
        
        if (scenarioType === 1) {
            // Cenário 1: Noite pós-guerra (original)
            const gradient = ctx.createLinearGradient(0, 0, 0, canvas.height);
            gradient.addColorStop(0, '#2a1a2e');
            gradient.addColorStop(1, '#1a1a2e');
            ctx.fillStyle = gradient;
            ctx.fillRect(0, 0, canvas.width, canvas.height);

            // Destroços e ruínas
            ctx.fillStyle = 'rgba(100, 100, 100, 0.3)';
            ctx.fillRect(50, 250, 80, 300);
            ctx.fillRect(300, 200, 100, 350);
            ctx.fillRect(700, 180, 120, 370);
            
            // Janelas quebradas
            ctx.fillStyle = 'rgba(255, 100, 100, 0.2)';
            for (let i = 0; i < 3; i++) {
                ctx.fillRect(60 + i * 20, 270 + i * 40, 15, 20);
                ctx.fillRect(720 + i * 25, 200 + i * 50, 18, 25);
            }

            // Fumaça/névoa
            ctx.fillStyle = 'rgba(150, 150, 150, 0.1)';
            ctx.fillRect(0, 100, canvas.width, 150);

            // Crateras no chão
            ctx.fillStyle = 'rgba(0, 0, 0, 0.3)';
            ctx.beginPath();
            ctx.ellipse(250, 540, 60, 20, 0, 0, Math.PI * 2);
            ctx.fill();
            ctx.beginPath();
            ctx.ellipse(600, 540, 80, 25, 0, 0, Math.PI * 2);
            ctx.fill();
            
        } else if (scenarioType === 2) {
            // Cenário 2: Dia ensolarado
            const gradient = ctx.createLinearGradient(0, 0, 0, canvas.height);
            gradient.addColorStop(0, '#87CEEB');
            gradient.addColorStop(1, '#E0F6FF');
            ctx.fillStyle = gradient;
            ctx.fillRect(0, 0, canvas.width, canvas.height);

            // Sol
            ctx.fillStyle = '#FFD700';
            ctx.beginPath();
            ctx.arc(150, 100, 50, 0, Math.PI * 2);
            ctx.fill();
            
            // Raios de sol
            ctx.fillStyle = 'rgba(255, 215, 0, 0.3)';
            for (let i = 0; i < 8; i++) {
                ctx.save();
                ctx.translate(150, 100);
                ctx.rotate((Math.PI / 4) * i + this.animFrame * 0.01);
                ctx.fillRect(-5, -80, 10, 60);
                ctx.restore();
            }

            // Nuvens
            ctx.fillStyle = 'rgba(255, 255, 255, 0.7)';
            this.drawCloud(250, 80, 60);
            this.drawCloud(500, 120, 80);
            this.drawCloud(750, 90, 70);

            // Grama
            ctx.fillStyle = '#90EE90';
            ctx.fillRect(0, 540, canvas.width, 20);
            
            // Flores
            for (let i = 0; i < 15; i++) {
                const x = i * 70 + 20;
                ctx.fillStyle = ['#FF69B4', '#FFD700', '#FF6347'][i % 3];
                ctx.beginPath();
                ctx.arc(x, 545, 5, 0, Math.PI * 2);
                ctx.fill();
                ctx.fillStyle = '#228B22';
                ctx.fillRect(x - 1, 545, 2, 15);
            }

            // Árvores ao fundo
            ctx.fillStyle = 'rgba(139, 69, 19, 0.5)';
            ctx.fillRect(100, 350, 30, 200);
            ctx.fillRect(800, 380, 35, 170);
            ctx.fillStyle = 'rgba(34, 139, 34, 0.5)';
            ctx.beginPath();
            ctx.arc(115, 340, 50, 0, Math.PI * 2);
            ctx.fill();
            ctx.beginPath();
            ctx.arc(817, 370, 55, 0, Math.PI * 2);
            ctx.fill();
            
        } else if (scenarioType === 3) {
            // Cenário 3: Tarde/Pôr do sol
            const gradient = ctx.createLinearGradient(0, 0, 0, canvas.height);
            gradient.addColorStop(0, '#FF6B35');
            gradient.addColorStop(0.5, '#FF8C42');
            gradient.addColorStop(1, '#FFA500');
            ctx.fillStyle = gradient;
            ctx.fillRect(0, 0, canvas.width, canvas.height);

            // Sol no horizonte
            ctx.fillStyle = '#FF4500';
            ctx.beginPath();
            ctx.arc(500, 400, 80, 0, Math.PI);
            ctx.fill();

            // Silhuetas de prédios
            ctx.fillStyle = 'rgba(0, 0, 0, 0.6)';
            ctx.fillRect(50, 300, 100, 250);
            ctx.fillRect(200, 250, 80, 300);
            ctx.fillRect(350, 280, 120, 270);
            ctx.fillRect(550, 270, 90, 280);
            ctx.fillRect(700, 320, 110, 230);
            ctx.fillRect(850, 290, 100, 260);

            // Janelas iluminadas
            ctx.fillStyle = '#FFFF00';
            for (let building = 0; building < 6; building++) {
                const bx = [50, 200, 350, 550, 700, 850][building];
                const by = [300, 250, 280, 270, 320, 290][building];
                for (let i = 0; i < 4; i++) {
                    for (let j = 0; j < 3; j++) {
                        if (Math.random() > 0.3) {
                            ctx.fillRect(bx + 10 + j * 25, by + 20 + i * 40, 15, 20);
                        }
                    }
                }
            }

            // Nuvens alaranjadas
            ctx.fillStyle = 'rgba(255, 140, 0, 0.4)';
            this.drawCloud(200, 100, 70);
            this.drawCloud(600, 80, 90);
            this.drawCloud(850, 120, 60);
            
        } else {
            // Cenário 4: Chuva
            const gradient = ctx.createLinearGradient(0, 0, 0, canvas.height);
            gradient.addColorStop(0, '#4A5568');
            gradient.addColorStop(1, '#2D3748');
            ctx.fillStyle = gradient;
            ctx.fillRect(0, 0, canvas.width, canvas.height);

            // Nuvens escuras
            ctx.fillStyle = 'rgba(100, 100, 120, 0.6)';
            this.drawCloud(150, 60, 100);
            this.drawCloud(400, 80, 120);
            this.drawCloud(700, 70, 110);
            this.drawCloud(900, 90, 90);

            // Relâmpagos ocasionais
            if (Math.random() > 0.97) {
                ctx.strokeStyle = '#FFFFFF';
                ctx.lineWidth = 3;
                const lx = Math.random() * canvas.width;
                ctx.beginPath();
                ctx.moveTo(lx, 0);
                ctx.lineTo(lx + 20, 100);
                ctx.lineTo(lx - 10, 150);
                ctx.lineTo(lx + 15, 250);
                ctx.stroke();
            }

            // Chuva
            ctx.strokeStyle = 'rgba(174, 194, 224, 0.5)';
            ctx.lineWidth = 1;
            for (let i = 0; i < 150; i++) {
                const x = (i * 15 + this.animFrame * 100) % canvas.width;
                const y = (i * 23 + this.animFrame * 300) % canvas.height;
                ctx.beginPath();
                ctx.moveTo(x, y);
                ctx.lineTo(x - 5, y + 20);
                ctx.stroke();
            }

            // Prédios escuros
            ctx.fillStyle = 'rgba(50, 50, 70, 0.7)';
            ctx.fillRect(80, 280, 90, 270);
            ctx.fillRect(250, 320, 110, 230);
            ctx.fillRect(450, 290, 100, 260);
            ctx.fillRect(650, 310, 95, 240);
            ctx.fillRect(820, 270, 120, 280);

            // Poças no chão
            ctx.fillStyle = 'rgba(100, 150, 200, 0.3)';
            ctx.beginPath();
            ctx.ellipse(200, 545, 50, 10, 0, 0, Math.PI * 2);
            ctx.fill();
            ctx.beginPath();
            ctx.ellipse(500, 545, 70, 12, 0, 0, Math.PI * 2);
            ctx.fill();
            ctx.beginPath();
            ctx.ellipse(750, 545, 60, 11, 0, 0, Math.PI * 2);
            ctx.fill();
        }
        
        this.animFrame = (this.animFrame || 0) + 0.01;
    }
    
    drawCloud(x, y, size) {
        ctx.beginPath();
        ctx.arc(x, y, size * 0.5, 0, Math.PI * 2);
        ctx.arc(x + size * 0.4, y, size * 0.4, 0, Math.PI * 2);
        ctx.arc(x - size * 0.4, y, size * 0.4, 0, Math.PI * 2);
        ctx.arc(x + size * 0.2, y - size * 0.3, size * 0.35, 0, Math.PI * 2);
        ctx.arc(x - size * 0.2, y - size * 0.3, size * 0.35, 0, Math.PI * 2);
        ctx.fill();
    }
}

// ============ GAME LOOP ============

let game = new Game();

function gameLoop(currentTime) {
    const deltaTime = Math.min((currentTime - lastTime) / 1000, 0.1);
    lastTime = currentTime;

    if (gameState === 'playing') {
        game.update(deltaTime);
        game.draw();
    }

    animationId = requestAnimationFrame(gameLoop);
}