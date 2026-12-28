param (
    [string]$TargetUrl = "http://localhost:3000",
    [string]$Feature = "",
    [string]$Note = "",
    [string]$Workers = ""
)

Write-Host "====================================================" -ForegroundColor Cyan
Write-Host "🚀 Nexora Employee Offboarding Frontend SQA Test Runner" -ForegroundColor Yellow
Write-Host "Target URL: $TargetUrl" -ForegroundColor Green
if ($Feature) {
    Write-Host "Feature Scope: $Feature" -ForegroundColor Cyan
} else {
    Write-Host "Feature Scope: All 5 Employee Offboarding Features (01-05)" -ForegroundColor Cyan
}
if ($Note) {
    Write-Host "Batch Note: $Note" -ForegroundColor Magenta
}
Write-Host "====================================================" -ForegroundColor Cyan

$scriptDir = Split-Path -Parent $MyInvocation.MyCommand.Path
Set-Location $scriptDir

$argsList = @("runner.js", "--url=$TargetUrl")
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
