param(
 [Parameter(Mandatory=$true)][string]$Iso,
 [Parameter(Mandatory=$true)][string]$Output,
 [string]$Tools = (Join-Path $HOME 'Documents\PM2-Android-Tools')
)
$ErrorActionPreference='Stop'
$Project=(Resolve-Path (Join-Path $PSScriptRoot '..')).Path
$Iso=(Resolve-Path -LiteralPath $Iso).Path
$Output=[IO.Path]::GetFullPath($Output)
$parent=(Resolve-Path -LiteralPath ([IO.Path]::GetDirectoryName($Output))).Path
$Output=Join-Path $parent ([IO.Path]::GetFileName($Output))
if([IO.Path]::GetExtension($Output) -ne '.apk' -or (Test-Path -LiteralPath $Output)) {throw 'Use a new .apk output path'}
if($Output.StartsWith($Project+'\',[StringComparison]::OrdinalIgnoreCase)) {throw 'Keep private APK outside the checkout'}
$jdk=Get-ChildItem -LiteralPath (Join-Path $Tools 'java') -Directory | Where-Object {Test-Path (Join-Path $_.FullName 'bin\javac.exe')} | Select-Object -First 1
$sdk=Get-ChildItem -LiteralPath (Join-Path $Tools 'platform') -Directory | Where-Object {Test-Path (Join-Path $_.FullName 'android.jar')} | Select-Object -First 1
$build=Get-ChildItem -LiteralPath (Join-Path $Tools 'build') -Directory | Where-Object {Test-Path (Join-Path $_.FullName 'aapt2.exe')} | Select-Object -First 1
if(!$jdk -or !$sdk -or !$build){throw 'JDK 17, Android platform 35 and build-tools 35 are required'}
$env:JAVA_HOME=$jdk.FullName
$env:PATH=(Join-Path $jdk.FullName 'bin')+';'+$env:PATH
$work=Join-Path $parent ('.pm2-apk-build-'+[Guid]::NewGuid().ToString('N'))
[IO.Directory]::CreateDirectory($work)|Out-Null
[IO.Directory]::CreateDirectory((Join-Path $work 'classes'))|Out-Null
[IO.Directory]::CreateDirectory((Join-Path $work 'dex'))|Out-Null
function Run([string]$program, [string[]]$arguments) {
 & $program @arguments
 if($LASTEXITCODE -ne 0){throw "$program exited with $LASTEXITCODE"}
}
$api=Join-Path $sdk.FullName 'android.jar'
Push-Location $Project
try {
 Run 'npm.cmd' @('run','build')
 Run 'node.exe' @('android/export-assets.cjs',$Iso,(Join-Path $work 'assets'))
 Run (Join-Path $build.FullName 'aapt2.exe') @('link','-I',$api,'--manifest','android/AndroidManifest.xml','-o',(Join-Path $work 'base.apk'))
 Run 'javac.exe' @('-encoding','UTF-8','--release','8','-classpath',$api,'-d',(Join-Path $work 'classes'),'android/MainActivity.java')
 $classes=(Get-ChildItem -LiteralPath (Join-Path $work 'classes') -Recurse -Filter '*.class').FullName
 Run (Join-Path $build.FullName 'd8.bat') (@('--min-api','26','--lib',$api,'--output',(Join-Path $work 'dex'))+$classes)
 Run 'python.exe' @('-B','android/assemble.py',(Join-Path $work 'base.apk'),(Join-Path $work 'dex\classes.dex'),(Join-Path $work 'assets'),(Join-Path $work 'unsigned.apk'))
 Run (Join-Path $build.FullName 'zipalign.exe') @('-f','4',(Join-Path $work 'unsigned.apk'),(Join-Path $work 'aligned.apk'))
 $key=Join-Path $Tools 'pm2-local-debug.p12'
 if(!(Test-Path -LiteralPath $key)){
  Run 'keytool.exe' @('-genkeypair','-keystore',$key,'-storetype','PKCS12','-storepass','android','-keypass','android','-alias','pm2-local','-keyalg','RSA','-keysize','2048','-validity','3650','-dname','CN=PM2 Local Test')
 }
 $result=Join-Path $work 'signed.apk'
 Run (Join-Path $build.FullName 'apksigner.bat') @('sign','--ks',$key,'--ks-pass','pass:android','--ks-key-alias','pm2-local','--out',$result,(Join-Path $work 'aligned.apk'))
 Run (Join-Path $build.FullName 'apksigner.bat') @('verify','--verbose',$result)
 [IO.File]::Move($result,$Output)
 Get-Item -LiteralPath $Output | Select-Object FullName,Length
} finally {
 Pop-Location
 # This unique directory, created above in the verified output parent, contains only build temporaries.
 if(Test-Path -LiteralPath $work){
  $resolved=(Resolve-Path -LiteralPath $work).Path
  if($resolved -eq $work -and [IO.Path]::GetDirectoryName($resolved) -eq $parent -and [IO.Path]::GetFileName($resolved) -match '^\.pm2-apk-build-[0-9a-f]{32}$'){
   Remove-Item -LiteralPath $resolved -Recurse -Force
  }
 }
}
