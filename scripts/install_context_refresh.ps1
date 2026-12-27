# Register the context refresher for the Windows user running this script.
$ErrorActionPreference = 'Stop'
$repo = Split-Path -Parent $PSScriptRoot
$python = (Get-Command python.exe -ErrorAction Stop).Source
$script = Join-Path $PSScriptRoot 'context_sync.py'
$user = [System.Security.Principal.WindowsIdentity]::GetCurrent().Name
$action = New-ScheduledTaskAction -Execute $python -Argument ('-X utf8 "' + $script + '" refresh') -WorkingDirectory $repo
$periodic = New-ScheduledTaskTrigger -Once -At (Get-Date).AddMinutes(1) -RepetitionInterval (New-TimeSpan -Minutes 5) -RepetitionDuration (New-TimeSpan -Days 3650)
$logon = New-ScheduledTaskTrigger -AtLogOn -User $user
$settings = New-ScheduledTaskSettingsSet -Hidden -StartWhenAvailable -AllowStartIfOnBatteries -DontStopIfGoingOnBatteries -MultipleInstances IgnoreNew -ExecutionTimeLimit (New-TimeSpan -Minutes 2)
$principal = New-ScheduledTaskPrincipal -UserId $user -LogonType Interactive -RunLevel Limited
Register-ScheduledTask -TaskName 'ASF Context Refresh' -Action $action -Trigger @($periodic, $logon) -Settings $settings -Principal $principal -Description 'Refresh ASF context every five minutes and at sign-in.' -Force | Out-Null
Start-ScheduledTask -TaskName 'ASF Context Refresh'
Get-ScheduledTaskInfo -TaskName 'ASF Context Refresh'
