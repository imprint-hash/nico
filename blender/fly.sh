#!/bin/bash
# After the room photos: the big photo of the house, then the two camera flights.
cd "$(dirname "$0")/.."; B=~/opt/blender-5.2.5-linux-x64/blender; while pgrep -f "blender/plates.sh" >/dev/null; do sleep 3; done
r(){ PART=$1 SAMPLES=$2 WIDTH=$3 $B -b --factory-startup -P blender/house.py 2>&1 | grep -E "Error|Traceback|BAKED"; }
r home 40 1920; r fly:living:0:36:36 12 1120; r fly:kitchen:0:36:36 12 1120; echo FLIGHTS DONE
