<?php
// salvar_progresso.php - Salva progresso do jogador
require_once 'config.php';

header('Content-Type: application/json');

if(!isset($_SESSION['usuario_id'])) {
    echo json_encode(['sucesso' => false, 'mensagem' => 'Usuário não autenticado']);
    exit;
}

$nivel = $_POST['nivel'] ?? 1;
$pontuacao = $_POST['pontuacao'] ?? 0;
$moedas = $_POST['moedas'] ?? 0;
$checkpoint_x = $_POST['checkpoint_x'] ?? 0;
$checkpoint_y = $_POST['checkpoint_y'] ?? 0;

try {
    $conn = getConnection();
    
    $stmt = $conn->prepare("
        UPDATE progresso_jogo 
        SET nivel_atual = ?, 
            pontuacao = ?, 
            moedas = ?, 
            checkpoint_x = ?, 
            checkpoint_y = ?
        WHERE usuario_id = ?
    ");
    
    $stmt->execute([
        $nivel,
        $pontuacao,
        $moedas,
        $checkpoint_x,
        $checkpoint_y,
        $_SESSION['usuario_id']
    ]);
    
    echo json_encode(['sucesso' => true, 'mensagem' => 'Progresso salvo!']);
    
} catch(PDOException $e) {
    echo json_encode(['sucesso' => false, 'mensagem' => 'Erro ao salvar: ' . $e->getMessage()]);
}
?>