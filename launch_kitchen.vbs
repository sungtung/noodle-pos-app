Option Explicit

Dim WshShell, fso, edgePath, chromePath, targetUrl
Set WshShell = CreateObject("WScript.Shell")
Set fso = CreateObject("Scripting.FileSystemObject")

targetUrl = "https://noodle-pos-app.vercel.app/kitchen"
chromePath = "C:\Program Files\Google\Chrome\Application\chrome.exe"
edgePath = "C:\Program Files (x86)\Microsoft\Edge\Application\msedge.exe"

If fso.FileExists(chromePath) Then
    WshShell.Run """" & chromePath & """ --app=" & targetUrl, 1, False
ElseIf fso.FileExists(edgePath) Then
    WshShell.Run """" & edgePath & """ --app=" & targetUrl, 1, False
Else
    WshShell.Run targetUrl, 1, False
End If
