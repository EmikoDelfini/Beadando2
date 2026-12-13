<?php
declare(strict_types=1);
ini_set('session.use_strict_mode', '1');
session_set_cookie_params(['httponly'=>true,'secure'=>!empty($_SERVER['HTTPS']) && $_SERVER['HTTPS'] !== 'off','samesite'=>'Lax']);
session_start();
header('Content-Type: application/json; charset=utf-8');
header('Cache-Control: no-store');
function reply(array $data, int $status=200): never { http_response_code($status); echo json_encode($data, JSON_UNESCAPED_UNICODE | JSON_INVALID_UTF8_SUBSTITUTE); exit; }
function fail(string $message,int $status=400): never { reply(['hiba'=>$message],$status); }
set_exception_handler(function(Throwable $e): void { error_log($e->getMessage()); fail('Szerverhiba.',500); });
function method(string ...$allowed): string { $m=$_SERVER['REQUEST_METHOD']; if(!in_array($m,$allowed,true)) fail('Nem támogatott metódus.',405); return $m; }
function csrf(): void { if(!isset($_SESSION['csrf']) || !hash_equals($_SESSION['csrf'],$_SERVER['HTTP_X_CSRF_TOKEN']??'')) fail('Érvénytelen biztonsági token.',403); }
function body(): array { $raw=file_get_contents('php://input',false,null,0,262145); if(strlen($raw)>262144) fail('Túl nagy kérés.'); try {$v=json_decode($raw,true,64,JSON_THROW_ON_ERROR);} catch(JsonException $e){fail('Hibás JSON.');} if(!is_array($v)||array_is_list($v)) fail('JSON objektum szükséges.'); return $v; }
function user(): string { if(!isset($_SESSION['user'])) fail('Bejelentkezés szükséges.',401); return $_SESSION['user']; }
function credentials(array $b): array { $n=$b['username']??null; $p=$b['password']??null; if(!is_string($n)||!preg_match('/^[\p{L}\p{N}_ -]{3,24}$/uD',$n)||trim($n)!==$n||!is_string($p)||strlen($p)<8||strlen($p)>72||str_contains($p,"\0")) fail('Név: 3–24 karakter; jelszó: 8–72 bájt.'); return [$n,$p]; }
// A tároló a dokumentumgyökéren kívül legyen. A zárolás megakadályozza a párhuzamos felülírást.
function store(callable $fn): mixed { $dir=getenv('RAIL_DATA_DIR') ?: dirname(rtrim($_SERVER['DOCUMENT_ROOT'], '/')).'/rail-data-'.hash('sha256',__DIR__); if(!is_dir($dir)&&!mkdir($dir,0700,true)&&!is_dir($dir)) throw new RuntimeException('Tárolóhiba'); $lock=fopen($dir.'/lock','c'); if(!$lock||!flock($lock,LOCK_EX)) throw new RuntimeException('Zárolási hiba'); try { $path=$dir.'/data.json'; $db=is_file($path)?json_decode(file_get_contents($path),true,64,JSON_THROW_ON_ERROR):['users'=>[],'scores'=>[],'states'=>[]]; $result=$fn($db); $tmp=tempnam($dir,'db'); if(file_put_contents($tmp,json_encode($db,JSON_THROW_ON_ERROR|JSON_UNESCAPED_UNICODE))===false||!rename($tmp,$path)) throw new RuntimeException('Írási hiba'); return $result; } finally {flock($lock,LOCK_UN); fclose($lock);} }
function level(mixed $v): int { if(!is_int($v)||$v<1||$v>3) fail('Érvénytelen pálya.'); return $v; }
function number(mixed $v): bool { return (is_int($v)||is_float($v))&&is_finite($v)&&$v>=0&&$v<=10000000; }
