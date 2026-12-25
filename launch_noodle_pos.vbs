Option Explicit

Dim WshShell, fso, scriptDir, checkCmd, isRunning, nodeCmd
Set WshShell = CreateObject("WScript.Shell")
Set fso = CreateObject("Scripting.FileSystemObject")

scriptDir = fso.GetParentFolderName(WScript.ScriptFullName)
WshShell.CurrentDirectory = scriptDir

' Check if port 3000 is already listening
checkCmd = "powershell.exe -NoProfile -WindowStyle Hidden -Command ""if (Get-NetTCPConnection -LocalPort 3000 -State Listen -ErrorAction SilentlyContinue) { exit 0 } else { exit 1 }"""
isRunning = WshShell.Run(checkCmd, 0, True)

If isRunning <> 0 Then
    nodeCmd = "node.exe """ & scriptDir & "\node_modules\next\dist\bin\next"" start -H 0.0.0.0 -p 3000"
    WshShell.Run nodeCmd, 0, False
    WScript.Sleep 2000
End If

WshShell.Run "http://localhost:3000/pos", 1, False
