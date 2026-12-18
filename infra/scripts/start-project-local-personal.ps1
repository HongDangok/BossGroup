$ErrorActionPreference = "Stop"

# Personal convenience launcher. This file stores the local PostgreSQL password in plain text.
$env:BOCTACH_LOCAL_DB_PASSWORD = "BtDev2026_kKA6qKHddy1N3hOSrw"

try {
    & (Join-Path $PSScriptRoot "start-project-local.ps1")
} finally {
    Remove-Item Env:\BOCTACH_LOCAL_DB_PASSWORD -ErrorAction SilentlyContinue
}
