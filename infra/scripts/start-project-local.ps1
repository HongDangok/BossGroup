$ErrorActionPreference = "Stop"

if ([string]::IsNullOrWhiteSpace($env:BOCTACH_LOCAL_DB_PASSWORD)) {
    $securePassword = Read-Host "Nhap mat khau PostgreSQL cua role boctach" -AsSecureString
    $passwordPointer = [Runtime.InteropServices.Marshal]::SecureStringToBSTR($securePassword)
    try {
        $env:BOCTACH_LOCAL_DB_PASSWORD = [Runtime.InteropServices.Marshal]::PtrToStringBSTR($passwordPointer)
    } finally {
        [Runtime.InteropServices.Marshal]::ZeroFreeBSTR($passwordPointer)
    }
}

if ([string]::IsNullOrWhiteSpace($env:BOCTACH_LOCAL_DB_PASSWORD)) {
    throw "Can nhap mat khau PostgreSQL de khoi dong backend."
}

$projectRoot = (Resolve-Path (Join-Path $PSScriptRoot "..\..")).Path
$backendScript = (Resolve-Path (Join-Path $PSScriptRoot "run-backend-local.ps1")).Path
$frontendPath = (Resolve-Path (Join-Path $projectRoot "frontend")).Path
$backendScriptLiteral = $backendScript.Replace("'", "''")
$frontendPathLiteral = $frontendPath.Replace("'", "''")

try {
    $backendCommand = "& '$backendScriptLiteral' -ServerPort 8090 -DbPassword `$env:BOCTACH_LOCAL_DB_PASSWORD"
    $backendEncodedCommand = [Convert]::ToBase64String([Text.Encoding]::Unicode.GetBytes($backendCommand))
    $backendWindow = Start-Process -FilePath "powershell.exe" -ArgumentList @(
        "-NoExit",
        "-ExecutionPolicy",
        "Bypass",
        "-EncodedCommand",
        $backendEncodedCommand
    ) -PassThru
    Remove-Item Env:\BOCTACH_LOCAL_DB_PASSWORD

    $frontendCommand = "Set-Location '$frontendPathLiteral'; npm run dev"
    $frontendEncodedCommand = [Convert]::ToBase64String([Text.Encoding]::Unicode.GetBytes($frontendCommand))
    $frontendWindow = Start-Process -FilePath "powershell.exe" -ArgumentList @(
        "-NoExit",
        "-ExecutionPolicy",
        "Bypass",
        "-EncodedCommand",
        $frontendEncodedCommand
    ) -PassThru
} finally {
    Remove-Item Env:\BOCTACH_LOCAL_DB_PASSWORD -ErrorAction SilentlyContinue
}

Write-Host "Da mo PowerShell cho backend (PID $($backendWindow.Id)) va frontend (PID $($frontendWindow.Id))."
Write-Host "Frontend: http://localhost:3000"
Write-Host "Backend health: http://127.0.0.1:8090/actuator/health"
