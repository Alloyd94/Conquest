# Conquest isolated playtest. Windows PowerShell 5.1+, no admin or installs needed.
# Serves only listed read-only game assets over IPv4 loopback. No network downloads.
param([switch]$NoOpen)
$ErrorActionPreference = 'Stop'
$Port = 48765
$Root = Join-Path $PSScriptRoot 'game'
$Allowed = @{}
foreach ($Name in [IO.File]::ReadAllLines((Join-Path $PSScriptRoot 'runtime-files.txt'))) {
    if (!$Name) { continue }
    if ($Name -notmatch '^[A-Za-z0-9_./-]+$' -or $Name.Contains('..') -or $Name.StartsWith('/')) { throw "Invalid asset list" }
    $File = Join-Path $Root $Name
    if (!(Test-Path -LiteralPath $File -PathType Leaf)) { throw "Missing asset: $Name. Extract the entire ZIP first." }
    $Allowed[$Name] = $File
}
$Types = @{
    '.html'='text/html; charset=utf-8'
    '.js'='text/javascript; charset=utf-8'
    '.mjs'='text/javascript; charset=utf-8'
    '.json'='application/json; charset=utf-8'
    '.webmanifest'='application/manifest+json; charset=utf-8'
    '.css'='text/css; charset=utf-8'
    '.svg'='image/svg+xml'
    '.png'='image/png'
}
function Send-Response($Stream, [int]$Code, [string]$Reason, [string]$ContentType, [byte[]]$Bytes, [bool]$HeadOnly) {
    $Header = "HTTP/1.1 $Code $Reason`r`nContent-Type: $ContentType`r`nContent-Length: $($Bytes.Length)`r`nCache-Control: no-store`r`nConnection: close`r`nX-Content-Type-Options: nosniff`r`n`r`n"
    $HeaderBytes = [Text.Encoding]::ASCII.GetBytes($Header)
    $Stream.Write($HeaderBytes, 0, $HeaderBytes.Length)
    if (!$HeadOnly -and $Bytes.Length -gt 0) { $Stream.Write($Bytes, 0, $Bytes.Length) }
    $Stream.Flush()
}
$Listener = [Net.Sockets.TcpListener]::new([Net.IPAddress]::Loopback, $Port)
try {
    try { $Listener.Start(64) }
    catch { throw "Cannot start Conquest on port $Port. Close another playtest launcher if one is running, then retry. No game files were changed." }
    $Url = "http://127.0.0.1:$Port/"
    Write-Host "Conquest - Awareness IV playtest" -ForegroundColor Cyan
    Write-Host "Open: $Url"
    Write-Host "Leave this window open while playing. Ctrl+C or close it to stop."
    Write-Host "This is a local-only server. Your regular Conquest site is unaffected."
    if (!$NoOpen) { try { Start-Process $Url } catch { Write-Host "Open the URL above manually in your browser." } }
    while ($true) {
        if (!$Listener.Pending()) { Start-Sleep -Milliseconds 20; continue }
        $Client = $Listener.AcceptTcpClient()
        $Reader = $null
        try {
            $Client.ReceiveTimeout = 2500
            $Client.SendTimeout = 10000
            $Stream = $Client.GetStream()
            $Reader = [IO.StreamReader]::new($Stream, [Text.Encoding]::ASCII, $false, 4096, $true)
            $Request = $Reader.ReadLine()
            if (!$Request -or $Request.Length -gt 8192 -or $Request -notmatch '^(GET|HEAD) (/[^\s]*) HTTP/1\.[01]$') { continue }
            $HeadOnly = $Matches[1] -eq 'HEAD'
            $Target = $Matches[2]
            $HostHeader = ''
            $HeadersComplete = $false
            for ($Index = 0; $Index -lt 100; $Index++) {
                $Line = $Reader.ReadLine()
                if ($null -eq $Line -or $Line.Length -gt 8192) { break }
                if ($Line -eq '') { $HeadersComplete = $true; break }
                if ($Line -match '^Host:\s*(\S+)\s*$') { $HostHeader = $Matches[1] }
            }
            if (!$HeadersComplete -or $HostHeader -ne "127.0.0.1:$Port") {
                Send-Response $Stream 400 'Bad Request' 'text/plain' ([Text.Encoding]::UTF8.GetBytes('Invalid local request')) $HeadOnly
                continue
            }
            $Path = $Target.Split('?')[0].TrimStart('/')
            if (!$Path) { $Path = 'index.html' }
            if (!$Allowed.ContainsKey($Path)) {
                Send-Response $Stream 404 'Not Found' 'text/plain' ([Text.Encoding]::UTF8.GetBytes('Not found')) $HeadOnly
                continue
            }
            $Bytes = [IO.File]::ReadAllBytes($Allowed[$Path])
            $Mime = $Types[[IO.Path]::GetExtension($Path)]
            if (!$Mime) { $Mime = 'application/octet-stream' }
            Send-Response $Stream 200 'OK' $Mime $Bytes $HeadOnly
        } catch {
            # Browsers can open speculative connections or cancel fetches. Continue serving.
        } finally {
            if ($Reader) { $Reader.Dispose() }
            $Client.Close()
        }
    }
} finally {
    $Listener.Stop()
}
