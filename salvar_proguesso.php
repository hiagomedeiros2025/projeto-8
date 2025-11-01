<?php
session_start();
header('Content-Type: application/json');

if (!isset($_SESSION['usuario_id'])) {
    echo json_encode(['sucesso' => false, 'mensagem' => 'Usuário não logado!']);
    exit;
}

$db_path = 'game.db';

try {
    $pdo = new PDO("sqlite:$db_path");
    $pdo->setAttribute(PDO::ATTR_ERRMODE, PDO::ERRMODE_EXCEPTION);
    
    $nivel = intval($_POST['nivel'] ?? 1);
    $pontuacao = intval($_POST['pontuacao'] ?? 0);
    $moedas = intval($_POST['moedas'] ?? 0);
    $checkpoint_x = intval($_POST['checkpoint_x'] ?? 100);
    $checkpoint_y = intval($_POST['checkpoint_y'] ?? 400);
    
    // Verificar se já existe progresso
    $stmt = $pdo->prepare("SELECT id FROM progresso WHERE usuario_id = ?");
    $stmt->execute([$_SESSION['usuario_id']]);
    $existe = $stmt->fetch();
    
    if ($existe) {
        // Atualizar progresso existente
        $stmt = $pdo->prepare("
            UPDATE progresso 
            SET nivel_atual = ?, pontuacao = ?, moedas = ?, checkpoint_x = ?, checkpoint_y = ?, data_atualizacao = CURRENT_TIMESTAMP 
            WHERE usuario_id = ?
        ");
        $stmt->execute([$nivel, $pontuacao, $moedas, $checkpoint_x, $checkpoint_y, $_SESSION['usuario_id']]);
    } else {
        // Inserir novo progresso
        $stmt = $pdo->prepare("
            INSERT INTO progresso (usuario_id, nivel_atual, pontuacao, moedas, checkpoint_x, checkpoint_y) 
            VALUES (?, ?, ?, ?, ?, ?)
        ");
        $stmt->execute([$_SESSION['usuario_id'], $nivel, $pontuacao, $moedas, $checkpoint_x, $checkpoint_y]);
    }
    
    echo json_encode(['sucesso' => true]);
    
} catch(PDOException $e) {
    echo json_encode(['sucesso' => false, 'mensagem' => 'Erro ao salvar progresso: ' . $e->getMessage()]);
}
?>