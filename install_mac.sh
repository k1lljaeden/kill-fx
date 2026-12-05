#!/bin/bash
EXT="$HOME/Library/Application Support/Adobe/CEP/extensions"
rm -rf "$EXT/TextFXStudio" "$EXT/killFx"; mkdir -p "$EXT/killFx"
cp -R "$(dirname "$0")/killFx/." "$EXT/killFx"
for v in 9 10 11 12 13; do defaults write com.adobe.CSXS.$v PlayerDebugMode 1; done
echo "Done. Restart After Effects: Window > Extensions > kill.Fx"
echo "For speech recognition you need Python 3 (python.org)."
