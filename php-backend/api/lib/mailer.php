<?php
/* Minimal SMTP client for enquiry alerts (Gmail-compatible). PHP 7.4+, needs openssl. */

if (!defined('HATC_API')) { http_response_code(404); exit; }

function mail_recipients()
{
    $s = config('smtp');
    if (!$s || empty($s['host'])) return [];
    return array_values(array_filter(array_map('trim', explode(',', (string)$s['notify'])), function ($e) {
        return filter_var($e, FILTER_VALIDATE_EMAIL);
    }));
}

function mail_enabled() { return count(mail_recipients()) > 0; }

class SmtpMailer
{
    private $fp;
    private $log = [];

    private function read()
    {
        $data = '';
        while (($line = fgets($this->fp, 515)) !== false) {
            $data .= $line;
            if (strlen($line) < 4 || $line[3] === ' ') break;
        }
        $this->log[] = 'S: ' . trim($data);
        return $data;
    }

    private function cmd($line, $expect)
    {
        $this->log[] = 'C: ' . (stripos($line, 'AUTH') === 0 || preg_match('/^[A-Za-z0-9+\/=]{8,}$/', $line) ? '[hidden]' : $line);
        fwrite($this->fp, $line . "\r\n");
        $res = $this->read();
        $code = (int)substr($res, 0, 3);
        if (!in_array($code, (array)$expect, true)) {
            throw new Exception('SMTP error after "' . (stripos($line, 'AUTH') === 0 ? 'AUTH' : strtok($line, ' ')) . '": ' . trim($res));
        }
        return $res;
    }

    public function send(array $cfg, array $to, $subject, $text, $html, $replyTo = '')
    {
        $host = $cfg['host'];
        $port = (int)$cfg['port'];
        $remote = ($port === 465 ? 'ssl://' : 'tcp://') . $host . ':' . $port;
        $ctx = stream_context_create(['ssl' => ['verify_peer' => true, 'verify_peer_name' => true]]);
        $this->fp = @stream_socket_client($remote, $errno, $errstr, 15, STREAM_CLIENT_CONNECT, $ctx);
        if (!$this->fp) throw new Exception("Could not connect to $host:$port ($errstr)");
        stream_set_timeout($this->fp, 20);

        $this->read(); // greeting
        $me = isset($_SERVER['SERVER_NAME']) ? $_SERVER['SERVER_NAME'] : 'localhost';
        $ehlo = $this->cmd("EHLO $me", 250);
        if ($port === 587 && stripos($ehlo, 'STARTTLS') !== false) {
            $this->cmd('STARTTLS', 220);
            if (!stream_socket_enable_crypto($this->fp, true, STREAM_CRYPTO_METHOD_TLSv1_2_CLIENT)) throw new Exception('STARTTLS failed');
            $this->cmd("EHLO $me", 250);
        }
        if (!empty($cfg['user'])) {
            $this->cmd('AUTH LOGIN', 334);
            $this->cmd(base64_encode($cfg['user']), 334);
            $this->cmd(base64_encode(str_replace(' ', '', (string)$cfg['password'])), 235);
        }
        $from = $cfg['from'] ?: $cfg['user'];
        $this->cmd("MAIL FROM:<$from>", 250);
        foreach ($to as $rcpt) $this->cmd("RCPT TO:<$rcpt>", [250, 251]);
        $this->cmd('DATA', 354);

        $boundary = 'b' . bin2hex(random_bytes(8));
        $enc = function ($s) { return '=?UTF-8?B?' . base64_encode($s) . '?='; };
        $headers = [
            'Date: ' . date('r'),
            'From: ' . $enc($cfg['from_name'] ?: 'Website') . " <$from>",
            'To: ' . implode(', ', $to),
            'Subject: ' . $enc($subject),
            'Message-ID: <' . bin2hex(random_bytes(10)) . '@' . substr(strrchr($from, '@'), 1) . '>',
            'MIME-Version: 1.0',
            "Content-Type: multipart/alternative; boundary=\"$boundary\"",
        ];
        if ($replyTo && filter_var($replyTo, FILTER_VALIDATE_EMAIL)) $headers[] = "Reply-To: $replyTo";

        $body = "--$boundary\r\nContent-Type: text/plain; charset=UTF-8\r\nContent-Transfer-Encoding: base64\r\n\r\n"
              . chunk_split(base64_encode($text))
              . "--$boundary\r\nContent-Type: text/html; charset=UTF-8\r\nContent-Transfer-Encoding: base64\r\n\r\n"
              . chunk_split(base64_encode($html))
              . "--$boundary--";
        $msg = implode("\r\n", $headers) . "\r\n\r\n" . $body;
        // dot-stuffing (lines starting with ".")
        $msg = preg_replace('/^\./m', '..', $msg);
        fwrite($this->fp, $msg . "\r\n.\r\n");
        $res = $this->read();
        if ((int)substr($res, 0, 3) !== 250) throw new Exception('SMTP rejected the message: ' . trim($res));
        $this->cmd('QUIT', 221);
        fclose($this->fp);
        return true;
    }
}

function h($s) { return htmlspecialchars((string)$s, ENT_QUOTES, 'UTF-8'); }

/** Emails a new enquiry to everyone in smtp.notify. Never throws (errors go to the PHP error log). */
function notify_enquiry(array $e)
{
    if (!mail_enabled()) return false;
    $form = $e['source'] === 'hero' ? 'Hero form (home page banner)' : 'Contact form';
    $rows = [
        ['Name', $e['name']], ['Phone', $e['phone']], ['Email', $e['email'] ?: '—'], ['Course', $e['course']],
        ['MMD centre', $e['centre'] ?: '—'], ['Preferred mode', $e['mode'] ?: '—'], ['Message', $e['message'] ?: '—'], ['Form', $form],
    ];
    $text = "New enquiry from the website\n\n";
    foreach ($rows as $r) $text .= $r[0] . ': ' . $r[1] . "\n";

    $digits = preg_replace('/\D+/', '', $e['phone']);
    $wa = strlen($digits) === 10 ? '91' . $digits : $digits;
    $trs = '';
    foreach ($rows as $r) {
        $trs .= '<tr><td style="padding:10px 22px;color:#6b6a80;width:140px;border-bottom:1px solid #f0eef6;vertical-align:top">' . h($r[0])
              . '</td><td style="padding:10px 22px;border-bottom:1px solid #f0eef6;white-space:pre-wrap">' . h($r[1]) . '</td></tr>';
    }
    $html = '<div style="font-family:Arial,Helvetica,sans-serif;max-width:560px;margin:auto;border:1px solid #e4e2ee;border-radius:12px;overflow:hidden">'
          . '<div style="background:#1d1a42;color:#fff;padding:18px 22px"><div style="font-size:12px;letter-spacing:.1em;text-transform:uppercase;color:#f3a57f">New website enquiry</div>'
          . '<div style="font-size:20px;font-weight:bold;margin-top:4px">' . h($e['name']) . ' · ' . h($e['course']) . '</div></div>'
          . '<table style="width:100%;border-collapse:collapse;font-size:14px">' . $trs . '</table>'
          . '<div style="padding:16px 22px"><a href="tel:' . h($e['phone']) . '" style="display:inline-block;background:#e8875a;color:#1d1a42;text-decoration:none;font-weight:bold;padding:10px 16px;border-radius:8px;margin-right:8px">Call ' . h($e['phone']) . '</a>'
          . (strlen($digits) >= 10 ? '<a href="https://wa.me/' . h($wa) . '" style="display:inline-block;background:#25d366;color:#fff;text-decoration:none;font-weight:bold;padding:10px 16px;border-radius:8px">WhatsApp</a>' : '')
          . '</div></div>';
    try {
        $m = new SmtpMailer();
        $m->send(config('smtp'), mail_recipients(), 'New enquiry: ' . preg_replace('/[\r\n]+/', ' ', $e['name']) . ' – ' . $e['course'], $text, $html, $e['email']);
        return true;
    } catch (Exception $ex) {
        error_log('HATC email alert failed: ' . $ex->getMessage());
        return false;
    }
}
