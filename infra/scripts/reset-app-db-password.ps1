<#
.SYNOPSIS
  Đặt lại mật khẩu role ứng dụng và bảo đảm database tồn tại (khắc phục trường hợp
  role đã tồn tại trước đó với mật khẩu khác nên setup-local-postgres.ps1 bỏ qua).

.EXAMPLE
  powershell -ExecutionPolicy Bypass -File .\infra\scripts\reset-app-db-password.ps1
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
    $exists = (& $psql -U $SuperUser -h $Server -p $Port -d postgres -tAc "SELECT 1 FROM pg_roles WHERE rolname = '$AppUser'").Trim()
    if ($exists -eq "1") {
        Invoke-Psql @("-d", "postgres", "-v", "ON_ERROR_STOP=1", "-c", "ALTER ROLE $AppUser WITH LOGIN PASSWORD '$AppPassword';")
        Write-Host "Đã đặt lại mật khẩu role $AppUser"
    } else {
        Invoke-Psql @("-d", "postgres", "-v", "ON_ERROR_STOP=1", "-c", "CREATE ROLE $AppUser LOGIN PASSWORD '$AppPassword';")
        Write-Host "Đã tạo role $AppUser"
    }

    $db = (& $psql -U $SuperUser -h $Server -p $Port -d postgres -tAc "SELECT 1 FROM pg_database WHERE datname = '$DbName'").Trim()
    if ($db -ne "1") {
        Invoke-Psql @("-d", "postgres", "-v", "ON_ERROR_STOP=1", "-c", "CREATE DATABASE $DbName OWNER $AppUser;")
        Write-Host "Đã tạo database $DbName (owner $AppUser)"
    } else {
        Write-Host "Database $DbName đã tồn tại"
    }

    $check = (& $psql -U $AppUser -h $Server -p $Port -d $DbName -w -tAc "SELECT current_user || '@' || current_database()")
    if ([string]::IsNullOrWhiteSpace($check)) {
        throw "Kết nối thử bằng $AppUser thất bại — mật khẩu chưa được cập nhật?"
    }
    Write-Host "Kết nối thử OK: $($check.Trim())"
} finally {
    Remove-Item Env:\PGPASSWORD -ErrorAction SilentlyContinue
}

Write-Host ""
Write-Host "Xong. Chạy backend bằng:"
Write-Host "  powershell -ExecutionPolicy Bypass -File .\infra\scripts\run-backend-local.ps1"
