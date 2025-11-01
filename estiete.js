class Entity {
    constructor(x, y, width, height) {
        this.x = x;
        this.y = y;
        this.width = width;
        this.height = height;
        this.vx = 0;
        this.vy = 0;
        this.onGround = false;
        this.health = 100;
        this.maxHealth = 100;
        this.facing = 1; // 1 = direita, -1 = esquerda
        this.state = 'idle';
        this.animFrame = 0;
        this.animTimer = 0;
        this.invincible = false;
        this.invincibleTimer = 0;
    }

    update(deltaTime) {
        // Gravidade
        if (!this.onGround) {
            this.vy += GRAVITY * deltaTime;
        }

        // Movimento
        this.x += this.vx * deltaTime;
        this.y += this.vy * deltaTime;

        // Animação
        this.animTimer += deltaTime;
        if (this.animTimer > 0.1) {
            this.animFrame = (this.animFrame + 1) % 8;
            this.animTimer = 0;
        }

        // Invencibilidade
        if (this.invincible) {
            this.invincibleTimer -= deltaTime;
            if (this.invincibleTimer <= 0) {
                this.invincible = false;
            }
        }
    }

    takeDamage(amount) {
        if (this.invincible) return false;
        
        this.health -= amount;
        this.invincible = true;
        this.invincibleTimer = IFRAME_DURATION / 1000;
        
        if (this.health <= 0) {
            this.health = 0;
            this.state = 'dead';
        }
        return true;
    }

    draw(ctx) {
        // Efeito de piscar quando invencível (mais rápido e menos transparente)
        if (this.invincible && Math.floor(this.invincibleTimer * 20) % 2 === 0) {
            ctx.globalAlpha = 0.5;
        }

        ctx.save();
        ctx.translate(this.x + this.width/2, this.y + this.height/2);
        ctx.scale(this.facing, 1);
        ctx.translate(-(this.x + this.width/2), -(this.y + this.height/2));
        
        this.drawSprite(ctx);
        
        ctx.restore();
        
        ctx.globalAlpha = 1.0;

        // Barra de vida
        if (this.health < this.maxHealth) {
            ctx.fillStyle = '#333';
            ctx.fillRect(this.x, this.y - 10, this.width, 5);
            ctx.fillStyle = '#ff6b6b';
            ctx.fillRect(this.x, this.y - 10, this.width * (this.health / this.maxHealth), 5);
        }
    }

    drawSprite(ctx) {
        // Será sobrescrito pelas subclasses
    }
}

class Player extends Entity {
    constructor(x, y) {
        super(x, y, 48, 64);
        this.attacking = false;
        this.attackTimer = 0;
        this.canDoubleJump = true;
        this.hasDoubleJumped = false;
    }

    update(deltaTime) {
        super.update(deltaTime);

        // Ataque
        if (this.attacking) {
            this.attackTimer -= deltaTime;
            if (this.attackTimer <= 0) {
                this.attacking = false;
                this.state = 'idle';
            }
        }

        // Estado baseado no movimento
        if (!this.attacking) {
            if (!this.onGround) {
                this.state = 'jump';
            } else if (Math.abs(this.vx) > 10) {
                this.state = 'walk';
            } else {
                this.state = 'idle';
            }
        }

        // Reset double jump
        if (this.onGround) {
            this.hasDoubleJumped = false;
        }
    }

    attack() {
        if (!this.attacking && this.state !== 'dead') {
            this.attacking = true;
            this.attackTimer = ATTACK_DURATION / 1000;
            this.state = 'attack';
            return true;
        }
        return false;
    }

    jump() {
        if (this.onGround) {
            this.vy = JUMP_FORCE;
            this.onGround = false;
        } else if (this.canDoubleJump && !this.hasDoubleJumped) {
            this.vy = JUMP_FORCE * 0.8;
            this.hasDoubleJumped = true;
        }
    }

    // NOVO MÉTODO: Recuperar vida
    heal(amount) {
        this.health += amount;
        if (this.health > this.maxHealth) {
            this.health = this.maxHealth;
        }
    }

    drawSprite(ctx) {
        // Gato guerreiro mais detalhado
        // Corpo principal
        ctx.fillStyle = '#ff9800';
        ctx.fillRect(this.x + 10, this.y + 22, 28, 28);
        
        // Cabeça (mais arredondada)
        ctx.fillStyle = '#ff9800';
        ctx.beginPath();
        ctx.ellipse(this.x + 24, this.y + 14, 14, 12, 0, 0, Math.PI * 2);
        ctx.fill();
        
        // Orelhas pontudas de gato
        ctx.fillStyle = '#ff9800';
        ctx.beginPath();
        ctx.moveTo(this.x + 14, this.y + 8);
        ctx.lineTo(this.x + 10, this.y + 2);
        ctx.lineTo(this.x + 18, this.y + 8);
        ctx.fill();
        
        ctx.beginPath();
        ctx.moveTo(this.x + 34, this.y + 8);
        ctx.lineTo(this.x + 30, this.y + 2);
        ctx.lineTo(this.x + 38, this.y + 8);
        ctx.fill();
        
        // Parte interna das orelhas
        ctx.fillStyle = '#ffb74d';
        ctx.beginPath();
        ctx.moveTo(this.x + 14, this.y + 6);
        ctx.lineTo(this.x + 12, this.y + 4);
        ctx.lineTo(this.x + 16, this.y + 7);
        ctx.fill();
        
        ctx.beginPath();
        ctx.moveTo(this.x + 34, this.y + 6);
        ctx.lineTo(this.x + 32, this.y + 4);
        ctx.lineTo(this.x + 36, this.y + 7);
        ctx.fill();
        
        // Focinho
        ctx.fillStyle = '#ffb74d';
        ctx.beginPath();
        ctx.ellipse(this.x + 24, this.y + 18, 8, 6, 0, 0, Math.PI * 2);
        ctx.fill();
        
        // Nariz
        ctx.fillStyle = '#ff6b6b';
        ctx.beginPath();
        ctx.moveTo(this.x + 24, this.y + 16);
        ctx.lineTo(this.x + 22, this.y + 18);
        ctx.lineTo(this.x + 26, this.y + 18);
        ctx.fill();
        
        // Olhos
        ctx.fillStyle = '#fff';
        ctx.fillRect(this.x + 18, this.y + 12, 5, 5);
        ctx.fillRect(this.x + 26, this.y + 12, 5, 5);
        
        ctx.fillStyle = '#000';
        ctx.fillRect(this.x + 20, this.y + 13, 2, 3);
        ctx.fillRect(this.x + 28, this.y + 13, 2, 3);
        
        // Bigodes
        ctx.strokeStyle = '#000';
        ctx.lineWidth = 1;
        // Esquerda
        ctx.beginPath();
        ctx.moveTo(this.x + 16, this.y + 16);
        ctx.lineTo(this.x + 8, this.y + 15);
        ctx.stroke();
        ctx.beginPath();
        ctx.moveTo(this.x + 16, this.y + 18);
        ctx.lineTo(this.x + 8, this.y + 19);
        ctx.stroke();
        // Direita
        ctx.beginPath();
        ctx.moveTo(this.x + 32, this.y + 16);
        ctx.lineTo(this.x + 40, this.y + 15);
        ctx.stroke();
        ctx.beginPath();
        ctx.moveTo(this.x + 32, this.y + 18);
        ctx.lineTo(this.x + 40, this.y + 19);
        ctx.stroke();
        
        // Chapéu de guerreiro
        ctx.fillStyle = '#000';
        ctx.fillRect(this.x + 10, this.y + 4, 28, 4);
        ctx.fillRect(this.x + 14, this.y, 20, 5);
        
        // Capa
        ctx.fillStyle = '#e91e63';
        ctx.fillRect(this.x + 6, this.y + 22, 4, 24);
        ctx.fillRect(this.x + 38, this.y + 22, 4, 24);
        
        // Pernas (mais felinas)
        ctx.fillStyle = '#ff9800';
        if (this.state === 'walk') {
            const offset = Math.sin(this.animFrame) * 3;
            // Perna esquerda
            ctx.fillRect(this.x + 14, this.y + 50, 7, 12 + offset);
            ctx.fillRect(this.x + 13, this.y + 60 + offset, 9, 4);
            // Perna direita
            ctx.fillRect(this.x + 27, this.y + 50, 7, 12 - offset);
            ctx.fillRect(this.x + 26, this.y + 60 - offset, 9, 4);
        } else {
            ctx.fillRect(this.x + 14, this.y + 50, 7, 12);
            ctx.fillRect(this.x + 13, this.y + 60, 9, 4);
            ctx.fillRect(this.x + 27, this.y + 50, 7, 12);
            ctx.fillRect(this.x + 26, this.y + 60, 9, 4);
        }
        
        // Cauda
        ctx.fillStyle = '#ff9800';
        const tailX = this.facing > 0 ? this.x + 2 : this.x + 42;
        const tailCurve = Math.sin(this.animFrame * 0.5) * 5;
        ctx.beginPath();
        ctx.moveTo(tailX, this.y + 35);
        ctx.quadraticCurveTo(tailX - this.facing * 15, this.y + 25 + tailCurve, tailX - this.facing * 10, this.y + 15);
        ctx.lineWidth = 6;
        ctx.strokeStyle = '#ff9800';
        ctx.stroke();
        
        // Espada de peixe (CORRIGIDA - agora ataca nos dois lados corretamente)
        if (this.attacking) {
            // Cabo da espada
            ctx.fillStyle = '#8b4513';
            const handleX = this.facing > 0 ? this.x + 38 : this.x + 10;
            ctx.fillRect(handleX - this.facing * 5, this.y + 28, 10, 4);
            
            // Lâmina (peixe) - CORREÇÃO PARA AMBOS OS LADOS
            ctx.fillStyle = '#4fc3f7';
            const bladeX = this.facing > 0 ? this.x + 43 : this.x - 18;
            
            // Corpo do peixe - corrigido para ambos os lados
            ctx.beginPath();
            if (this.facing > 0) {
                // Direita - peixe apontando para direita
                ctx.ellipse(bladeX + 10, this.y + 30, 15, 6, 0, 0, Math.PI * 2);
            } else {
                // Esquerda - peixe apontando para esquerda  
                ctx.ellipse(bladeX - 10, this.y + 30, 15, 6, 0, 0, Math.PI * 2);
            }
            ctx.fill();
            
            // Cabeça do peixe - corrigido para ambos os lados
            ctx.beginPath();
            if (this.facing > 0) {
                // Direita
                ctx.moveTo(bladeX + 23, this.y + 30);
                ctx.lineTo(bladeX + 28, this.y + 27);
                ctx.lineTo(bladeX + 28, this.y + 33);
            } else {
                // Esquerda
                ctx.moveTo(bladeX - 23, this.y + 30);
                ctx.lineTo(bladeX - 28, this.y + 27);
                ctx.lineTo(bladeX - 28, this.y + 33);
            }
            ctx.fill();
            
            // Cauda do peixe - corrigido para ambos os lados
            ctx.fillStyle = '#29b6f6';
            ctx.beginPath();
            if (this.facing > 0) {
                // Direita
                ctx.moveTo(bladeX - 5, this.y + 30);
                ctx.lineTo(bladeX - 10, this.y + 25);
                ctx.lineTo(bladeX - 10, this.y + 35);
            } else {
                // Esquerda
                ctx.moveTo(bladeX + 5, this.y + 30);
                ctx.lineTo(bladeX + 10, this.y + 25);
                ctx.lineTo(bladeX + 10, this.y + 35);
            }
            ctx.fill();
            
            // Olho do peixe - corrigido para ambos os lados
            ctx.fillStyle = '#000';
            if (this.facing > 0) {
                ctx.fillRect(bladeX + 20, this.y + 29, 2, 2);
            } else {
                ctx.fillRect(bladeX - 22, this.y + 29, 2, 2);
            }
            
            // Escamas - corrigido para ambos os lados
            ctx.fillStyle = '#81d4fa';
            for (let i = 0; i < 3; i++) {
                ctx.beginPath();
                if (this.facing > 0) {
                    ctx.arc(bladeX + (8 + i * 5), this.y + 30, 2, 0, Math.PI * 2);
                } else {
                    ctx.arc(bladeX - (8 + i * 5), this.y + 30, 2, 0, Math.PI * 2);
                }
                ctx.fill();
            }
        }
    }

    getAttackHitbox() {
        if (!this.attacking) return null;
        
        const offsetX = this.facing > 0 ? this.width : -45;
        return {
            x: this.x + offsetX,
            y: this.y + 15,
            width: 45,
            height: 30
        };
    }
}

class Enemy extends Entity {
    constructor(x, y, type = 'basic') {
        super(x, y, 48, 56);
        this.type = type;
        this.patrolLeft = x - 100;
        this.patrolRight = x + 100;
        this.moveDirection = 1;
        this.attackCooldown = 0;
        
        // Tipos de inimigo
        switch(type) {
            case 'tank':
                this.maxHealth = 10;
                this.health = 10;
                this.damage = 10;
                this.moveSpeed = 50;
                break;
            case 'fast':
                this.maxHealth = 10;
                this.health = 30;
                this.damage = 8;
                this.moveSpeed = 150;
                break;
            default: // basic
                this.maxHealth = 10;
                this.health = 30;
                this.damage = 10;
                this.moveSpeed = 80;
        }
    }

    update(deltaTime, player) {
        super.update(deltaTime);

        if (this.state === 'dead') {
            this.vy = 0;
            return;
        }

        // IA simples: patrulha
        const distToPlayer = Math.abs(player.x - this.x);
        
        if (distToPlayer < 300 && player.state !== 'dead') {
            // Persegue o jogador
            this.moveDirection = player.x > this.x ? 1 : -1;
            
            // Ataca se perto
            if (distToPlayer < 60) {
                this.attackCooldown -= deltaTime;
                if (this.attackCooldown <= 0) {
                    this.state = 'attack';
                    this.attackCooldown = 1.5;
                }
            }
        } else {
            // Patrulha
            if (this.x <= this.patrolLeft) this.moveDirection = 1;
            if (this.x >= this.patrolRight) this.moveDirection = -1;
        }

        this.facing = this.moveDirection;
        this.vx = this.moveSpeed * this.moveDirection;
    }

    drawSprite(ctx) {
        // Cachorro inimigo
        const color = this.type === 'tank' ? '#795548' : 
                     this.type === 'fast' ? '#9e9e9e' : '#a1887f';
        
        ctx.fillStyle = color;
        
        // Corpo
        ctx.fillRect(this.x + 8, this.y + 20, 32, 26);
        
        // Cabeça
        ctx.fillRect(this.x + 10, this.y + 8, 28, 18);
        
        // Orelhas caídas
        ctx.fillRect(this.x + 6, this.y + 10, 8, 12);
        ctx.fillRect(this.x + 34, this.y + 10, 8, 12);
        
        // Focinho
        ctx.fillStyle = '#8d6e63';
        ctx.fillRect(this.x + 16, this.y + 16, 16, 10);
        
        // Pernas
        ctx.fillStyle = color;
        ctx.fillRect(this.x + 10, this.y + 46, 8, 10);
        ctx.fillRect(this.x + 22, this.y + 46, 8, 10);
        ctx.fillRect(this.x + 30, this.y + 46, 8, 10);
        
        // Olhos vermelhos
        ctx.fillStyle = '#f44336';
        ctx.fillRect(this.x + 18, this.y + 12, 4, 4);
        ctx.fillRect(this.x + 26, this.y + 12, 4, 4);
    }
}

class Platform {
    constructor(x, y, width, height, type = 'normal') {
        this.x = x;
        this.y = y;
        this.width = width;
        this.height = height;
        this.type = type;
    }

    draw(ctx) {
        if (this.type === 'normal') {
            ctx.fillStyle = '#424242';
            ctx.fillRect(this.x, this.y, this.width, this.height);
            ctx.fillStyle = '#616161';
            ctx.fillRect(this.x, this.y, this.width, 3);
        }
    }
}

class Coin {
    constructor(x, y) {
        this.x = x;
        this.y = y;
        this.width = 20;
        this.height = 20;
        this.collected = false;
        this.animFrame = 0;
        this.healAmount = 10; // NOVO: Quantidade de vida que a moeda recupera
    }

    update(deltaTime) {
        this.animFrame += deltaTime * 5;
    }

    draw(ctx) {
        if (this.collected) return;
        
        ctx.save();
        ctx.translate(this.x + 10, this.y + 10);
        ctx.rotate(this.animFrame);
        
        ctx.fillStyle = '#ffd700';
        ctx.beginPath();
        ctx.arc(0, 0, 10, 0, Math.PI * 2);
        ctx.fill();
        
        ctx.fillStyle = '#ffed4e';
        ctx.beginPath();
        ctx.arc(-2, -2, 4, 0, Math.PI * 2);
        ctx.fill();
        
        ctx.restore();
    }

    // NOVO MÉTODO: Coletar moeda e recuperar vida do jogador
    collect(player) {
        if (!this.collected) {
            this.collected = true;
            player.heal(this.healAmount);
            return true;
        }
        return false;
    }
}