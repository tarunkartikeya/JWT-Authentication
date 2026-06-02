$ErrorActionPreference = "Stop"

$BackupRoot = Join-Path $PSScriptRoot "pre-post-login-redesign-20260520-000757"
$ProjectRoot = Split-Path -Parent $PSScriptRoot

if (!(Test-Path $BackupRoot)) {
    Write-Host "Backup not found: $BackupRoot"
    exit 1
}

Copy-Item -Path (Join-Path $BackupRoot "src") -Destination $ProjectRoot -Recurse -Force

@(
    "package.json",
    "package-lock.json",
    "index.html",
    "vite.config.js"
) | ForEach-Object {
    $source = Join-Path $BackupRoot $_
    if (Test-Path $source) {
        Copy-Item -Path $source -Destination (Join-Path $ProjectRoot $_) -Force
    }
}

Write-Host "Restored frontend files from pre-post-login-redesign-20260520-000757."
