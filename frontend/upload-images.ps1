Write-Host "Uploading Images to R2..." -ForegroundColor Yellow
$imageCount = (Get-ChildItem -Path "seed-data/images" -File).Count
Write-Host "Total images to upload: $imageCount" -ForegroundColor Cyan
Write-Host ""

Write-Host "Uploading images..." -ForegroundColor Cyan
$uploaded = 0
Get-ChildItem -Path "seed-data/images" -File | ForEach-Object {
    $imageName = $_.Name
    Write-Host "  Uploading: $imageName" -ForegroundColor Gray
    # change to --remote to upload to remote R2 instead of local emulator
    wrangler r2 object put plantpal-seedstock-r2/images/$imageName --file="seed-data/images/$imageName" --local 2>$null
    $uploaded++
        
    # Show progress every 10 images
    if ($uploaded % 10 -eq 0) {
        Write-Host "  Progress: $uploaded / $imageCount" -ForegroundColor Cyan
    }
}
Write-Host "Uploaded $uploaded images" -ForegroundColor Green