param(
    [Parameter(Mandatory = $true)]
    [string]$BaselinePath,

    [Parameter(Mandatory = $true)]
    [string]$BaseCommit,

    [Parameter(Mandatory = $true)]
    [string]$InitialCommit,

    [Parameter(Mandatory = $true)]
    [string]$InitialSha256
)

$ErrorActionPreference = 'Stop'

foreach ($Commit in @($BaseCommit, $InitialCommit)) {
    if (
        $Commit -notmatch '^[a-fA-F0-9]{40}$' -or
        $Commit -match '^0{40}$'
    ) {
        throw 'Referencia Git invalida para control arquitectonico.'
    }
}

if ($InitialSha256 -notmatch '^[a-fA-F0-9]{64}$') {
    throw 'Huella inicial invalida.'
}

function Get-NormalizedHash {
    param([string]$Text)

    $Sha = [System.Security.Cryptography.SHA256]::Create()

    try {
        $Encoding = New-Object System.Text.UTF8Encoding($false)

        $Bytes = $Encoding.GetBytes(
            $Text.Replace("`r`n", "`n")
        )

        return (
            [BitConverter]::ToString(
                $Sha.ComputeHash($Bytes)
            )
        ).Replace('-', '')
    }
    finally {
        $Sha.Dispose()
    }
}

function Get-ExceptionMap {
    param($Document)

    if (
        $null -eq $Document.PSObject.Properties['entries'] -or
        $Document.entries -isnot [array]
    ) {
        throw 'Linea base sin conjunto de excepciones valido.'
    }

    if (
        $null -eq $Document.PSObject.Properties['automatic_regeneration'] -or
        $Document.automatic_regeneration -ne $false
    ) {
        throw 'Regeneracion automatica no autorizada.'
    }

    $Map = New-Object `
        'System.Collections.Generic.Dictionary[string,long]' `
        ([StringComparer]::Ordinal)

    foreach ($Entry in $Document.entries) {
        foreach ($Field in @('rule', 'source', 'target')) {
            if (
                $Entry.$Field -isnot [string] -or
                [string]::IsNullOrWhiteSpace($Entry.$Field)
            ) {
                throw "Entrada de excepcion invalida: $Field"
            }
        }

        if (
            $Entry.count -isnot [int] -and
            $Entry.count -isnot [long]
        ) {
            throw 'Cantidad de excepciones invalida.'
        }

        if ($Entry.count -lt 1) {
            throw 'Cantidad de excepciones fuera de limites.'
        }

        $Key = ConvertTo-Json `
            -InputObject @(
                $Entry.rule,
                $Entry.source,
                $Entry.target
            ) `
            -Compress

        if ($Map.ContainsKey($Key)) {
            throw "Excepcion duplicada: $Key"
        }

        $Map.Add($Key, [long]$Entry.count)
    }

    return ,$Map
}

$CandidateText = [IO.File]::ReadAllText(
    (Join-Path (Get-Location).Path $BaselinePath)
)

$Candidate = ConvertFrom-Json `
    -InputObject $CandidateText `
    -ErrorAction Stop

$CandidateMap = Get-ExceptionMap $Candidate

$Tree = @(
    & git ls-tree --full-tree $BaseCommit -- $BaselinePath
)

if ($LASTEXITCODE -ne 0) {
    throw 'No fue posible consultar la linea base de referencia.'
}

if ($Tree.Count -eq 0) {
    if ($BaseCommit -ne $InitialCommit) {
        throw 'Incorporacion de linea base fuera del origen autorizado.'
    }

    if (
        (Get-NormalizedHash $CandidateText) -ne
        $InitialSha256.ToUpperInvariant()
    ) {
        throw 'La linea base inicial no coincide con la aprobada.'
    }

    Write-Host 'LINEA_BASE_INICIAL=APROBADA'
    exit 0
}

$PreviousLines = @(
    & git show "${BaseCommit}:$BaselinePath"
)

if ($LASTEXITCODE -ne 0) {
    throw 'No fue posible recuperar la linea base anterior.'
}

$Previous = ConvertFrom-Json `
    -InputObject ($PreviousLines -join "`n") `
    -ErrorAction Stop

$PreviousMap = Get-ExceptionMap $Previous

foreach ($Key in $CandidateMap.Keys) {
    if (-not $PreviousMap.ContainsKey($Key)) {
        throw "Nueva excepcion arquitectonica no autorizada: $Key"
    }

    if ($CandidateMap[$Key] -gt $PreviousMap[$Key]) {
        throw "Incremento de deuda arquitectonica no autorizado: $Key"
    }
}

Write-Host 'EXCEPCIONES_NUEVAS=0'
Write-Host 'INCREMENTO_DEUDA=NO'
Write-Host 'CONTROL_LINEA_BASE=APROBADO'
