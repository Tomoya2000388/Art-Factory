# Living Ocean (Windows). Serves this folder to this computer only.
$port = 8642
$root = [IO.Path]::GetFullPath((Split-Path -Parent $MyInvocation.MyCommand.Path))
$page = "http://localhost:$port/Interactive/works/No.I-0002_LivingOcean/manager.html"
$types = @{ html='text/html; charset=utf-8'; js='text/javascript'; mjs='text/javascript'; css='text/css'; json='application/json'; svg='image/svg+xml'; png='image/png'; jpg='image/jpeg'; webp='image/webp'; woff2='font/woff2'; wasm='application/wasm'; pdf='application/pdf'; txt='text/plain; charset=utf-8' }
$listener = New-Object Net.Sockets.TcpListener([Net.IPAddress]::Loopback, $port)
try { $listener.Start() } catch { Write-Host 'Already running. Opening the page.'; Start-Process $page; exit }
Write-Host ''
Write-Host "Living Ocean is running: $page"
Write-Host 'Keep this window open until the show is over. Press Ctrl+C to stop.'
Start-Process $page
$pool = [RunspaceFactory]::CreateRunspacePool(1, 8); $pool.Open()
$work = {
  param($client, $root, $types)
  try {
    $client.ReceiveTimeout = 10000; $client.SendTimeout = 60000
    $s = $client.GetStream(); $r = New-Object IO.StreamReader($s, [Text.Encoding]::ASCII)
    $line = $r.ReadLine(); while ($true) { $h = $r.ReadLine(); if ([string]::IsNullOrEmpty($h)) { break } }
    $status = '404 Not Found'; $type = 'text/plain'; $file = $null; $length = 0
    if ($line -match '^(GET|HEAD) (/[^ ?]*)') {
      $method = $Matches[1]; $path = [Uri]::UnescapeDataString($Matches[2]); if ($path.EndsWith('/')) { $path += 'index.html' }
      $full = [IO.Path]::GetFullPath((Join-Path $root $path.TrimStart('/')))
      if ($full.StartsWith($root + [IO.Path]::DirectorySeparatorChar) -and [IO.File]::Exists($full)) {
        $file = New-Object IO.FileStream($full, [IO.FileMode]::Open, [IO.FileAccess]::Read, [IO.FileShare]::Read); $length = $file.Length; $status = '200 OK'
        $ext = [IO.Path]::GetExtension($full).TrimStart('.').ToLower(); $type = if ($types.ContainsKey($ext)) { $types[$ext] } else { 'application/octet-stream' }
      }
    }
    $head = [Text.Encoding]::ASCII.GetBytes("HTTP/1.1 $status`r`nContent-Type: $type`r`nContent-Length: $length`r`nCache-Control: no-cache`r`nX-Content-Type-Options: nosniff`r`nConnection: close`r`n`r`n")
    $s.Write($head, 0, $head.Length); if ($file -and $method -eq 'GET') { $file.CopyTo($s) }; $s.Flush()
  } catch { } finally { if ($file) { $file.Dispose() }; $client.Close() }
}
while ($true) {
  while (-not $listener.Pending()) { Start-Sleep -Milliseconds 15 }
  $client = $listener.AcceptTcpClient(); $ps = [PowerShell]::Create(); $ps.RunspacePool = $pool; [void]$ps.AddScript($work).AddArgument($client).AddArgument($root).AddArgument($types); [void]$ps.BeginInvoke()
}
