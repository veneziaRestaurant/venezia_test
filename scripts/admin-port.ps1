# Prueft, wem der Admin-Port gehoert. Ausgabe: FREE | OURS | STOPPED
# Laeuft dort ein Admin aus einem ANDEREN Projektordner (z. B. venezia_Test),
# wird er beendet, damit nicht versehentlich im falschen Projekt gespeichert wird.
param([int]$Port = 4321, [string]$ProjectDir)

$dir = (Resolve-Path $ProjectDir).Path.TrimEnd('\').ToLower() + '\'
$conn = Get-NetTCPConnection -LocalPort $Port -State Listen -ErrorAction SilentlyContinue | Select-Object -First 1
if (-not $conn) { 'FREE'; exit 0 }

$proc = Get-CimInstance Win32_Process -Filter "ProcessId=$($conn.OwningProcess)"
if ($proc -and $proc.CommandLine -and $proc.CommandLine.ToLower().Contains($dir)) { 'OURS'; exit 0 }

Stop-Process -Id $conn.OwningProcess -Force -ErrorAction SilentlyContinue
Start-Sleep -Milliseconds 800
'STOPPED'
