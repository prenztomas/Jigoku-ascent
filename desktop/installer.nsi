Unicode true
!include MUI2.nsh
Name "Jigoku Ascent Beta"
OutFile "${OUT}"
InstallDir "$LOCALAPPDATA\Programs\Jigoku Ascent"
RequestExecutionLevel user
SetCompressor /SOLID lzma
SetCompressorDictSize 32
VIProductVersion "${VER}.0"
VIAddVersionKey ProductName "Jigoku Ascent Beta"
VIAddVersionKey FileDescription "Jigoku Ascent Beta Setup"
VIAddVersionKey FileVersion "${VER}"
VIAddVersionKey LegalCopyright "Jigoku Ascent"
!define MUI_ICON "${ICO}"
!define MUI_UNICON "${ICO}"
!define MUI_FINISHPAGE_RUN "$INSTDIR\Jigoku Ascent.exe"
!define MUI_FINISHPAGE_RUN_TEXT "Play Jigoku Ascent now"
!insertmacro MUI_PAGE_INSTFILES
!insertmacro MUI_PAGE_FINISH
!insertmacro MUI_UNPAGE_CONFIRM
!insertmacro MUI_UNPAGE_INSTFILES
!insertmacro MUI_LANGUAGE "English"
!define KEY "Software\Microsoft\Windows\CurrentVersion\Uninstall\JigokuAscent"
Section
  ; close a running older copy, or its files can't be replaced
  nsExec::Exec 'taskkill /IM "Jigoku Ascent.exe" /F'
  Sleep 500
  SetOutPath "$INSTDIR"
  File /r "${APP}${S}*"
  CreateShortCut "$DESKTOP\Jigoku Ascent.lnk" "$INSTDIR\Jigoku Ascent.exe"
  CreateShortCut "$SMPROGRAMS\Jigoku Ascent.lnk" "$INSTDIR\Jigoku Ascent.exe"
  WriteUninstaller "$INSTDIR\Uninstall.exe"
  WriteRegStr HKCU "${KEY}" DisplayName "Jigoku Ascent Beta"
  WriteRegStr HKCU "${KEY}" DisplayVersion "${VER}"
  WriteRegStr HKCU "${KEY}" DisplayIcon "$INSTDIR\Jigoku Ascent.exe"
  WriteRegStr HKCU "${KEY}" UninstallString '"$INSTDIR\Uninstall.exe"'
  WriteRegDWORD HKCU "${KEY}" NoModify 1
  WriteRegDWORD HKCU "${KEY}" NoRepair 1
SectionEnd
; saved progress (AppData\Roaming\Jigoku Ascent) is kept
Section Uninstall
  nsExec::Exec 'taskkill /IM "Jigoku Ascent.exe" /F'
  Sleep 500
  Delete "$DESKTOP\Jigoku Ascent.lnk"
  Delete "$SMPROGRAMS\Jigoku Ascent.lnk"
  RMDir /r "$INSTDIR\resources"
  RMDir /r "$INSTDIR\locales"
  Delete "$INSTDIR\*.*"
  RMDir "$INSTDIR"
  DeleteRegKey HKCU "${KEY}"
SectionEnd
