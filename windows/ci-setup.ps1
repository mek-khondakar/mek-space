# Integration fixture only. Use the shipped installer code in a fresh hosted Windows user profile.
$ErrorActionPreference = 'Stop'
$homeFolder = Join-Path $env:LOCALAPPDATA 'MEK Space'
if ($env:GITHUB_ACTIONS -ne 'true' -or $env:RUNNER_ENVIRONMENT -ne 'github-hosted' -or (Test-Path $homeFolder)) {
    throw 'Run only on a clean GitHub-hosted Windows runner.'
}
$exe = (Resolve-Path '.\windows\MEK Space Updater.exe').Path
$assembly = [Reflection.Assembly]::LoadFrom($exe)
$hostClass = $assembly.GetType('Host', $true)
$flags = [Reflection.BindingFlags]'NonPublic,Static'
$target = $hostClass.GetField('DefaultFolder', $flags).GetValue($null)
$report = [Action[string]] { param($s) Write-Host $s }
$installed = $hostClass.GetMethod('Install',$flags).Invoke($null,@($target,$null,$true,$report))
Write-Host "Setup registered the signed release $installed"
if ($installed -ne (Get-Content manifest.json -Raw | ConvertFrom-Json).version) { throw 'Wrong package installed' }
