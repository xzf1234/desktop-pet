!macro customCheckAppRunning
  DetailPrint "Closing running ${PRODUCT_NAME} processes..."
  nsExec::ExecToLog `taskkill /F /T /IM "${APP_EXECUTABLE_FILENAME}"`
  Sleep 1200
!macroend

!macro customInstall
  DeleteRegValue SHELL_CONTEXT "${UNINSTALL_REGISTRY_KEY}" "DisplayVersion"
!macroend

!macro customUnInstall
  SetOutPath "$TEMP"
  SetShellVarContext current
  RMDir /r "$APPDATA\dove-desktop-pet"
  RMDir /r "$APPDATA\德芙在呢"
  RMDir /r "$APPDATA\德芙桌宠"
  RMDir /r "$APPDATA\${APP_FILENAME}"
  !ifdef APP_PRODUCT_FILENAME
    RMDir /r "$APPDATA\${APP_PRODUCT_FILENAME}"
  !endif
  !ifdef APP_PACKAGE_NAME
    RMDir /r "$APPDATA\${APP_PACKAGE_NAME}"
  !endif
  RMDir "$INSTDIR"
!macroend
