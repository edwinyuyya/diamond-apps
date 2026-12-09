<?php
// Dijalankan Cron Job cPanel tiap jam: memposting post terjadwal yang sudah waktunya
// dan memperpanjang token Instagram. Bisa lewat CLI, atau URL dengan ?key=ADMIN_KEY.
declare(strict_types=1);
require __DIR__ . '/lib.php';

if (PHP_SAPI !== 'cli' && !hash_equals(secret('ADMIN_KEY') ?: random_bytes(16), (string) ($_GET['key'] ?? ''))) {
    json_out(['error' => 'Forbidden'], 403);
}

$out = run_due_posts();
if (PHP_SAPI === 'cli') echo json_encode($out), "\n"; else json_out($out);
