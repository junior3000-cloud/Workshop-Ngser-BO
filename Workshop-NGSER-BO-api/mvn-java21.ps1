# Force JDK 21 pour Maven (JAVA_HOME pointe souvent vers JDK 11 sur Windows)
$jdk21 = "C:\Program Files\Java\jdk-21.0.11"
if (-not (Test-Path $jdk21)) {
    $jdk21 = "C:\Program Files\Java\jdk-21"
}
if (Test-Path $jdk21) {
    $env:JAVA_HOME = $jdk21
    $env:PATH = "$jdk21\bin;" + ($env:PATH -split ';' | Where-Object { $_ -notmatch 'jdk-11' }) -join ';'
}
& "$PSScriptRoot\mvnw.cmd" @args
