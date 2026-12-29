# Checks the home page and a sample lookup of every built-in source in index.html. See README.md.
# Windows PowerShell 5.1 or newer. Uses harmless sample values only.
param([int]$Parallel = 12, [int]$TimeoutSec = 15)
[Net.ServicePointManager]::SecurityProtocol = [Net.ServicePointManager]::SecurityProtocol -bor [Net.SecurityProtocolType]::Tls12
[Net.ServicePointManager]::DefaultConnectionLimit = $Parallel

$samples = @{ ip = '8.8.8.8'; domain = 'example.com'; hash = '44d88612fea8a8f36de82e1278abb02f'; email = 'user@example.com'; cve = 'CVE-2021-44228' }
$lines = Get-Content (Join-Path $PSScriptRoot '..\index.html') -Encoding UTF8
$start = ($lines | Select-String -SimpleMatch 'const sources = {' | Select-Object -First 1).LineNumber
$links = @(); $cat = ''
foreach ($line in $lines[$start..($lines.Count - 1)]) {
    if ($line -match '^\};') { break }
    if ($line -match '^\s{4}(\w+):\s*\[') { $cat = $Matches[1] }
    if ($line -notmatch "name: '([^']+)'") { continue }
    $name = $Matches[1]
    if ($line -match "\burl: '(http[^']+)'") { $links += [pscustomobject]@{ Category = $cat; Name = $name; Kind = 'home'; Url = $Matches[1] } }
    if ($line -match "\blookupurl: '(http[^']+)'") {
        $url = $Matches[1]; $raw = $samples[$cat]; $enc = [uri]::EscapeDataString($raw)
        if ($url -match '\{ioc(_raw)?\}') { $url = $url.Replace('{ioc}', $enc).Replace('{ioc_raw}', $raw) } else { $url += $enc }
        $links += [pscustomobject]@{ Category = $cat; Name = $name; Kind = 'lookup'; Url = $url }
    }
}

$check = {
    param($url, $timeout)
    $ProgressPreference = 'SilentlyContinue'
    try {
        $r = Invoke-WebRequest -Uri $url -UseBasicParsing -TimeoutSec $timeout -UserAgent 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) link-check'
        $final = $r.BaseResponse.ResponseUri; if (-not $final) { $final = $r.BaseResponse.RequestMessage.RequestUri }
        $moved = ($final.Host -replace '^www\.') -ne (([uri]$url).Host -replace '^www\.')
        if ($moved) { "Redirected|$($final.Host)" } else { "OK|$([int]$r.StatusCode)" }
    } catch {
        $code = 0; if ($_.Exception.Response) { $code = [int]$_.Exception.Response.StatusCode }
        if ($code -in 401, 403, 429) { "Blocked|$code" }
        elseif ($code -in 404, 410) { "Dead|$code" }
        elseif ("$($_.Exception.Status)" -eq 'NameResolutionFailure' -or $_.Exception.Message -match 'No such host|could not be resolved') { 'Dead|DNS' }
        elseif ($code) { "Other|$code" }
        else { "Other|$($_.Exception.Message -replace '[\r\n|]+', ' ')" }
    }
}
# Each address is requested once, even if several sources share it.
$pool = [runspacefactory]::CreateRunspacePool(1, $Parallel); $pool.Open()
$jobs = foreach ($url in ($links.Url | Sort-Object -Unique)) {
    $ps = [powershell]::Create(); $ps.RunspacePool = $pool
    [void]$ps.AddScript($check).AddArgument($url).AddArgument($TimeoutSec)
    [pscustomobject]@{ Url = $url; Ps = $ps; Handle = $ps.BeginInvoke() }
}
$results = @{}
foreach ($job in $jobs) { $results[$job.Url] = "$($job.Ps.EndInvoke($job.Handle))"; $job.Ps.Dispose() }
$pool.Close()

$rows = foreach ($l in $links) {
    $state, $detail = $results[$l.Url] -split '\|', 2
    [pscustomobject]@{ State = $state; Detail = $detail; Category = $l.Category; Name = $l.Name; Kind = $l.Kind; Url = $l.Url }
}
$dir = Join-Path $PSScriptRoot 'reports'; [void](New-Item -ItemType Directory -Force $dir)
$file = Join-Path $dir "links-$(Get-Date -Format 'yyyy-MM-dd-HHmm').csv"
$order = 'Dead', 'Other', 'Redirected', 'Blocked', 'OK'
$rows = $rows | Sort-Object { $order.IndexOf($_.State) }, Category, Name
$rows | Export-Csv $file -NoTypeInformation -Encoding UTF8
$rows | Where-Object State -in 'Dead', 'Other', 'Redirected' | ForEach-Object { "$($_.State) ($($_.Detail)): $($_.Category) $($_.Name) $($_.Kind) $($_.Url)" }
$rows | Group-Object State | ForEach-Object { "$($_.Name): $($_.Count)" }
"Saved to $file"
