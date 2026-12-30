# Run from the repository root on Windows with .NET Framework 4.8.
param([switch]$Test)
$ErrorActionPreference = 'Stop'
$compiler = Join-Path $env:WINDIR 'Microsoft.NET\Framework64\v4.0.30319\csc.exe'
if (!(Test-Path $compiler)) { $compiler = Join-Path $env:WINDIR 'Microsoft.NET\Framework\v4.0.30319\csc.exe' }
$files = @('windows\ReleaseKey.cs','windows\Package.cs','windows\Host.cs','windows\Setup.cs')
$common = @('/nologo','/optimize+','/codepage:65001','/platform:anycpu','/r:System.Runtime.Serialization.dll','/r:System.IO.Compression.dll','/r:System.Windows.Forms.dll','/r:System.Drawing.dll','/r:System.Xml.dll','/r:System.Core.dll')
if ($Test) {
    $checks = Join-Path $env:TEMP "mek-checks-$([guid]::NewGuid()).exe"
    & $compiler @common /target:exe /main:Tests "/out:$checks" @files windows\Tests.cs
    if ($LASTEXITCODE) { throw 'Compile failed' }
    & $checks
    if ($LASTEXITCODE) { throw 'Updater tests failed' }
} else {
    & $compiler @common /target:winexe /win32icon:windows\mek.ico '/out:windows\MEK Space Updater.exe' @files
    if ($LASTEXITCODE) { throw 'Build failed' }
}
