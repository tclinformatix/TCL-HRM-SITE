param(
    [string]$Url = "http://localhost:3000",
    [string]$Module = "all",
    [string]$Note = ""
)

$env:SKIP_WEBSERVER = "1"
$env:E2E_BASE_URL = $Url
$env:BASE_URL = $Url

$TestsDir = Split-Path -Parent $MyInvocation.MyCommand.Path

$Runners = [ordered]@{
    "business-company"    = "business-company\runner.js"
    "dashboards"          = "dashboards\runner.js"
    "core-hr"             = "core-hr\runner.js"
    "employees"           = "employees\runner.js"
    "attendance"          = "attendance\runner.js"
    "leave"               = "leave\runner.js"
    "offboarding"         = "offboarding\runner.js"
    "mess-fooding"        = "mess-fooding\runner.js"
    "payroll"             = "payroll\runner.js"
    "salary"              = "salary\runner.js"
    "promotion-appraisal" = "promotion-appraisal\runner.js"
    "investment"          = "investment\runner.js"
    "loan"                = "loan\runner.js"
    "salary-advance"      = "salary-advance\runner.js"
}

$Targets = @()
if ($Module -eq "all") {
    $Targets = $Runners.Keys
} elseif ($Runners.Contains($Module)) {
    $Targets = @($Module)
} else {
    Write-Host "Unknown module '$Module'. Valid values: all, $($Runners.Keys -join ', ')"
    exit 1
}

$OverallExit = 0
foreach ($Key in $Targets) {
    $RunnerPath = Join-Path $TestsDir $Runners[$Key]
    if (-not (Test-Path $RunnerPath)) {
        Write-Host "[SKIP] Runner not found: $RunnerPath"
        continue
    }
    Write-Host "============================================================"
    Write-Host "Running SQA UI Module: $Key ($Url)"
    Write-Host "============================================================"
    $NodeArgs = @($RunnerPath, "--url=$Url")
    if ($Note) { $NodeArgs += "--note=$Note ($Key)" }
    & node @NodeArgs
    if ($LASTEXITCODE -ne 0) {
        $OverallExit = 1
    }
}

exit $OverallExit
