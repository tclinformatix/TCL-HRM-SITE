param(
    [string]$Url = "http://localhost:3000",
    [string]$Feature = "",
    [string]$Note = "",
    [string]$Workers = ""
)

$ErrorActionPreference = "Stop"
$RepoRoot = Resolve-Path (Join-Path $PSScriptRoot "..\..")
$RunnerPath = Join-Path $PSScriptRoot "runner.js"

$env:SKIP_WEBSERVER = "1"
$env:E2E_BASE_URL = $Url
$env:BASE_URL = $Url

$NodeArgs = @($RunnerPath, "--url=$Url")
if ($Feature) { $NodeArgs += "--feature=$Feature" }
if ($Note) { $NodeArgs += "--note=$Note" }
if ($Workers) { $NodeArgs += "--workers=$Workers" }

Push-Location $RepoRoot
try {
    & node @NodeArgs
    exit $LASTEXITCODE
} finally {
    Pop-Location
}
