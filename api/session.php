<?php declare(strict_types=1); require __DIR__.'/common.php'; method('GET'); $_SESSION['csrf'] ??= bin2hex(random_bytes(32)); reply(['user'=>$_SESSION['user']??null,'csrf'=>$_SESSION['csrf']]);
