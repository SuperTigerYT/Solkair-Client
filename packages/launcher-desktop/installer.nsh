!macro customInstall
  StrCpy $0 "en"
  StrCpy $2 "Could not save the selected launcher language."
  ${If} $LANGUAGE == 3082
    StrCpy $0 "es"
    StrCpy $2 "No se pudo guardar el idioma seleccionado del launcher."
  ${ElseIf} $LANGUAGE == 1041
    StrCpy $0 "ja"
    StrCpy $2 "選択したランチャーの言語を保存できませんでした。"
  ${ElseIf} $LANGUAGE == 2052
    StrCpy $0 "zh-SG"
    StrCpy $2 "无法保存所选的启动器语言。"
  ${ElseIf} $LANGUAGE == 1036
    StrCpy $0 "fr"
    StrCpy $2 "Impossible d'enregistrer la langue choisie du lanceur."
  ${ElseIf} $LANGUAGE == 1043
    StrCpy $0 "nl"
    StrCpy $2 "De gekozen launchertaal kon niet worden opgeslagen."
  ${EndIf}
  ClearErrors
  FileOpen $1 "$INSTDIR\installer-language.txt" w
  ${If} ${Errors}
    MessageBox MB_OK|MB_ICONSTOP "$2"
    Abort
  ${EndIf}
  ClearErrors
  FileWrite $1 "$0"
  ${If} ${Errors}
    FileClose $1
    MessageBox MB_OK|MB_ICONSTOP "$2"
    Abort
  ${EndIf}
  FileClose $1
!macroend
