<?php declare(strict_types=1); require __DIR__.'/common.php'; $m=method('GET','POST'); if($m==='GET'){ $l=level(filter_var($_GET['level']??null,FILTER_VALIDATE_INT)); reply(['rows'=>store(fn(array &$db)=>$db['scores'][$l]??[])]); } $n=user(); csrf(); $b=body(); $l=level($b['levelId']??null); if(!number($b['elapsed']??null)||$b['elapsed']<=0||($b['errors']??null)!==0||($b['arrived']??null)!==[1=>4,2=>5,3=>6][$l]||($b['finished']??null)!==true||($b['failed']??null)!==false) fail('Csak hibátlan teljesítés küldhető be.');
$map=json_decode(file_get_contents(__DIR__.'/levels.json'),true,64,JSON_THROW_ON_ERROR)[$l];
$nodes=array_column($map['nodes'],null,'id');
function routeLength(string $from,string $target,array $nodes,array $edges): float {
    if($from===$target) return 0.0;
    $best=INF;
    foreach($edges as [$a,$b]) if($a===$from) {
        $best=min($best,hypot($nodes[$a]['x']-$nodes[$b]['x'],$nodes[$a]['y']-$nodes[$b]['y'])+routeLength($b,$target,$nodes,$edges));
    }
    return $best;
}
foreach($map['schedule'] as $train) {
    $minimum=$train['spawn']+routeLength($train['entry']??'in',$train['destination'],$nodes,$map['edges'])/$train['speed'];
    if($b['elapsed']+0.1<$minimum) fail('Fizikailag lehetetlen menetidő.');
}
store(function(array &$db)use($n,$l,$b){$rows=$db['scores'][$l]??[]; $rows[]=['player'=>$n,'time'=>$b['elapsed'],'errors'=>0]; usort($rows,fn($a,$b)=>$a['time']<=>$b['time']); $db['scores'][$l]=array_slice($rows,0,10);}); reply(['ok'=>true],201);
