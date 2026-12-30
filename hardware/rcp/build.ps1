<#
.SYNOPSIS
  Builds the OpenThread RCP (Spinel over USB CDC) UF2 for the XIAO nRF52840.

.DESCRIPTION
  Uses the Nordic SDK (NCS) version pinned in versions.env. Reads the NCS
  toolchain bundle's environment.json so PATH matches what nrfutil would set,
  without needing nrfutil toolchain-manager. Output goes to dist\ as a UF2 you
  drag onto the XIAO's Adafruit bootloader drive.

.EXAMPLE
  .\build.ps1
  .\build.ps1 -Usb usb-legacy
#>
[CmdletBinding()]
param(
    [string]$NcsRoot = 'C:\ncs',
    [string]$Board = 'xiao_ble/nrf52840',

    # 'usb' = new Zephyr USB stack. 'usb-legacy' = deprecated stack, needed while
    # the new one fails to start under Windows' usbser driver. See app\*.conf.
    [ValidateSet('usb', 'usb-legacy')]
    [string]$Usb = 'usb'
)

$ErrorActionPreference = 'Stop'
$here = $PSScriptRoot

# --- Read the pinned NCS tag -------------------------------------------------
$pins = @{}
Get-Content (Join-Path $here 'versions.env') |
    Where-Object { $_ -match '^[A-Z_]+=' } |
    ForEach-Object { $key, $value = $_ -split '=', 2; $pins[$key] = $value.Trim() }
$tag = $pins['NCS_TAG']
if (-not $tag) { throw 'NCS_TAG missing from versions.env' }

# --- Find the toolchain bundle that matches the tag --------------------------
$index = Get-Content (Join-Path $NcsRoot 'toolchains\toolchains.json') -Raw | ConvertFrom-Json
$entry = $index[0].toolchains | Where-Object { $_.ncs_versions -contains $tag } | Select-Object -First 1
if (-not $entry) { throw "No toolchain bundle for $tag under $NcsRoot\toolchains. Install it with nrfutil sdk-manager." }
$bundle = Join-Path $NcsRoot ("toolchains\" + $entry.identifier.bundle_id)

# --- Apply the bundle's environment (same rules as nrfutil) ------------------
$envSpec = Get-Content (Join-Path $bundle 'environment.json') -Raw | ConvertFrom-Json
foreach ($var in $envSpec.env_vars) {
    if ($var.type -eq 'string') {
        Set-Item -Path "env:$($var.key)" -Value $var.value
        continue
    }
    $resolved = ($var.values | ForEach-Object { [IO.Path]::GetFullPath((Join-Path $bundle $_)) }) -join ';'
    $existing = [Environment]::GetEnvironmentVariable($var.key)
    if ($var.existing_value_treatment -eq 'prepend_to' -and $existing) {
        $resolved = "$resolved;$existing"
    }
    Set-Item -Path "env:$($var.key)" -Value $resolved
}

# --- Build -------------------------------------------------------------------
$workspace = Join-Path $NcsRoot $tag
$sample = Join-Path $workspace 'nrf\samples\openthread\coprocessor'
$buildDir = Join-Path $here 'build'
$confFile = Join-Path $here "app\$Usb.conf"
$overlay = Join-Path $here 'app\usb.overlay'

Push-Location $workspace
try {
    # west writes progress to stderr; under Stop, PowerShell 5.1 would turn that
    # into a terminating error. Judge success by the exit code instead.
    $previousPreference = $ErrorActionPreference
    $ErrorActionPreference = 'Continue'
    & west build -p always -b $Board $sample -d $buildDir -- `
        "-DEXTRA_CONF_FILE=$confFile" "-DEXTRA_DTC_OVERLAY_FILE=$overlay" 2>&1 |
        ForEach-Object { Write-Host $_ }
    $exitCode = $LASTEXITCODE
    $ErrorActionPreference = $previousPreference
    if ($exitCode -ne 0) { throw "west build failed ($exitCode)" }
}
finally {
    Pop-Location
}

# --- Collect the UF2 with a traceable name -----------------------------------
$uf2 = Join-Path $buildDir 'coprocessor\zephyr\zephyr.uf2'
if (-not (Test-Path $uf2)) { throw "Expected UF2 not found: $uf2" }

$sha = (git -C $here rev-parse --short HEAD 2>$null)
if (-not $sha) { $sha = 'nogit' }
$distDir = Join-Path $here 'dist'
New-Item -ItemType Directory -Force -Path $distDir | Out-Null
$suffix = if ($Usb -eq 'usb-legacy') { '-legacyusb' } else { '' }
$out = Join-Path $distDir ("plantpal-rcp-$tag-$sha$suffix.uf2")
Copy-Item $uf2 $out -Force
Write-Host "UF2 ready: $out"
