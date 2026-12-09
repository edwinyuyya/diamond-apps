<?php
// Pemicu jadwal tanpa kata sandi (untuk layanan cron luar, mis. cron-job.org, tiap jam).
// Aman dibuka siapa saja: hanya memposting post yang SUDAH disetujui & sudah waktunya,
// paling sering sekali per 5 menit, dan tidak menampilkan isi post.
declare(strict_types=1);
require __DIR__ . '/lib.php';

$last = (string) @file_get_contents(DATA . '/tick-last');
if ($last !== '' && time() - (int) $last < 300) json_out(['ok' => true, 'skipped' => 'terlalu sering']);
ensure_dir(DATA);
file_put_contents(DATA . '/tick-last', (string) time());

$out = run_due_posts();
$ok = array_filter($out['published'], fn($r) => $r['status'] === 'published');
json_out(['ok' => true, 'ran_at' => $out['ran_at'], 'published' => count($ok), 'failed' => count($out['published']) - count($ok)]);
