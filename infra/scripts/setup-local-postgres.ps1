<#
.SYNOPSIS
  Tạo role + database cho ứng dụng trên PostgreSQL đang chạy sẵn (mặc định service 18, cổng 5432).

.EXAMPLE
  powershell -ExecutionPolicy Bypass -File .\infra\scripts\setup-local-postgres.ps1
#>
param(
    [string]$PgBin = "C:\Program Files\PostgreSQL\18\bin",
    [string]$SuperUser = "postgres",
    [string]$Server = "localhost",
    [int]$Port = 5432,
    [string]$DbName = "boctach",
    [string]$AppUser = "boctach",
    [string]$AppPassword = "boctach"
)

$ErrorActionPreference = "Stop"
$psql = Join-Path $PgBin "psql.exe"
if (-not (Test-Path $psql)) {
    throw "Không tìm thấy psql tại $psql. Truyền -PgBin đúng đường dẫn cài PostgreSQL."
}

$secure = Read-Host "Mật khẩu tài khoản '$SuperUser'" -AsSecureString
$bstr = [Runtime.InteropServices.Marshal]::SecureStringToBSTR($secure)
try {
    $env:PGPASSWORD = [Runtime.InteropServices.Marshal]::PtrToStringBSTR($bstr)
} finally {
    [Runtime.InteropServices.Marshal]::ZeroFreeBSTR($bstr)
}

function Invoke-Psql([string[]]$Arguments) {
    & $psql -U $SuperUser -h $Server -p $Port @Arguments
    if ($LASTEXITCODE -ne 0) {
        throw "psql thất bại (exit $LASTEXITCODE)"
    }
}

try {
    $role = (& $psql -U $SuperUser -h $Server -p $Port -d postgres -tAc "SELECT 1 FROM pg_roles WHERE rolname = '$AppUser'").Trim()
    if ($role -ne "1") {
        Invoke-Psql @("-d", "postgres", "-c", "CREATE ROLE $AppUser LOGIN PASSWORD '$AppPassword'")
        Write-Host "Đã tạo role $AppUser"
    } else {
        Write-Host "Role $AppUser đã tồn tại"
    }

    $db = (& $psql -U $SuperUser -h $Server -p $Port -d postgres -tAc "SELECT 1 FROM pg_database WHERE datname = '$DbName'").Trim()
    if ($db -ne "1") {
        Invoke-Psql @("-d", "postgres", "-c", "CREATE DATABASE $DbName OWNER $AppUser")
        Write-Host "Đã tạo database $DbName (owner $AppUser)"
    } else {
        Write-Host "Database $DbName đã tồn tại"
    }

    $check = (& $psql -U $AppUser -h $Server -p $Port -d $DbName -tAc "SELECT current_user || '@' || current_database()").Trim()
    Write-Host "Kết nối thử OK: $check"
} finally {
    Remove-Item Env:\PGPASSWORD -ErrorAction SilentlyContinue
}

Write-Host ""
Write-Host "Xong. Chạy backend bằng:"
Write-Host "  powershell -ExecutionPolicy Bypass -File .\infra\scripts\run-backend-local.ps1"
