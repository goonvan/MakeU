$ErrorActionPreference = "Stop"
$stage = Join-Path $PSScriptRoot ("test-output/fc-" + [guid]::NewGuid().ToString("N"))
New-Item -ItemType Directory -Path $stage | Out-Null
foreach ($file in "fc.mjs","hair.mjs","account.mjs","models.mjs","makeup.mjs","build.mjs","app","public") {
  Copy-Item -LiteralPath (Join-Path $PSScriptRoot $file) -Destination $stage -Recurse
}
New-Item -ItemType Junction -Path (Join-Path $stage "node_modules") -Target (Join-Path $PSScriptRoot "node_modules") | Out-Null
Push-Location $stage
try {
  node -e "process.env.MAKEU_PUBLIC_ENDPOINT='/api/makeup'; import('./build.mjs')"
  if ($LASTEXITCODE) { throw "Build failed" }
  $zip = Join-Path $PSScriptRoot "test-output/MakeU-HK.zip"
  Compress-Archive -Path fc.mjs,hair.mjs,account.mjs,makeup.mjs,models.mjs,dist -DestinationPath $zip -Force
  Get-Item $zip | Select-Object FullName,Length
} finally { Pop-Location }
