<?php
session_start();
header('Content-Type: application/json');

// Configuração do banco de dados SQLite
$db_path = 'game.db';

try {
    $pdo = new PDO("sqlite:$db_path");
    $pdo->setAttribute(PDO::ATTR_ERRMODE, PDO::ERRMODE_EXCEPTION);
    
    // Criar tabelas se não existirem
    $pdo->exec("
        CREATE TABLE IF NOT EXISTS usuarios (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            usuario TEXT UNIQUE NOT NULL,
            senha TEXT NOT NULL,
            data_criacao DATETIME DEFAULT CURRENT_TIMESTAMP
        );
        
        CREATE TABLE IF NOT EXISTS progresso (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            usuario_id INTEGER,
            nivel_atual INTEGER DEFAULT 1,
            pontuacao INTEGER DEFAULT 0,
            moedas INTEGER DEFAULT 0,
            checkpoint_x INTEGER DEFAULT 100,
            checkpoint_y INTEGER DEFAULT 400,
            data_atualizacao DATETIME DEFAULT CURRENT_TIMESTAMP,
            FOREIGN KEY(usuario_id) REFERENCES usuarios(id)
        );
    ");
    
} catch(PDOException $e) {
    echo json_encode(['sucesso' => false, 'mensagem' => 'Erro no banco de dados: ' . $e->getMessage()]);
    exit;
}

$acao = $_POST['acao'] ?? '';

if ($acao === 'cadastrar') {
    $usuario = trim($_POST['usuario'] ?? '');
    $senha = $_POST['senha'] ?? '';
    
    if (empty($usuario) || empty($senha)) {
        echo json_encode(['sucesso' => false, 'mensagem' => 'Preencha todos os campos!']);
        exit;
    }
    
    if (strlen($usuario) < 3) {
        echo json_encode(['sucesso' => false, 'mensagem' => 'Usuário deve ter no mínimo 3 caracteres!']);
        exit;
    }
    
    if (strlen($senha) < 6) {
        echo json_encode(['sucesso' => false, 'mensagem' => 'Senha deve ter no mínimo 6 caracteres!']);
        exit;
    }
    
    try {
        $senhaHash = password_hash($senha, PASSWORD_DEFAULT);
        
        $stmt = $pdo->prepare("INSERT INTO usuarios (usuario, senha) VALUES (?, ?)");
        $stmt->execute([$usuario, $senhaHash]);
        
        $_SESSION['usuario'] = $usuario;
        $_SESSION['usuario_id'] = $pdo->lastInsertId();
        
        echo json_encode(['sucesso' => true, 'mensagem' => 'Cadastro realizado com sucesso!']);
        
    } catch(PDOException $e) {
        if ($e->getCode() == 23000) { // UNIQUE constraint failed
            echo json_encode(['sucesso' => false, 'mensagem' => 'Usuário já existe!']);
        } else {
            echo json_encode(['sucesso' => false, 'mensagem' => 'Erro ao cadastrar: ' . $e->getMessage()]);
        }
    }
    
} elseif ($acao === 'login') {
    $usuario = trim($_POST['usuario'] ?? '');
    $senha = $_POST['senha'] ?? '';
    
    if (empty($usuario) || empty($senha)) {
        echo json_encode(['sucesso' => false, 'mensagem' => 'Preencha todos os campos!']);
        exit;
    }
    
    try {
        $stmt = $pdo->prepare("SELECT id, usuario, senha FROM usuarios WHERE usuario = ?");
        $stmt->execute([$usuario]);
        $user = $stmt->fetch(PDO::FETCH_ASSOC);
        
        if ($user && password_verify($senha, $user['senha'])) {
            $_SESSION['usuario'] = $user['usuario'];
            $_SESSION['usuario_id'] = $user['id'];
            
            // Buscar progresso do usuário
            $stmt = $pdo->prepare("SELECT nivel_atual, pontuacao, moedas, checkpoint_x, checkpoint_y FROM progresso WHERE usuario_id = ?");
            $stmt->execute([$user['id']]);
            $progresso = $stmt->fetch(PDO::FETCH_ASSOC);
            
            if (!$progresso) {
                // Criar progresso inicial
                $stmt = $pdo->prepare("INSERT INTO progresso (usuario_id) VALUES (?)");
                $stmt->execute([$user['id']]);
                $progresso = ['nivel_atual' => 1, 'pontuacao' => 0, 'moedas' => 0, 'checkpoint_x' => 100, 'checkpoint_y' => 400];
            }
            
            echo json_encode([
                'sucesso' => true, 
                'usuario' => $user['usuario'],
                'progresso' => $progresso
            ]);
        } else {
            echo json_encode(['sucesso' => false, 'mensagem' => 'Usuário ou senha incorretos!']);
        }
        
    } catch(PDOException $e) {
        echo json_encode(['sucesso' => false, 'mensagem' => 'Erro ao fazer login: ' . $e->getMessage()]);
    }
    
} else {
    echo json_encode(['sucesso' => false, 'mensagem' => 'Ação inválida!']);
}
?>