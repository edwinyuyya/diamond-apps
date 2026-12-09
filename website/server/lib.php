<?php
// Logika bersama Diamond (versi hosting PHP/cPanel): penyimpanan file, admin,
// AI (DeepSeek, Gemini, Nano Banana), Instagram API, dan kiriman form reservasi/kelas.
declare(strict_types=1);

// Hosting tidak selalu mengaktifkan ekstensi mbstring: pengganti untuk mb_substr (UTF-8)
if (!function_exists('mb_substr')) {
    function mb_substr(string $s, int $start, ?int $length = null, ?string $encoding = null): string
    {
        $chars = preg_split('//u', $s, -1, PREG_SPLIT_NO_EMPTY);
        if ($chars === false) return $length === null ? (string) substr($s, $start) : (string) substr($s, $start, $length);
        return implode('', array_slice($chars, $start, $length));
    }
}

const SITE = 'https://muasolo.com';
// Alamat cadangan hosting (subdomain bawaan cPanel, sertifikat HTTPS sah) dipakai
// selama sertifikat muasolo.com di hosting belum terpasang
const PUBLIC_HOSTS = ['muasolo.com', 'muasolo.com.rejekiutamaac.com'];
const SLOT_DAYS = [1, 3, 5];      // Senin, Rabu, Jumat
const SLOT_HOUR_UTC = 12;         // 19.00 WIB

define('ROOT', dirname(__DIR__));         // folder website (public_html domain)
define('DATA', ROOT . '/data');           // data privat (diblokir .htaccess)
define('MEDIA', ROOT . '/m');             // gambar publik untuk Instagram

function secret(string $key): string
{
    static $s = null;
    if ($s === null) $s = is_file(__DIR__ . '/secrets.php') ? (array) require __DIR__ . '/secrets.php' : [];
    $v = $s[$key] ?? getenv($key);
    return is_string($v) ? $v : '';
}

function json_out($data, int $status = 200): void
{
    http_response_code($status);
    header('Content-Type: application/json; charset=utf-8');
    header('Cache-Control: no-store');
    echo json_encode($data, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES);
    exit;
}

function ensure_dir(string $dir): void
{
    if (!is_dir($dir)) mkdir($dir, 0755, true);
}

function read_json(string $file)
{
    return is_file($file) ? json_decode((string) file_get_contents($file), true) : null;
}

function write_json(string $file, $data): void
{
    ensure_dir(dirname($file));
    file_put_contents($file . '.tmp', json_encode($data, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES | JSON_PRETTY_PRINT), LOCK_EX);
    rename($file . '.tmp', $file);
}

function new_id(): string
{
    return bin2hex(random_bytes(8));
}

function is_admin(): bool
{
    $want = secret('ADMIN_KEY');
    $got = $_SERVER['HTTP_X_ADMIN_KEY'] ?? '';
    return $want !== '' && hash_equals($want, $got);
}

// Tautan bertanda tangan untuk melihat foto kiriman form dari /admin (tag <img> tidak bisa kirim header)
function signed_file_url(string $name): string
{
    $exp = time() + 3600;
    $sig = hash_hmac('sha256', $name . '|' . $exp, secret('ADMIN_KEY'));
    return '/api/ig/file?' . http_build_query(['n' => $name, 'e' => $exp, 's' => $sig]);
}

function valid_file_sig(string $name, int $exp, string $sig): bool
{
    return $exp > time() && secret('ADMIN_KEY') !== ''
        && hash_equals(hash_hmac('sha256', $name . '|' . $exp, secret('ADMIN_KEY')), $sig);
}

// ---------- Posts Instagram ----------
function list_posts(): array
{
    $posts = [];
    foreach (glob(DATA . '/posts/*.json') ?: [] as $f) {
        $p = read_json($f);
        if ($p) $posts[] = $p;
    }
    usort($posts, fn($a, $b) => strcmp($b['created_at'] ?? '', $a['created_at'] ?? ''));
    return $posts;
}

function get_post(string $id): ?array
{
    return preg_match('/^[a-f0-9]{16}$/', $id) ? read_json(DATA . "/posts/$id.json") : null;
}

function save_post(array $post): array
{
    $post['updated_at'] = gmdate('c');
    write_json(DATA . "/posts/{$post['id']}.json", $post);
    return $post;
}

function create_post(string $imageB64, string $kind, string $note, string $caption): array
{
    $bytes = base64_decode($imageB64, true);
    if ($bytes === false || strlen($bytes) < 1000 || strlen($bytes) > 8000000 || !@getimagesizefromstring($bytes)) {
        throw new RuntimeException('Foto tidak valid');
    }
    if ($caption === '') $caption = write_caption($imageB64, $kind === 'promo' ? 'promo' : 'photo', $note);
    $id = new_id();
    ensure_dir(MEDIA);
    file_put_contents(MEDIA . "/$id.jpg", $bytes);
    $post = [
        'id' => $id, 'kind' => $kind === 'promo' ? 'promo' : 'photo', 'note' => $note,
        'image_url' => SITE . "/m/$id.jpg", 'caption' => $caption,
        'status' => 'review', 'scheduled_at' => null, 'ig_media_id' => null, 'error' => null,
        'created_at' => gmdate('c'),
    ];
    return save_post($post);
}

function delete_post(string $id): void
{
    @unlink(DATA . "/posts/$id.json");
    @unlink(MEDIA . "/$id.jpg");
}

function next_free_slot(array $posts): string
{
    $taken = [];
    foreach ($posts as $p) if (($p['status'] ?? '') === 'scheduled' && $p['scheduled_at']) $taken[$p['scheduled_at']] = true;
    $t = (int) (floor(time() / 3600) * 3600);
    for ($i = 0; $i < 24 * 120; $i++) {
        $t += 3600;
        if ((int) gmdate('G', $t) !== SLOT_HOUR_UTC || !in_array((int) gmdate('w', $t), SLOT_DAYS, true)) continue;
        if ($t - time() < 1800) continue;
        $iso = gmdate('Y-m-d\TH:i:s.000\Z', $t);
        if (!isset($taken[$iso])) return $iso;
    }
    throw new RuntimeException('Tidak ada slot kosong dalam 4 bulan ke depan');
}

// ---------- AI: DeepSeek, Gemini & Nano Banana ----------
const BRAND = <<<TXT
Kamu adalah social media copywriter untuk Diamond Make Up Artist (@diamond.makeupartist), MUA di Solo (Surakarta) yang dipimpin Ing2 bersama tim (Ellyana, Monic, Davina, Risna, dan Clara untuk hair & hijab do).
Layanan: makeup pengantin, lamaran, prewedding, wisuda & party, sweet seventeen, maternity, mature makeup, photoshoot, kids makeup, hairdo & hijab do, serta makeup course privat.
Gaya brand: elegan, hangat, premium tapi tidak kaku. Bahasa Indonesia santai-sopan, sapa pembaca dengan "kak".
Aturan caption:
- Kalimat pertama adalah hook yang membuat orang berhenti scroll.
- 2-4 kalimat isi yang relevan dengan foto atau topik. Jangan mengarang nama klien, harga, atau promo yang tidak disebutkan.
- Ajakan reservasi: WhatsApp 0895 1261 4222 atau muasolo.com.
- Maksimal 3 emoji yang relevan.
- Tutup dengan 12-18 hashtag, wajib berisi #muasolo #muasurakarta #makeupartistsolo #diamondmakeupartist, sisanya sesuai foto.
- Tulis caption saja, tanpa pengantar atau penjelasan.
TXT;

// AI yang dipakai:
// - DeepSeek  : menulis caption & teks promo (DEEPSEEK_API_KEY)
// - Gemini    : "melihat" foto hasil makeup sebagai bahan caption (GEMINI_API_KEY)
// - Nano Banana (model gambar Gemini): membuat gambar latar promo (GEMINI_API_KEY)
// Nama model bisa diganti lewat secret DEEPSEEK_MODEL, GEMINI_MODEL, GEMINI_IMAGE_MODEL.

function ai_http(string $method, string $url, ?array $body, array $headers, int $timeout = 90): array
{
    $ch = curl_init($url);
    $opt = [CURLOPT_RETURNTRANSFER => true, CURLOPT_TIMEOUT => $timeout, CURLOPT_CONNECTTIMEOUT => 15, CURLOPT_HTTPHEADER => $headers];
    if ($body !== null) {
        $opt[CURLOPT_POST] = true;
        $opt[CURLOPT_POSTFIELDS] = json_encode($body, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES);
        $opt[CURLOPT_HTTPHEADER][] = 'Content-Type: application/json';
    }
    curl_setopt_array($ch, $opt);
    $raw = curl_exec($ch);
    $code = (int) curl_getinfo($ch, CURLINFO_HTTP_CODE);
    $err = curl_error($ch);
    curl_close($ch);
    if ($raw === false) throw new RuntimeException("Koneksi ke AI gagal: $err");
    $json = json_decode((string) $raw, true);
    return ['code' => $code, 'json' => is_array($json) ? $json : []];
}

function ai_error(array $r): string
{
    $e = $r['json']['error'] ?? null;
    $msg = is_array($e) ? (string) ($e['message'] ?? '') : (string) $e;
    return $msg !== '' ? $msg : "HTTP {$r['code']}";
}

function has_deepseek(): bool { return secret('DEEPSEEK_API_KEY') !== ''; }
function has_gemini(): bool { return secret('GEMINI_API_KEY') !== ''; }

function ask_deepseek(string $prompt, int $maxTokens = 1500): string
{
    if (!has_deepseek()) throw new RuntimeException('DEEPSEEK_API_KEY belum diisi');
    $base = rtrim(secret('DEEPSEEK_BASE_URL') ?: 'https://api.deepseek.com', '/');
    // Nama model terbaru dulu; jika ditolak sebagai "model tidak ada", coba nama berikutnya
    $cacheFile = DATA . '/deepseek-model.json';
    $known = (string) (read_json($cacheFile)['m'] ?? '');
    $models = array_values(array_unique(array_filter([secret('DEEPSEEK_MODEL'), $known, 'deepseek-flash', 'deepseek-v4-flash', 'deepseek-chat'])));
    $last = '';
    foreach ($models as $model) {
        $r = ai_http('POST', "$base/chat/completions", [
            'model' => $model,
            'messages' => [['role' => 'system', 'content' => BRAND], ['role' => 'user', 'content' => $prompt]],
            'max_tokens' => $maxTokens,
            'temperature' => 1.0,
        ], ['Authorization: Bearer ' . secret('DEEPSEEK_API_KEY')]);
        $text = trim(preg_replace('#<think>.*?</think>#s', '', (string) ($r['json']['choices'][0]['message']['content'] ?? '')));
        if ($r['code'] === 200 && $text !== '') {
            if ($model !== $known) write_json($cacheFile, ['m' => $model]);
            return $text;
        }
        $last = ai_error($r);
        if (!in_array($r['code'], [400, 404, 422], true) || stripos($last, 'model') === false) break;
    }
    if (stripos($last, 'balance') !== false) $last = 'saldo DeepSeek habis, silakan isi ulang di platform.deepseek.com';
    throw new RuntimeException("DeepSeek: $last");
}

function gemini_base(): string
{
    return rtrim(secret('GEMINI_BASE_URL') ?: 'https://generativelanguage.googleapis.com', '/');
}

/** Pilih model Gemini yang tersedia untuk kunci ini ('text' = melihat & menulis, 'image' = Nano Banana). */
function gemini_model(string $kind, bool $refresh = false): string
{
    $override = secret($kind === 'image' ? 'GEMINI_IMAGE_MODEL' : 'GEMINI_MODEL');
    if ($override !== '') return $override;
    $default = $kind === 'image' ? 'gemini-2.5-flash-image' : 'gemini-flash-latest';
    $cacheFile = DATA . '/gemini-models.json';
    $cache = (array) read_json($cacheFile);
    if (!$refresh && !empty($cache[$kind]['m']) && ($cache[$kind]['at'] ?? 0) > time() - 7 * 86400) return $cache[$kind]['m'];

    $r = ai_http('GET', gemini_base() . '/v1beta/models?pageSize=1000', null, ['x-goog-api-key: ' . secret('GEMINI_API_KEY')], 30);
    if ($r['code'] !== 200) return $default;
    $names = [];
    foreach ($r['json']['models'] ?? [] as $m) {
        if (!in_array('generateContent', $m['supportedGenerationMethods'] ?? [], true)) continue;
        $names[] = preg_replace('#^models/#', '', (string) ($m['name'] ?? ''));
    }
    $pick = gemini_choose($names, $kind) ?? $default;
    $cache[$kind] = ['m' => $pick, 'at' => time()];
    write_json($cacheFile, $cache);
    return $pick;
}

function gemini_choose(array $names, string $kind): ?string
{
    $version = function (string $n): float { return preg_match('/(\d+(?:\.\d+)?)/', $n, $m) ? (float) $m[1] : 0.0; };
    $best = function (array $list) use ($version): ?string {
        if (!$list) return null;
        usort($list, function ($a, $b) use ($version) { return $version($b) <=> $version($a) ?: strlen($a) <=> strlen($b); });
        return $list[0];
    };
    if ($kind === 'image') {
        foreach (['gemini-nano-banana-2.1', 'gemini-3.1-flash-image', 'gemini-2.5-flash-image'] as $p) if (in_array($p, $names, true)) return $p;
        $stable = array_filter($names, function ($n) { return (stripos($n, 'banana') !== false || preg_match('/flash-image$/', $n)) && stripos($n, 'preview') === false; });
        $any = array_filter($names, function ($n) { return stripos($n, 'banana') !== false || stripos($n, 'flash-image') !== false; });
        return $best($stable) ?? $best($any);
    }
    $stable = array_filter($names, function ($n) { return (bool) preg_match('/^gemini-\d+(\.\d+)?-flash$/', $n); });
    if ($b = $best($stable)) return $b;
    if (in_array('gemini-flash-latest', $names, true)) return 'gemini-flash-latest';
    $any = array_filter($names, function ($n) { return preg_match('/^gemini-[\d.]+-flash/', $n) && !preg_match('/image|lite|tts|live|audio|embed|thinking/', $n); });
    return $best($any);
}

function gemini_generate(string $kind, array $parts, array $extra = []): array
{
    if (!has_gemini()) throw new RuntimeException('GEMINI_API_KEY belum diisi');
    $body = array_merge(['contents' => [['role' => 'user', 'parts' => $parts]]], $extra);
    foreach ([false, true] as $refresh) {
        $model = gemini_model($kind, $refresh);
        $r = ai_http('POST', gemini_base() . '/v1beta/models/' . rawurlencode($model) . ':generateContent', $body,
            ['x-goog-api-key: ' . secret('GEMINI_API_KEY')], 120);
        if ($r['code'] === 200) return $r['json'];
        // Model lama sudah tidak tersedia: pilih ulang sekali dari daftar model terbaru
        if ($r['code'] !== 404 || secret($kind === 'image' ? 'GEMINI_IMAGE_MODEL' : 'GEMINI_MODEL') !== '') break;
    }
    throw new RuntimeException('Gemini: ' . ai_error($r));
}

function ask_gemini(array $parts, ?string $system = null): string
{
    $extra = ['generationConfig' => ['maxOutputTokens' => 4096, 'temperature' => 1.0]];
    if ($system) $extra['systemInstruction'] = ['parts' => [['text' => $system]]];
    $j = gemini_generate('text', $parts, $extra);
    $text = '';
    foreach ($j['candidates'][0]['content']['parts'] ?? [] as $p) if (empty($p['thought']) && isset($p['text'])) $text .= $p['text'];
    $text = trim($text);
    if ($text === '') throw new RuntimeException('Gemini tidak mengembalikan teks' . (isset($j['promptFeedback']['blockReason']) ? ' (' . $j['promptFeedback']['blockReason'] . ')' : ''));
    return $text;
}

/** Teks bebas: DeepSeek dulu, Gemini sebagai cadangan. */
function ask_text(string $prompt, int $maxTokens = 1500): string
{
    if (!has_deepseek() && !has_gemini()) throw new RuntimeException('Kunci AI belum diisi: DEEPSEEK_API_KEY atau GEMINI_API_KEY');
    if (has_deepseek()) {
        try { return ask_deepseek($prompt, $maxTokens); }
        catch (Throwable $e) { if (!has_gemini()) throw $e; error_log('DeepSeek gagal, pakai Gemini: ' . $e->getMessage()); }
    }
    return ask_gemini([['text' => $prompt]], BRAND);
}

function describe_photo(string $imageB64): string
{
    return ask_gemini([
        ['inlineData' => ['mimeType' => 'image/jpeg', 'data' => $imageB64]],
        ['text' => 'Ini foto hasil kerja sebuah makeup artist. Jelaskan secara faktual dalam 3-6 poin singkat berbahasa Indonesia: '
            . 'acara yang tampak (pengantin, akad, lamaran, wisuda, prewedding, pesta, photoshoot, dll), gaya makeup (misalnya flawless, glowing, soft glam, bold, Korean look, Thailand look, adat Jawa), '
            . 'warna dominan, rambut/sanggul/hijab, busana atau adat, dan suasana foto. Jangan menebak nama atau identitas orang.'],
    ]);
}

function write_caption(?string $imageB64, string $kind, string $note): string
{
    $task = $kind === 'promo'
        ? 'Buat caption Instagram untuk postingan promo/info Diamond. Topik: ' . ($note ?: '(promo umum Diamond)')
        : 'Buat caption Instagram untuk foto hasil makeup Diamond.' . ($note ? " Keterangan dari tim: $note" : '');
    if (has_deepseek()) {
        $desc = '';
        if ($imageB64 && has_gemini()) {
            try { $desc = describe_photo($imageB64); } catch (Throwable $e) { error_log('Gemini gagal melihat foto: ' . $e->getMessage()); }
        }
        try {
            return ask_deepseek($task . ($desc !== '' ? "\n\nIsi foto menurut AI penglihat (jadikan bahan, jangan disalin mentah):\n$desc" : ''));
        } catch (Throwable $e) {
            if (!has_gemini()) throw $e;
            error_log('DeepSeek gagal, caption ditulis Gemini: ' . $e->getMessage());
        }
    }
    if (!has_gemini()) throw new RuntimeException('Kunci AI belum diisi: DEEPSEEK_API_KEY atau GEMINI_API_KEY');
    $parts = [];
    if ($imageB64) $parts[] = ['inlineData' => ['mimeType' => 'image/jpeg', 'data' => $imageB64]];
    $parts[] = ['text' => $task];
    return ask_gemini($parts, BRAND);
}

/** Nano Banana: gambar latar promo 4:5 tanpa teks & tanpa wajah (bukan hasil makeup palsu). */
function promo_image(string $topic): string
{
    $prompt = "Buat foto latar untuk postingan promo Instagram sebuah jasa makeup artist premium di Solo bernama Diamond. Tema: $topic. "
        . 'Gaya editorial mewah dan lembut: palet ivory, krem, mocha, champagne gold; pencahayaan natural yang hangat; '
        . 'still life elemen kecantikan seperti kuas makeup, palet, lipstik, bunga melati atau mawar, kain satin, perhiasan. '
        . 'Format potret rasio 4:5. JANGAN ada teks, huruf, angka, logo, watermark, wajah, atau orang. '
        . 'Sisakan area yang cukup tenang di bagian bawah untuk ditimpa tulisan.';
    $parts = [['text' => $prompt]];
    try {
        $j = gemini_generate('image', $parts, ['generationConfig' => ['responseModalities' => ['TEXT', 'IMAGE'], 'imageConfig' => ['aspectRatio' => '4:5']]]);
    } catch (RuntimeException $e) {
        // Model lama tidak mengenal imageConfig: ulangi tanpa pengaturan rasio
        if (!preg_match('/imageConfig|image_config|aspect|Unknown name|Invalid JSON payload/i', $e->getMessage())) throw $e;
        $j = gemini_generate('image', $parts, ['generationConfig' => ['responseModalities' => ['TEXT', 'IMAGE']]]);
    }
    foreach ($j['candidates'][0]['content']['parts'] ?? [] as $p) {
        $d = $p['inlineData'] ?? $p['inline_data'] ?? null;
        if ($d && !empty($d['data'])) return 'data:' . ($d['mimeType'] ?? $d['mime_type'] ?? 'image/png') . ';base64,' . $d['data'];
    }
    throw new RuntimeException('Nano Banana tidak mengembalikan gambar, coba ubah topiknya');
}

function write_promo_text(string $topic): array
{
    $text = ask_text("Buat materi postingan promo/info Instagram Diamond dengan topik: \"$topic\".
Desain gambarnya bergaya editorial majalah: satu kata tulisan sambung yang menumpuk di atas judul besar, kalimat pendukung, lalu baris detail.
Balas HANYA dalam format JSON tanpa teks lain:
{\"script\": \"...\", \"headline\": \"...\", \"subline\": \"...\", \"details\": [[\"Label\", \"Isi\"]], \"caption\": \"...\"}
- script: 1 kata (maksimal 12 huruf) untuk tulisan sambung, boleh bahasa Inggris, contoh: Wedding, Exclusive, Graduation
- headline: 1-2 kata pendek untuk judul besar, contoh: Promo, Open Slot, Sale
- subline: maksimal 12 kata, penjelas singkat di gambar
- details: 0-3 baris [label, isi] seperti tanggal, lokasi, atau kuota, HANYA dari informasi yang disebut di topik; jangan mengarang harga, diskon, atau tanggal
- caption: caption Instagram lengkap sesuai aturan", 3000);
    if (!preg_match('/\{.*\}/s', $text, $m) || !is_array($j = json_decode($m[0], true))) {
        throw new RuntimeException('Format teks promo dari AI tidak terbaca');
    }
    return $j;
}

// ---------- Instagram ----------
// Dua jenis token didukung:
// - token "Instagram login" (diawali IG): graph.instagram.com, akun = /me, berlaku 60 hari & diperpanjang otomatis
// - token bisnis Meta (diawali EAA, mis. system-user dari portofolio bisnis): graph.facebook.com dengan ID akun Instagram
function ig_is_fb_token(): bool
{
    $t = ig_token();
    return $t !== null && strncmp($t['token'], 'IG', 2) !== 0;
}

function ig_base(): string
{
    if (secret('IG_API_BASE') !== '') return secret('IG_API_BASE');
    return ig_is_fb_token() ? 'https://graph.facebook.com' : 'https://graph.instagram.com';
}

/** ID akun Instagram untuk dipakai di path API ('me' untuk token Instagram login). */
function ig_user_id(): string
{
    if (!ig_is_fb_token()) return 'me';
    if (secret('IG_USER_ID') !== '') return secret('IG_USER_ID');
    $t = ig_token();
    $cache = (array) read_json(DATA . '/ig-user.json');
    if (!empty($cache['id']) && ($cache['token'] ?? '') === hash('sha256', $t['token'])) return $cache['id'];
    $id = null;
    // 1) Akun Instagram yang diberi izin pada token ini (granular scopes)
    $dbg = http_call('GET', ig_base() . '/debug_token', ['input_token' => $t['token'], 'access_token' => $t['token']]);
    foreach ($dbg['data']['granular_scopes'] ?? [] as $g) {
        if (strpos((string) ($g['scope'] ?? ''), 'instagram') === 0 && !empty($g['target_ids'][0])) { $id = (string) $g['target_ids'][0]; break; }
    }
    // 2) Akun Instagram yang terhubung ke Halaman Facebook
    if (!$id) {
        $pages = http_call('GET', ig_base() . '/me/accounts', ['fields' => 'instagram_business_account', 'access_token' => $t['token']]);
        foreach ($pages['data'] ?? [] as $pg) if (!empty($pg['instagram_business_account']['id'])) { $id = (string) $pg['instagram_business_account']['id']; break; }
    }
    if (!$id) {
        $scopes = implode(', ', array_map('strval', (array) ($dbg['data']['scopes'] ?? []))) ?: 'tidak terbaca';
        $need = array_diff(['instagram_basic', 'instagram_content_publish'], (array) ($dbg['data']['scopes'] ?? []));
        throw new RuntimeException('ID akun Instagram tidak ditemukan dari token ini. Isi secret IG_USER_ID dengan ID akun Instagram Diamond (angka 1784…). Izin token: ' . $scopes
            . ($need ? '. Izin yang masih kurang: ' . implode(', ', $need) . ' (buat ulang token dengan izin ini).' : '.'));
    }
    write_json(DATA . '/ig-user.json', ['id' => $id, 'token' => hash('sha256', $t['token'])]);
    return $id;
}

function ig_token(): ?array
{
    $env = secret('IG_ACCESS_TOKEN');
    $saved = read_json(DATA . '/token.json');
    // Token hasil perpanjangan hanya dipakai selama secret IG_ACCESS_TOKEN tidak diganti
    if (!empty($saved['token']) && ($env === '' || ($saved['source'] ?? '') === hash('sha256', $env))) return $saved;
    return $env !== '' ? ['token' => $env, 'refreshed_at' => null] : null;
}

function http_call(string $method, string $url, array $params = []): array
{
    $ch = curl_init();
    if ($method === 'GET') {
        curl_setopt($ch, CURLOPT_URL, $url . (str_contains($url, '?') ? '&' : '?') . http_build_query($params));
    } else {
        curl_setopt_array($ch, [CURLOPT_URL => $url, CURLOPT_POST => true, CURLOPT_POSTFIELDS => http_build_query($params)]);
    }
    curl_setopt_array($ch, [CURLOPT_RETURNTRANSFER => true, CURLOPT_TIMEOUT => 60]);
    $body = curl_exec($ch);
    $err = curl_error($ch);
    curl_close($ch);
    if ($body === false) throw new RuntimeException("Koneksi gagal: $err");
    $data = json_decode((string) $body, true);
    return is_array($data) ? $data : [];
}

function ig_call(string $path, array $params, string $method = 'POST'): array
{
    $t = ig_token();
    if (!$t) throw new RuntimeException('Instagram belum terhubung (IG_ACCESS_TOKEN belum diisi)');
    $data = http_call($method, ig_base() . $path, $params + ['access_token' => $t['token']]);
    if (isset($data['error'])) throw new RuntimeException('Instagram: ' . ($data['error']['message'] ?? 'error'));
    return $data;
}

function ig_account(): array
{
    $id = ig_user_id();
    return ig_call('/' . $id, ['fields' => $id === 'me' ? 'user_id,username' : 'id,username'], 'GET');
}

// Token Instagram berlaku 60 hari; diperpanjang otomatis setiap 20 hari (maksimal 1 percobaan per hari)
function refresh_token_if_due(): array
{
    $t = ig_token();
    if (!$t) return ['refreshed' => false, 'reason' => 'IG_ACCESS_TOKEN belum diisi'];
    if (ig_is_fb_token()) return ['refreshed' => false, 'reason' => 'Token bisnis Meta tidak perlu diperpanjang di sini'];
    $age = $t['refreshed_at'] ? time() - strtotime($t['refreshed_at']) : PHP_INT_MAX;
    if ($age < 20 * 86400) return ['refreshed' => false];
    $last = read_json(DATA . '/token-attempt.json');
    if ($last && time() - strtotime($last['at']) < 86400) return ['refreshed' => false];
    write_json(DATA . '/token-attempt.json', ['at' => gmdate('c')]);
    $data = http_call('GET', ig_base() . '/refresh_access_token', ['grant_type' => 'ig_refresh_token', 'access_token' => $t['token']]);
    if (empty($data['access_token'])) return ['refreshed' => false, 'reason' => $data['error']['message'] ?? 'Gagal memperpanjang token'];
    write_json(DATA . '/token.json', ['token' => $data['access_token'], 'refreshed_at' => gmdate('c'), 'expires_in' => $data['expires_in'] ?? null,
        'source' => hash('sha256', secret('IG_ACCESS_TOKEN'))]);
    return ['refreshed' => true];
}

// Alamat publik tempat Instagram mengambil gambar: host yang sedang dipakai (kalau dikenal),
// atau secret MEDIA_BASE, atau https://muasolo.com
function public_base(): string
{
    $host = strtolower((string) ($_SERVER['HTTP_HOST'] ?? ''));
    if (in_array($host, PUBLIC_HOSTS, true)) return "https://$host";
    return secret('MEDIA_BASE') !== '' ? rtrim(secret('MEDIA_BASE'), '/') : SITE;
}

function publish_post(array $post): array
{
    try {
        $uid = ig_user_id();
        if (is_file(MEDIA . "/{$post['id']}.jpg")) $post['image_url'] = public_base() . "/m/{$post['id']}.jpg";
        $c = ig_call("/$uid/media", ['image_url' => $post['image_url'], 'caption' => $post['caption']]);
        for ($i = 0; $i < 10; $i++) {
            $st = ig_call('/' . $c['id'], ['fields' => 'status_code'], 'GET');
            if (($st['status_code'] ?? '') === 'FINISHED') break;
            if (in_array($st['status_code'] ?? '', ['ERROR', 'EXPIRED'], true)) throw new RuntimeException("Instagram menolak gambar ({$st['status_code']})");
            usleep(1500000);
        }
        $pub = ig_call("/$uid/media_publish", ['creation_id' => $c['id']]);
        $permalink = null;
        try { $permalink = ig_call('/' . $pub['id'], ['fields' => 'permalink'], 'GET')['permalink'] ?? null; } catch (Throwable $e) {}
        $post = array_merge($post, ['status' => 'published', 'ig_media_id' => $pub['id'], 'permalink' => $permalink, 'published_at' => gmdate('c'), 'error' => null]);
    } catch (Throwable $e) {
        $post = array_merge($post, ['status' => 'failed', 'error' => $e->getMessage()]);
    }
    return save_post($post);
}

// Memposting semua post terjadwal yang sudah waktunya (dipakai cron.php & tick.php).
// Dikunci dengan flock supaya dua pemicu bersamaan tidak memposting dobel.
function run_due_posts(): array
{
    ensure_dir(DATA);
    $lock = fopen(DATA . '/cron.lock', 'c');
    if ($lock === false || !flock($lock, LOCK_EX | LOCK_NB)) return ['ran_at' => gmdate('c'), 'busy' => true, 'published' => []];
    try {
        $token = refresh_token_if_due();
        $results = [];
        foreach (list_posts() as $post) {
            if (($post['status'] ?? '') !== 'scheduled' || empty($post['scheduled_at']) || strtotime($post['scheduled_at']) > time()) continue;
            $done = publish_post($post);
            $results[] = ['id' => $done['id'], 'status' => $done['status'], 'error' => $done['error']];
        }
        $out = ['ran_at' => gmdate('c'), 'token' => $token, 'published' => $results];
        write_json(DATA . '/cron-last.json', $out);
        notify_published($results);
        return $out;
    } finally {
        flock($lock, LOCK_UN);
        fclose($lock);
    }
}

// Kabar lewat email (secret NOTIFY_EMAIL) setiap ada post terjadwal yang tayang / gagal
function notify_published(array $results): void
{
    $to = secret('NOTIFY_EMAIL');
    if ($to === '' || !$results) return;
    $lines = [];
    foreach ($results as $r) {
        $p = get_post($r['id']) ?? [];
        $lines[] = $r['status'] === 'published'
            ? '✓ Tayang: ' . ($p['permalink'] ?? 'instagram.com/diamond.makeupartist') . "\n  " . mb_substr((string) ($p['caption'] ?? ''), 0, 120) . '…'
            : '✗ Gagal: ' . ($r['error'] ?? '-') . "\n  Coba lagi dari admin, tab Antrean > Gagal.";
    }
    $ok = count(array_filter($results, fn($r) => $r['status'] === 'published'));
    @mail($to, $ok === count($results) ? '[Diamond] Postingan Instagram sudah tayang' : '[Diamond] Ada postingan Instagram yang gagal',
        implode("\n\n", $lines), "From: Diamond Studio <noreply@muasolo.com>\r\nContent-Type: text/plain; charset=utf-8");
}

// ---------- Kiriman form website ----------
function list_submissions(): array
{
    $list = [];
    foreach (glob(DATA . '/submissions/*.json') ?: [] as $f) {
        $s = read_json($f);
        if (!$s) continue;
        foreach ($s['files'] ?? [] as $field => $name) $s['file_urls'][$field] = signed_file_url($name);
        $list[] = $s;
    }
    usort($list, fn($a, $b) => strcmp($b['created_at'], $a['created_at']));
    return $list;
}
