param (
    [string]$TargetUrl = "http://localhost:3000",
    [string]$Feature = "",
    [string]$Note = "",
    [string]$Workers = ""
)

Write-Host "====================================================" -ForegroundColor Cyan
Write-Host "🚀 Nexora Leave Management Frontend SQA Test Runner" -ForegroundColor Yellow
Write-Host "Target URL: $TargetUrl" -ForegroundColor Green
if ($Feature) {
    Write-Host "Feature Scope: $Feature" -ForegroundColor Cyan
} else {
    Write-Host "Feature Scope: All 8 Leave Management Features (01-08)" -ForegroundColor Cyan
}
if ($Note) {
    Write-Host "Batch Note: $Note" -ForegroundColor Magenta
}
Write-Host "====================================================" -ForegroundColor Cyan

$scriptDir = Split-Path -Parent $MyInvocation.MyCommand.Path
Set-Location $scriptDir

$argsList = @("leave_test_runner.js", "--url=$TargetUrl")
if ($Feature) {
    $argsList += "--feature=$Feature"
}
if ($Note) {
    $argsList += "--note=$Note"
}
if ($Workers) {
    $argsList += "--workers=$Workers"
}

node $argsList
