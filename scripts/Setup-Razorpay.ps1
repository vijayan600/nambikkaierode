param([string]$ProjectRef = "zhlxjjgwpminkxeshano")
$ErrorActionPreference = 'Stop'
$projectRoot = Split-Path -Parent $PSScriptRoot
$secretFile = Join-Path $projectRoot 'supabase/functions/.env.razorpay'
if (!(Test-Path -LiteralPath $secretFile)) {
 Copy-Item -LiteralPath (Join-Path $projectRoot 'supabase/functions/.env.razorpay.example') -Destination $secretFile
 throw 'Created supabase/functions/.env.razorpay. Fill your keys locally, then run this script again.'
}
$settings = @{}
Get-Content -LiteralPath $secretFile | ForEach-Object {
 if ($_ -match '^([A-Z_]+)=(.*)$') { $settings[$matches[1]] = $matches[2].Trim().Trim('"').Trim("'") }
}
foreach ($name in @('RAZORPAY_MODE','RAZORPAY_KEY_ID','RAZORPAY_KEY_SECRET','RAZORPAY_WEBHOOK_SECRET','SHIPPING_FEE_INR','HANDLING_FEE_INR','ALLOWED_ORIGINS')) {
 if (!$settings.ContainsKey($name) -or [string]::IsNullOrWhiteSpace($settings[$name]) -or $settings[$name] -match 'REPLACE') { throw "Fill $name in supabase/functions/.env.razorpay first." }
}
if ($settings['RAZORPAY_MODE'] -notin @('test','live')) { throw 'RAZORPAY_MODE must be test or live.' }
if (!$settings['RAZORPAY_KEY_ID'].StartsWith('rzp_' + $settings['RAZORPAY_MODE'] + '_')) { throw 'Razorpay key ID must match RAZORPAY_MODE.' }
foreach ($name in @('SHIPPING_FEE_INR','HANDLING_FEE_INR')) {
 $amount = 0.0
 if (![double]::TryParse($settings[$name], [Globalization.NumberStyles]::Number, [Globalization.CultureInfo]::InvariantCulture, [ref]$amount) -or $amount -lt 0 -or [double]::IsNaN($amount) -or [double]::IsInfinity($amount)) { throw "$name must be a non-negative amount in INR." }
}
if ($settings['RAZORPAY_WEBHOOK_SECRET'].Length -lt 24) { throw 'Use a webhook secret at least 24 characters long.' }
Push-Location $projectRoot
try {
 & npx.cmd supabase secrets set --env-file $secretFile --project-ref $ProjectRef
 if ($LASTEXITCODE -ne 0) { throw 'Secret upload failed. Run npx supabase login, then retry.' }
 foreach ($functionName in @('create-order','verify-payment','razorpay-webhook')) {
  & npx.cmd supabase functions deploy $functionName --project-ref $ProjectRef
  if ($LASTEXITCODE -ne 0) { throw "Deployment failed for $functionName. Fix the CLI error and rerun." }
 }
 Write-Output 'Payment functions deployed. Configure the Razorpay webhook and try a test checkout.'
} finally { Pop-Location; $settings.Clear() }
