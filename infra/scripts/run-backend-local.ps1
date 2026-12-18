<#
.SYNOPSIS
  Chạy backend với PostgreSQL cài sẵn trên máy (không cần Docker).

.EXAMPLE
  powershell -ExecutionPolicy Bypass -File .\infra\scripts\run-backend-local.ps1
#>
param(
    [string]$DbUrl = "jdbc:postgresql://localhost:5432/boctach",
    [string]$DbUser = "boctach",
    [string]$DbPassword = "BtDev2026_kKA6qKHddy1N3hOSrw",
    [string]$JwtSecret = "",
    [string]$AdminUsername = "admin",
    [string]$AdminPassword = "Admin@12345",
    [int]$ServerPort = 8080
)

$ErrorActionPreference = "Stop"
# Không bắt buộc -JwtSecret khi chạy local: profile dev dùng JWT secret mặc định
# trong application.yml (chỉ hợp cho máy dev). Muốn dùng secret riêng (và giữ
# nguyên phiên đăng nhập qua các lần chạy) thì truyền -JwtSecret '...'.
# Profile prod không có mặc định này và sẽ dừng khởi động nếu thiếu secret.

$env:DB_URL = $DbUrl
$env:DB_USER = $DbUser
$env:DB_PASSWORD = $DbPassword
if ([string]::IsNullOrWhiteSpace($JwtSecret)) {
    Remove-Item Env:\APP_JWT_SECRET -ErrorAction SilentlyContinue
} else {
    $env:APP_JWT_SECRET = $JwtSecret
}
$env:APP_ADMIN_USERNAME = $AdminUsername
$env:APP_ADMIN_PASSWORD = $AdminPassword
$env:SERVER_PORT = "$ServerPort"

$backend = Join-Path $PSScriptRoot "..\..\backend"
Push-Location $backend
try {
    Write-Host "Backend: http://localhost:$ServerPort  (Swagger: /swagger-ui.html)"
    & .\gradlew.bat bootRun --no-daemon
} finally {
    Pop-Location
}
