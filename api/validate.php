<?php
declare(strict_types=1);
function validateState(array $s, string $owner): void {
    $l = level($s['levelId'] ?? null);
    $map = json_decode(file_get_contents(__DIR__.'/levels.json'), true, 64, JSON_THROW_ON_ERROR)[$l];
    if (($s['player'] ?? null) !== $owner) fail('Más felhasználó mentése.',403);
    $check = function(bool $ok): void { if (!$ok) fail('Érvénytelen játékállás.'); };
    $check(($s['levelTitle'] ?? null) === $map['title']);
    foreach (['elapsed','arrived','errors','delays','scheduleIndex','lastWarning','savedAt'] as $k) {
        $v = $s[$k] ?? null;
        $check($k === 'savedAt' ? is_int($v) && $v > 0 && $v <= (time()+300)*1000 : number($v));
        if (in_array($k,['arrived','errors','delays','scheduleIndex'],true)) $check(is_int($v));
    }
    foreach (['running','started','finished','failed','deadlockWarned'] as $k) $check(is_bool($s[$k] ?? null));
    $check($s['started'] && !$s['finished'] && !$s['failed'] && array_key_exists('collision',$s) && $s['collision'] === null);
    $check(array_key_exists('standstillSince',$s) && ($s['standstillSince'] === null || number($s['standstillSince'])));
    $check($s['scheduleIndex'] <= $map['total'] && $s['arrived']+$s['errors'] <= $s['scheduleIndex']);
    foreach (['switches','signals','trains','events'] as $k) $check(is_array($s[$k] ?? null) && array_is_list($s[$k]));
    foreach (['switches','signals'] as $k) {
        $check(count($s[$k]) === count($map[$k]));
        foreach ($map[$k] as $i=>$original) {
            $item=$s[$k][$i]; $check(is_array($item));
            foreach ($original as $key=>$value) {
                if ($key==='selected') $check(is_int($item[$key]??null) && $item[$key]>=0 && $item[$key]<count($original['options']));
                elseif ($key==='green') $check(is_bool($item[$key]??null));
                else $check(($item[$key]??null)===$value);
            }
            $check(count($item)===count($original));
        }
    }
    $check(count($s['trains']) <= $s['scheduleIndex']);
    $seen=[]; $inactive=0;
    foreach ($s['trains'] as $t) {
        $check(is_array($t)); $id=$t['id']??null; $check(is_string($id) && !isset($seen[$id])); $seen[$id]=true;
        $spec=null; foreach(array_slice($map['schedule'],0,$s['scheduleIndex']) as $candidate) if($candidate['id']===$id) $spec=$candidate;
        $check($spec!==null); foreach($spec as $k=>$v) $check(($t[$k]??null)===$v);
        foreach(['active','brake','stopped','waitLogged','passedSignal','delayCounted'] as $k) $check(is_bool($t[$k]??null));
        foreach(['x','y','progress'] as $k) $check(number($t[$k]??null));
        $check($t['x']<=1100 && $t['y']<=570 && $t['progress']<=1);
        $check(array_key_exists('waitSince',$t) && ($t['waitSince']===null || number($t['waitSince'])));
        $from=$t['from']??null; $to=$t['to']??null;
        $nodes=array_column($map['nodes'],null,'id');
        $check(is_string($from)&&is_string($to)&&isset($nodes[$from],$nodes[$to]));
        $check(in_array([$from,$to],$map['edges'],true)||(!$t['active']&&$from===$to));
        $a=$nodes[$from]; $b=$nodes[$to];
        $check(abs($t['x']-($a['x']+($b['x']-$a['x'])*$t['progress']))<0.01 && abs($t['y']-($a['y']+($b['y']-$a['y'])*$t['progress']))<0.01);
        if(!$t['active']) $inactive++;
        $check(!array_diff(array_keys($t),array_merge(array_keys($spec),['x','y','from','to','progress','brake','stopped','active','waitLogged','passedSignal','waitSince','delayCounted'])));
    }
    $check($inactive === $s['arrived']+$s['errors']);
    $check(count($s['events'])<=35);
    foreach($s['events'] as $e) $check(is_array($e)&&count($e)===3&&is_string($e['message']??null)&&strlen($e['message'])<=1000&&in_array($e['type']??null,['info','warn','danger','good'],true)&&is_int($e['time']??null)&&$e['time']>=0&&$e['time']<=floor($s['elapsed']));
    $check(!array_diff(array_keys($s),['levelId','levelTitle','player','elapsed','running','started','finished','failed','arrived','errors','delays','switches','signals','trains','scheduleIndex','events','lastWarning','collision','standstillSince','deadlockWarned','savedAt']));
}
