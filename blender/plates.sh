#!/bin/bash
cd "$(dirname "$0")/.."; B=~/opt/blender-5.2.5-linux-x64/blender; r(){ PART=$2 $B -b --factory-startup -P blender/$1.py 2>&1 | grep -E "Error|Traceback|BAKED"; }
r kitchen mesh; r plates on; r plates off; r kitchen plate:on; r kitchen plate:off; rm -f blender/{shell,console,props,kitchen_shell,kitchen_units}_*.png; echo PLATES DONE
