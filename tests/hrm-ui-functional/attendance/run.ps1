param(
    [Alias("TargetUrl")]
    [string]$Url = "http://localhost:3000",
    [string]$Feature = "",
    [string]$Note = ""
)

$env:SKIP_WEBSERVER = "1"
$env:E2E_BASE_URL = $Url
$env:BASE_URL = $Url

$ScriptDir = Split-Path -Parent $MyInvocation.MyCommand.Path
$Runner = Join-Path $ScriptDir "runner.js"

$NodeArgs = @($Runner, "--url=$Url")
if ($Feature) { $NodeArgs += "--feature=$Feature" }
if ($Note) { $NodeArgs += "--note=$Note" }

Write-Host "Running Attendance UI Automation Suite against $Url ..."
& node @NodeArgs
exit $LASTEXITCODE
