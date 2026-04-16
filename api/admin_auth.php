<?php
declare(strict_types=1);

require_once __DIR__ . '/admin_common.php';

$pdo = db();
ensureAdminSchema($pdo);

$action = strtolower(trim((string) ($_GET['action'] ?? $_POST['action'] ?? 'session')));

if ($action === 'session') {
    requireMethod('GET');
    $admin = adminUserFromSession();
    jsonResponse([
        'ok' => true,
        'loggedIn' => $admin !== null,
        'admin' => $admin,
    ]);
}

if ($action === 'logout') {
    requireMethod('POST');
    unset($_SESSION['admin_user_id']);
    jsonResponse([
        'ok' => true,
        'loggedIn' => false,
    ]);
}

if ($action !== 'login') {
    jsonError('Invalid admin auth action.');
}

requireMethod('POST');
$payload = readJsonBody();

$email = strtolower(trim((string) ($payload['email'] ?? '')));
$password = (string) ($payload['password'] ?? '');

if (!validEmail($email)) {
    jsonError('Please enter a valid admin email.');
}

if ($password === '') {
    jsonError('Password is required.');
}

$stmt = $pdo->prepare(
    'SELECT admin_id, full_name, email, password_hash, is_default_admin
     FROM admin_users
     WHERE email = :email AND is_active = 1
     LIMIT 1'
);
$stmt->execute([':email' => $email]);
$admin = $stmt->fetch();

if (!$admin || !password_verify($password, (string) $admin['password_hash'])) {
    jsonError('Invalid admin email or password.', 401);
}

$_SESSION['admin_user_id'] = (int) $admin['admin_id'];

jsonResponse([
    'ok' => true,
    'loggedIn' => true,
    'admin' => [
        'id' => (int) $admin['admin_id'],
        'fullName' => (string) $admin['full_name'],
        'email' => (string) $admin['email'],
        'isDefault' => ((int) ($admin['is_default_admin'] ?? 0)) === 1,
    ],
]);
