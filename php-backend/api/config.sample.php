<?php
/* =========================================================
   HATC website settings
   1. Copy this file to config.php (same folder)
   2. Fill in the database details from CyberPanel
   Keep config.php private. It is never shown to visitors.
   ========================================================= */
return [
    // ---------- MySQL (CyberPanel → Databases) ----------
    'db' => [
        'host'     => 'localhost',
        'port'     => 3306,
        'name'     => 'CHANGE_ME_database_name',
        'user'     => 'CHANGE_ME_database_user',
        'password' => 'CHANGE_ME_database_password',
    ],

    // ---------- Email alert for each enquiry (Gmail) ----------
    // Leave 'host' empty to switch email alerts off.
    'smtp' => [
        'host'     => 'smtp.gmail.com',
        'port'     => 465,                          // 465 = SSL, 587 = STARTTLS
        'user'     => 'hatctraining2020@gmail.com',
        'password' => 'jamp hmpb dsbt ujgx',        // Gmail App Password (spaces are fine)
        'from'     => 'hatctraining2020@gmail.com',
        'from_name'=> 'HATC Website',
        'notify'   => 'ramakant@sriyaan.com',       // one or more, separated by commas
    ],

    // ---------- Other ----------
    'max_upload_mb' => 3,
    'debug'         => false,   // true shows PHP errors; keep false on the live site
];
