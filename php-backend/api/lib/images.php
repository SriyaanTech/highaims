<?php
/* Image uploads: validate, fix rotation, shrink to fit, save as JPG. PHP 7.4+. */

if (!defined('HATC_API')) { http_response_code(404); exit; }

define('UPLOAD_ROOT', realpath(__DIR__ . '/../../uploads') ?: (__DIR__ . '/../../uploads'));

/** Explains PHP upload error codes in plain words. */
function upload_error_message($code)
{
    switch ($code) {
        case UPLOAD_ERR_INI_SIZE:
        case UPLOAD_ERR_FORM_SIZE:
            return 'The image is larger than the server allows (' . ini_get('upload_max_filesize') . ').';
        case UPLOAD_ERR_PARTIAL: return 'The upload was interrupted. Please try again.';
        case UPLOAD_ERR_NO_FILE: return 'No image was received.';
        default: return 'Upload failed on the server (code ' . (int)$code . ').';
    }
}

/**
 * Saves one uploaded file ($_FILES entry) into uploads/<folder>/.
 * Keeps the image's shape and scales it down to fit $maxW x $maxH.
 * Returns the new file name. Throws UserError for bad files.
 */
function save_uploaded_image(array $f, $folder, $maxW, $maxH)
{
    if (!isset($f['error']) || is_array($f['error'])) throw new UserError('Invalid upload.');
    if ($f['error'] !== UPLOAD_ERR_OK) throw new UserError(upload_error_message($f['error']));
    $maxBytes = (int)config('max_upload_mb') * 1024 * 1024;
    if ($f['size'] > $maxBytes) throw new UserError('The image is larger than ' . (int)config('max_upload_mb') . ' MB.');
    if (!is_uploaded_file($f['tmp_name'])) throw new UserError('Invalid upload.');

    $info = @getimagesize($f['tmp_name']);
    $types = [IMAGETYPE_JPEG => 'jpg', IMAGETYPE_PNG => 'png'];
    if (defined('IMAGETYPE_WEBP')) $types[IMAGETYPE_WEBP] = 'webp';
    if (!$info || !isset($types[$info[2]])) throw new UserError('That file is not a JPG, PNG or WEBP image.');

    $dir = UPLOAD_ROOT . '/' . $folder;
    if (!is_dir($dir) && !@mkdir($dir, 0755, true)) throw new UserError('The uploads folder is missing or not writable.', 500);
    $name = bin2hex(random_bytes(12));

    // With GD: re-save as a clean JPG (removes anything hidden in the file)
    if (function_exists('imagecreatefromstring') && function_exists('imagejpeg')) {
        $data = file_get_contents($f['tmp_name']);
        $src = @imagecreatefromstring($data);
        if (!$src) throw new UserError('That image could not be read. Try saving it again as JPG.');

        if ($info[2] === IMAGETYPE_JPEG && function_exists('exif_read_data')) {
            $exif = @exif_read_data($f['tmp_name']);
            $o = isset($exif['Orientation']) ? (int)$exif['Orientation'] : 1;
            $angle = $o === 3 ? 180 : ($o === 6 ? -90 : ($o === 8 ? 90 : 0));
            if ($angle) { $r = imagerotate($src, $angle, 0); if ($r) { imagedestroy($src); $src = $r; } }
        }

        $w = imagesx($src); $h = imagesy($src);
        $scale = min(1, $maxW / $w, $maxH / $h);
        $nw = max(1, (int)round($w * $scale)); $nh = max(1, (int)round($h * $scale));
        $dst = imagecreatetruecolor($nw, $nh);
        imagefill($dst, 0, 0, imagecolorallocate($dst, 255, 255, 255)); // white behind transparent PNGs
        imagecopyresampled($dst, $src, 0, 0, 0, 0, $nw, $nh, $w, $h);
        $file = $name . '.jpg';
        if (!imagejpeg($dst, $dir . '/' . $file, 86)) throw new UserError('Could not save the image. Check that the uploads folder is writable.', 500);
        imagedestroy($src); imagedestroy($dst);
        @chmod($dir . '/' . $file, 0644);
        return $file;
    }

    // Without GD: keep the original (already resized in the admin's browser)
    $file = $name . '.' . $types[$info[2]];
    if (!move_uploaded_file($f['tmp_name'], $dir . '/' . $file)) throw new UserError('Could not save the image. Check that the uploads folder is writable.', 500);
    @chmod($dir . '/' . $file, 0644);
    return $file;
}

function delete_upload($file, $folder)
{
    if ($file && preg_match('/^[a-f0-9]{24}\.(jpg|png|webp)$/', $file)) {
        @unlink(UPLOAD_ROOT . '/' . $folder . '/' . $file);
    }
}

/** Normalises $_FILES['x'] or $_FILES['x[]'] into a list of single-file arrays. */
function uploaded_files($field)
{
    if (empty($_FILES[$field])) return [];
    $f = $_FILES[$field];
    if (!is_array($f['name'])) return [$f];
    $list = [];
    foreach ($f['name'] as $i => $n) {
        $list[] = ['name' => $n, 'type' => $f['type'][$i], 'tmp_name' => $f['tmp_name'][$i], 'error' => $f['error'][$i], 'size' => $f['size'][$i]];
    }
    return $list;
}
