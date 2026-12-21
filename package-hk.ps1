$ErrorActionPreference = "Stop"
node prepare-hair.mjs
if ($LASTEXITCODE) { throw "Cannot prepare server model" }
$stage = Join-Path $PSScriptRoot ("test-output/fc-" + [guid]::NewGuid().ToString("N"))
New-Item -ItemType Directory -Path $stage | Out-Null
foreach ($file in "fc.mjs","looks.mjs","hair-runtime","portrait.mjs","hair.mjs","account.mjs","models.mjs","makeup.mjs","build.mjs","app","public") {
  Copy-Item -LiteralPath (Join-Path $PSScriptRoot $file) -Destination $stage -Recurse
}
New-Item -ItemType Junction -Path (Join-Path $stage "node_modules") -Target (Join-Path $PSScriptRoot "node_modules") | Out-Null
Push-Location $stage
try {
  node -e "process.env.MAKEU_PUBLIC_ENDPOINT='/api/makeup'; import('./build.mjs')"
  if ($LASTEXITCODE) { throw "Build failed" }
  New-Item -ItemType Directory -Path "bundle/node_modules" -Force | Out-Null
  Copy-Item -LiteralPath "node_modules/jpeg-js" -Destination "bundle/node_modules/jpeg-js" -Recurse
  Copy-Item -Path fc.mjs,looks.mjs,hair-runtime,portrait.mjs,hair.mjs,account.mjs,makeup.mjs,models.mjs,dist -Destination bundle -Recurse
  $zip = Join-Path $PSScriptRoot "test-output/MakeU-HK.zip"
  Compress-Archive -Path bundle/* -DestinationPath $zip -Force
  Get-Item $zip | Select-Object FullName,Length
} finally { Pop-Location }
