$dataDir = "c:\Users\acer\Downloads\GEOMORPH\DATA"
$outFile = "c:\Users\acer\Downloads\GEOMORPH\CODE FILES\data.js"

$files = @(
    @{ f = "AN INTRODUCTION TO MAPS.json"; t = "An Introduction to Maps" }
    @{ f = "INTRODUCTION TO GEOMORPHOLOGY.json"; t = "Introduction to Geomorphology" }
    @{ f = "LANDSCAPES FORMED BY DENUDATIONAL PROCESSES.json"; t = "Landscapes Formed by Denudational Processes" }
    @{ f = "STRUCTURALLY CONTROLLED LANDSCAPES.json"; t = "Structurally Controlled Landscapes" }
    @{ f = "VOLCANIC LANDSCAPES.json"; t = "Volcanic Landscapes" }
    @{ f = "hydrography and fluvial landscapes.json"; t = "Hydrography and Fluvial Landscapes" }
)

$allItems = New-Object System.Collections.ArrayList
$gid = 1

foreach ($entry in $files) {
    $path = Join-Path $dataDir $entry.f
    $json = Get-Content -Raw -Path $path | ConvertFrom-Json
    foreach ($item in $json) {
        $item | Add-Member -NotePropertyName "topic" -NotePropertyValue $entry.t -Force
        $item | Add-Member -NotePropertyName "globalId" -NotePropertyValue $gid -Force
        [void]$allItems.Add($item)
        $gid++
    }
}

$jsonOut = $allItems | ConvertTo-Json -Depth 10
$output = "window.EXAM_DATA = " + $jsonOut + ";"
[System.IO.File]::WriteAllText($outFile, $output, [System.Text.Encoding]::UTF8)

Write-Host "Total items: $($allItems.Count)"
