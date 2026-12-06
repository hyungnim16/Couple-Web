<?php
// Makes the app icon (PNG) from your chibi couple picture. No upload of image files needed.
$size = max(48, min(512, (int)($_GET['size'] ?? 192)));
$mask = !empty($_GET['maskable']);
header('Content-Type: image/png');
header('Cache-Control: public, max-age=2592000');

$im = imagecreatetruecolor($size, $size);
imagesavealpha($im, true);
// soft pink gradient background
for ($y = 0; $y < $size; $y++) {
    $t = $y / $size;
    $c = imagecolorallocate($im, (int)(253 - 8 * $t), (int)(231 - 28 * $t), (int)(236 - 22 * $t));
    imageline($im, 0, $y, $size, $y, $c);
}
$src = __DIR__ . '/assets/chibi/couple-lean.webp';
if (function_exists('imagecreatefromwebp') && is_file($src) && ($ch = @imagecreatefromwebp($src))) {
    $cw = imagesx($ch); $chh = imagesy($ch);
    $w = (int)($size * ($mask ? 0.62 : 0.80));
    $h = (int)($w * $chh / $cw);
    imagealphablending($im, true);
    imagecopyresampled($im, $ch, (int)(($size - $w) / 2), (int)(($size - $h) / 2 + $size * 0.03), 0, 0, $w, $h, $cw, $chh);
} else {                                   // fallback if the server has no WebP support: a heart
    $p = imagecolorallocate($im, 217, 101, 138);
    $s = $size / 100;
    imagefilledellipse($im, (int)(38 * $s), (int)(40 * $s), (int)(30 * $s), (int)(30 * $s), $p);
    imagefilledellipse($im, (int)(62 * $s), (int)(40 * $s), (int)(30 * $s), (int)(30 * $s), $p);
    imagefilledpolygon($im, [(int)(24 * $s), (int)(46 * $s), (int)(76 * $s), (int)(46 * $s), (int)(50 * $s), (int)(78 * $s)], 3, $p);
}
imagepng($im);
