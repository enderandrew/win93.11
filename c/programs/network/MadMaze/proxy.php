<?php
// MadMaze Transparent Auto-Caching Proxy + Cookie & Popup Shim
// Place in: /c/programs/network/MadMaze/proxy.php

$baseUrl = 'https://www.vintagecomputing.com/madmaze/';
$path = $_GET['p'] ?? 'index.htm';

// Clean and validate relative path
$path = ltrim($path, '/');
if ($path === '' || preg_match('#^(https?:)?//#i', $path) || str_contains($path, '..')) {
    $path = 'index.htm';
}

$localFile = __DIR__ . '/' . $path;

// Fetch from local cache if already downloaded, otherwise pull from vintagecomputing.com and save locally
if (is_file($localFile) && filesize($localFile) > 0) {
    $body = file_get_contents($localFile);
    $ext = strtolower(pathinfo($localFile, PATHINFO_EXTENSION));
} else {
    $targetUrl = $baseUrl . $path;
    $ch = curl_init($targetUrl);
    curl_setopt_array($ch, [
        CURLOPT_RETURNTRANSFER => true,
        CURLOPT_FOLLOWLOCATION => true,
        CURLOPT_USERAGENT      => 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) W93-Prodigy/1.0',
        CURLOPT_TIMEOUT        => 15,
    ]);

    $body = curl_exec($ch);
    $status = curl_getinfo($ch, CURLINFO_HTTP_CODE);
    curl_close($ch);

    if ($body === false || $status >= 400) {
        http_response_code($status ?: 404);
        exit("Prodigy 404: " . htmlspecialchars($path));
    }

    // Auto-save the file locally so your server builds a complete local copy of MadMaze!
    $dir = dirname($localFile);
    if (!is_dir($dir)) {
        @mkdir($dir, 0755, true);
    }
    @file_put_contents($localFile, $body);
    $ext = strtolower(pathinfo($path, PATHINFO_EXTENSION));
}

$mimeTypes = [
    'htm'  => 'text/html; charset=ISO-8859-1',
    'html' => 'text/html; charset=ISO-8859-1',
    'js'   => 'application/javascript',
    'css'  => 'text/css',
    'gif'  => 'image/gif',
    'png'  => 'image/png',
    'jpg'  => 'image/jpeg',
    'jpeg' => 'image/jpeg',
    'wav'  => 'audio/wav',
    'mid'  => 'audio/midi',
];

$contentType = $mimeTypes[$ext] ?? 'application/octet-stream';
header("Content-Type: $contentType");

// For HTML files, inject the localStorage cookie shim and keep window.open inside the W93 iframe
if ($ext === 'htm' || $ext === 'html') {
    $shim = <<<'HTML'
<script>
(function() {
  // 1. Redirect 2001 IE document.cookie reads/writes to localStorage
  const STORAGE_KEY = "w93_madmaze_cookies";
  function getStore() {
    try { return JSON.parse(localStorage.getItem(STORAGE_KEY)) || {}; }
    catch { return {}; }
  }
  function setStore(obj) {
    try { localStorage.setItem(STORAGE_KEY, JSON.stringify(obj)); } catch {}
  }
  try {
    Object.defineProperty(Document.prototype, "cookie", {
      get: function() {
        const store = getStore();
        return Object.entries(store).map(([k, v]) => k + "=" + v).join("; ");
      },
      set: function(val) {
        const parts = String(val).split(";");
        const [ nameVal ] = parts;
        if (!nameVal) return;
        const eqIdx = nameVal.indexOf("=");
        if (eqIdx === -1) return;
        const name = nameVal.slice(0, eqIdx).trim();
        const value = nameVal.slice(eqIdx + 1).trim();
        const store = getStore();
        if (value === "" || /expires=.*1970/i.test(val)) {
          delete store[name];
        } else {
          store[name] = value;
        }
        setStore(store);
      },
      configurable: true
    });
  } catch (e) {}

  // 2. Keep MadMaze popup windows inside the Windows 93 iframe!
  window.open = function(url) {
    if (url) {
      window.location.href = url;
    }
    return window;
  };

  // 3. Ensure opener/top checks don't trip anti-frame traps
  try {
    if (!window.opener) window.opener = window;
  } catch (e) {}
})();
</script>
HTML;

    if (stripos($body, '<head>') !== false) {
        $body = preg_replace('/<head>/i', "<head>\n" . $shim, $body, 1);
    } else {
        $body = $shim . "\n" . $body;
    }
}

echo $body;