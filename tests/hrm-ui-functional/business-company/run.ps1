param(
    [string]$TargetUrl = "http://localhost:3000",
    [string]$Feature   = "",
    [string]$Note      = "",
    [int]$Workers      = 1
)

$Runner = Join-Path $PSScriptRoot "runner.js"
$ArgsList = @($Runner, "--url=$TargetUrl", "--workers=$Workers")
if ($Feature) { $ArgsList += "--feature=$Feature" }
if ($Note)    { $ArgsList += "--note=$Note" }

$env:SKIP_WEBSERVER = "1"
node @ArgsList
exit $LASTEXITCODE
