#!/bin/zsh
# Contact sheet of the stills captured for one shot: sheet.sh <dir> <shot> <cols>
ffmpeg -y -loglevel error -pattern_type glob -i "$1/$2-*.png" -vf "scale=960:-1,tile=$3x4:padding=8:color=gray" -frames:v 1 "$1/sheet-$2.jpg"
